const ADMIN_PASSWORD = 'samsports2026';

document.addEventListener('DOMContentLoaded', () => {
    const loginScreen = document.getElementById('loginScreen');
    const adminApp = document.getElementById('adminApp');
    const inputClave = document.getElementById('inputClave');
    const btnEntrar = document.getElementById('btnEntrar');
    const loginError = document.getElementById('loginError');
    const btnSalir = document.getElementById('btnSalir');

    const form = document.getElementById('formFranela');
    const listaAdmin = document.getElementById('listaAdmin');
    const formTitulo = document.getElementById('formTitulo');
    const btnGuardar = document.getElementById('btnGuardar');
    const btnCancelar = document.getElementById('btnCancelar');

    let editandoId = null;
    let imagenActualUrl = '';
    let imagenesActuales = [];

    function verificarSesion() {
        const autenticado = sessionStorage.getItem('sam_admin_auth') === 'true';
        if (autenticado) {
            loginScreen.style.display = 'none';
            adminApp.style.display = 'block';
            cargarInventario();
        } else {
            loginScreen.style.display = 'flex';
            adminApp.style.display = 'none';
            if (inputClave) inputClave.value = '';
        }
    }

    function intentarLogin() {
        if (inputClave.value.trim() === ADMIN_PASSWORD) {
            sessionStorage.setItem('sam_admin_auth', 'true');
            loginError.style.display = 'none';
            inputClave.value = '';
            verificarSesion();
        } else {
            loginError.style.display = 'block';
            inputClave.value = '';
            inputClave.focus();
        }
    }

    btnEntrar.addEventListener('click', intentarLogin);
    inputClave.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            intentarLogin();
        }
    });

    btnSalir.addEventListener('click', () => {
        sessionStorage.removeItem('sam_admin_auth');
        verificarSesion();
    });

    async function cargarInventario() {
        listaAdmin.innerHTML = '<p class="texto-muted">Cargando inventario...</p>';

        if (typeof db === 'undefined') {
            listaAdmin.innerHTML = '<p class="texto-error">Error: no se encontró la conexión a Supabase (revisa assets/js/config.js).</p>';
            return;
        }

        const { data, error } = await db
            .from('franelas')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error(error);
            listaAdmin.innerHTML = `<p class="texto-error">Error de Supabase: ${error.message}</p>`;
            return;
        }

        if (!data || data.length === 0) {
            listaAdmin.innerHTML = '<p class="texto-muted">Aún no has subido ninguna franela.</p>';
            return;
        }

        listaAdmin.innerHTML = data.map(item => `
            <div class="item-admin">
                <img src="${item.imagen_url || 'assets/img/logo.png'}" alt="${item.nombre}">
                <div class="item-admin-info">
                    <h4>${item.nombre}</h4>
                    <p>${item.categoria} · Versión ${item.version} · $${Number(item.precio).toFixed(2)} · ${(item.imagenes && item.imagenes.length) ? item.imagenes.length + ' fotos' : '1 foto'}</p>
                </div>
                <div class="item-admin-acciones">
                    <button class="btn-icon" type="button" onclick='prepararEdicion(${JSON.stringify(item).replace(/'/g, "&#39;")})' title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-icon borrar" type="button" onclick="eliminarFranela('${item.id}')" title="Eliminar">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    async function subirImagen(archivo) {
        const ext = archivo.name.split('.').pop();
        const nombreArchivo = `franela_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;

        const { error: uploadError } = await db.storage
            .from(TIENDA_CONFIG.bucketImagenes)
            .upload(nombreArchivo, archivo);

        if (uploadError) throw uploadError;

        const { data } = db.storage
            .from(TIENDA_CONFIG.bucketImagenes)
            .getPublicUrl(nombreArchivo);

        return data.publicUrl;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        btnGuardar.disabled = true;
        btnGuardar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Subiendo y guardando...';

        try {
            const archivos = Array.from(document.getElementById('imagen').files);
            let urlsImagenes = [...imagenesActuales];

            if (archivos.length > 0) {
                urlsImagenes = [];
                for (const archivo of archivos) {
                    const url = await subirImagen(archivo);
                    urlsImagenes.push(url);
                }
            }

            const imagenPrincipal = urlsImagenes[0] || imagenActualUrl;

            const tallasArray = document.getElementById('tallas').value
                .split(',')
                .map(t => t.trim().toUpperCase())
                .filter(Boolean);

            const payload = {
                nombre: document.getElementById('nombre').value.trim(),
                categoria: document.getElementById('categoria').value,
                version: document.getElementById('version').value,
                precio: parseFloat(document.getElementById('precio').value),
                tallas: tallasArray,
                imagen_url: imagenPrincipal,
                imagenes: urlsImagenes,
                stock: document.getElementById('stock').checked
            };

            let error;
            if (editandoId) {
                ({ error } = await db.from('franelas').update(payload).eq('id', editandoId));
            } else {
                ({ error } = await db.from('franelas').insert([payload]));
            }

            if (error) throw error;

            resetearFormulario();
            cargarInventario();
        } catch (err) {
            console.error(err);
            alert('Error al guardar: ' + (err.message || 'Revisa la consola (F12).'));
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Guardar Franela';
        }
    });

    window.prepararEdicion = function(item) {
        editandoId = item.id;
        imagenActualUrl = item.imagen_url || '';
        imagenesActuales = item.imagenes || (item.imagen_url ? [item.imagen_url] : []);
        formTitulo.textContent = 'Editar Franela';
        document.getElementById('nombre').value = item.nombre;
        document.getElementById('categoria').value = item.categoria;
        document.getElementById('version').value = item.version;
        document.getElementById('precio').value = item.precio;
        document.getElementById('tallas').value = (item.tallas || []).join(', ');
        document.getElementById('stock').checked = item.stock;
        btnCancelar.style.display = 'inline-block';
    };

    function resetearFormulario() {
        form.reset();
        editandoId = null;
        imagenActualUrl = '';
        imagenesActuales = [];
        formTitulo.textContent = 'Subir Nueva Franela';
        btnCancelar.style.display = 'none';
    }

    window.eliminarFranela = async function(id) {
        if (!confirm('¿Seguro que deseas eliminar esta franela?')) return;
        const { error } = await db.from('franelas').delete().eq('id', id);
        if (error) {
            alert('Error al eliminar: ' + error.message);
            return;
        }
        cargarInventario();
    };

    btnCancelar.addEventListener('click', resetearFormulario);

    verificarSesion();
});