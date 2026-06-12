/**
 * models/Product.js
 * Este archivo define la estructura de cómo se guarda un Manga (Producto)
 * en nuestra base de datos MongoDB.
 */

const mongoose = require('mongoose');

// Definimos el "Molde" para un manga
const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true, // No puede existir un manga sin título
    trim: true
  },
  author: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true // Breve sinopsis del manga
  },
  price: {
    type: Number,
    required: true,
    min: 0 // Regla de validación: El precio jamás puede ser negativo
  },
  stock: {
    type: Number,
    required: true,
    min: 0, // No podemos tener "-5 mangas" en la bodega
    default: 0 // Si el administrador olvida poner stock, se inicia en 0 (Agotado)
  },
  imageUrl: {
    type: String, // Aquí guardaremos la ruta local de la imagen, ej: '/uploads/naruto.jpg'
    required: false // No es estricto, el manga podría publicarse sin foto
  }
}, { 
  timestamps: true // Para saber en qué fecha se añadió el manga a la tienda
});

module.exports = mongoose.model('Product', productSchema);
