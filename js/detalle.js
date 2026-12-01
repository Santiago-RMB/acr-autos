import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const WHATSAPP_1 = "593939190613";
const WHATSAPP_2 = "593999792859";
const TASA_ANUAL = 0.19; // 19% de interés anual

const contenedor = document.getElementById("detalleContenedor");
const lightbox = document.getElementById("lightbox");
const lightboxStage = document.getElementById("lightboxStage");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxContador = document.getElementById("lightboxContador");
const cerrarLightbox = document.getElementById("cerrarLightbox");
const btnPrevFoto = document.getElementById("btnPrevFoto");
const btnNextFoto = document.getElementById("btnNextFoto");
const btnZoomToggle = document.getElementById("btnZoomToggle");
const waFloat1 = document.getElementById("waFloat1");
const waFloat2 = document.getElementById("waFloat2");

const params = new URLSearchParams(window.location.search);
const autoId = params.get("id");

let fotosActuales = [];
let indiceActual = 0;

let zoomActivo = false;
let posX = 0;
let posY = 0;
let arrastrando = false;
let inicioX = 0;
let inicioY = 0;
let movioDuranteArrastre = false;
let touchInicioX = 0;

function construirSeccionVideo(url) {
  if (!url) return "";

  const matchTikTok = url.match(/tiktok\.com\/(?:@[^/]+\/video|v|embed\/v2)\/(\d+)/i);
  if (matchTikTok) {
    const videoId = matchTikTok[1];
    return `
      <div class="video-seccion">
        <h3>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
          Video del vehículo en TikTok
        </h3>
        <div class="tiktok-frame-box">
          <iframe src="https://www.tiktok.com/embed/v2/${videoId}" allowfullscreen allow="encrypted-media;"></iframe>
        </div>
        <a href="${url}" target="_blank" rel="noopener" class="btn-tiktok">Abrir video en TikTok</a>
      </div>
    `;
  }

  if (/tiktok\.com/i.test(url)) {
    return `
      <div class="video-seccion">
        <h3>Video del vehículo en TikTok</h3>
        <p style="color:var(--texto-suave); font-size:0.9rem; margin-bottom:1rem;">Mira el recorrido completo de este vehículo directamente en TikTok.</p>
        <a href="${url}" target="_blank" rel="noopener" class="btn-tiktok" style="margin:0;">Ver video en TikTok ↗</a>
      </div>
    `;
  }

  const matchYT = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (matchYT) {
    return `
      <div class="video-seccion">
        <h3>Video del vehículo</h3>
        <div class="video-wrapper">
          <iframe src="https://www.youtube.com/embed/${matchYT[1]}" allowfullscreen></iframe>
        </div>
      </div>
    `;
  }

  return "";
}

function inicializarCalculadora(auto) {
  const precio = Number(auto.precio || 0);
  const entradaRange = document.getElementById("calcEntradaRange");
  const plazoRange = document.getElementById("calcPlazoRange");
  const pctLabel = document.getElementById("calcPorcentajeLabel");
  const plazoLabel = document.getElementById("calcPlazoLabel");
  const entradaMonto = document.getElementById("calcEntradaMonto");
  const saldoMonto = document.getElementById("calcSaldoMonto");
  const cuotaMonto = document.getElementById("calcCuotaMonto");
  const totalCreditoMonto = document.getElementById("calcTotalCreditoMonto");
  const btnConsultar = document.getElementById("btnConsultarCredito");

  function formatoUSD(valor, decimales = 2) {
    return `$${valor.toLocaleString("en-US", {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales
    })}`;
  }

  function recalcular() {
    const porcentaje = Number(entradaRange.value);
    const meses = Number(plazoRange.value);

    const entrada = Math.round(precio * (porcentaje / 100));
    const saldo = Math.max(0, precio - entrada);

    // Amortización mensual al 19% de interés anual
    const tasaMensual = TASA_ANUAL / 12;
    const cuota = saldo > 0
      ? (saldo * (tasaMensual * Math.pow(1 + tasaMensual, meses))) / (Math.pow(1 + tasaMensual, meses) - 1)
      : 0;

    const totalCredito = entrada + cuota * meses;

    pctLabel.textContent = `${porcentaje}% (${formatoUSD(entrada, 0)})`;
    plazoLabel.textContent = `${meses} ${meses === 1 ? "mes" : "meses"}`;
    entradaMonto.textContent = formatoUSD(entrada, 0);
    saldoMonto.textContent = formatoUSD(saldo, 0);
    cuotaMonto.textContent = formatoUSD(cuota, 2);
    totalCreditoMonto.textContent = formatoUSD(totalCredito, 2);

    const msgCredito = `Hola ACR AUTOS, deseo consultar la opción de crédito directo para el ${auto.marca} ${auto.modelo} ${auto.anio} (contado ${formatoUSD(precio, 0)}):\n• Entrada (${porcentaje}%): ${formatoUSD(entrada, 0)}\n• Saldo a financiar: ${formatoUSD(saldo, 0)}\n• Plazo: ${meses} ${meses === 1 ? "mes" : "meses"}\n• Cuota estimada (19% anual): ${formatoUSD(cuota, 2)}/mes\n• Total aproximado a crédito: ${formatoUSD(totalCredito, 2)}\n¿Qué requisitos necesito?`;
    btnConsultar.href = `https://wa.me/${WHATSAPP_1}?text=${encodeURIComponent(msgCredito)}`;
  }

  entradaRange.addEventListener("input", recalcular);
  plazoRange.addEventListener("input", recalcular);
  recalcular();
}

function aplicarTransformacion() {
  if (zoomActivo) {
    lightboxImg.style.transform = `translate(${posX}px, ${posY}px) scale(2.25)`;
    lightboxImg.classList.add("zoomed");
  } else {
    posX = 0;
    posY = 0;
    lightboxImg.style.transform = "translate(0px, 0px) scale(1)";
    lightboxImg.classList.remove("zoomed");
  }
}

function resetearZoom() {
  zoomActivo = false;
  posX = 0;
  posY = 0;
  aplicarTransformacion();
}

function mostrarFotoEnGaleria(nuevoIndice) {
  if (!fotosActuales.length) return;
  indiceActual = (nuevoIndice + fotosActuales.length) % fotosActuales.length;

  const fotoPrincipal = document.getElementById("fotoPrincipal");
  if (fotoPrincipal) fotoPrincipal.src = fotosActuales[indiceActual];

  document.querySelectorAll("#miniaturas img").forEach((img, idx) => {
    img.classList.toggle("activa", idx === indiceActual);
  });

  lightboxImg.src = fotosActuales[indiceActual];
  lightboxContador.textContent = `${indiceActual + 1} / ${fotosActuales.length}`;
  resetearZoom();
}

function abrirVisor(indice) {
  mostrarFotoEnGaleria(indice);
  lightbox.classList.add("abierto");
  document.body.style.overflow = "hidden";
}

function cerrarVisor() {
  lightbox.classList.remove("abierto");
  document.body.style.overflow = "";
  resetearZoom();
}

async function cargarDetalle() {
  if (!autoId) {
    contenedor.innerHTML = `<h2>Vehículo no encontrado</h2>`;
    return;
  }

  contenedor.innerHTML = `<div class="skeleton" style="height:460px;"></div>`;

  try {
    const snap = await getDoc(doc(db, "vehiculos", autoId));
    if (!snap.exists()) {
      contenedor.innerHTML = `<h2>Vehículo no encontrado</h2>`;
      return;
    }

    const auto = snap.data();
    const precioNum = Number(auto.precio || 0);
    fotosActuales = Array.isArray(auto.fotos) && auto.fotos.length ? auto.fotos : [];
    document.title = `${auto.marca} ${auto.modelo} ${auto.anio} | ACR AUTOS`;

    const mensaje = `Hola ACR AUTOS, me interesa el ${auto.marca} ${auto.modelo} ${auto.anio} de $${precioNum.toLocaleString("en-US")} que vi en la web. ¿Sigue disponible?`;
    const urlWA1 = `https://wa.me/${WHATSAPP_1}?text=${encodeURIComponent(mensaje)}`;
    const urlWA2 = `https://wa.me/${WHATSAPP_2}?text=${encodeURIComponent(mensaje)}`;

    if (waFloat1) waFloat1.href = urlWA1;
    if (waFloat2) waFloat2.href = urlWA2;

    const checklistHTML = [
      auto.checklist?.matriculaAlDia ? "✓ Matrícula al día" : "",
      auto.checklist?.ceroMultas ? "✓ Cero multas" : "",
      auto.checklist?.traspasoDirecto ? "✓ Traspaso directo" : "",
      auto.checklist?.todaPrueba ? "✓ A toda prueba" : ""
    ]
      .filter(Boolean)
      .map((item) => `<span class="check-item">${item}</span>`)
      .join("");

    const miniaturasHTML = fotosActuales
      .map((foto, i) => `<img src="${foto}" class="${i === 0 ? "activa" : ""}" data-index="${i}" alt="Foto ${i + 1}">`)
      .join("");

    contenedor.innerHTML = `
      <div class="detalle-layout">
        <div>
          <div class="galeria-principal" id="abrirZoom">
            ${fotosActuales.length > 1 ? `
              <button type="button" class="galeria-flecha izq" id="galPrev" aria-label="Anterior">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m15 18-6-6 6-6"/></svg>
              </button>
              <button type="button" class="galeria-flecha der" id="galNext" aria-label="Siguiente">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            ` : ""}
            <img id="fotoPrincipal" src="${fotosActuales[0] || ""}" alt="${auto.marca} ${auto.modelo}">
            <span class="galeria-hint">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/></svg>
              Toca para ampliar
            </span>
          </div>

          <div class="miniaturas" id="miniaturas">${miniaturasHTML}</div>

          ${construirSeccionVideo(auto.videoUrl)}

          <!-- Opción discreta de crédito directo -->
          <details class="calc-acordeon">
            <summary class="calc-summary">
              <div class="calc-summary-izq">
                <span class="calc-summary-icono">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                </span>
                <div class="calc-summary-texto">
                  <strong>Opción de crédito directo</strong>
                  <span>Entrada mín. 65% • 1 a 24 meses (19% anual)</span>
                </div>
              </div>
              <span class="calc-summary-der">
                Simular
                <svg class="calc-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </summary>

            <div class="calc-body">
              <div class="calc-control">
                <div class="calc-control-top">
                  <span>Entrada inicial (mínimo 65%)</span>
                  <strong id="calcPorcentajeLabel">65%</strong>
                </div>
                <input type="range" id="calcEntradaRange" class="calc-range" min="65" max="95" step="1" value="65">
              </div>

              <div class="calc-control">
                <div class="calc-control-top">
                  <span>Plazo (1 a 24 meses)</span>
                  <strong id="calcPlazoLabel">12 meses</strong>
                </div>
                <input type="range" id="calcPlazoRange" class="calc-range" min="1" max="24" step="1" value="12">
              </div>

              <div class="calc-resumen">
                <div class="calc-dato">
                  <span>Entrada</span>
                  <strong id="calcEntradaMonto">$0</strong>
                </div>
                <div class="calc-dato">
                  <span>Saldo a financiar</span>
                  <strong id="calcSaldoMonto">$0</strong>
                </div>
                <div class="calc-dato calc-dato-resaltado">
                  <span>Cuota mensual aprox.</span>
                  <strong id="calcCuotaMonto">$0.00</strong>
                  <small>Tasa referencial 19% anual</small>
                </div>
                <div class="calc-dato calc-dato-resaltado">
                  <span>Total del vehículo a crédito</span>
                  <strong id="calcTotalCreditoMonto">$0.00</strong>
                  <small>Contado: $${precioNum.toLocaleString("en-US")}</small>
                </div>
              </div>

              <p class="calc-nota">* Cálculo referencial. Valores finales sujetos a aprobación con ACR AUTOS.</p>
              <a id="btnConsultarCredito" href="${urlWA1}" target="_blank" class="btn-calc-discreto">
                Consultar financiamiento por WhatsApp ↗
              </a>
            </div>
          </details>
        </div>

        <div class="panel-info">
          <div class="badges-detalle">
            <span class="badge badge-${(auto.estado || "Disponible").toLowerCase()}">${auto.estado || "Disponible"}</span>
            ${auto.etiqueta ? `<span class="badge-tag">${auto.etiqueta}</span>` : ""}
          </div>
          <h1 style="margin-top:0.65rem; font-size:1.75rem; line-height:1.15;">${auto.marca} ${auto.modelo} ${auto.anio}</h1>
          <div class="tarjeta-precio" style="font-size:2rem; margin:0.45rem 0 0.2rem;">$${precioNum.toLocaleString("en-US")}</div>

          <div class="checklist">${checklistHTML}</div>

          <div class="specs-grid">
            <div class="spec-item"><span>Kilometraje</span><strong>${Number(auto.kilometraje).toLocaleString("en-US")} km</strong></div>
            <div class="spec-item"><span>Transmisión</span><strong>${auto.transmision}</strong></div>
            <div class="spec-item"><span>Combustible</span><strong>${auto.combustible}</strong></div>
            <div class="spec-item"><span>Motor</span><strong>${auto.motor}</strong></div>
            <div class="spec-item" style="grid-column: 1 / -1;"><span>Ubicación</span><strong>${auto.ubicacion}</strong></div>
          </div>

          <p class="descripcion-texto">${auto.descripcion}</p>

          <div class="acciones">
            <a href="${urlWA1}" target="_blank" class="btn-whatsapp">WhatsApp Asesor 1 (093 919 0613)</a>
            <a href="${urlWA2}" target="_blank" class="btn-whatsapp-alt">WhatsApp Asesor 2 (099 979 2859)</a>
            <button id="btnCompartir" class="btn-compartir">Compartir este vehículo</button>
          </div>
        </div>
      </div>
    `;

    inicializarCalculadora(auto);

    document.querySelectorAll("#miniaturas img").forEach((img) => {
      img.addEventListener("click", () => mostrarFotoEnGaleria(Number(img.dataset.index)));
    });

    const galPrev = document.getElementById("galPrev");
    const galNext = document.getElementById("galNext");
    if (galPrev) {
      galPrev.addEventListener("click", (e) => {
        e.stopPropagation();
        mostrarFotoEnGaleria(indiceActual - 1);
      });
    }
    if (galNext) {
      galNext.addEventListener("click", (e) => {
        e.stopPropagation();
        mostrarFotoEnGaleria(indiceActual + 1);
      });
    }

    document.getElementById("abrirZoom").addEventListener("click", () => abrirVisor(indiceActual));

    document.getElementById("btnCompartir").addEventListener("click", () => {
      const textoCompartir = `Mira este ${auto.marca} ${auto.modelo} ${auto.anio} a $${precioNum.toLocaleString("en-US")} en ACR AUTOS: ${window.location.href}`;
      if (navigator.share) {
        navigator.share({ title: document.title, text: textoCompartir, url: window.location.href });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(textoCompartir)}`, "_blank");
      }
    });
  } catch (err) {
    console.error(err);
    contenedor.innerHTML = "<p>Error al cargar los detalles del vehículo.</p>";
  }
}

// Botón flotante WhatsApp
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

// Controles del Lightbox
btnPrevFoto.addEventListener("click", (e) => {
  e.stopPropagation();
  mostrarFotoEnGaleria(indiceActual - 1);
});

btnNextFoto.addEventListener("click", (e) => {
  e.stopPropagation();
  mostrarFotoEnGaleria(indiceActual + 1);
});

btnZoomToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  zoomActivo = !zoomActivo;
  aplicarTransformacion();
});

cerrarLightbox.addEventListener("click", cerrarVisor);

lightboxStage.addEventListener("click", (e) => {
  if (e.target === lightboxStage) cerrarVisor();
});

lightboxImg.addEventListener("click", (e) => {
  e.stopPropagation();
  if (movioDuranteArrastre) {
    movioDuranteArrastre = false;
    return;
  }
  zoomActivo = !zoomActivo;
  aplicarTransformacion();
});

lightboxImg.addEventListener("mousedown", (e) => {
  if (!zoomActivo) return;
  arrastrando = true;
  movioDuranteArrastre = false;
  inicioX = e.clientX - posX;
  inicioY = e.clientY - posY;
  lightboxImg.classList.add("dragging");
});

window.addEventListener("mousemove", (e) => {
  if (!arrastrando) return;
  movioDuranteArrastre = true;
  posX = e.clientX - inicioX;
  posY = e.clientY - inicioY;
  aplicarTransformacion();
});

window.addEventListener("mouseup", () => {
  arrastrando = false;
  lightboxImg.classList.remove("dragging");
});

lightboxStage.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1) return;
  const t = e.touches[0];
  touchInicioX = t.clientX;
  if (zoomActivo) {
    arrastrando = true;
    movioDuranteArrastre = false;
    inicioX = t.clientX - posX;
    inicioY = t.clientY - posY;
    lightboxImg.classList.add("dragging");
  }
}, { passive: true });

lightboxStage.addEventListener("touchmove", (e) => {
  if (!arrastrando || !zoomActivo || e.touches.length !== 1) return;
  const t = e.touches[0];
  movioDuranteArrastre = true;
  posX = t.clientX - inicioX;
  posY = t.clientY - inicioY;
  aplicarTransformacion();
}, { passive: true });

lightboxStage.addEventListener("touchend", (e) => {
  if (zoomActivo) {
    arrastrando = false;
    lightboxImg.classList.remove("dragging");
    return;
  }
  const deltaX = e.changedTouches[0].clientX - touchInicioX;
  if (Math.abs(deltaX) > 55) {
    mostrarFotoEnGaleria(deltaX < 0 ? indiceActual + 1 : indiceActual - 1);
  }
});

window.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("abierto")) return;
  if (e.key === "Escape") cerrarVisor();
  if (e.key === "ArrowRight") mostrarFotoEnGaleria(indiceActual + 1);
  if (e.key === "ArrowLeft") mostrarFotoEnGaleria(indiceActual - 1);
});

cargarDetalle();