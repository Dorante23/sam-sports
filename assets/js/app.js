// ==========================================
// LÓGICA DEL CATÁLOGO, GALERÍA, CARRITO, LIGAS Y MENÚ MÓVIL - SAM SPORTS
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    const FALLBACK_URL = 'https://ctnpujtclfenuvapwzeb.supabase.co';
    const FALLBACK_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0bnB1anRjbGZlbnV2YXB3emViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2Nzg0ODAsImV4cCI6MjExNDI1NDQ4MH0.a361eCkY9XTBYwCEk04NG4t3bPx72aX3U9zY2L0OG4U';

    const db = window.db || (window.supabase && typeof window.supabase.createClient === 'function'
        ? window.supabase.createClient(window.SUPABASE_URL || FALLBACK_URL, window.SUPABASE_ANON_KEY || FALLBACK_KEY)
        : null);

    const CONFIG = Object.assign({
        nombre: 'SAM SPORTS',
        whatsapp: '51921602317',
        instagram: 'https://www.instagram.com/samsportsve?jplx=MXNzYzg4OGZsaXBkNQ==',
        bucketImagenes: 'camisas'
    }, window.TIENDA_CONFIG || {});

    // Forzar siempre el número de Perú
    CONFIG.whatsapp = '51921602317';

    function normalizarImagenes(raw, fallbackUrl) {
        if (Array.isArray(raw)) {
            const limpias = raw.filter(u => typeof u === 'string' && u.startsWith('http'));
            if (limpias.length > 0) return limpias;
        } else if (typeof raw === 'string' && raw.trim() !== '') {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const limpias = parsed.filter(u => typeof u === 'string' && u.startsWith('http'));
                    if (limpias.length > 0) return limpias;
                }
            } catch (_) {
                if (raw.startsWith('http')) return [raw];
            }
        }
        return (typeof fallbackUrl === 'string' && fallbackUrl.startsWith('http')) ? [fallbackUrl] : ['assets/img/logo.png'];
    }

    // ==========================================
    // MENÚ MÓVIL AUTOMÁTICO (para pantallas <= 820px)
    // ==========================================
    function inicializarMenuMovil() {
        const navActions = document.querySelector('.nav-actions');
        const navbar = document.querySelector('.navbar');
        if (!navActions || !navbar || document.getElementById('btnMenuMovil')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btnMenuMovil';
        btn.setAttribute('aria-label', 'Abrir menú');
        btn.innerHTML = '<i class="fa-solid fa-bars"></i>';
        btn.style.cssText = 'display:none; background:#0f172a; color:#f8fafc; border:1px solid rgba(255,255,255,0.12); width:40px; height:40px; border-radius:10px; align-items:center; justify-content:center; cursor:pointer; font-size:1.1rem;';
        navActions.appendChild(btn);

        const menu = document.createElement('div');
        menu.id = 'menuMovilDesplegable';
        menu.style.cssText = 'display:none; background:#0b1120; border-bottom:1px solid rgba(255,255,255,0.08); padding:12px 18px; flex-direction:column; gap:10px;';
        menu.innerHTML = `
            <a href="index.html" style="color:#e2e8f0; text-decoration:none; font-weight:600; padding:6px 0;">Inicio</a>
            <a href="catalogo.html" style="color:#e2e8f0; text-decoration:none; font-weight:600; padding:6px 0;">Catálogo</a>
            <a href="envios.html" style="color:#e2e8f0; text-decoration:none; font-weight:600; padding:6px 0;">Envíos Perú-Ven</a>
            <a href="contacto.html" style="color:#e2e8f0; text-decoration:none; font-weight:600; padding:6px 0;">Contacto</a>
        `;
        navbar.appendChild(menu);

        function actualizarVisibilidadBtn() {
            if (window.innerWidth <= 820) {
                btn.style.display = 'inline-flex';
            } else {
                btn.style.display = 'none';
                menu.style.display = 'none';
            }
        }

        btn.addEventListener('click', () => {
            const abierto = menu.style.display === 'flex';
            menu.style.display = abierto ? 'none' : 'flex';
            btn.innerHTML = abierto ? '<i class="fa-solid fa-bars"></i>' : '<i class="fa-solid fa-xmark"></i>';
        });

        window.addEventListener('resize', actualizarVisibilidadBtn);
        actualizarVisibilidadBtn();
    }
    inicializarMenuMovil();

    const gridProductos = document.getElementById('gridProductos');
    const inputBuscar = document.getElementById('inputBuscar');
    const botonesFiltro = document.querySelectorAll('#filtrosCategoria .filtro-btn');
    const contenedorFiltrosLiga = document.getElementById('filtrosLiga');
    const botonesLiga = document.querySelectorAll('#filtrosLiga .filtro-btn');

    // Carrito
    const btnAbrirCarrito = document.getElementById('btnAbrirCarrito');
    const btnCerrarCarrito = document.getElementById('btnCerrarCarrito');
    const carritoBackdrop = document.getElementById('carritoBackdrop');
    const carritoDrawer = document.getElementById('carritoDrawer');
    const carritoItems = document.getElementById('carritoItems');
    const carritoTotal = document.getElementById('carritoTotal');
    const contadorCarrito = document.getElementById('contadorCarrito');
    const btnEnviarWhatsApp = document.getElementById('btnEnviarWhatsApp');

    // Links footer
    const linkInstagram = document.getElementById('linkInstagram');
    const linkWhatsAppFooter = document.getElementById('linkWhatsAppFooter');
    if (linkInstagram && CONFIG.instagram) linkInstagram.href = CONFIG.instagram;
    if (linkWhatsAppFooter && CONFIG.whatsapp) {
        linkWhatsAppFooter.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('¡Hola SAM SPORTS! Quisiera información sobre sus franelas.')}`;
    }

    let todasLasFranelas = [];
    let categoriaActual = 'Todas';
    let ligaActual = 'Todas';
    let indiceFotoPorId = {};
    let carrito = JSON.parse(localStorage.getItem('sam_carrito') || '[]');

    function actualizarVisibilidadLigas() {
        if (!contenedorFiltrosLiga) return;
        const cat = categoriaActual.toLowerCase();
        const mostrarLigas = cat === 'todas' || cat === 'clubes';

        contenedorFiltrosLiga.style.display = mostrarLigas ? 'flex' : 'none';

        if (!mostrarLigas && ligaActual !== 'Todas') {
            ligaActual = 'Todas';
            botonesLiga.forEach(b => {
                b.classList.toggle('active', (b.dataset.liga || 'Todas') === 'Todas');
            });
        }
    }

    // ==========================================
    // CONTROL DEL CARRITO
    // ==========================================
    function aplicarEstilosBaseCarrito() {
        if (carritoBackdrop) {
            carritoBackdrop.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:9990; opacity:0; pointer-events:none; visibility:hidden; transition:none; backdrop-filter:blur(2px);';
        }
        if (carritoDrawer) {
            carritoDrawer.style.cssText = 'position:fixed; top:0; right:0; width:100%; max-width:380px; height:100vh; background:#0f172a; border-left:1px solid #1e293b; z-index:9995; display:flex; flex-direction:column; transform:translateX(100%); visibility:hidden; transition:none; box-shadow:-8px 0 30px rgba(0,0,0,0.5);';
        }
    }
    aplicarEstilosBaseCarrito();

    function abrirCarrito() {
        if (carritoBackdrop) {
            carritoBackdrop.style.visibility = 'visible';
            carritoBackdrop.style.transition = 'opacity 0.25s ease';
            carritoBackdrop.classList.add('open', 'active');
            requestAnimationFrame(() => {
                carritoBackdrop.style.opacity = '1';
                carritoBackdrop.style.pointerEvents = 'auto';
            });
        }
        if (carritoDrawer) {
            carritoDrawer.style.visibility = 'visible';
            carritoDrawer.style.transition = 'transform 0.28s ease';
            carritoDrawer.classList.add('open', 'active');
            requestAnimationFrame(() => {
                carritoDrawer.style.transform = 'translateX(0)';
            });
        }
    }

    function cerrarCarrito() {
        if (carritoBackdrop) {
            carritoBackdrop.style.transition = 'opacity 0.25s ease';
            carritoBackdrop.classList.remove('open', 'active');
            carritoBackdrop.style.opacity = '0';
            carritoBackdrop.style.pointerEvents = 'none';
            setTimeout(() => {
                if (!carritoBackdrop.classList.contains('open')) {
                    carritoBackdrop.style.visibility = 'hidden';
                }
            }, 260);
        }
        if (carritoDrawer) {
            carritoDrawer.style.transition = 'transform 0.28s ease';
            carritoDrawer.classList.remove('open', 'active');
            carritoDrawer.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (!carritoDrawer.classList.contains('open')) {
                    carritoDrawer.style.visibility = 'hidden';
                }
            }, 290);
        }
    }

    if (btnAbrirCarrito) btnAbrirCarrito.addEventListener('click', abrirCarrito);
    if (btnCerrarCarrito) btnCerrarCarrito.addEventListener('click', cerrarCarrito);
    if (carritoBackdrop) carritoBackdrop.addEventListener('click', cerrarCarrito);

    function guardarCarrito() {
        localStorage.setItem('sam_carrito', JSON.stringify(carrito));
        renderizarCarrito();
    }

    function renderizarCarrito() {
        const totalCantidad = carrito.reduce((acc, item) => acc + (item.cantidad || 1), 0);
        if (contadorCarrito) contadorCarrito.textContent = totalCantidad;

        if (!carritoItems || !carritoTotal) return;

        carritoItems.style.cssText = 'flex:1; overflow-y:auto; padding:16px; display:flex; flex-direction:column; gap:12px;';

        if (carrito.length === 0) {
            carritoItems.innerHTML = '<p class="carrito-vacio" style="color:#9ca3af; text-align:center; margin-top:40px;">Aún no has agregado franelas.</p>';
            carritoTotal.textContent = '$0.00';
            return;
        }

        let sumaTotal = 0;
        carritoItems.innerHTML = carrito.map((item, idx) => {
            const cantidad = item.cantidad || 1;
            const precio = Number(item.precio || 0);
            const subtotal = precio * cantidad;
            sumaTotal += subtotal;
            return `
                <div class="carrito-item" style="display:flex; gap:12px; align-items:center; background:#1e293b; padding:10px; border-radius:10px; border:1px solid #334155;">
                    <img src="${item.imagen}" alt="${item.nombre}" style="width:58px; height:68px; object-fit:cover; border-radius:6px; flex-shrink:0;">
                    <div class="carrito-item-info" style="flex:1; min-width:0;">
                        <h4 style="margin:0; font-size:0.95rem; color:#f9fafb; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.nombre}</h4>
                        <p style="margin:3px 0 6px; font-size:0.82rem; color:#38bdf8; font-weight:600;">${item.version} · $${precio.toFixed(2)}</p>
                        <div class="carrito-item-controles" style="display:flex; align-items:center; gap:8px;">
                            <button type="button" onclick="window.cambiarCantidad(${idx}, -1)" style="width:24px; height:24px; border:none; border-radius:6px; background:#0f172a; color:#fff; cursor:pointer; font-weight:700;">-</button>
                            <span style="color:#f9fafb; font-size:0.9rem; font-weight:600; min-width:18px; text-align:center;">${cantidad}</span>
                            <button type="button" onclick="window.cambiarCantidad(${idx}, 1)" style="width:24px; height:24px; border:none; border-radius:6px; background:#0f172a; color:#fff; cursor:pointer; font-weight:700;">+</button>
                        </div>
                    </div>
                    <button type="button" class="btn-eliminar-item" onclick="window.eliminarDelCarrito(${idx})" aria-label="Eliminar"
                        style="background:transparent; border:none; color:#ef4444; cursor:pointer; font-size:1rem; padding:6px;">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
        }).join('');

        carritoTotal.textContent = `$${sumaTotal.toFixed(2)}`;
    }

    window.agregarAlCarrito = function (id) {
        const prod = todasLasFranelas.find(f => String(f.id) === String(id));
        if (!prod) return;

        const fotos = normalizarImagenes(prod.imagenes, prod.imagen_url);

        const existente = carrito.find(item => String(item.id) === String(id));
        if (existente) {
            existente.cantidad += 1;
        } else {
            carrito.push({
                id: prod.id,
                nombre: prod.nombre,
                version: prod.version || 'Fan',
                precio: Number(prod.precio || 0),
                imagen: fotos[0],
                cantidad: 1
            });
        }

        guardarCarrito();
        abrirCarrito();
    };

    window.cambiarCantidad = function (idx, delta) {
        if (!carrito[idx]) return;
        carrito[idx].cantidad += delta;
        if (carrito[idx].cantidad <= 0) {
            carrito.splice(idx, 1);
        }
        guardarCarrito();
    };

    window.eliminarDelCarrito = function (idx) {
        carrito.splice(idx, 1);
        guardarCarrito();
    };

    if (btnEnviarWhatsApp) {
        btnEnviarWhatsApp.addEventListener('click', () => {
            if (carrito.length === 0) {
                alert('Tu carrito está vacío.');
                return;
            }
            let total = 0;
            const lineas = carrito.map(item => {
                const sub = item.precio * item.cantidad;
                total += sub;
                return `• ${item.cantidad}x ${item.nombre} (${item.version}) - $${sub.toFixed(2)}`;
            }).join('\n');

            const mensaje = `¡Hola SAM SPORTS! Quiero hacer este pedido:\n\n${lineas}\n\nTotal estimado: $${total.toFixed(2)}`;
            window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');

            setTimeout(() => {
                if (confirm('¿Deseas vaciar el carrito después de enviar tu pedido por WhatsApp?')) {
                    carrito = [];
                    guardarCarrito();
                    cerrarCarrito();
                }
            }, 600);
        });
    }

    // ==========================================
    // MODAL DE GALERÍA
    // ==========================================
    let modalFotos = [];
    let modalIdx = 0;

    function crearModalSiNoExiste() {
        if (document.getElementById('galeriaModal')) return;
        const modal = document.createElement('div');
        modal.id = 'galeriaModal';
        modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.88); z-index:9999; align-items:center; justify-content:center; padding:16px; backdrop-filter:blur(4px);';
        modal.innerHTML = `
            <div style="position:relative; max-width:460px; width:100%; max-height:92vh; background:#0f172a; border:1px solid #1e293b; border-radius:16px; padding:14px; display:flex; flex-direction:column; gap:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
                    <h3 id="modalTitulo" style="margin:0; font-size:1rem; color:#f9fafb; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; padding-right:10px;"></h3>
                    <button type="button" id="modalCerrar" aria-label="Cerrar galería" style="background:#1e293b; color:#fff; border:none; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:1rem; flex-shrink:0;">✕</button>
                </div>
                <div style="position:relative; width:100%; height:62vh; max-height:480px; background:#020617; border-radius:10px; overflow:hidden; display:flex; align-items:center; justify-content:center; flex-shrink:1;">
                    <img id="modalImg" src="" alt="Vista ampliada" style="max-width:100%; max-height:100%; width:auto; height:auto; object-fit:contain; display:block;">
                    <button type="button" id="modalPrev" aria-label="Foto anterior" style="position:absolute; left:10px; top:50%; transform:translateY(-50%); background:rgba(15,23,42,0.85); color:#fff; border:1px solid rgba(255,255,255,0.2); width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:1.2rem; display:flex; align-items:center; justify-content:center;">‹</button>
                    <button type="button" id="modalNext" aria-label="Foto siguiente" style="position:absolute; right:10px; top:50%; transform:translateY(-50%); background:rgba(15,23,42,0.85); color:#fff; border:1px solid rgba(255,255,255,0.2); width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:1.2rem; display:flex; align-items:center; justify-content:center;">›</button>
                    <span id="modalContador" style="position:absolute; bottom:10px; right:10px; background:rgba(0,0,0,0.75); color:#fff; font-size:0.75rem; padding:3px 9px; border-radius:999px;"></span>
                </div>
                <div id="modalMiniaturas" style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap; flex-shrink:0;"></div>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('modalCerrar').onclick = () => { modal.style.display = 'none'; };
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
        document.getElementById('modalPrev').onclick = () => {
            if (modalFotos.length <= 1) return;
            modalIdx = (modalIdx - 1 + modalFotos.length) % modalFotos.length;
            actualizarModal();
        };
        document.getElementById('modalNext').onclick = () => {
            if (modalFotos.length <= 1) return;
            modalIdx = (modalIdx + 1) % modalFotos.length;
            actualizarModal();
        };
        document.addEventListener('keydown', (e) => {
            if (modal.style.display !== 'flex') return;
            if (e.key === 'Escape') modal.style.display = 'none';
            if (e.key === 'ArrowLeft') document.getElementById('modalPrev').click();
            if (e.key === 'ArrowRight') document.getElementById('modalNext').click();
        });
    }

    function actualizarModal() {
        const modalImg = document.getElementById('modalImg');
        const modalContador = document.getElementById('modalContador');
        const modalPrev = document.getElementById('modalPrev');
        const modalNext = document.getElementById('modalNext');
        const modalMiniaturas = document.getElementById('modalMiniaturas');

        modalImg.src = modalFotos[modalIdx];
        modalContador.textContent = `${modalIdx + 1} / ${modalFotos.length}`;
        const mostrarFlechas = modalFotos.length > 1;
        modalPrev.style.display = mostrarFlechas ? 'flex' : 'none';
        modalNext.style.display = mostrarFlechas ? 'flex' : 'none';

        modalMiniaturas.innerHTML = mostrarFlechas ? modalFotos.map((url, i) => `
            <img src="${url}" alt="Miniatura ${i + 1}" onclick="window.irAFotoModal(${i})"
                style="width:48px; height:48px; object-fit:cover; border-radius:6px; cursor:pointer; border:2px solid ${i === modalIdx ? '#38bdf8' : 'transparent'}; opacity:${i === modalIdx ? '1' : '0.6'};">
        `).join('') : '';
    }

    window.irAFotoModal = function (i) {
        modalIdx = i;
        actualizarModal();
    };

    window.abrirGaleria = function (id) {
        const prod = todasLasFranelas.find(f => String(f.id) === String(id));
        if (!prod) return;
        crearModalSiNoExiste();
        modalFotos = normalizarImagenes(prod.imagenes, prod.imagen_url);
        modalIdx = indiceFotoPorId[id] || 0;
        document.getElementById('modalTitulo').textContent = `${prod.nombre} (${prod.version || 'Fan'})`;
        actualizarModal();
        document.getElementById('galeriaModal').style.display = 'flex';
    };

    window.cambiarFotoCard = function (id, delta, event) {
        if (event) event.stopPropagation();
        const prod = todasLasFranelas.find(f => String(f.id) === String(id));
        if (!prod) return;
        const fotos = normalizarImagenes(prod.imagenes, prod.imagen_url);
        if (fotos.length <= 1) return;

        const actual = indiceFotoPorId[id] || 0;
        const nuevo = (actual + delta + fotos.length) % fotos.length;
        indiceFotoPorId[id] = nuevo;

        const imgEl = document.getElementById(`img-prod-${id}`);
        const countEl = document.getElementById(`count-prod-${id}`);
        if (imgEl) imgEl.src = fotos[nuevo];
        if (countEl) countEl.textContent = `${nuevo + 1}/${fotos.length}`;
    };

    // ==========================================
    // CARGA Y RENDER DEL CATÁLOGO
    // ==========================================
    async function cargarCatalogo() {
        if (!gridProductos) return;

        if (!db) {
            gridProductos.innerHTML = '<div class="estado-carga" style="color:#ff5e5e;">Error: No se pudo conectar con Supabase.</div>';
            return;
        }

        try {
            const { data, error } = await db
                .from('franelas')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            todasLasFranelas = data || [];
            renderizarFranelas();
        } catch (err) {
            console.error('Error cargando catálogo:', err);
            gridProductos.innerHTML = `<div class="estado-carga" style="color:#ff5e5e;">Error al cargar franelas: ${err.message}</div>`;
        }
    }

    function renderizarFranelas() {
        if (!gridProductos) return;

        const texto = (inputBuscar ? inputBuscar.value : '').trim().toLowerCase();

        const filtradas = todasLasFranelas.filter(item => {
            const coincideCat = categoriaActual === 'Todas' || (item.categoria || '').toLowerCase() === categoriaActual.toLowerCase();
            const ligaItem = (item.liga || 'Otras ligas').toLowerCase();
            const coincideLiga = ligaActual === 'Todas' || ligaItem === ligaActual.toLowerCase();
            const coincideTxt = !texto ||
                (item.nombre || '').toLowerCase().includes(texto) ||
                (item.categoria || '').toLowerCase().includes(texto) ||
                (item.liga || '').toLowerCase().includes(texto) ||
                (item.version || '').toLowerCase().includes(texto);
            return coincideCat && coincideLiga && coincideTxt;
        });

        if (filtradas.length === 0) {
            gridProductos.innerHTML = '<div class="estado-carga">No se encontraron franelas con esos filtros.</div>';
            return;
        }

        gridProductos.innerHTML = filtradas.map(item => {
            const fotos = normalizarImagenes(item.imagenes, item.imagen_url);
            const idx = indiceFotoPorId[item.id] || 0;
            const fotoPrincipal = fotos[idx] || fotos[0];
            const tieneVarias = fotos.length > 1;
            const tallas = Array.isArray(item.tallas) ? item.tallas : [];
            const precio = Number(item.precio || 0).toFixed(2);
            const enStock = item.stock !== false;

            return `
                <article class="producto-card" style="background:#111827; border:1px solid #1f2937; border-radius:14px; overflow:hidden; display:flex; flex-direction:column;">
                    <div class="producto-img" onclick="window.abrirGaleria('${item.id}')" style="width:100%; aspect-ratio:4/5; overflow:hidden; background:#0b1120; position:relative; cursor:pointer;">
                        <img id="img-prod-${item.id}" src="${fotoPrincipal}" alt="${item.nombre}" loading="lazy" style="width:100%; height:100%; object-fit:cover; object-position:center; display:block;">
                        <span class="producto-badge" style="position:absolute; top:10px; left:10px; background:#0284c7; color:#fff; font-size:0.75rem; font-weight:700; padding:4px 10px; border-radius:999px;">${item.version || 'Fan'}</span>
                        <span style="position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,0.68); color:#e2e8f0; font-size:0.7rem; font-weight:500; padding:3px 8px; border-radius:999px; display:inline-flex; align-items:center; gap:4px; pointer-events:none;">
                            <i class="fa-solid fa-magnifying-glass-plus"></i> Toca para ampliar
                        </span>
                        ${tieneVarias ? `
                            <button type="button" onclick="window.cambiarFotoCard('${item.id}', -1, event)" aria-label="Foto anterior"
                                style="position:absolute; left:8px; top:50%; transform:translateY(-50%); background:rgba(15,23,42,0.75); color:#fff; border:none; width:30px; height:30px; border-radius:50%; cursor:pointer; font-size:1.1rem; display:flex; align-items:center; justify-content:center;">‹</button>
                            <button type="button" onclick="window.cambiarFotoCard('${item.id}', 1, event)" aria-label="Foto siguiente"
                                style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:rgba(15,23,42,0.75); color:#fff; border:none; width:30px; height:30px; border-radius:50%; cursor:pointer; font-size:1.1rem; display:flex; align-items:center; justify-content:center;">›</button>
                            <span id="count-prod-${item.id}" style="position:absolute; bottom:8px; right:8px; background:rgba(0,0,0,0.7); color:#fff; font-size:0.72rem; font-weight:600; padding:2px 8px; border-radius:999px;">${idx + 1}/${fotos.length}</span>
                        ` : ''}
                        ${!enStock ? '<span class="badge-agotado">Agotada</span>' : ''}
                    </div>
                    <div class="producto-info" style="padding:16px; display:flex; flex-direction:column; gap:6px;">
                        <span class="producto-cat" style="font-size:0.75rem; text-transform:uppercase; color:#38bdf8; font-weight:600;">${item.categoria || ''}${item.liga ? ` · ${item.liga}` : ''}</span>
                        <h3 style="font-size:1.05rem; color:#f9fafb; margin:0;">${item.nombre}</h3>
                        <p class="producto-precio" style="font-size:1.15rem; font-weight:700; color:#fff; margin:2px 0;">$${precio} USD</p>
                        ${tallas.length > 0 ? `<p class="producto-tallas" style="font-size:0.85rem; color:#9ca3af; margin-bottom:8px;">Tallas: ${tallas.join(' · ')}</p>` : ''}
                        <button type="button" class="btn-agregar" style="width:100%; background:#0284c7; color:#fff; border:none; padding:10px 14px; border-radius:8px; font-weight:600; cursor:pointer;" ${!enStock ? 'disabled' : ''} onclick="window.agregarAlCarrito('${item.id}')">
                            <i class="fa-solid fa-bag-shopping"></i> ${enStock ? 'Agregar al carrito' : 'Agotada'}
                        </button>
                    </div>
                </article>
            `;
        }).join('');
    }

    botonesFiltro.forEach(btn => {
        btn.addEventListener('click', () => {
            botonesFiltro.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            categoriaActual = btn.dataset.categoria || btn.textContent.trim();
            actualizarVisibilidadLigas();
            renderizarFranelas();
        });
    });

   botonesLiga.forEach(btn => {
        btn.addEventListener('click', () => {
            botonesLiga.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            ligaActual = btn.dataset.liga || 'Todas';
            renderizarFranelas();
        });
    });

    if (inputBuscar) {
        inputBuscar.addEventListener('input', renderizarFranelas);
    }

    actualizarVisibilidadLigas();
    renderizarCarrito();
    cargarCatalogo();
});