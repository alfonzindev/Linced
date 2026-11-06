/* =========================================================
   FILE: src/components/tasks/TaskComments.jsx
   PURPOSE: Sistema de comentarios en tareas con autor, avatar,
   fecha/hora y opciones para editar o eliminar.
   ========================================================= */

import React, { useState } from "react";
import Avatar from "../common/Avatar";
import { timeAgo } from "../../utils/dateUtils";
import {
  MessageSquareIcon,
  XIcon,
  PencilIcon,
} from "../icons/Icons";

export default function TaskComments({
  comments = [],
  currentUser,
  profile,
  onAddComment,
  onEditComment,
  onDeleteComment,
}) {
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddComment({
      userId: currentUser?.uid || "anon",
      userName: profile?.displayName || currentUser?.displayName || "Usuario",
      userPhoto: profile?.photoURL || currentUser?.photoURL || "",
      text: text.trim(),
    });
    setText("");
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setEditingText(c.text);
  };

  const saveEdit = (commentId) => {
    if (editingText.trim()) {
      onEditComment(commentId, editingText.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="task-comments-section">
      <div className="comments-header">
        <div className="comments-title-wrap">
          <MessageSquareIcon size={16} />
          <strong>Comentarios</strong>
          <span className="text-muted">({comments.length})</span>
        </div>
      </div>

      <div className="comments-list">
        {comments.map((comment) => {
          const isMine = comment.userId === currentUser?.uid;
          return (
            <div key={comment.id} className="comment-bubble-row">
              <Avatar
                name={comment.userName}
                photoURL={comment.userPhoto}
                size={28}
              />
              <div className="comment-content-box">
                <div className="comment-meta">
                  <strong>{comment.userName}</strong>
                  <span className="text-muted">· {timeAgo(comment.createdAt)}</span>
                  {comment.editedAt && <small className="text-muted">(editado)</small>}
                </div>

                {editingId === comment.id ? (
                  <div className="comment-edit-row">
                    <textarea
                      className="input-field input-sm"
                      rows={2}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                    />
                    <div className="comment-edit-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => saveEdit(comment.id)}
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="comment-text">{comment.text}</p>
                )}

                {isMine && editingId !== comment.id && (
                  <div className="comment-hover-actions">
                    <button
                      type="button"
                      className="icon-btn icon-btn-sm"
                      title="Editar comentario"
                      onClick={() => startEdit(comment)}
                    >
                      <PencilIcon size={12} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-sm"
                      title="Eliminar comentario"
                      onClick={() => onDeleteComment(comment.id)}
                    >
                      <XIcon size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="comment-input-form">
        <textarea
          className="input-field"
          rows={2}
          placeholder="Escribe un comentario..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={!text.trim()}
          style={{ alignSelf: "flex-end" }}
        >
          Comentar
        </button>
      </form>
    </div>
  );
}
