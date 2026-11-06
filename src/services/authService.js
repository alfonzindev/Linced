/*
  FILE: src/services/authService.js
  PURPOSE: Maneja las funciones de autenticación con Firebase (Google,
  correo/contraseña, cierre de sesión) y asegura que cada usuario
  tenga su propio documento de perfil en Firestore.
*/

import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth, googleProvider } from "../firebase/firebaseConfig";
import { ensureUserProfile } from "./userService";

// Iniciar sesión con Google
export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(result.user);
    return result.user;
  } catch (error) {
    throw error;
  }
};

// Registrarse con correo y contraseña
export const registerWithEmail = async (email, password) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await ensureUserProfile(result.user);
    return result.user;
  } catch (error) {
    throw error;
  }
};

// Iniciar sesión con correo y contraseña
export const loginWithEmail = async (email, password) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    await ensureUserProfile(result.user);
    return result.user;
  } catch (error) {
    throw error;
  }
};

// Recuperar contraseña
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
    return true;
  } catch (error) {
    throw error;
  }
};

// Cerrar sesión
export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};
