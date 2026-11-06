/*
  FILE: src/index.js
  PURPOSE: Punto de entrada de la aplicación. Además de montar React,
  define el título de la pestaña del navegador y el favicon oficial
  de LINced usando el logo de la marca.
*/

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { LOGO_URL } from './utils/constants';

// Título de la pestaña
document.title = 'LINced';

// Favicon dinámico (evita tener que tocar public/index.html)
const applyFavicon = () => {
  const existingIcons = document.querySelectorAll("link[rel*='icon']");
  existingIcons.forEach((el) => el.parentNode.removeChild(el));

  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/png';
  link.href = LOGO_URL;
  document.head.appendChild(link);
};
applyFavicon();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
