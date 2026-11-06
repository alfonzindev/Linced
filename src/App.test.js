/* =========================================================
   FILE: src/App.test.js
   PURPOSE: Prueba mínima de humo — verifica que la app monta sin
   lanzar errores antes de que Firebase resuelva el estado de auth.
   ========================================================= */

import { render, screen } from "@testing-library/react";
import App from "./App";

test("muestra el loader inicial mientras se resuelve la sesión", () => {
  render(<App />);
  const loader = screen.getByText(/Cargando LINced/i);
  expect(loader).toBeInTheDocument();
});
