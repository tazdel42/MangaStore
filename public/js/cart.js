/**
 * public/js/cart.js
 * Aquí vive toda la magia del carrito de compras.
 * Calcula precios, dibuja la tablita con tus compras y se encarga
 * de mandar la orden final al backend para que te cobren.
 */

/**
 * Función encargada de dibujar la tabla del carrito en la pantalla
 */
function renderCart() {
  const tbody = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  
  // Si no estamos en la página del carrito (cart.html), no hace nada.
  if (!tbody || !totalEl) return;

  // Limpiamos la tabla primero para no duplicar datos
  tbody.innerHTML = '';
  let total = 0;

  // Si el arreglo 'cart' está vacío, dibujamos un mensaje de que no hay nada
  if (cart.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center">El carrito está súper vacío :(</td></tr>';
    totalEl.innerText = '$0';
    return;
  }

  // Si sí hay cosas, recorremos cada producto en el carrito (foreach)
  cart.forEach((item, index) => {
    // Calculamos el subtotal de ESE manga (Precio base x Cantidad de tomos que llevas)
    const subtotal = item.price * item.quantity;
    
    // Sumamos ese subtotal a la cuenta total gigante
    total += subtotal;

    // Creamos la fila (<tr>) de la tabla para este manga
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.title}</td>
      <td>$${item.price}</td>
      <td>
        <!-- Input de cantidad. Cuando cambia el numerito, dispara updateQuantity() -->
        <input type="number" class="form-control bg-dark text-light border-secondary" style="width: 80px;" value="${item.quantity}" min="1" max="${item.stock}" onchange="updateQuantity(${index}, this.value)">
      </td>
      <td>$${subtotal}</td>
      <td>
        <!-- Botón rojo para eliminar esta fila. Dispara removeFromCart() -->
        <button class="btn btn-sm btn-danger" onclick="removeFromCart(${index})">Eliminar</button>
      </td>
    `;
    
    // Inyectamos la fila armada en la tabla
    tbody.appendChild(tr);
  });

  // Mostramos en negritas cuánto dinero nos debe
  totalEl.innerText = `$${total}`;
}

/**
 * Se activa si escribes un número distinto en el input de cantidad dentro del carrito
 */
window.updateQuantity = function(index, newQuantity) {
  const q = parseInt(newQuantity); // Convertimos el texto a número
  
  // Verificamos que no intente pedir 0 o pedir más del stock máximo que hay en bodega
  if (q > 0 && q <= cart[index].stock) {
    cart[index].quantity = q; // Actualizamos
    localStorage.setItem('cart', JSON.stringify(cart)); // Guardamos en memoria
    renderCart(); // Redibujamos la tabla para que el subtotal se arregle
    updateNavbar(); // Actualizamos el numerito de arriba en la barra
  } else {
    alert(`Esa cantidad no es válida. Tiene que ser entre 1 y el stock máximo (${cart[index].stock})`);
    renderCart(); // Redibujamos para quitar el número malo que intentó escribir
  }
};

/**
 * Función para borrar un manga de la lista (Botón rojo)
 */
window.removeFromCart = function(index) {
  // splice() corta un elemento del arreglo usando su posición (índice)
  cart.splice(index, 1);
  localStorage.setItem('cart', JSON.stringify(cart));
  renderCart();
  updateNavbar();
};

/**
 * ========================================================
 * EL BOTÓN DE PAGAR (Checkout)
 * ========================================================
 */
const checkoutBtn = document.getElementById('checkout-btn');
if (checkoutBtn) {
  checkoutBtn.addEventListener('click', async () => {
    // Primero, buscamos en el bolsillo a ver si el cliente trae su Carnet VIP (Token)
    const token = localStorage.getItem('token');
    
    // Si no trae, lo corremos hacia la página de Iniciar Sesión
    if (!token) {
      alert('¡Alto ahí! Tienes que iniciar sesión para poder pagar.');
      window.location.href = 'login.html';
      return;
    }

    // Un último chequeo por si presionó pagar con el carrito vacío
    if (cart.length === 0) {
      alert('Tu carrito está vacío. ¡Ve a comprar mangas!');
      return;
    }

    // Como el servidor no necesita saber el título del manga (él lo puede buscar),
    // le armamos una lista simplificada solo con la ID y cuántos se lleva de cada uno.
    const items = cart.map(item => ({
      productId: item.productId,
      quantity: item.quantity
    }));

    try {
      // Hacemos el pedido al mesero (Backend) en la ruta /api/orders
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // <--- IMPORTANTÍSIMO: ¡Le damos el token para probar quiénes somos!
        },
        // Le enviamos la lista simplificada
        body: JSON.stringify({ items })
      });

      const data = await response.json();

      // Si el servidor dijo "Ok", significa que ya nos cobró y nos entregó el manga
      if (response.ok) {
        alert('¡Bingo! La compra se hizo a la perfección.');
        
        // Vaciamos el carrito (ya nos lo llevamos)
        cart = [];
        localStorage.removeItem('cart');
        
        // Refrescamos pantalla
        renderCart();
        updateNavbar();
      } else {
        // Si el servidor dijo "Error", pudo ser porque alguien más compró el último tomo justo antes que tú
        alert(data.message || 'Ups, error al procesar el pago.');
      }

    } catch (error) {
      console.error('Error catastrófico:', error);
      alert('Hubo un error de conexión con el servidor central.');
    }
  });
}

// Apenas se carga la página, dibuja la tabla
document.addEventListener('DOMContentLoaded', () => {
  renderCart();
});
