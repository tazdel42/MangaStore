/**
 * public/js/admin.js
 * Archivo exclusivo para la vista del Administrador.
 * Si un intruso intenta entrar aquí, lo expulsamos.
 * Sirve para Crear, Leer, Actualizar y Borrar mangas (El famoso CRUD).
 */

// 1. OBTENER IDENTIFICACIÓN
// Buscamos en el bolsillo virtual del navegador si traemos la identificación y el Token VIP
const userStr = localStorage.getItem('user');
const token = localStorage.getItem('token');
const user = userStr ? JSON.parse(userStr) : null;

// 2. COMPROBACIÓN DE INTRUSOS
// Si no hay usuario, o el usuario NO es admin, o mágicamente no hay token:
if (!user || user.role !== 'admin' || !token) {
  // Mostramos el mensaje rojo gigante de "Acceso Denegado"
  document.getElementById('access-denied').style.display = 'block';
} else {
  // Si todo está en orden, mostramos el panel de control real
  document.getElementById('admin-content').style.display = 'block';
  // Y ordenamos que se descargue la lista completa de mangas
  loadAdminProducts();
}

/**
 * Función para pedirle al servidor TODOS los mangas
 * y dibujarlos en una tablita oscura para que el Admin los vea y edite.
 */
async function loadAdminProducts() {
  const tbody = document.getElementById('admin-products-list');
  try {
    const res = await fetch(`${API_URL}/products`);
    const products = await res.json();
    
    // Limpiamos la tabla
    tbody.innerHTML = '';
    
    // Recorremos manga por manga
    products.forEach(p => {
      // Si no tiene foto, ponemos un cuadrito feo por defecto
      const imgPath = p.imageUrl ? p.imageUrl : 'https://via.placeholder.com/50';
      
      // Creamos la fila de la tabla
      const tr = document.createElement('tr');
      // En la última celda metemos dos botones poderosos: Editar y Eliminar.
      // Date cuenta cómo el botón de Editar se lleva TODOS los datos del manga para inyectarlos luego en el formulario
      tr.innerHTML = `
        <td><img src="${imgPath}" alt="${p.title}" style="width: 50px; height: 75px; object-fit: cover;"></td>
        <td>${p.title}</td>
        <td>$${p.price}</td>
        <td>${p.stock}</td>
        <td>
          <button class="btn btn-sm btn-info" onclick="editProduct('${p._id}', '${p.title}', '${p.author}', '${p.description.replace(/'/g, "\\'")}', ${p.price}, ${p.stock})">Editar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p._id}')">Eliminar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (error) {
    console.error('Error cargando la lista de inventario en admin:', error);
  }
}

/**
 * ========================================================
 * EL FORMULARIO PARA CREAR O EDITAR UN MANGA
 * ========================================================
 */
const form = document.getElementById('product-form');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // Evitamos que la página entera haga "Refresh" (se recargue)
    
    // Si este campo escondido tiene un ID adentro, significa que estamos EDITANDO un manga.
    // Si está vacío, significa que estamos CREANDO uno nuevecito.
    const id = document.getElementById('product-id').value;
    
    /**
     * IMPORTANTE: FormData()
     * Como estamos enviando una FOTO, no podemos enviar un simple JSON.
     * FormData construye un paquete especial de datos que incluye archivos pesados.
     */
    const formData = new FormData();
    formData.append('title', document.getElementById('title').value);
    formData.append('author', document.getElementById('author').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('price', document.getElementById('price').value);
    formData.append('stock', document.getElementById('stock').value);
    
    // Sacamos el archivo de foto del input tipo file
    const imageFile = document.getElementById('image').files[0];
    if (imageFile) {
      formData.append('image', imageFile); // Lo anexamos al paquete
    }

    try {
      // Configuraciones iniciales como si fuéramos a CREAR
      let url = `${API_URL}/products`;
      let method = 'POST'; 
      
      // ¡Ah! Pero si el ID no estaba vacío, cambiamos los planes a EDITAR
      if (id) {
        url = `${API_URL}/products/${id}`; // La ruta de editar lleva el ID al final
        method = 'PUT'; // PUT es el verbo que usamos para actualizar
      }

      // Hacemos el envío de todo el paquete al servidor
      const res = await fetch(url, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}` // Carnet VIP indispensable
          // NOTA: Con FormData, NUNCA debes poner 'Content-Type': 'application/json',
          // el navegador lo hace por ti automáticamente calculando el tamaño de la foto.
        },
        body: formData 
      });

      const data = await res.json();
      
      if (res.ok) {
        alert(data.message); // "Producto creado/editado exitosamente"
        
        // Limpiamos todo el formulario para dejarlo como nuevo
        form.reset();
        document.getElementById('product-id').value = '';
        document.getElementById('form-title').innerText = 'Añadir Nuevo Manga';
        document.getElementById('submit-btn').innerText = 'Guardar Manga';
        document.getElementById('cancel-btn').style.display = 'none';
        
        // Recargamos la tablita para que se vea el cambio reflejado de inmediato
        loadAdminProducts(); 
      } else {
        alert(data.message || 'Error al guardar en el servidor');
      }
    } catch (error) {
      console.error('Error terrible:', error);
      alert('Se nos fue el internet conectando con el servidor.');
    }
  });
}

/**
 * Función que se activa cuando le das click al botón azul "Editar" en la tablita.
 * Toma todos los datos de esa fila y los "escupe" adentro del formulario para que los cambies.
 */
window.editProduct = function(id, title, author, description, price, stock) {
  document.getElementById('product-id').value = id; // Oculto
  document.getElementById('title').value = title;
  document.getElementById('author').value = author;
  document.getElementById('description').value = description;
  document.getElementById('price').value = price;
  document.getElementById('stock').value = stock;
  
  // Le cambiamos los títulos visuales para que sepas que estás editando y no creando
  document.getElementById('form-title').innerText = 'Editar Manga (Peligro)';
  document.getElementById('submit-btn').innerText = 'Actualizar Cambios';
  document.getElementById('cancel-btn').style.display = 'block'; // Mostramos el botón de arrepentirse
  
  // Te hace un viaje rápido hasta arriba de la página para que veas el formulario
  window.scrollTo(0, 0);
};

/**
 * Botón gris "Cancelar Edición" (Por si te arrepientes de editar)
 */
const cancelBtn = document.getElementById('cancel-btn');
if (cancelBtn) {
  cancelBtn.addEventListener('click', () => {
    form.reset(); // Vacia cajas
    document.getElementById('product-id').value = ''; // Borra ID escondido
    document.getElementById('form-title').innerText = 'Añadir Nuevo Manga'; // Regresa título
    document.getElementById('submit-btn').innerText = 'Guardar Manga';
    cancelBtn.style.display = 'none'; // Se esconde a sí mismo
  });
}

/**
 * Función definitiva de Borrado (Botón rojo de la tabla)
 */
window.deleteProduct = async function(id) {
  // Una pequeña ventanita de pánico por si le diste click por error
  if (confirm('¿Segurísimo que quieres borrar este manga para siempre?')) {
    try {
      const res = await fetch(`${API_URL}/products/${id}`, {
        method: 'DELETE', // Verbo DELETE
        headers: {
          'Authorization': `Bearer ${token}` // Exigen Carnet VIP para borrar
        }
      });
      
      if (res.ok) {
        alert('Manga destruido exitosamente');
        loadAdminProducts(); // Recarga la tabla
      } else {
        alert('Hubo un problema y no se quiso borrar.');
      }
    } catch (error) {
      console.error('Error al intentar ejecutar el borrado:', error);
    }
  }
};
