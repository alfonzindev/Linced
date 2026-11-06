/* 
  Nombre: debounce.js
  Función: Retrasa la ejecución de una función para evitar guardar en Firestore a cada segundo mientras el usuario escribe.
*/

export function debounce(func, wait) {
  let timeout;
  return function (...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), wait);
  };
}