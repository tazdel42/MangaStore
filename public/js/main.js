/**
 * public/js/main.js
 * Este archivo controla la página principal de tu tienda.
 * Se encarga de descargar la lista de mangas del backend y mostrarlas.
 * También controla la barra superior (navbar) para saber si estás logueado o no.
 */

// Esta es la dirección base de nuestro servidor (Backend) a donde haremos todas las peticiones.
const API_URL = 'http://localhost:3000/api';

// El carrito es un arreglo de JavaScript temporal que guardamos en la memoria del navegador ('localStorage').
// Si ya tenías algo guardado (de una visita anterior), lo carga. Si no, crea un arreglo vacío [].
let cart = JSON.parse(localStorage.getItem('cart')) || [];

/**
 * Función que actualiza los botones de la barra de navegación (Navbar)
 * Si no estás logueado, muestra "Iniciar Sesión" y "Registrarse".
 * Si estás logueado, muestra "Hola, [Tu Nombre]" y "Cerrar Sesión".
 */
function updateNavbar() {
  // Intentamos obtener tus datos de sesión de la memoria del navegador
  const userStr = localStorage.getItem('user');
  const navLinks = document.getElementById('nav-links');
  
  // Actualizamos visualmente el numerito de cosas en tu carrito arriba a la derecha
  const cartCount = document.getElementById('cart-count');
  if (cartCount) {
    // Sumamos la cantidad de todos los productos en tu carrito
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.innerText = totalItems;
  }

  // Si 'userStr' existe, es porque iniciaste sesión exitosamente antes
  if (userStr && navLinks) {
    // Convertimos la información que era texto a un objeto de Javascript
    const user = JSON.parse(userStr);
    
    // Armamos los nuevos enlaces para la barra
    let linksHtml = `
      <li class="nav-item">
        <a class="nav-link" href="cart.html">Carrito (<span id="cart-count-inner">${cart.reduce((sum, item) => sum + item.quantity, 0)}</span>)</a>
      </li>
      <li class="nav-item">
        <span class="nav-link text-warning">Hola, ${user.name}</span>
      </li>
    `;

    // Si tu rol guardado es "admin", te regalamos el botón secreto para ir al panel
    if (user.role === 'admin') {
      linksHtml += `
        <li class="nav-item">
          <a class="nav-link text-info" href="admin.html">Panel Admin</a>
        </li>
      `;
    }

    // Por último, el botón para cerrar sesión
    linksHtml += `
      <li class="nav-item">
        <a class="nav-link text-danger" href="#" onclick="logout()">Cerrar Sesión</a>
      </li>
    `;

    // Reemplazamos los botones viejos con los nuevos
    navLinks.innerHTML = linksHtml;
  }
}

/**
 * Función encargada de pedirle al backend TODOS los mangas 
 * y dibujarlos en la página principal con forma de tarjetas.
 */
async function loadProducts() {
  const container = document.getElementById('products-container');
  // Si en la página actual no existe el espacio para productos (ej. estás en login.html), cancela la función.
  if (!container) return; 

  try {
    // Hacemos una petición (fetch) a nuestra API pidiendo los mangas
    const res = await fetch(`${API_URL}/products`);
    
    // Convertimos la respuesta del servidor a datos útiles
    const products = await res.json();

    // Limpiamos el texto inicial
    container.innerHTML = ''; 

    // Por CADA producto que nos devolvió el servidor, creamos una "tarjeta" visual (HTML)
    products.forEach(product => {
      // Si el manga no tiene imagen subida, usamos un cuadrito gris con texto
      const imgPath = product.imageUrl ? product.imageUrl : 'https://via.placeholder.com/350x500?text=Sin+Imagen';
      
      const card = `
        <div class="col-md-4 mb-4">
          <div class="card h-100">
            <img src="${imgPath}" class="card-img-top" alt="${product.title}">
            <div class="card-body d-flex flex-column">
              <h5 class="card-title">${product.title}</h5>
              <h6 class="card-subtitle mb-2 text-muted">Por ${product.author}</h6>
              <p class="card-text text-truncate" title="${product.description}">${product.description}</p>
              <h4 class="mt-auto mb-3">$${product.price}</h4>
              <p class="text-muted small">Stock disponible: ${product.stock}</p>
              
              <!-- Fíjate en el onclick: Cuando presionas el botón, llama a la función addToCart enviándole los datos del manga -->
              <button class="btn btn-primary mt-auto" onclick="addToCart('${product._id}', '${product.title}', ${product.price}, ${product.stock})" ${product.stock === 0 ? 'disabled' : ''}>
                ${product.stock === 0 ? 'Agotado' : 'Añadir al Carrito'}
              </button>
            </div>
          </div>
        </div>
      `;
      // Inyectamos la tarjeta en la página web
      container.innerHTML += card;
    });

  } catch (error) {
    console.error('Error al cargar productos:', error);
    container.innerHTML = '<p class="text-danger">Hubo un problema de conexión al cargar la base de datos.</p>';
  }
}

/**
 * Función para añadir un manga a tu carrito temporal
 */
function addToCart(productId, title, price, stock) {
  // Primero, revisamos si ESE manga específico ya lo habías añadido al carrito antes
  const existingItem = cart.find(item => item.productId === productId);

  if (existingItem) {
    // Si ya lo tenías, en vez de añadir una fila nueva al carrito, le sumamos 1 a la cantidad (quantity)
    if (existingItem.quantity < stock) {
      existingItem.quantity++;
    } else {
      // Si ya pediste 5 y solo hay 5 en stock, no te deja añadir más
      alert('No hay suficiente stock en la tienda para añadir otra unidad más de este manga.');
      return;
    }
  } else {
    // Si no estaba en el carrito, lo metemos como un producto totalmente nuevo con cantidad = 1
    cart.push({ productId, title, price, quantity: 1, stock });
  }

  // Guardamos el nuevo carrito actualizado en la memoria del navegador
  localStorage.setItem('cart', JSON.stringify(cart));
  
  // Actualizamos el contador del numerito arriba a la derecha
  updateNavbar();
  alert(`¡Genial! Añadiste "${title}" al carrito.`);
}

/**
 * Esto asegura que apenas se termine de cargar la página en el navegador,
 * se ejecute la carga del menú y la carga del catálogo automáticamente.
 */
document.addEventListener('DOMContentLoaded', () => {
  updateNavbar();
  loadProducts();
});

/**
 * Función para destruir la sesión (Deslogueo)
 * Se tiene que exportar a 'window' para que el HTML pueda hacer click en ella
 */
window.logout = function() {
  // Borra tu "Carnet VIP" y tu "Nombre" de la memoria
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  // Te expulsa a la página de inicio
  window.location.href = 'index.html';
};
