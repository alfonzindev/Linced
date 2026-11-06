/*
  FILE: src/services/shareService.js
  PURPOSE: Gestión del enlace público "Mi portafolio" — un único
  enlace por usuario que expone una selección de proyectos como
  página pública de solo proyectos (sin el resto de LINced).

  Diseño de seguridad: la página pública NUNCA lee la colección
  "projects" directamente. Al generar o actualizar el enlace, se
  copia una instantánea (snapshot) de los proyectos elegidos dentro
  del propio documento "shares/{shareId}", que es el único documento
  con lectura pública (ver reglas de Firestore sugeridas). Esto evita
  tener que exponer públicamente la colección de proyectos real.

  El modo "Editor" no escribe jamás sobre los proyectos reales del
  propietario: un visitante con permiso de edición solo puede dejar
  una "sugerencia" sobre el snapshot público. El propietario decide
  si la aplica a su proyecto real (applyEditorSuggestion) o la
  descarta (discardEditorSuggestion) desde su propio panel.
*/

import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { updateProjectField } from "./projectService";

const COLLECTION_NAME = "shares";

const buildSnapshot = (projects, projectIds) =>
  projects
    .filter((p) => projectIds.includes(p.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.category,
      subtopic: p.subtopic,
      state: p.state,
      technologies: p.technologies || [],
      coverImage: p.coverImage || "",
      links: p.links || [],
      updatedAt: p.updatedAt,
      suggestion: null,
    }));

// Busca si el usuario ya tiene un enlace de portafolio creado
export const getShareForUser = async (userId) => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("ownerId", "==", userId));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const docSnap = snapshot.docs[0];
    return { id: docSnap.id, ...docSnap.data() };
  } catch (error) {
    throw error;
  }
};

// Crea (la primera vez) o actualiza el enlace de portafolio del usuario
export const saveShare = async (userId, ownerName, ownerPhotoURL, existingShareId, { active, role, projectIds, allProjects }) => {
  try {
    const projectsSnapshot = buildSnapshot(allProjects, projectIds);
    const payload = {
      ownerId: userId,
      ownerName: ownerName || "Usuario LINced",
      ownerPhotoURL: ownerPhotoURL || "",
      active,
      role,
      projectIds,
      projectsSnapshot,
      updatedAt: new Date().toISOString(),
    };

    if (existingShareId) {
      await updateDoc(doc(db, COLLECTION_NAME, existingShareId), payload);
      return existingShareId;
    }

    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...payload,
      createdAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const setShareActive = async (shareId, active) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, shareId), { active, updatedAt: new Date().toISOString() });
  } catch (error) {
    throw error;
  }
};

// Lectura pública (sin autenticación) del portafolio compartido
export const getPublicShare = async (shareId) => {
  try {
    const snap = await getDoc(doc(db, COLLECTION_NAME, shareId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    throw error;
  }
};

// Un visitante con rol "Editor" propone un cambio sobre un proyecto del snapshot público
export const submitEditorSuggestion = async (shareId, share, projectId, suggestion) => {
  try {
    const projectsSnapshot = share.projectsSnapshot.map((p) =>
      p.id === projectId
        ? { ...p, suggestion: { ...suggestion, suggestedAt: new Date().toISOString() } }
        : p
    );
    await updateDoc(doc(db, COLLECTION_NAME, shareId), { projectsSnapshot });
    return projectsSnapshot;
  } catch (error) {
    throw error;
  }
};

// El propietario aplica una sugerencia recibida al proyecto real
export const applyEditorSuggestion = async (shareId, share, projectId) => {
  try {
    const item = share.projectsSnapshot.find((p) => p.id === projectId);
    if (!item || !item.suggestion) return;

    await updateProjectField(projectId, {
      name: item.suggestion.name,
      description: item.suggestion.description,
    });

    const projectsSnapshot = share.projectsSnapshot.map((p) =>
      p.id === projectId
        ? { ...p, name: item.suggestion.name, description: item.suggestion.description, suggestion: null }
        : p
    );
    await updateDoc(doc(db, COLLECTION_NAME, shareId), { projectsSnapshot });
    return projectsSnapshot;
  } catch (error) {
    throw error;
  }
};

export const discardEditorSuggestion = async (shareId, share, projectId) => {
  try {
    const projectsSnapshot = share.projectsSnapshot.map((p) =>
      p.id === projectId ? { ...p, suggestion: null } : p
    );
    await updateDoc(doc(db, COLLECTION_NAME, shareId), { projectsSnapshot });
    return projectsSnapshot;
  } catch (error) {
    throw error;
  }
};
