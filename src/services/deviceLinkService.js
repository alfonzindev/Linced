/* =========================================================
   FILE: src/services/deviceLinkService.js
   PURPOSE: Servicio de vinculación de dispositivos para LINced.
   Genera códigos temporales Crockford Base32 (40 bits de entropía),
   calcula hashes SHA-256 en el cliente, comunica con el endpoint
   seguro de Firebase Admin SDK y administra dispositivos vinculados.
   ========================================================= */

import { doc, setDoc, onSnapshot, updateDoc, collection, getDocs, query, orderBy } from "firebase/firestore";
import { signInWithCustomToken, signOut } from "firebase/auth";
import { auth, db } from "../firebase/firebaseConfig";

// Alfabeto Crockford Base32 (sin caracteres ambiguos como 0, O, I, 1, L)
const CROCKFORD_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_TTL_MINUTES = 10;

// URL del endpoint de verificación seguro (apunta al rewrite de Firebase Hosting o Cloud Function)
const VERIFY_ENDPOINT_URL = "https://linced.web.app/api/auth/verify-device";

/**
 * Genera un código criptográficamente seguro de 8 caracteres Crockford Base32
 * con formato visual LIN-XXXX-XXXX
 */
export function generateCrockfordCode() {
  const randomBytes = new Uint8Array(8);
  if (typeof window !== "undefined" && window.crypto) {
    window.crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < 8; i++) randomBytes[i] = Math.floor(Math.random() * 256);
  }

  let codeStr = "";
  for (let i = 0; i < 8; i++) {
    const idx = randomBytes[i] % CROCKFORD_ALPHABET.length;
    codeStr += CROCKFORD_ALPHABET[idx];
  }

  return `LIN-${codeStr.slice(0, 4)}-${codeStr.slice(4, 8)}`;
}

/**
 * Normaliza cualquier entrada de usuario eliminando prefijos, guiones y espacios
 */
export function normalizeCode(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .trim()
    .toUpperCase()
    .replace(/^LIN-?/i, "")
    .replace(/[^23456789ABCDEFGHJKMNPQRSTVWXYZ0-9]/g, "");
}

/**
 * Da formato en vivo al campo de texto a medida que el usuario escribe
 */
export function formatDisplayCode(raw) {
  const cleaned = normalizeCode(raw);
  if (!cleaned) return "";
  if (cleaned.length <= 4) {
    return `LIN-${cleaned}`;
  }
  return `LIN-${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}`;
}

/**
 * Calcula el hash SHA-256 de una cadena utilizando la Web Crypto API nativa
 */
export async function computeSha256(cleanedText) {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    throw new Error("Web Crypto API no disponible en este entorno");
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(cleanedText);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Obtiene o inicializa un ID único persistente para este dispositivo de escritorio
 */
export function getOrCreateDeviceId() {
  if (typeof window === "undefined") return "dev_unknown";
  let deviceId = localStorage.getItem("linced_device_id");
  if (!deviceId) {
    const rnd = Math.random().toString(36).substring(2, 10);
    deviceId = `dev_win_${Date.now().toString(36)}_${rnd}`;
    localStorage.setItem("linced_device_id", deviceId);
  }
  return deviceId;
}

/**
 * WEB: Crea una sesión de vinculación guardando ÚNICAMENTE el hash SHA-256 en Firestore
 */
export async function createDeviceLinkSession(user) {
  if (!user || !user.uid) throw new Error("Usuario no autenticado");

  const rawCode = generateCrockfordCode();
  const normalized = normalizeCode(rawCode);
  const codeHash = await computeSha256(normalized);

  const now = new Date();
  const expiresAt = new Date(now.getTime() + CODE_TTL_MINUTES * 60 * 1000).toISOString();

  const sessionDoc = {
    codeHash,
    userId: user.uid,
    userEmail: user.email || "",
    status: "pending",
    createdAt: now.toISOString(),
    expiresAt,
    attempts: 0,
  };

  const docRef = doc(db, "device_link_codes", codeHash);
  await setDoc(docRef, sessionDoc);

  return {
    rawCode,
    codeHash,
    expiresAt,
  };
}

/**
 * WEB: Escucha en tiempo real si el código fue consumido por LINced Desktop
 */
export function listenToLinkCode(codeHash, onUpdate) {
  if (!codeHash) return () => {};
  const docRef = doc(db, "device_link_codes", codeHash);
  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      onUpdate(snap.data());
    }
  });
}

/**
 * WEB: Cancela o revoca un código pendiente antes de que expire
 */
export async function cancelDeviceLinkSession(codeHash) {
  if (!codeHash) return;
  try {
    const docRef = doc(db, "device_link_codes", codeHash);
    await updateDoc(docRef, {
      status: "revoked",
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.warn("[DeviceLinkService] Error cancelando código:", e);
  }
}

/**
 * Genera o recupera un secreto criptográficamente seguro de 256 bits (32 bytes)
 * específico para el intento de vinculación actual.
 */
export function getOrCreateLinkSecret(codeHash) {
  if (typeof window === "undefined" || !codeHash) return null;
  const storageKey = `linced_link_secret_${codeHash}`;
  let secret = localStorage.getItem(storageKey);
  if (!secret) {
    const bytes = new Uint8Array(32);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 32; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    secret = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    localStorage.setItem(storageKey, secret);
  }
  return secret;
}

/**
 * Limpia el secreto de vinculación temporal una vez que el dispositivo
 * se autenticó exitosamente.
 */
export function clearLinkSecret(codeHash) {
  if (typeof window === "undefined" || !codeHash) return;
  localStorage.removeItem(`linced_link_secret_${codeHash}`);
}

/**
 * DESKTOP: Envía el código ingresado al endpoint seguro de Firebase Admin SDK
 * y completa el inicio de sesión con signInWithCustomToken
 */
export async function verifyAndAuthenticateDevice(rawCode) {
  const cleaned = normalizeCode(rawCode);
  if (cleaned.length < 6) {
    throw new Error("El código introducido está incompleto.");
  }

  const codeHash = await computeSha256(cleaned);
  const deviceId = getOrCreateDeviceId();
  const linkSecret = getOrCreateLinkSecret(codeHash);
  const deviceName = "LINced Desktop";
  const os = "Windows";

  // Llamada al endpoint seguro (Cloud Function con rewrite en linced.web.app)
  let response;
  try {
    response = await fetch(VERIFY_ENDPOINT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code: rawCode,
        deviceId,
        deviceName,
        os,
        linkSecret,
      }),
    });
  } catch (networkErr) {
    throw new Error("No se pudo conectar con el servidor de LINced. Comprueba tu conexión a internet.");
  }

  const result = await response.json();

  if (!response.ok || !result.success) {
    const errorMsg = result.message || "No se pudo verificar el código de vinculación.";
    // Si el código es irrecuperable (expiró, revocado, agotó reintentos o dispositivo no activo),
    // limpiamos el secreto local para no dejar datos residuales.
    // Si fue un fallo temporal o de concurrencia, lo conservamos para reintento.
    if (
      result.error === "CODE_EXPIRED" ||
      result.error === "CODE_REVOKED" ||
      result.error === "TOO_MANY_RETRIES" ||
      result.error === "DEVICE_REVOKED" ||
      result.error === "MALFORMED_CODE"
    ) {
      clearLinkSecret(codeHash);
    }
    throw new Error(errorMsg);
  }

  if (!result.customToken) {
    throw new Error("El servidor no devolvió una credencial válida.");
  }

  try {
    // Autenticar nativamente en Firebase Authentication con el Custom Token oficial
    const userCredential = await signInWithCustomToken(auth, result.customToken);

    // Registrar fecha de vinculación local y limpiar el secreto temporal exitoso
    localStorage.setItem("linced_device_linked_at", new Date().toISOString());
    clearLinkSecret(codeHash);

    return userCredential.user;
  } catch (authErr) {
    // Si la autenticación falla definitivamente por un problema de cuenta irrecuperable
    // (ej. usuario deshabilitado o eliminado), limpiamos el secreto
    if (authErr.code === "auth/user-disabled" || authErr.code === "auth/user-not-found") {
      clearLinkSecret(codeHash);
    }
    // Ante fallos transitorios de red durante el handshake de Firebase Auth, conservamos el secreto
    throw authErr;
  }
}

/**
 * WEB: Obtiene la lista de computadoras vinculadas a la cuenta del usuario
 */
export async function getLinkedDevices(userId) {
  if (!userId) return [];
  try {
    const collRef = collection(db, "users", userId, "linked_devices");
    const q = query(collRef, orderBy("linkedAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn("[DeviceLinkService] Error cargando dispositivos:", err);
    return [];
  }
}

/**
 * WEB: Revoca el acceso de una computadora específica
 */
export async function revokeLinkedDevice(userId, deviceId) {
  if (!userId || !deviceId) return;
  const docRef = doc(db, "users", userId, "linked_devices", deviceId);
  await updateDoc(docRef, {
    status: "revoked",
    revokedAt: new Date().toISOString(),
  });
}

/**
 * DESKTOP: Escucha si la computadora actual ha sido revocada desde la Web
 */
export function listenToDeviceRevocation(userId, onRevoked) {
  if (!userId) return () => {};
  const deviceId = getOrCreateDeviceId();
  const docRef = doc(db, "users", userId, "linked_devices", deviceId);

  return onSnapshot(docRef, async (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      if (data.status === "revoked") {
        try {
          await signOut(auth);
        } catch (_) {}
        localStorage.removeItem("linced_device_linked_at");
        onRevoked?.();
      }
    }
  });
}
