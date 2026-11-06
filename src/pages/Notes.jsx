/* =========================================================
   FILE: src/pages/Notes.jsx
   PURPOSE: Vista "Notas" — cuaderno rápido de apuntes con
   auto-guardado, independiente de los proyectos.
   ========================================================= */

import React from "react";
import NoteCard from "../components/notes/NoteCard";
import EmptyState from "../components/common/EmptyState";
import { PlusIcon, NoteIcon } from "../components/icons/Icons";

export default function Notes({ notes, onCreateNote, onDeleted, onChanged }) {
  return (
    <div className="notes-page fade-in">
      <div className="page-header">
        <div>
          <h1>Notas</h1>
          <p className="text-muted">{notes.length} {notes.length === 1 ? "nota guardada" : "notas guardadas"}.</p>
        </div>
        <button className="btn btn-primary" onClick={onCreateNote}>
          <PlusIcon size={16} /> Nueva nota
        </button>
      </div>

      {notes.length === 0 ? (
        <EmptyState icon={NoteIcon} title="Sin notas todavía" description="Crea tu primer apunte rápido." />
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} onDeleted={onDeleted} onChanged={onChanged} />
          ))}
        </div>
      )}
    </div>
  );
}
