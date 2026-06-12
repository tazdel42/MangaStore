/**
 * routes/auth.js
 * Aquí manejamos el Registro y el Inicio de Sesión (Login) de los usuarios.
 * Cuando alguien quiere entrar a la tienda, pasa por aquí.
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken'); // Para crear el "Carnet VIP" (Token)
const User = require('../models/User');

/**
 * RUTA POST: Registro de un nuevo usuario
 * Endpoint: http://localhost:3000/api/auth/register
 */
router.post('/register', async (req, res) => {
  try {
    // 1. Recibimos los datos del formulario que llenó el usuario
    const { name, email, password, role } = req.body;

    // 2. Verificamos si alguien ya se registró con ese mismo correo antes
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Ese correo ya está registrado en la tienda.' });
    }

    // 3. Asignación de Roles.
    // OJO: En un proyecto del "Mundo Real", no dejaríamos que el usuario decida si es "Admin" desde el frontend.
    // Esto lo hacemos aquí solo para que sea súper fácil probar las funcionalidades de administrador.
    const userRole = role === 'admin' ? 'admin' : 'customer';

    // 4. Creamos al usuario usando nuestro molde User.
    // (Recuerda que la contraseña se encriptará automáticamente gracias a lo que hicimos en models/User.js)
    const user = new User({
      name,
      email,
      password,
      role: userRole
    });

    // 5. Lo guardamos permanentemente en la base de datos
    await user.save();
    
    // Le decimos a la página web que todo salió bien
    res.status(201).json({ message: 'Usuario registrado exitosamente. Ya puedes iniciar sesión.' });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor al intentar registrar.', error: error.message });
  }
});

/**
 * RUTA POST: Inicio de sesión (Login)
 * Endpoint: http://localhost:3000/api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    // 1. Recibimos el correo y contraseña que escribió el usuario
    const { email, password } = req.body;

    // 2. Buscamos en MongoDB a ver si de casualidad existe alguien con ese correo
    const user = await User.findOne({ email });
    if (!user) {
      // Si no existe, error. Le ponemos "Credenciales inválidas" por seguridad, 
      // así un hacker no sabe si falló el correo o falló la contraseña.
      return res.status(400).json({ message: 'Credenciales inválidas.' });
    }

    // 3. Comparamos la contraseña que escribió, con la que tenemos súper encriptada
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Credenciales inválidas.' });
    }

    // 4. ¡Éxito! Creación del JWT (El famoso Carnet VIP de la sesión)
    // Firmamos el token metiéndole dentro el ID del usuario y su ROL. 
    // Usamos el JWT_SECRET como nuestra firma inquebrantable.
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' } // Le decimos que el carnet caduca en 1 día para mayor seguridad
    );

    // 5. Le devolvemos el Token al navegador web del usuario para que lo guarde
    res.json({
      message: 'Inicio de sesión exitoso.',
      token, // El navegador guardará esto
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error en el servidor al intentar iniciar sesión.', error: error.message });
  }
});

module.exports = router;
