/* 
  Nombre: firebaseConfig.js
  Función: Inicializa Firebase con tus credenciales y exporta los servicios necesarios.
*/

import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBDKuSYV4x-XBZsz38udHIuB3ow6y0u6t0",
  authDomain: "linced-ac560.firebaseapp.com",
  projectId: "linced-ac560",
  storageBucket: "linced-ac560.firebasestorage.app",
  messagingSenderId: "772447581415",
  appId: "1:772447581415:web:1cd2dec38b2f13622f1e42",
  measurementId: "G-VPMQFY7XQG"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar los módulos que usaremos en LINced
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const storage = getStorage(app);