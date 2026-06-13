/**
 * routes/products.js
 * Aquí configuramos todo lo que tiene que ver con los Mangas (Productos).
 * Definimos cómo obtener el catálogo y cómo crear, editar o borrar mangas.
 */

const express = require('express');
const router = express.Router();
const multer = require('multer'); // Librería especializada en recibir archivos (imágenes) subidos desde el navegador
const path = require('path');
const fs = require('fs'); // Herramienta para leer/crear carpetas
const Product = require('../models/Product'); // Nuestro molde de datos para un manga
const { verifyToken, isAdmin } = require('../middleware/auth'); // Los guardias de seguridad

// IMPORTANTE: Git ignora las carpetas vacías. Si alguien clona el proyecto, la carpeta 'uploads' no existirá.
// Aquí le decimos a Node.js que revise si la carpeta existe, y si no, que la cree automáticamente.
const uploadDir = path.join(__dirname, '../public/uploads/');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/* CONFIGURACIÓN DE SUBIDA DE IMÁGENES (MULTER) */
const storage = multer.diskStorage({
  // 1. ¿Dónde se guardará la imagen?
  destination: function (req, file, cb) {
    // Le decimos que busque la carpeta 'public/uploads/' y ponga el archivo ahí
    cb(null, path.join(__dirname, '../public/uploads/'));
  },
  // 2. ¿Con qué nombre se guardará la imagen?
  filename: function (req, file, cb) {
    // Generamos un nombre único mezclando la fecha exacta actual y un número aleatorio.
    // Esto es vital porque si dos usuarios suben una foto llamada 'portada.jpg', se borraría una a otra.
    // Con esto, el nombre será algo como: "1678881234-987453.jpg"
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname)); // path.extname obtiene el ".jpg" o ".png"
  }
});

// Inicializamos la herramienta 'upload' con la configuración de arriba
const upload = multer({ storage: storage });


/* RUTAS DEL CATÁLOGO */

// RUTA GET: Obtener todos los mangas (Público, cualquiera puede entrar a ver)
router.get('/', async (req, res) => {
  try {
    // Le pedimos a MongoDB que busque TODOS los productos
    const products = await Product.find();
    // Respondemos mandándole los productos al navegador en formato JSON
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor al obtener los productos' });
  }
});

// RUTA POST: Crear un nuevo manga (SOLO ADMINISTRADOR)
// Fíjate en el orden de en medio: Primero 'verifyToken' (estar logueado), luego 'isAdmin' (ser admin), luego 'upload' (recibir la foto).
router.post('/', verifyToken, isAdmin, upload.single('image'), async (req, res) => {
  try {
    // Extraemos la información que el administrador llenó en el formulario
    const { title, author, description, price, stock } = req.body;
    let imageUrl = '';

    // Si Multer logró recibir y guardar la foto, la ruta de la misma estará en req.file.filename
    if (req.file) {
      // Guardamos la URL parcial que el navegador usará para cargar la foto
      imageUrl = '/uploads/' + req.file.filename;
    }

    // Creamos el nuevo manga en la memoria del servidor usando nuestro molde
    const newProduct = new Product({
      title,
      author,
      description,
      price,
      stock,
      imageUrl
    });

    // Guardamos definitivamente el manga en la base de datos MongoDB
    await newProduct.save();
    
    // Le respondemos al administrador que todo fue un éxito
    res.status(201).json({ message: 'Producto creado exitosamente', product: newProduct });
  } catch (error) {
    res.status(500).json({ message: 'Error al crear el producto', error: error.message });
  }
});

// RUTA PUT: Editar un manga existente (SOLO ADMINISTRADOR)
// La URL llevará un ID: "/api/products/1234abcd"
router.put('/:id', verifyToken, isAdmin, upload.single('image'), async (req, res) => {
  try {
    const { title, author, description, price, stock } = req.body;
    // Preparamos los datos nuevos
    const updateData = { title, author, description, price, stock };

    // Si el administrador también subió una FOTO NUEVA para reemplazar la vieja
    if (req.file) {
      updateData.imageUrl = '/uploads/' + req.file.filename;
    }

    // Buscamos el producto por el ID de la URL y le inyectamos los datos nuevos
    // {new: true} significa "Devuélveme el producto ya actualizado para verlo", no el viejo
    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    
    // Si mandó un ID que no existe, marcamos error 404 (No encontrado)
    if (!updatedProduct) {
      return res.status(404).json({ message: 'Ese producto no existe en la base de datos' });
    }

    res.json({ message: 'Producto actualizado correctamente', product: updatedProduct });
  } catch (error) {
    res.status(500).json({ message: 'Error al actualizar el producto', error: error.message });
  }
});

// RUTA DELETE: Eliminar un manga de la tienda (SOLO ADMINISTRADOR)
router.delete('/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    // Busca por ID y lo borra inmediatamente
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);
    if (!deletedProduct) {
      return res.status(404).json({ message: 'El producto que intentas borrar no existe' });
    }
    res.json({ message: 'Producto eliminado permanentemente de la tienda' });
  } catch (error) {
    res.status(500).json({ message: 'Error al eliminar el producto', error: error.message });
  }
});

module.exports = router;
