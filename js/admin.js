import { db, auth, CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from "./firebase-config.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, serverTimestamp, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const seccionLogin = document.getElementById("seccionLogin");
const seccionPanel = document.getElementById("seccionPanel");
const btnSalir = document.getElementById("btnSalir");
const formLogin = document.getElementById("formLogin");
const loginError = document.getElementById("loginError");
const cardFormulario = document.getElementById("cardFormulario");
const tituloFormulario = document.getElementById("tituloFormulario");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
const formVehiculo = document.getElementById("formVehiculo");
const btnPublicar = document.getElementById("btnPublicar");
const estadoCarga = document.getElementById("estadoCarga");
const listaAdmin = document.getElementById("listaAdmin");
const fotosInput = document.getElementById("fotosInput");
const previewFotos = document.getElementById("previewFotos");

let fotosGestion = [];
let indicePortada = 0;
let vehiculoEditandoId = null;
let inventarioCache = new Map();

onAuthStateChanged(auth, (user) => {
  if (user) {
    seccionLogin.classList.add("oculto");
    seccionPanel.classList.remove("oculto");
    btnSalir.classList.remove("oculto");
    cargarInventario();
  } else {
    seccionLogin.classList.remove("oculto");
    seccionPanel.classList.add("oculto");
    btnSalir.classList.add("oculto");
  }
});

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  try {
    await signInWithEmailAndPassword(auth, document.getElementById("loginEmail").value, document.getElementById("loginPassword").value);
  } catch (err) {
    loginError.textContent = "Correo o contraseña incorrectos.";
  }
});

btnSalir.addEventListener("click", () => signOut(auth));

fotosInput.addEventListener("change", (e) => {
  const nuevos = Array.from(e.target.files).map((file) => ({
    tipo: "file",
    file,
    previewUrl: URL.createObjectURL(file)
  }));
  fotosGestion = [...fotosGestion, ...nuevos];
  if (indicePortada >= fotosGestion.length) indicePortada = 0;
  renderizarPreviews();
  fotosInput.value = "";
});

function renderizarPreviews() {
  previewFotos.innerHTML = "";
  fotosGestion.forEach((item, idx) => {
    const src = item.tipo === "url" ? item.url : item.previewUrl;
    const card = document.createElement("div");
    card.className = `preview-item ${idx === indicePortada ? "es-portada" : ""}`;
    card.title = "Haz clic para elegir como portada principal";

    card.innerHTML = `
      <img src="${src}" alt="Foto ${idx + 1}">
      ${idx === indicePortada ? `<span class="tag-portada">★ PORTADA</span>` : ""}
      <button type="button" class="btn-quitar-foto" title="Quitar foto">×</button>
    `;

    card.addEventListener("click", () => {
      indicePortada = idx;
      renderizarPreviews();
    });

    card.querySelector(".btn-quitar-foto").addEventListener("click", (e) => {
      e.stopPropagation();
      fotosGestion.splice(idx, 1);
      if (indicePortada === idx) indicePortada = 0;
      else if (indicePortada > idx) indicePortada--;
      renderizarPreviews();
    });

    previewFotos.appendChild(card);
  });
}

function activarModoEdicion(id) {
  const auto = inventarioCache.get(id);
  if (!auto) return;

  vehiculoEditandoId = id;
  cardFormulario.classList.add("modo-edicion");
  tituloFormulario.textContent = `Editando: ${auto.marca} ${auto.modelo} ${auto.anio}`;
  btnPublicar.textContent = "Guardar cambios";
  btnCancelarEdicion.classList.remove("oculto");
  estadoCarga.textContent = "";

  document.getElementById("marca").value = auto.marca || "";
  document.getElementById("modelo").value = auto.modelo || "";
  document.getElementById("anio").value = auto.anio || "";
  document.getElementById("precio").value = auto.precio || "";
  document.getElementById("kilometraje").value = auto.kilometraje || "";
  document.getElementById("motor").value = auto.motor || "";
  document.getElementById("transmision").value = auto.transmision || "Manual";
  document.getElementById("combustible").value = auto.combustible || "Gasolina";
  document.getElementById("ubicacion").value = auto.ubicacion || "Guaranda";
  document.getElementById("estado").value = auto.estado || "Disponible";
  document.getElementById("etiqueta").value = auto.etiqueta || "";
  document.getElementById("videoUrl").value = auto.videoUrl || "";
  document.getElementById("descripcion").value = auto.descripcion || "";

  document.getElementById("chkMatricula").checked = Boolean(auto.checklist?.matriculaAlDia);
  document.getElementById("chkMultas").checked = Boolean(auto.checklist?.ceroMultas);
  document.getElementById("chkTraspaso").checked = Boolean(auto.checklist?.traspasoDirecto);
  document.getElementById("chkPrueba").checked = Boolean(auto.checklist?.todaPrueba);

  fotosGestion = (Array.isArray(auto.fotos) ? auto.fotos : []).map((url) => ({
    tipo: "url",
    url
  }));
  indicePortada = 0;
  renderizarPreviews();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelarEdicion() {
  vehiculoEditandoId = null;
  cardFormulario.classList.remove("modo-edicion");
  tituloFormulario.textContent = "Publicar nuevo vehículo";
  btnPublicar.textContent = "Publicar vehículo";
  btnCancelarEdicion.classList.add("oculto");
  formVehiculo.reset();
  document.getElementById("ubicacion").value = "Guaranda";
  fotosGestion = [];
  indicePortada = 0;
  renderizarPreviews();
  estadoCarga.textContent = "";
}

btnCancelarEdicion.addEventListener("click", cancelarEdicion);

async function copiarTextoVenta(id, boton) {
  const auto = inventarioCache.get(id);
  if (!auto) return;

  const urlDetalle = new URL(`vehiculo.html?id=${id}`, window.location.href).href;
  const entradaMin = Math.round(Number(auto.precio) * 0.65);

  const checks = [
    auto.checklist?.matriculaAlDia ? "✅ Matrícula al día" : "",
    auto.checklist?.ceroMultas ? "✅ Cero multas" : "",
    auto.checklist?.traspasoDirecto ? "✅ Traspaso directo" : "",
    auto.checklist?.todaPrueba ? "✅ A toda prueba" : ""
  ].filter(Boolean).join("\n");

  const texto = [
    `🚗 *${auto.marca.toUpperCase()} ${auto.modelo.toUpperCase()} ${auto.anio}* ${auto.etiqueta ? `(${auto.etiqueta})` : ""}`,
    `💵 Precio: *$${Number(auto.precio).toLocaleString("en-US")}*`,
    `💳 Crédito directo desde el 65% de entrada ($${entradaMin.toLocaleString("en-US")}) hasta 24 meses`,
    `📍 Ubicación: ${auto.ubicacion}`,
    "",
    `📋 *Ficha rápida:*`,
    `• Kilometraje: ${Number(auto.kilometraje).toLocaleString("en-US")} km`,
    `• Motor: ${auto.motor}`,
    `• Transmisión: ${auto.transmision}`,
    `• Combustible: ${auto.combustible}`,
    checks ? `\n${checks}` : "",
    "",
    `📝 ${auto.descripcion}`,
    "",
    `📸 *Ver todas las fotos HD y simular cuotas aquí:*`,
    urlDetalle,
    "",
    `📲 Info y citas — ACR AUTOS:`,
    `093 919 0613 / 099 979 2859`
  ].filter((linea) => linea !== null).join("\n");

  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const temp = document.createElement("textarea");
    temp.value = texto;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }

  const original = boton.textContent;
  boton.textContent = "✓ ¡Copiado!";
  setTimeout(() => { boton.textContent = original; }, 2000);
}

async function subirFotoCloudinary(archivo) {
  const formData = new FormData();
  formData.append("file", archivo);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: "POST",
    body: formData
  });

  if (!res.ok) throw new Error("Error al subir imagen a Cloudinary");
  const data = await res.json();
  return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
}

formVehiculo.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!fotosGestion.length) {
    estadoCarga.textContent = "Debes dejar al menos una foto del vehículo.";
    return;
  }

  btnPublicar.disabled = true;

  const ordenFinal = [
    fotosGestion[indicePortada],
    ...fotosGestion.filter((_, idx) => idx !== indicePortada)
  ];

  try {
    const urlsFotos = [];
    const nuevasCantidad = ordenFinal.filter((f) => f.tipo === "file").length;
    let subidas = 0;

    for (const item of ordenFinal) {
      if (item.tipo === "url") {
        urlsFotos.push(item.url);
      } else {
        subidas++;
        estadoCarga.textContent = `Subiendo foto nueva ${subidas} de ${nuevasCantidad}...`;
        const url = await subirFotoCloudinary(item.file);
        urlsFotos.push(url);
      }
    }

    const datosVehiculo = {
      marca: document.getElementById("marca").value.trim(),
      modelo: document.getElementById("modelo").value.trim(),
      anio: Number(document.getElementById("anio").value),
      precio: Number(document.getElementById("precio").value),
      kilometraje: Number(document.getElementById("kilometraje").value),
      motor: document.getElementById("motor").value.trim(),
      transmision: document.getElementById("transmision").value,
      combustible: document.getElementById("combustible").value,
      ubicacion: document.getElementById("ubicacion").value.trim(),
      estado: document.getElementById("estado").value,
      etiqueta: document.getElementById("etiqueta").value,
      videoUrl: document.getElementById("videoUrl").value.trim(),
      descripcion: document.getElementById("descripcion").value.trim(),
      checklist: {
        matriculaAlDia: document.getElementById("chkMatricula").checked,
        ceroMultas: document.getElementById("chkMultas").checked,
        traspasoDirecto: document.getElementById("chkTraspaso").checked,
        todaPrueba: document.getElementById("chkPrueba").checked
      },
      fotos: urlsFotos
    };

    if (vehiculoEditandoId) {
      estadoCarga.textContent = "Guardando cambios en Firebase...";
      await updateDoc(doc(db, "vehiculos", vehiculoEditandoId), {
        ...datosVehiculo,
        fechaActualizacion: serverTimestamp()
      });
      cancelarEdicion();
      estadoCarga.textContent = "✅ ¡Vehículo actualizado correctamente!";
    } else {
      estadoCarga.textContent = "Publicando vehículo en Firebase...";
      await addDoc(collection(db, "vehiculos"), {
        ...datosVehiculo,
        fechaCreacion: serverTimestamp()
      });
      cancelarEdicion();
      estadoCarga.textContent = "✅ ¡Vehículo publicado con éxito!";
    }

    cargarInventario();
  } catch (err) {
    console.error(err);
    estadoCarga.textContent = "❌ Ocurrió un error al guardar. Revisa tu conexión y Cloudinary.";
  } finally {
    btnPublicar.disabled = false;
  }
});

async function cargarInventario() {
  listaAdmin.innerHTML = "Cargando...";
  const q = query(collection(db, "vehiculos"), orderBy("fechaCreacion", "desc"));
  const snap = await getDocs(q);

  inventarioCache.clear();

  if (snap.empty) {
    listaAdmin.innerHTML = "<p style='color:var(--texto-suave);'>Aún no hay vehículos publicados.</p>";
    return;
  }

  listaAdmin.innerHTML = "";
  snap.forEach((documento) => {
    const auto = documento.data();
    inventarioCache.set(documento.id, auto);

    const fila = document.createElement("div");
    fila.className = "lista-item";
    fila.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.85rem;">
        <img src="${auto.fotos?.[0] || ""}" alt="" style="width:68px; height:50px; object-fit:cover; border-radius:8px; border:1px solid var(--borde);">
        <div>
          <strong>${auto.marca} ${auto.modelo} ${auto.anio}</strong>
          ${auto.etiqueta ? `<span style="margin-left:0.4rem; font-size:0.72rem; color:#fcd34d; background:rgba(245,158,11,0.16); padding:0.15rem 0.45rem; border-radius:6px;">${auto.etiqueta}</span>` : ""}
          <div style="color:var(--texto-suave); font-size:0.86rem;">$${Number(auto.precio).toLocaleString("en-US")} • ${auto.ubicacion}</div>
        </div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.5rem; align-items:center;">
        <select data-id="${documento.id}" class="cambiar-estado" style="padding:0.45rem 0.65rem; border-radius:8px; background:var(--bg-input); color:var(--texto); border:1px solid var(--borde);">
          <option value="Disponible" ${auto.estado === "Disponible" ? "selected" : ""}>Disponible</option>
          <option value="Reservado" ${auto.estado === "Reservado" ? "selected" : ""}>Reservado</option>
          <option value="Vendido" ${auto.estado === "Vendido" ? "selected" : ""}>Vendido</option>
        </select>
        <button data-id="${documento.id}" class="btn-copiar">Copiar texto</button>
        <button data-id="${documento.id}" class="btn-editar">Editar</button>
        <button data-id="${documento.id}" class="btn-peligro btn-eliminar">Eliminar</button>
      </div>
    `;
    listaAdmin.appendChild(fila);
  });

  document.querySelectorAll(".cambiar-estado").forEach((select) => {
    select.addEventListener("change", async (e) => {
      const id = e.target.dataset.id;
      const nuevoEstado = e.target.value;
      await updateDoc(doc(db, "vehiculos", id), { estado: nuevoEstado });
      const cache = inventarioCache.get(id);
      if (cache) cache.estado = nuevoEstado;
    });
  });

  document.querySelectorAll(".btn-copiar").forEach((btn) => {
    btn.addEventListener("click", (e) => copiarTextoVenta(e.target.dataset.id, e.target));
  });

  document.querySelectorAll(".btn-editar").forEach((btn) => {
    btn.addEventListener("click", (e) => activarModoEdicion(e.target.dataset.id));
  });

  document.querySelectorAll(".btn-eliminar").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const id = e.target.dataset.id;
      if (confirm("¿Seguro que deseas eliminar este vehículo del catálogo?")) {
        await deleteDoc(doc(db, "vehiculos", id));
        if (vehiculoEditandoId === id) cancelarEdicion();
        cargarInventario();
      }
    });
  });
}