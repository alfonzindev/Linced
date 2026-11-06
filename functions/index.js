/* =========================================================
   FILE: functions/index.js
   PURPOSE: Cloud Function segura para validación de Device
   Linking y emisión de Firebase Custom Tokens para LINced Desktop.
   ========================================================= */

const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const crypto = require("crypto");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Normaliza y calcula el hash SHA-256 de un código de vinculación.
 * Elimina espacios, prefijo 'LIN-' o guiones intermedios.
 */
function hashNormalizedCode(rawCode) {
  if (!rawCode || typeof rawCode !== "string") return null;
  const cleaned = rawCode
    .trim()
    .toUpperCase()
    .replace(/^LIN-?/i, "")
    .replace(/[^23456789ABCDEFGHJKMNPQRSTVWXYZ0-9]/g, "");

  if (cleaned.length < 6) return null;
  return crypto.createHash("sha256").update(cleaned).digest("hex");
}

/**
 * Comparación en tiempo constante para hashes SHA-256 (mitiga timing attacks).
 * Valida que ambos hashes sean strings de exactamente 64 caracteres hexadecimales.
 */
function safeCompareHash(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  // Ambos deben tener exactamente 64 caracteres hexadecimales (256 bits en hex)
  if (a.length !== 64 || b.length !== 64) return false;
  if (!/^[0-9a-f]{64}$/i.test(a) || !/^[0-9a-f]{64}$/i.test(b)) return false;
  try {
    const bufA = Buffer.from(a, "hex");
    const bufB = Buffer.from(b, "hex");
    if (bufA.length !== 32 || bufB.length !== 32) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch (_) {
    return false;
  }
}

exports.verifyDeviceLinkCode = onRequest(
  {
    cors: true,
    region: "us-central1"
  },
  async (req, res) => {
  // Manejo de CORS
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "METHOD_NOT_ALLOWED", message: "Método no permitido" });
    return;
  }

  const { code, deviceId, deviceName, os, linkSecret } = req.body || {};

  if (!code || typeof code !== "string" || !deviceId || typeof deviceId !== "string") {
    res.status(400).json({
      error: "MISSING_PARAMETERS",
      message: "Se requiere el código de vinculación y el identificador de dispositivo.",
    });
    return;
  }

  const clientSecret = typeof linkSecret === "string" ? linkSecret.trim() : null;
  const clientSecretHash = clientSecret && clientSecret.length >= 32
    ? crypto.createHash("sha256").update(clientSecret).digest("hex")
    : null;

  const codeHash = hashNormalizedCode(code);
  if (!codeHash) {
    res.status(400).json({
      error: "MALFORMED_CODE",
      message: "El formato del código no es válido.",
    });
    return;
  }

  const codeDocRef = db.collection("device_link_codes").doc(codeHash);
  const consumingAttemptId = crypto.randomUUID();

  try {
    let targetUserId = null;
    let targetUserEmail = null;

    // 1. Transacción atómica: verificar estado, expiración, intentos y adquirir bloqueo
    const acquireResult = await db.runTransaction(async (transaction) => {
      const docSnap = await transaction.get(codeDocRef);

      if (!docSnap.exists) {
        return { ok: false, error: "NOT_FOUND" };
      }

      const data = docSnap.data();

      // Verificar si ya fue consumido: evaluar ventana de reintento idempotente (60 segundos)
      if (data.status === "consumed") {
        const nowMs = Date.now();
        const expiresAtMs = data.expiresAt ? new Date(data.expiresAt).getTime() : 0;
        const consumedAtMs = data.consumedAt ? new Date(data.consumedAt).getTime() : 0;
        const isWithinWindow = consumedAtMs > 0 && (nowMs - consumedAtMs) <= 60000;
        const isNotExpired = expiresAtMs === 0 || nowMs <= expiresAtMs;
        const isSameDevice = data.consumedByDeviceId === deviceId;

        // Validación del secreto criptográfico de 256 bits (SHA-256)
        const isSecretValid = Boolean(
          clientSecretHash &&
          data.consumedBySecretHash &&
          safeCompareHash(clientSecretHash, data.consumedBySecretHash)
        );

        if (isWithinWindow && isNotExpired && isSameDevice && isSecretValid) {
          const targetUserId = data.userId;
          if (!targetUserId) {
            return { ok: false, error: "NO_USER_ASSOCIATED" };
          }

          // Límite de tasa para reintentos idempotentes (máx 3 reintentos en la ventana)
          const retryCount = data.retryCount || 0;
          if (retryCount >= 3) {
            return { ok: false, error: "TOO_MANY_RETRIES" };
          }

          // Validar que el dispositivo siga activo en users/{uid}/linked_devices/{deviceId}
          const deviceRef = db
            .collection("users")
            .doc(targetUserId)
            .collection("linked_devices")
            .doc(deviceId);

          const deviceSnap = await transaction.get(deviceRef);
          if (!deviceSnap.exists || deviceSnap.data().status !== "active") {
            return { ok: false, error: "DEVICE_NOT_ACTIVE" };
          }

          // Registrar el reintento para limitar abusos
          transaction.update(codeDocRef, {
            retryCount: retryCount + 1,
            lastRetryAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          return {
            ok: true,
            isRetry: true,
            targetUserId,
            targetUserEmail: data.userEmail || "",
            consumedAt: data.consumedAt,
          };
        }

        if (expiresAtMs > 0 && nowMs > expiresAtMs) {
          return { ok: false, error: "EXPIRED" };
        }

        return { ok: false, error: "ALREADY_CONSUMED" };
      }

      // Verificar si fue revocado previamente
      if (data.status === "revoked") {
        return { ok: false, error: "REVOKED" };
      }

      // Verificar intentos fallidos acumulados: actualizar a revoked y confirmar
      const currentAttempts = data.attempts || 0;
      if (currentAttempts >= 3) {
        transaction.update(codeDocRef, {
          status: "revoked",
          revokedReason: "excessive_attempts",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { ok: false, error: "TOO_MANY_ATTEMPTS" };
      }

      // Verificar expiración: actualizar a expired y confirmar
      const nowMs = Date.now();
      const expiresAtMs = data.expiresAt ? new Date(data.expiresAt).getTime() : 0;
      if (expiresAtMs > 0 && nowMs > expiresAtMs) {
        transaction.update(codeDocRef, {
          status: "expired",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { ok: false, error: "EXPIRED" };
      }

      // Control de concurrencia: si otro dispositivo está en proceso de consumo
      if (data.status === "consuming") {
        const consumingAtMs = data.consumingAt ? new Date(data.consumingAt).getTime() : 0;
        // Si el bloqueo tiene menos de 20 segundos, denegar intento concurrente
        if (consumingAtMs > 0 && (nowMs - consumingAtMs) < 20000) {
          return { ok: false, error: "CONCURRENT_PROCESSING" };
        }
        // Si pasaron más de 20s (ej. timeout de red), este intento puede tomar el relevo
      } else if (data.status !== "pending") {
        return { ok: false, error: "INVALID_STATUS" };
      }

      // Extraer UID auténtico asociado por el usuario en Web
      const targetUserId = data.userId;
      const targetUserEmail = data.userEmail || "";

      if (!targetUserId) {
        return { ok: false, error: "NO_USER_ASSOCIATED" };
      }

      // Adquisición atómica del bloqueo con ID único (fencing token) e incremento de intento
      transaction.update(codeDocRef, {
        status: "consuming",
        consumingAttemptId,
        consumingByDeviceId: deviceId,
        consumingAt: new Date().toISOString(),
        attempts: currentAttempts + 1,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        ok: true,
        targetUserId,
        targetUserEmail,
        previousAttempts: currentAttempts,
      };
    });

    if (!acquireResult.ok) {
      throw new Error(acquireResult.error);
    }

    targetUserId = acquireResult.targetUserId;
    targetUserEmail = acquireResult.targetUserEmail;
    const previousAttempts = acquireResult.previousAttempts;
    const nowIso = new Date().toISOString();

    // 1.1 Si es un reintento idempotente legítimo (ventana de 60s), emitir nuevo customToken
    // en memoria y retornar inmediatamente sin alterar el bloqueo ni recrear linked_devices
    if (acquireResult.isRetry) {
      const customToken = await admin.auth().createCustomToken(targetUserId, {
        deviceId,
        deviceLinked: true,
        linkedAt: acquireResult.consumedAt || nowIso,
      });

      res.status(200).json({
        success: true,
        customToken,
        message: "Dispositivo vinculado con éxito.",
      });
      return;
    }

    let customToken = null;

    // 2. Generar Custom Token oficial con Firebase Admin SDK
    try {
      customToken = await admin.auth().createCustomToken(targetUserId, {
        deviceId,
        deviceLinked: true,
        linkedAt: nowIso,
      });
    } catch (tokenErr) {
      console.error(`[verifyDeviceLinkCode] Fallo al generar Custom Token: ${tokenErr.message}`);
      // Rollback seguro: SOLO revertir si este intento todavía retiene su bloqueo
      // Restaura attempts al valor exacto previo para que un fallo técnico no penalice al usuario
      try {
        await db.runTransaction(async (rollbackTx) => {
          const snap = await rollbackTx.get(codeDocRef);
          if (
            snap.exists &&
            snap.data().status === "consuming" &&
            snap.data().consumingAttemptId === consumingAttemptId
          ) {
            rollbackTx.update(codeDocRef, {
              status: "pending",
              attempts: typeof previousAttempts === "number" ? previousAttempts : Math.max(0, (snap.data().attempts || 1) - 1),
              consumingAttemptId: admin.firestore.FieldValue.delete(),
              consumingByDeviceId: admin.firestore.FieldValue.delete(),
              consumingAt: admin.firestore.FieldValue.delete(),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          }
        });
      } catch (rollbackErr) {
        console.error(`[verifyDeviceLinkCode] Error durante rollback: ${rollbackErr.message}`);
      }
      throw tokenErr;
    }

    // 3. Finalización atómica con verificación de Fencing Token:
    // Solo marca "consumed" y registra el dispositivo si este intento AÚN posee el bloqueo
    const finalizeResult = await db.runTransaction(async (finalizeTx) => {
      const snap = await finalizeTx.get(codeDocRef);

      if (!snap.exists) {
        return { ok: false, error: "NOT_FOUND" };
      }

      const currentData = snap.data();
      if (
        currentData.status !== "consuming" ||
        currentData.consumingAttemptId !== consumingAttemptId
      ) {
        return { ok: false, error: "LOCK_LOST" };
      }

      // Sellar código como consumido definitivamente de un solo uso
      const finalizePayload = {
        status: "consumed",
        consumedAt: nowIso,
        consumedByDeviceId: deviceId,
        consumedByDeviceName: deviceName || "LINced Desktop",
        consumedByOS: os || "Windows",
        consumingAttemptId: admin.firestore.FieldValue.delete(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      if (clientSecretHash) {
        finalizePayload.consumedBySecretHash = clientSecretHash;
      }

      finalizeTx.update(codeDocRef, finalizePayload);

      // Registrar o actualizar dispositivo dentro de la misma transacción
      const deviceRef = db
        .collection("users")
        .doc(targetUserId)
        .collection("linked_devices")
        .doc(deviceId);

      finalizeTx.set(
        deviceRef,
        {
          deviceId,
          deviceName: deviceName || "LINced Desktop",
          os: os || "Windows",
          status: "active",
          linkedAt: nowIso,
          lastActiveAt: nowIso,
          userEmail: targetUserEmail,
        },
        { merge: true }
      );

      return { ok: true };
    });

    if (!finalizeResult.ok) {
      throw new Error(finalizeResult.error);
    }

    // Respuesta segura: solo se entrega el customToken
    res.status(200).json({
      success: true,
      customToken,
      message: "Dispositivo vinculado con éxito.",
    });
  } catch (err) {
    console.warn(`[verifyDeviceLinkCode] Fallo de vinculación: ${err.message}`);

    if (err.message === "NOT_FOUND") {
      res.status(404).json({ error: "INVALID_CODE", message: "El código no es válido o no existe." });
      return;
    }
    if (err.message === "ALREADY_CONSUMED") {
      res.status(400).json({ error: "CODE_ALREADY_USED", message: "Este código ya fue utilizado." });
      return;
    }
    if (err.message === "CONCURRENT_PROCESSING" || err.message === "LOCK_LOST") {
      res.status(409).json({ error: "CONCURRENT_PROCESSING", message: "Este código ya está siendo procesado por otro dispositivo." });
      return;
    }
    if (err.message === "EXPIRED") {
      res.status(400).json({ error: "CODE_EXPIRED", message: "Este código ha expirado (más de 10 minutos)." });
      return;
    }
    if (err.message === "REVOKED" || err.message === "TOO_MANY_ATTEMPTS") {
      res.status(429).json({ error: "CODE_REVOKED", message: "Este código ha sido invalidado por seguridad." });
      return;
    }
    if (err.message === "TOO_MANY_RETRIES") {
      res.status(429).json({ error: "TOO_MANY_RETRIES", message: "Se ha excedido el límite de reintentos para este código." });
      return;
    }
    if (err.message === "DEVICE_NOT_ACTIVE") {
      res.status(403).json({ error: "DEVICE_REVOKED", message: "Este dispositivo ya no se encuentra activo o ha sido desvinculado." });
      return;
    }

    res.status(500).json({
      error: "SERVER_ERROR",
      message: "Ocurrió un error verificando el código. Intenta nuevamente.",
    });
  }
});
