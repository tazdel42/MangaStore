/**
 * models/Order.js
 * Este archivo define la estructura de cómo se guarda una Orden (Compra/Recibo)
 * en nuestra base de datos MongoDB.
 */

const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  // 1. ¿Quién hizo la compra?
  user: {
    type: mongoose.Schema.Types.ObjectId, // Guardamos el ID único de MongoDB
    ref: 'User', // Le decimos a Mongoose que este ID pertenece a la colección 'User' (Usuario)
    required: true
  },
  
  // 2. ¿Qué mangas compró? (Es un arreglo/lista porque pudo llevar varios diferentes)
  products: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product', // Le decimos que este ID pertenece a la colección 'Product' (Manga)
        required: true
      },
      quantity: {
        type: Number,
        required: true,
        min: 1 // No tiene sentido comprar "0" unidades en un recibo
      },
      // IMPORTANTÍSIMO: Guardamos el precio al que lo compró en este exacto segundo.
      // Si mañana el administrador sube el precio del manga de $10 a $20,
      // el historial de compras del usuario no se alterará, seguirá diciendo que él pagó $10.
      priceAtPurchase: {
        type: Number,
        required: true 
      }
    }
  ],

  // 3. ¿Cuánto pagó en total?
  totalAmount: {
    type: Number,
    required: true
  },

  // 4. ¿Estado de la compra?
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled'],
    default: 'completed' // Por simplicidad para este proyecto, asumimos que el pago pasa al instante
  }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
