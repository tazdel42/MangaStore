/**
 * server.js
 * Este es el archivo principal o "cerebro" de nuestro backend.
 * Su trabajo es arrancar un servidor web, conectarse a la base de datos
 * y definir cómo la aplicación va a responder a las peticiones del usuario.
 */

// Importamos la librería 'dotenv' para poder leer variables secretas desde el archivo .env
require('dotenv').config({ override: true });

// Importamos Express, que es el framework que nos permite crear el servidor web fácilmente
const express = require('express');

// Importamos Mongoose, que nos permite conectarnos y comunicarnos con la base de datos MongoDB
const mongoose = require('mongoose');

// Importamos CORS, que permite que el frontend web pueda comunicarse con esta API sin bloqueos de seguridad del navegador
const cors = require('cors');

// Importamos 'path', una herramienta nativa de Node.js para manejar rutas de carpetas en la computadora
const path = require('path');

// Inicializamos la aplicación de Express
const app = express();

// Definimos en qué puerto va a correr el servidor. Si no hay uno en el .env, usa el 3000.
const PORT = process.env.PORT || 3000;

/** =========================================================
 *  MIDDLEWARES (Herramientas intermedias que procesan los datos)
 *  ========================================================= */
app.use(cors()); // Habilita el acceso desde otras direcciones (Cross-Origin Resource Sharing)
app.use(express.json()); // Le dice a Express que entienda la información que llega en formato JSON (como cuando enviamos un formulario)
app.use(express.urlencoded({ extended: true })); // Le permite a Express entender datos complejos enviados por formularios

/** =========================================================
 *  ARCHIVOS ESTÁTICOS (Frontend)
 *  ========================================================= */
// Le decimos a Express que cualquier archivo dentro de la carpeta 'public' (HTML, CSS, JS, e Imágenes) 
// puede ser accedido directamente desde el navegador de forma pública.
app.use(express.static(path.join(__dirname, 'public')));

/** =========================================================
 *  CONEXIÓN A LA BASE DE DATOS
 *  ========================================================= */
// Configuramos los servidores DNS a los de Google para evitar problemas de resolución de red (querySrv ECONNREFUSED)
require('dns').setServers(['8.8.8.8', '1.1.1.1']);

// Usamos mongoose para conectarnos usando la URL que pusimos en el archivo .env
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Conectado exitosamente a la base de datos MongoDB'))
  .catch(err => console.error('Error al conectar a MongoDB:', err));

/** =========================================================
 *  RUTAS DE LA API (Endpoints)
 *  ========================================================= */
// Importamos los archivos que contienen la lógica de nuestras diferentes secciones
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

// Aquí conectamos esas lógicas a una URL específica
// Ejemplo: Cualquier petición a 'http://localhost:3000/api/auth' la manejará authRoutes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Fallback: Si alguien intenta acceder a una ruta de la API que no existe (ej. /api/hola)
// Le devolvemos un error 404 (No encontrado)
app.use('/api', (req, res) => {
    res.status(404).json({ message: 'Ruta de API no encontrada' });
});

/** =========================================================
 *  ARRANQUE DEL SERVIDOR
 *  ========================================================= */
// Finalmente, le decimos al servidor que empiece a escuchar peticiones en el puerto definido
app.listen(PORT, () => {
    console.log(`Servidor de MangaStore corriendo en http://localhost:${PORT}`);
});
