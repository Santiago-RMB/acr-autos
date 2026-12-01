import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCi8czIMkDegyFielIoJhUnjsgHiIi9tM4",
  authDomain: "acr-autos.firebaseapp.com",
  projectId: "acr-autos",
  storageBucket: "acr-autos.firebasestorage.app",
  messagingSenderId: "842993041467",
  appId: "1:842993041467:web:7c6881dd2b2e32bd1cdc1e"
};

// Reemplaza estos dos valores cuando completes Cloudinary abajo
export const CLOUDINARY_CLOUD_NAME = "vwlopbzs";
export const CLOUDINARY_UPLOAD_PRESET = "acr_autos_preset";

export const WHATSAPP_NUMERO = "593999792859";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);