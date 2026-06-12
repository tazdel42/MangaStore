/**
 * models/User.js
 * Este archivo define la estructura (Esquema) de cómo se guarda
 * un Usuario en nuestra base de datos MongoDB.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcrypt'); // Librería para encriptar contraseñas

// Definimos el "Molde" (Schema) para el usuario
const userSchema = new mongoose.Schema({
  name: {
    type: String,     // El nombre debe ser texto
    required: true,   // Es obligatorio
    trim: true        // Le quita los espacios en blanco al inicio y al final ("  Diego  " -> "Diego")
  },
  email: {
    type: String,
    required: true,
    unique: true,     // ¡Importante! No pueden existir dos usuarios con el mismo correo
    lowercase: true,  // Convierte "DieGo@mail.com" a "diego@mail.com" automáticamente
    trim: true
  },
  password: {
    type: String,
    required: true    // Obviamente obligatorio
  },
  role: {
    type: String,
    enum: ['customer', 'admin'], // Solo existen estos dos roles permitidos en toda la tienda
    default: 'customer'          // Si alguien se registra normalmente, será 'customer' por defecto
  }
}, { 
  timestamps: true // Esto le dice a MongoDB que automáticamente guarde la fecha de creación (createdAt) y última actualización (updatedAt)
});

/**
 * MIDDLEWARE DE MONGOOSE (pre-save)
 * Antes de que el usuario se guarde definitivamente en la base de datos,
 * interceptamos el proceso para ENCRIPTAR su contraseña.
 */
userSchema.pre('save', async function () {
  const user = this; // 'this' hace referencia al usuario que se está a punto de guardar

  // Si la contraseña no fue modificada (por ejemplo, si el usuario solo actualizó su nombre),
  // no la volvemos a encriptar. Solo seguimos de largo.
  if (!user.isModified('password')) return;

  // Generamos un "salt" (una cadena aleatoria de texto) con fuerza 10.
  // Esto hace que la encriptación sea muy difícil de hackear incluso con fuerza bruta.
  const salt = await bcrypt.genSalt(10);
  
  // Mezclamos la contraseña original con el "salt" y la sobreescribimos
  user.password = await bcrypt.hash(user.password, salt);
});

/**
 * MÉTODO PERSONALIZADO
 * Le agregamos a nuestro modelo una función que nos permitirá comparar
 * la contraseña que el usuario escribe al intentar hacer Login,
 * contra la contraseña encriptada que tenemos guardada.
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  // bcrypt.compare hace todo el trabajo matemático para saber si coinciden
  return await bcrypt.compare(candidatePassword, this.password);
};

// Exportamos este modelo para poder importarlo y usarlo en otras partes (como routes/auth.js)
module.exports = mongoose.model('User', userSchema);
