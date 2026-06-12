/**
 * public/js/auth.js
 * Este archivo controla los formularios de la página de Login y Registro.
 * Captura lo que escribes y lo envía al servidor para iniciar sesión.
 */

const API_URL = 'http://localhost:3000/api';

/**
 * ========================================================
 * FORMULARIO DE REGISTRO
 * ========================================================
 */
const registerForm = document.getElementById('register-form');
// Verificamos si estamos en la página de registro (si el formulario existe)
if (registerForm) {
  // Escuchamos el evento 'submit' (cuando le das click al botón de Registrarse)
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // Evitamos que la página se recargue bruscamente

    // 1. Extraemos todo lo que el usuario escribió en las cajas de texto
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    try {
      // 2. Enviamos los datos al servidor (al archivo routes/auth.js)
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }) // Convertimos los datos a formato JSON
      });

      const data = await response.json();

      // 3. Si el servidor respondió con un OK (status 201)
      if (response.ok) {
        alert('Registro exitoso. ¡Bienvenido a la Manga Store! Ahora puedes iniciar sesión.');
        window.location.href = 'login.html'; // Lo mandamos automáticamente a la página de login
      } else {
        // Si falló (ej. correo repetido), mostramos el error
        alert(data.message || 'Ups, ocurrió un error en el registro');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error de conexión con el servidor. ¿Seguro que encendiste MongoDB?');
    }
  });
}

/**
 * ========================================================
 * FORMULARIO DE INICIO DE SESIÓN (LOGIN)
 * ========================================================
 */
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // 1. Agarramos el correo y contraseña
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
      // 2. Le preguntamos al servidor si esas credenciales son correctas
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      // 3. Si las contraseñas coincidieron en la base de datos...
      if (response.ok) {
        /**
         * ¡LA PARTE MÁS IMPORTANTE DEL LOGIN!
         * El servidor nos dio un Token (Carnet VIP). Tenemos que guardarlo
         * en el 'localStorage' del navegador para que no se nos olvide quiénes somos
         * al cambiar de página a la del Carrito o la del Panel Admin.
         */
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        alert('¡Inicio de sesión exitoso!');
        
        // 4. Redirección inteligente:
        // Si su rol dice que es el jefe (admin), lo mandamos directo al Panel de Control
        if (data.user.role === 'admin') {
          window.location.href = 'admin.html';
        } else {
          // Si es un simple mortal (cliente), lo mandamos al catálogo de mangas
          window.location.href = 'index.html';
        }
      } else {
        alert(data.message || 'Credenciales inválidas');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error de conexión con el servidor central.');
    }
  });
}
