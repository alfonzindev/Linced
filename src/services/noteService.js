/*
  FILE: src/services/noteService.js
  PURPOSE: Gestión de notas personales con auto-guardado, con
  posibilidad de vincularlas opcionalmente a un proyecto.
*/

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const COLLECTION_NAME = "notes";

const NOTE_COLORS = ["#fef3c7", "#dbeafe", "#dcfce7", "#fee2e2", "#ede9fe", "#ffe4e6"];

export const createNote = async (userId) => {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      title: "Nueva nota",
      content: "",
      color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
      projectId: null,
      projectName: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const getUserNotes = async (userId) => {
  try {
    const q = query(collection(db, COLLECTION_NAME), where("userId", "==", userId));
    const snapshot = await getDocs(q);
    const notes = [];
    snapshot.forEach((docSnap) => notes.push({ id: docSnap.id, ...docSnap.data() }));
    return notes.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  } catch (error) {
    throw error;
  }
};

export const updateNoteField = async (noteId, updatedFields) => {
  try {
    await updateDoc(doc(db, COLLECTION_NAME, noteId), {
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

export const deleteNote = async (noteId) => {
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, noteId));
  } catch (error) {
    throw error;
  }
};
