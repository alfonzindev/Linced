/* =========================================================
   FILE: src/components/notes/NoteCard.jsx
   PURPOSE: Tarjeta de nota editable en línea con auto-guardado,
   estilo "sticky note" con color propio.
   ========================================================= */

import React, { useCallback, useState } from "react";
import { updateNoteField, deleteNote } from "../../services/noteService";
import { debounce } from "../../utils/debounce";
import { timeAgo } from "../../utils/dateUtils";
import { TrashIcon } from "../icons/Icons";

export default function NoteCard({ note, onDeleted, onChanged }) {
  const [data, setData] = useState(note);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(async (fields) => {
      try {
        await updateNoteField(note.id, fields);
        onChanged?.();
      } catch (err) {
        /* silencioso */
      }
    }, 800),
    [note.id]
  );

  const handleChange = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }));
    debouncedSave({ [field]: value });
  };

  const handleDelete = async () => {
    await deleteNote(note.id);
    onDeleted?.(note.id);
  };

  return (
    <div className="note-card" style={{ background: data.color || "#fef3c7" }}>
      <input
        className="note-title-input"
        value={data.title}
        onChange={(e) => handleChange("title", e.target.value)}
        placeholder="Título de la nota"
      />
      <textarea
        className="note-content-input"
        value={data.content}
        onChange={(e) => handleChange("content", e.target.value)}
        placeholder="Escribe aquí..."
        rows={6}
      />
      <div className="note-card-footer">
        <span>{timeAgo(data.updatedAt)}</span>
        {!confirmDelete ? (
          <button className="note-delete-btn" onClick={() => setConfirmDelete(true)} title="Eliminar nota">
            <TrashIcon size={14} />
          </button>
        ) : (
          <span className="note-confirm-delete">
            <button onClick={handleDelete}>Sí</button>
            <button onClick={() => setConfirmDelete(false)}>No</button>
          </span>
        )}
      </div>
    </div>
  );
}
