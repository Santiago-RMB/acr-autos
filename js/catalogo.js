import { db } from "./firebase-config.js";
import { collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const WHATSAPP_PRINCIPAL = "593939190613";

const grid = document.getElementById("gridVehiculos");
const gridVendidos = document.getElementById("gridVendidos");
const seccionVendidos = document.getElementById("seccionVendidos");
const tituloInventario = document.getElementById("tituloInventario");
const buscador = document.getElementById("buscador");
const filtroEstado = document.getElementById("filtroEstado");
const filtroTransmision = document.getElementById("filtroTransmision");
const filtroPrecio = document.getElementById("filtroPrecio");
const ordenarPor = document.getElementById("ordenarPor");
const contador = document.getElementById("contadorVehiculos");
const contadorVendidos = document.getElementById("contadorVendidos");

// Comparador
const barraComparador = document.getElementById("barraComparador");
const compResumen = document.getElementById("compResumen");
const btnAbrirComparador = document.getElementById("btnAbrirComparador");
const btnLimpiarComparador = document.getElementById("btnLimpiarComparador");
const modalComparador = document.getElementById("modalComparador");
const cerrarComparador = document.getElementById("cerrarComparador");
const contenidoComparador = document.getElementById("contenidoComparador");
const toastAviso = document.getElementById("toastAviso");

let vehiculosCargados = [];
let idsComparar = [];
let toastTimer = null;

function mostrarToast(texto) {
  toastAviso.textContent = texto;
  toastAviso.classList.remove("oculto");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastAviso.classList.add("oculto"), 2600);
}

function mostrarSkeletons() {
  grid.innerHTML = `<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>`;
}

function actualizarBarraComparador() {
  if (idsComparar.length === 0) {
    barraComparador.classList.add("oculto");
    return;
  }

  barraComparador.classList.remove("oculto");
  const seleccionados = idsComparar
    .map((id) => vehiculosCargados.find((v) => v.id === id))
    .filter(Boolean);

  compResumen.innerHTML = seleccionados
    .map((a) => `<span class="comp-chip">${a.marca} ${a.modelo} ${a.anio}</span>`)
    .join('<span style="color:var(--texto-suave);">vs</span>');

  btnAbrirComparador.disabled = seleccionados.length < 2;
  btnAbrirComparador.textContent = seleccionados.length === 2
    ? "Comparar ahora"
    : "Elige 1 auto más (1/2)";
}

function toggleComparar(id) {
  const existe = idsComparar.includes(id);
  if (existe) {
    idsComparar = idsComparar.filter((item) => item !== id);
  } else {
    if (idsComparar.length >= 2) {
      mostrarToast("Solo puedes comparar 2 vehículos a la vez.");
      return;
    }
    idsComparar.push(id);
  }

  document.querySelectorAll(".btn-comparar-card").forEach((btn) => {
    const activo = idsComparar.includes(btn.dataset.id);
    btn.classList.toggle("activo", activo);
    btn.textContent = activo ? "✓ Elegido" : "Comparar";
  });

  actualizarBarraComparador();
}

function abrirModalComparador() {
  const [a, b] = idsComparar.map((id) => vehiculosCargados.find((v) => v.id === id));
  if (!a || !b) return;

  const formatoCheck = (auto) => {
    const items = [
      auto.checklist?.matriculaAlDia ? "Matrícula al día" : "",
      auto.checklist?.ceroMultas ? "Cero multas" : "",
      auto.checklist?.traspasoDirecto ? "Traspaso directo" : "",
      auto.checklist?.todaPrueba ? "A toda prueba" : ""
    ].filter(Boolean);
    return items.length ? items.join(" • ") : "—";
  };

  contenidoComparador.innerHTML = `
    <table class="tabla-comparador">
      <tbody>
        <tr>
          <th>Vehículo</th>
          <td>
            <img src="${a.fotos?.[0] || ""}" class="comp-foto" alt="${a.marca} ${a.modelo}">
            <div>${a.marca} ${a.modelo} ${a.anio}</div>
          </td>
          <td>
            <img src="${b.fotos?.[0] || ""}" class="comp-foto" alt="${b.marca} ${b.modelo}">
            <div>${b.marca} ${b.modelo} ${b.anio}</div>
          </td>
        </tr>
        <tr>
          <th>Precio</th>
          <td style="font-size:1.15rem; color:#fff;">$${Number(a.precio).toLocaleString("en-US")}</td>
          <td style="font-size:1.15rem; color:#fff;">$${Number(b.precio).toLocaleString("en-US")}</td>
        </tr>
        <tr>
          <th>Entrada mín. (65%)</th>
          <td>$${Math.round(Number(a.precio) * 0.65).toLocaleString("en-US")}</td>
          <td>$${Math.round(Number(b.precio) * 0.65).toLocaleString("en-US")}</td>
        </tr>
        <tr>
          <th>Estado</th>
          <td>${a.estado}</td>
          <td>${b.estado}</td>
        </tr>
        <tr>
          <th>Kilometraje</th>
          <td>${Number(a.kilometraje).toLocaleString("en-US")} km</td>
          <td>${Number(b.kilometraje).toLocaleString("en-US")} km</td>
        </tr>
        <tr>
          <th>Motor</th>
          <td>${a.motor || "—"}</td>
          <td>${b.motor || "—"}</td>
        </tr>
        <tr>
          <th>Transmisión</th>
          <td>${a.transmision || "—"}</td>
          <td>${b.transmision || "—"}</td>
        </tr>
        <tr>
          <th>Combustible</th>
          <td>${a.combustible || "—"}</td>
          <td>${b.combustible || "—"}</td>
        </tr>
        <tr>
          <th>Ubicación</th>
          <td>${a.ubicacion || "—"}</td>
          <td>${b.ubicacion || "—"}</td>
        </tr>
        <tr>
          <th>Respaldo</th>
          <td style="font-weight:400; font-size:0.82rem; color:#cbd5e1;">${formatoCheck(a)}</td>
          <td style="font-weight:400; font-size:0.82rem; color:#cbd5e1;">${formatoCheck(b)}</td>
        </tr>
        <tr>
          <th>Acción</th>
          <td><a href="vehiculo.html?id=${a.id}" class="btn-ver">Ver ficha</a></td>
          <td><a href="vehiculo.html?id=${b.id}" class="btn-ver">Ver ficha</a></td>
        </tr>
      </tbody>
    </table>
  `;

  modalComparador.classList.remove("oculto");
  document.body.style.overflow = "hidden";
}

function crearTarjeta(auto, index, esVendido = false) {
  const fotos = Array.isArray(auto.fotos) && auto.fotos.length ? auto.fotos : [""];
  const claseEstado = `badge-${(auto.estado || "Disponible").toLowerCase()}`;
  const etiquetaHTML = auto.etiqueta && !esVendido
    ? `<span class="badge-tag">${auto.etiqueta}</span>`
    : "";
  const elegido = idsComparar.includes(auto.id);

  const tarjeta = document.createElement("article");
  tarjeta.className = `tarjeta ${esVendido ? "tarjeta-vendida" : ""}`;
  tarjeta.style.animationDelay = `${Math.min(index * 65, 390)}ms`;

  tarjeta.innerHTML = `
    <a href="vehiculo.html?id=${auto.id}" class="tarjeta-img-contenedor">
      <span class="badge ${claseEstado}">${auto.estado || "Disponible"}</span>
      ${etiquetaHTML}
      <img src="${fotos[0]}" alt="${auto.marca} ${auto.modelo}" loading="lazy">
      <span class="badge-fotos">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
        ${fotos.length}
      </span>
    </a>
    <div class="tarjeta-info">
      <div class="tarjeta-cabecera">
        <h3 class="tarjeta-titulo">${auto.marca} ${auto.modelo}</h3>
        <span class="tarjeta-anio">${auto.anio}</span>
      </div>
      <div class="tarjeta-precio">$${Number(auto.precio || 0).toLocaleString("en-US")}</div>
      <div class="tarjeta-specs">
        <span class="spec-chip">${Number(auto.kilometraje || 0).toLocaleString("en-US")} km</span>
        <span class="spec-chip">${auto.transmision || "—"}</span>
        <span class="spec-chip">${auto.ubicacion || "Guaranda"}</span>
      </div>
      <div class="tarjeta-acciones">
        <a href="vehiculo.html?id=${auto.id}" class="btn-ver">
          ${esVendido ? "Ver galería" : "Ver detalles"}
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </a>
        <button type="button" class="btn-comparar-card ${elegido ? "activo" : ""}" data-id="${auto.id}">
          ${elegido ? "✓ Elegido" : "Comparar"}
        </button>
      </div>
    </div>
  `;

  tarjeta.querySelector(".btn-comparar-card").addEventListener("click", () => toggleComparar(auto.id));
  return tarjeta;
}

function ordenarLista(lista, orden) {
  const copia = [...lista];
  if (orden === "precio-asc") copia.sort((a, b) => Number(a.precio) - Number(b.precio));
  else if (orden === "precio-desc") copia.sort((a, b) => Number(b.precio) - Number(a.precio));
  return copia;
}

function aplicarFiltros() {
  const texto = buscador.value.toLowerCase().trim();
  const estado = filtroEstado.value;
  const transmision = filtroTransmision.value;
  const precioMax = Number(filtroPrecio.value);
  const orden = ordenarPor.value;

  const coincideBasicos = (auto) => {
    const coincideTexto = `${auto.marca} ${auto.modelo} ${auto.anio} ${auto.ubicacion} ${auto.etiqueta || ""}`.toLowerCase().includes(texto);
    const coincideTransmision = !transmision || auto.transmision === transmision;
    const coincidePrecio = !precioMax || Number(auto.precio) <= precioMax;
    return coincideTexto && coincideTransmision && coincidePrecio;
  };

  grid.innerHTML = "";
  gridVendidos.innerHTML = "";

  if (estado === "Vendido") {
    tituloInventario.textContent = "Vehículos vendidos";
    const vendidos = ordenarLista(
      vehiculosCargados.filter((a) => a.estado === "Vendido" && coincideBasicos(a)),
      orden
    );
    contador.textContent = `${vendidos.length} ${vendidos.length === 1 ? "vehículo" : "vehículos"}`;
    seccionVendidos.classList.add("oculto");

    if (!vendidos.length) {
      grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:2.5rem; color:var(--texto-suave); background:var(--bg-card); border:1px solid var(--borde); border-radius:var(--radio);">No hay vehículos vendidos con esos filtros.</div>`;
      return;
    }

    vendidos.forEach((auto, idx) => grid.appendChild(crearTarjeta(auto, idx, true)));
    return;
  }

  tituloInventario.textContent = estado === "Reservado" ? "Vehículos reservados" : "Disponibles ahora";

  const activos = ordenarLista(
    vehiculosCargados.filter((auto) => {
      if (auto.estado === "Vendido") return false;
      const coincideEstado = !estado || auto.estado === estado;
      return coincideEstado && coincideBasicos(auto);
    }),
    orden
  );

  contador.textContent = `${activos.length} ${activos.length === 1 ? "vehículo" : "vehículos"}`;

  if (!activos.length) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align:center; padding: 2.75rem 1.25rem; color: var(--texto-suave); background: var(--bg-card); border: 1px solid var(--borde); border-radius: var(--radio);">
        <p style="font-size:1.02rem; color:var(--texto); font-weight:600; margin-bottom:0.4rem;">Estamos preparando nuevos ingresos</p>
        <p style="font-size:0.9rem; margin-bottom:1.1rem;">Escríbenos por WhatsApp si buscas algún modelo específico o revisa nuestras entregas recientes abajo.</p>
        <a href="https://wa.me/${WHATSAPP_PRINCIPAL}?text=Hola%20ACR%20AUTOS,%20quisiera%20saber%20qu%C3%A9%20veh%C3%ADculos%20pr%C3%B3ximos%20tienen%20disponibles." target="_blank" class="btn-mini btn-mini-wa" style="padding:0.65rem 1.2rem;">Consultar próximos ingresos</a>
      </div>
    `;
  } else {
    activos.forEach((auto, idx) => grid.appendChild(crearTarjeta(auto, idx, false)));
  }

  const vendidos = vehiculosCargados.filter((a) => a.estado === "Vendido" && coincideBasicos(a));
  if (vendidos.length > 0) {
    seccionVendidos.classList.remove("oculto");
    contadorVendidos.textContent = `${vendidos.length} ${vendidos.length === 1 ? "vendido" : "vendidos"}`;
    vendidos.forEach((auto, idx) => gridVendidos.appendChild(crearTarjeta(auto, idx, true)));
  } else {
    seccionVendidos.classList.add("oculto");
  }
}

async function iniciarCatalogo() {
  mostrarSkeletons();
  try {
    const q = query(collection(db, "vehiculos"), orderBy("fechaCreacion", "desc"));
    const snap = await getDocs(q);
    vehiculosCargados = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    aplicarFiltros();
  } catch (err) {
    console.error(err);
    contador.textContent = "Error";
    grid.innerHTML = "<p style='color:var(--texto-suave);'>Error al cargar el catálogo.</p>";
  }
}

// Eventos Comparador
btnAbrirComparador.addEventListener("click", abrirModalComparador);

btnLimpiarComparador.addEventListener("click", () => {
  idsComparar = [];
  document.querySelectorAll(".btn-comparar-card").forEach((btn) => {
    btn.classList.remove("activo");
    btn.textContent = "Comparar";
  });
  actualizarBarraComparador();
});

cerrarComparador.addEventListener("click", () => {
  modalComparador.classList.add("oculto");
  document.body.style.overflow = "";
});

modalComparador.addEventListener("click", (e) => {
  if (e.target === modalComparador) {
    modalComparador.classList.add("oculto");
    document.body.style.overflow = "";
  }
});

// Formulario: Vende o consigna tu vehículo
document.getElementById("formConsigna").addEventListener("submit", (e) => {
  e.preventDefault();
  const modelo = document.getElementById("consignaModelo").value.trim();
  const anio = document.getElementById("consignaAnio").value.trim();
  const precio = Number(document.getElementById("consignaPrecio").value).toLocaleString("en-US");
  const ciudad = document.getElementById("consignaCiudad").value.trim();

  const msg = `Hola ACR AUTOS, deseo vender/consignar mi vehículo:\n• Modelo: ${modelo}\n• Año: ${anio}\n• Precio esperado: $${precio}\n• Ciudad: ${ciudad}\n¿Podemos coordinar para enviarles fotos?`;
  window.open(`https://wa.me/${WHATSAPP_PRINCIPAL}?text=${encodeURIComponent(msg)}`, "_blank");
});

// Formulario: Pedido bajo encargo
document.getElementById("formEncargo").addEventListener("submit", (e) => {
  e.preventDefault();
  const modelo = document.getElementById("encargoModelo").value.trim();
  const anio = document.getElementById("encargoAnio").value.trim();
  const presupuesto = Number(document.getElementById("encargoPresupuesto").value).toLocaleString("en-US");
  const transmision = document.getElementById("encargoTransmision").value;

  const msg = `Hola ACR AUTOS, estoy buscando un vehículo bajo encargo:\n• Modelo deseado: ${modelo}\n• Año aprox.: ${anio}\n• Presupuesto aprox.: $${presupuesto}\n• Transmisión: ${transmision}\nQuedo atento si ubican alguna opción.`;
  window.open(`https://wa.me/${WHATSAPP_PRINCIPAL}?text=${encodeURIComponent(msg)}`, "_blank");
});

// Botón flotante de WhatsApp
const waFab = document.getElementById("waFab");
const waMenu = document.getElementById("waMenu");
const waFlotante = document.getElementById("waFlotante");

waFab.addEventListener("click", (e) => {
  e.stopPropagation();
  waMenu.classList.toggle("abierto");
});

document.addEventListener("click", (e) => {
  if (!waFlotante.contains(e.target)) waMenu.classList.remove("abierto");
});

buscador.addEventListener("input", aplicarFiltros);
filtroEstado.addEventListener("change", aplicarFiltros);
filtroTransmision.addEventListener("change", aplicarFiltros);
filtroPrecio.addEventListener("change", aplicarFiltros);
ordenarPor.addEventListener("change", aplicarFiltros);

iniciarCatalogo();