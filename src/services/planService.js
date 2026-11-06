/* =========================================================
   FILE: src/services/planService.js
   PURPOSE: Gestión dinámica de planes de almacenamiento (BASIC,
   WAO, FULL) en Firestore. Permite que el Administrador modifique
   capacidades y reglas sin valores quemados en código.
   ========================================================= */

import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { DEFAULT_PLANS } from "../utils/constants";

const COLLECTION_NAME = "plans";

// Inicializa o sincroniza los planes en Firestore con los valores por defecto si no existen
export const initializePlans = async () => {
  try {
    const plansRef = collection(db, COLLECTION_NAME);
    const snap = await getDocs(plansRef);
    if (snap.empty) {
      for (const [key, planData] of Object.entries(DEFAULT_PLANS)) {
        await setDoc(doc(db, COLLECTION_NAME, key), {
          ...planData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    }
  } catch (error) {
    console.error("Error al inicializar planes en Firestore:", error);
  }
};

// Obtiene todos los planes activos
export const getPlans = async () => {
  try {
    const snap = await getDocs(collection(db, COLLECTION_NAME));
    if (snap.empty) {
      await initializePlans();
      return Object.values(DEFAULT_PLANS);
    }
    const plans = [];
    snap.forEach((d) => plans.push({ id: d.id, ...d.data() }));
    return plans;
  } catch (error) {
    console.warn("Fallback a planes predeterminados por error en Firestore:", error);
    return Object.values(DEFAULT_PLANS);
  }
};

// Obtiene un plan por su ID
export const getPlanById = async (planId = "basic") => {
  try {
    const planRef = doc(db, COLLECTION_NAME, planId);
    const snap = await getDoc(planRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() };
    }
    return DEFAULT_PLANS[planId] || DEFAULT_PLANS.basic;
  } catch (error) {
    return DEFAULT_PLANS[planId] || DEFAULT_PLANS.basic;
  }
};

// Actualiza la configuración de un plan desde Central
export const updatePlan = async (planId, updatedFields) => {
  try {
    const planRef = doc(db, COLLECTION_NAME, planId);
    await updateDoc(planRef, {
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

// Calcula la cuota máxima efectiva de un perfil (prioriza almacenamiento personalizado)
export const getEffectiveStorageLimit = (userProfile, plan) => {
  if (userProfile && typeof userProfile.customStorageLimitBytes === "number" && userProfile.customStorageLimitBytes > 0) {
    return userProfile.customStorageLimitBytes;
  }
  if (plan && typeof plan.storageLimitBytes === "number") {
    return plan.storageLimitBytes;
  }
  return DEFAULT_PLANS.basic.storageLimitBytes;
};
