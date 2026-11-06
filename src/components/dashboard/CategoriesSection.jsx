/* =========================================================
   FILE: src/components/dashboard/CategoriesSection.jsx
   PURPOSE: Sección "Categorías" — agrupa los proyectos reales del
   usuario por categoría y permite acceso rápido filtrando por ella.
   ========================================================= */

import React, { useMemo } from "react";
import { getCategoryIcon } from "../../utils/constants";

export default function CategoriesSection({ projects, onSelectCategory }) {
  const categories = useMemo(() => {
    const map = new Map();
    projects.forEach((p) => {
      const name = p.category || "Sin categoría";
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [projects]);

  return (
    <div className="surface-card categories-card">
      <div className="section-heading">
        <h2>Categorías</h2>
      </div>

      {categories.length === 0 ? (
        <p className="text-muted" style={{ fontSize: "0.85rem" }}>
          Aún no tienes categorías. Se crearán automáticamente al organizar tus proyectos.
        </p>
      ) : (
        <div className="categories-list">
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.name);
            return (
              <button key={cat.name} className="category-item" onClick={() => onSelectCategory(cat.name)}>
                <span className="category-item-icon">
                  <Icon size={17} />
                </span>
                <span className="category-item-info">
                  <span className="category-item-name">{cat.name}</span>
                  <span className="category-item-count">
                    {cat.count} {cat.count === 1 ? "proyecto" : "proyectos"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
