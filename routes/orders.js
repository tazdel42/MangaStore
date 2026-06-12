/**
 * routes/orders.js
 * Aquí manejamos el momento de la verdad: La Compra.
 * Revisamos stock, calculamos el dinero a cobrar, y guardamos el recibo histórico.
 */

const express = require('express');
const router = express.Router();
const Order = require('../models/Order'); // Molde para los Recibos/Pedidos
const Product = require('../models/Product'); // Molde para acceder a los Mangas de la Base de Datos
const { verifyToken, isAdmin } = require('../middleware/auth'); // Los guardias de seguridad

// RUTA POST: Crear un nuevo pedido (El usuario realiza una compra)
// Fíjate que exige 'verifyToken', o sea, tienes que estar logueado, pero NO exige 'isAdmin'.
router.post('/', verifyToken, async (req, res) => {
  try {
    const { items } = req.body; // 'items' es el resumen del carrito [{ productId, quantity }]

    // Seguridad: Si intentan hackear el botón y envían un carrito vacío, lo rechazamos
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No puedes procesar un carrito vacío' });
    }

    // Inicializamos en cero nuestro total de la caja registradora
    let totalAmount = 0;
    // Y preparamos un arreglo vacío donde iremos guardando los datos finales del recibo
    const orderProducts = [];

    /**
     * MAGIA: Bucle for...of
     * Va a tomar cada manga (item) de la lista del carrito, ir a la base de datos
     * para buscar ese manga real, revisar que tenga stock y cobrar.
     */
    for (let item of items) {
      // 1. Va y busca en el estante de MongoDB el libro exacto usando la ID
      const product = await Product.findById(item.productId);
      
      // 2. ¿El libro desapareció misteriosamente (lo borró el admin)?
      if (!product) {
        return res.status(404).json({ message: `No encontramos uno de los mangas (ID: ${item.productId})` });
      }

      // 3. ¿El cliente pidió 10 pero solo nos quedan 2 en stock?
      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `¡Oh no! No hay suficiente stock para el manga: ${product.title}` });
      }

      // 4. Pasó todas las pruebas. Descontamos el stock de la base de datos oficial
      product.stock -= item.quantity;
      await product.save(); // ¡Guardamos el nuevo stock en MongoDB de inmediato!

      // 5. Calculamos el precio y lo sumamos a la caja (Precio real del DB x cantidad comprada)
      // Nota: Usamos el precio del DB para evitar que un hacker intente modificar el precio desde el HTML a $0.01
      totalAmount += product.price * item.quantity;
      
      // 6. Añadimos el artículo al recibo oficial que le daremos al usuario
      orderProducts.push({
        product: product._id, // Referencia al manga real
        quantity: item.quantity, // Cantidad comprada
        priceAtPurchase: product.price // ¿A qué precio se lo vendimos hoy? (Por si mañana el admin sube el precio)
      });
    }

    // Finalmente, armamos la hoja del pedido para guardarla en nuestra historia (La Orden)
    const newOrder = new Order({
      // req.user viene del middleware verifyToken, el guardia que comprobó quién eres
      user: req.user.id, 
      products: orderProducts, // La lista detallada
      totalAmount // El dinero total sumado
    });

    // Guardamos la hoja de pedido en el archivero de MongoDB
    await newOrder.save();
    
    // Le informamos a la página web que todo fue un éxito rotundo
    res.status(201).json({ message: '¡Compra realizada de maravilla!', order: newOrder });

  } catch (error) {
    res.status(500).json({ message: 'Error interno de la tienda al procesar la compra', error: error.message });
  }
});

// RUTA GET: Ver el historial de Pedidos
// Nota: También usamos solo verifyToken. Dentro de la ruta revisamos si es Admin o no.
router.get('/', verifyToken, async (req, res) => {
  try {
    let orders;
    
    // Si el usuario que está pidiendo los recibos resulta ser el Administrador
    if (req.user.role === 'admin') {
      // Busca TODOS los recibos del sistema. 
      // Usamos .populate() que es una magia de Mongoose para ir a buscar la info conectada:
      // - populate('user') agarra el ID del usuario y nos trae el Nombre y Email verdadero.
      // - populate('products.product') agarra el ID del manga y nos trae su Título real.
      orders = await Order.find()
        .populate('user', 'name email')
        .populate('products.product', 'title');
    } else {
      // Si el usuario es solo un cliente normal, le hacemos un find con un filtro especial
      // Filtro: "Tráeme solo los recibos donde el dueño seas TÚ mismo (user: req.user.id)"
      orders = await Order.find({ user: req.user.id })
        .populate('products.product', 'title');
    }
    
    // Le enviamos la lista de recibos a la página web
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'No pudimos encontrar los recibos en los archivos.', error: error.message });
  }
});

module.exports = router;
