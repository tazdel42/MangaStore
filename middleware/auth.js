/**
 * middleware/auth.js
 * Un "middleware" es una función que se ejecuta en el medio,
 * es decir, entre el momento que el usuario pide algo a la API y el momento
 * en que el servidor se lo entrega.
 * Aquí verificamos si el usuario tiene permiso (Token y Rol) para hacer lo que pide.
 */

const jwt = require('jsonwebtoken'); // Herramienta para leer el "Token" o carnet VIP

// 1. Verificador de Token (¿El usuario ha iniciado sesión?)
const verifyToken = (req, res, next) => {
  // Los tokens de seguridad normalmente se envían escondidos en los "headers" (cabeceras) de la petición
  // bajo el nombre "Authorization"
  const authHeader = req.headers.authorization;
  
  // Si no nos envió la cabecera, significa que no ha iniciado sesión
  if (!authHeader) {
    return res.status(403).json({ message: 'Se requiere un token de autenticación para esta acción' });
  }

  // La cabecera suele verse así: "Bearer eyJhbGciOiJIUzI1NiIsInR5..."
  // Por lo que separamos el texto por el espacio y nos quedamos con la parte 1 (el token en sí)
  const token = authHeader.split(' ')[1]; 

  try {
    // Intentamos descifrar el token usando nuestra contraseña secreta (JWT_SECRET del .env)
    // Si el token fue alterado por un hacker o ya caducó, esto dará error y pasará al 'catch'
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Si el token es válido, guardamos la información decodificada del usuario (como su ID y Rol)
    // dentro de 'req.user' para que el resto del programa sepa quién está haciendo la petición
    req.user = decoded; 
    
    // Todo bien, le permitimos continuar hacia la ruta que pidió usando 'next()'
    next(); 
  } catch (error) {
    // Si falló la verificación, le devolvemos un error de que su sesión ya no es válida
    return res.status(401).json({ message: 'Token inválido o expirado. Por favor, inicia sesión de nuevo.' });
  }
};

// 2. Verificador de Administrador (¿El usuario logueado tiene rango de Admin?)
const isAdmin = (req, res, next) => {
  // Esta función SIEMPRE debe usarse DESPUÉS de verifyToken.
  // Así nos aseguramos de que 'req.user' ya existe y tiene la info del usuario.
  
  // Verificamos si en la info del usuario, su rol dice 'admin'
  if (req.user && req.user.role === 'admin') {
    next(); // Es admin, lo dejamos continuar a la ruta
  } else {
    // Si es un cliente normal, le bloqueamos el paso y le decimos "Acceso Denegado"
    return res.status(403).json({ message: 'Acceso denegado. Se requieren permisos de administrador.' });
  }
};

// Exportamos ambas funciones para poder usarlas en nuestros archivos de rutas
module.exports = { verifyToken, isAdmin };
