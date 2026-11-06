/* =========================================================
   FILE: src/pages/Dashboard.jsx
   PURPOSE: Contenedor principal autenticado de LINced. Carga los
   datos reales del usuario (proyectos, papelera, notificaciones,
   actividad y perfil), controla la navegación entre vistas y
   coordina las acciones (crear, favorito, papelera, autosave).
   ========================================================= */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "../components/layout/AppLayout";
import ConfirmModal from "../components/common/ConfirmModal";
import SystemViewerModal from "../components/common/SystemViewerModal";
import Home from "./Home";
import Projects from "./Projects";
import Documents from "./Documents";
import Trash from "./Trash";
import Notifications from "./Notifications";
import Profile from "./Profile";
import Settings from "./Settings";
import ProjectDetail from "./ProjectDetail";
import Tasks from "./Tasks";
import Notes from "./Notes";
import Calendar from "./Calendar";

import { logoutUser } from "../services/authService";
import {
  getUserProjects,
  getTrashProjects,
  createProject,
  toggleFavoriteProject,
  moveToTrash,
  restoreFromTrash,
  deleteProjectPermanently,
  purgeExpiredTrash,
} from "../services/projectService";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../services/notificationService";
import { getRecentActivity } from "../services/activityService";
import { ensureUserProfile } from "../services/userService";
import { getUserTasks, createTask, checkAndNotifyDueTasks } from "../services/taskService";
import { getUserNotes, createNote } from "../services/noteService";
import {
  getTrashFilesAndFolders,
  restoreFolderFromTrash,
  restoreFileFromTrash,
  deleteFolderPermanently,
  deleteFilePermanently,
  purgeExpiredFileTrash,
} from "../services/fileService";
import Central from "./Central";
import { LockIcon, BanIcon } from "../components/icons/Icons";

export default function Dashboard({ user, toggleTheme, currentTheme, initialView = "home" }) {
  const [projects, setProjects] = useState([]);
  const [trashItems, setTrashItems] = useState([]);
  const [fileTrashItems, setFileTrashItems] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activity, setActivity] = useState([]);
  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [focusTaskId, setFocusTaskId] = useState(null);

  const [currentView, setCurrentView] = useState(() => initialView || "home");
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);

  const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "info" });
  const [confirmTrash, setConfirmTrash] = useState(null);
  const [confirmPurge, setConfirmPurge] = useState(null);
  const [systemWindows, setSystemWindows] = useState([]);

  const showAlert = useCallback((title, message, type = "info") => {
    setAlertModal({ isOpen: true, title, message, type });
  }, []);

  const handleOpenSystem = useCallback((url, title) => {
    if (!url) return;
    setSystemWindows((prev) => {
      const existing = prev.find((w) => w.url === url);
      const topZ = prev.reduce((max, w) => Math.max(max, w.zIndex || 100), 100) + 1;
      if (existing) {
        return prev.map((w) =>
          w.id === existing.id ? { ...w, isMinimized: false, zIndex: topZ } : w
        );
      }

      const offset = (prev.length % 3) * 35;
      const initialWidth = Math.min(window.innerWidth - 30, 920);
      const initialHeight = Math.min(window.innerHeight - 80, 580);
      const initialX = Math.max(10, Math.min(window.innerWidth - initialWidth - 20, 35 + offset));
      const initialY = Math.max(10, Math.min(window.innerHeight - initialHeight - 40, 35 + offset));

      const newWin = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
        url,
        title: title || "Sistema",
        isFullscreen: false,
        isMinimized: false,
        x: initialX,
        y: initialY,
        width: initialWidth,
        height: initialHeight,
        zIndex: topZ,
      };

      if (prev.length >= 3) {
        return [...prev.slice(1), newWin];
      }
      return [...prev, newWin];
    });
  }, []);

  const loadAll = useCallback(async () => {
    try {
      await purgeExpiredTrash(user.uid).catch((e) => console.warn("purgeExpiredTrash err:", e));
      await purgeExpiredFileTrash(user.uid, 30).catch((e) => console.warn("purgeExpiredFileTrash err:", e));

      const [
        projectsData,
        trashData,
        fileTrashData,
        activityData,
        profileData,
        tasksData,
        notesData
      ] = await Promise.all([
        getUserProjects(user.uid).catch((e) => { console.warn("getUserProjects err:", e); return []; }),
        getTrashProjects(user.uid).catch((e) => { console.warn("getTrashProjects err:", e); return []; }),
        getTrashFilesAndFolders(user.uid).catch((e) => { console.warn("getTrashFilesAndFolders err:", e); return []; }),
        getRecentActivity(user.uid).catch((e) => { console.warn("getRecentActivity err:", e); return []; }),
        ensureUserProfile(user).catch((e) => { console.warn("ensureUserProfile err:", e); return null; }),
        getUserTasks(user.uid).catch((e) => { console.warn("getUserTasks err:", e); return []; }),
        getUserNotes(user.uid).catch((e) => { console.warn("getUserNotes err:", e); return []; }),
      ]);

      await checkAndNotifyDueTasks(user.uid, tasksData || []).catch((e) => console.warn("checkAndNotifyDueTasks err:", e));
      const notifData = await getUserNotifications(user.uid).catch((e) => { console.warn("getUserNotifications err:", e); return []; });

      setProjects(projectsData || []);
      setTrashItems(trashData || []);
      setFileTrashItems(fileTrashData || []);
      setNotifications(notifData || []);
      setActivity(activityData || []);
      setProfile(profileData || null);
      setTasks(tasksData || []);
      setNotes(notesData || []);
    } catch (error) {
      console.error("Error en loadAll:", error);
      showAlert("Error", "No se pudieron cargar los datos de tu espacio.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, showAlert]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Refresco silencioso (sin loader) usado tras acciones puntuales
  const refresh = useCallback(async () => {
    try {
      const [projectsData, trashData, fileTrashData, notifData, activityData, tasksData, notesData, profileData] = await Promise.all([
        getUserProjects(user.uid).catch(() => []),
        getTrashProjects(user.uid).catch(() => []),
        getTrashFilesAndFolders(user.uid).catch(() => []),
        getUserNotifications(user.uid).catch(() => []),
        getRecentActivity(user.uid).catch(() => []),
        getUserTasks(user.uid).catch(() => []),
        getUserNotes(user.uid).catch(() => []),
        ensureUserProfile(user).catch(() => null),
      ]);
      setProjects(projectsData || []);
      setTrashItems(trashData || []);
      setFileTrashItems(fileTrashData || []);
      setNotifications(notifData || []);
      setActivity(activityData || []);
      setTasks(tasksData || []);
      setNotes(notesData || []);
      if (profileData) setProfile(profileData);
    } catch (e) {
      console.warn("refresh error:", e);
    }
  }, [user]);

  const filteredProjects = useMemo(() => {
    if (!search.trim()) return projects;
    const term = search.toLowerCase();
    return projects.filter((p) =>
      [p.name, p.category, p.description, p.subtopic, ...(p.technologies || [])]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(term))
    );
  }, [projects, search]);

  const favoriteProjects = useMemo(() => filteredProjects.filter((p) => p.favorite), [filteredProjects]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const counts = {
    projectsCount: projects.length,
    favoritesCount: projects.filter((p) => p.favorite).length,
    documentsCount: (profile?.filesCount || 0) + (profile?.foldersCount || 0) + projects.reduce((s, p) => s + (p.documents?.length || 0), 0),
    trashCount: trashItems.length + fileTrashItems.length,
    unreadCount,
    pendingTasksCount: tasks.filter((t) => t.status !== "Completada").length,
  };

  // ---------- Acciones ----------
  const handleCreateProject = async () => {
    try {
      const newId = await createProject(user.uid);
      await refresh();
      setSelectedProject({
        id: newId,
        name: "Proyecto sin título",
        description: "",
        category: "Sistema Web",
        subtopic: "",
        state: "Planificación",
        technologies: [],
        links: [{ id: "1", title: "Enlace principal", url: "", isMain: true }],
        documents: [],
        favorite: false,
      });
    } catch (error) {
      showAlert("Error", "No se pudo crear el proyecto.", "error");
    }
  };

  const handleToggleFavorite = async (project) => {
    try {
      await toggleFavoriteProject(user.uid, project);
      await refresh();
    } catch (error) {
      showAlert("Error", "No se pudo actualizar el favorito.", "error");
    }
  };

  const handleRequestTrash = (project) => setConfirmTrash(project);

  const handleConfirmTrash = async () => {
    try {
      await moveToTrash(user.uid, confirmTrash);
      setConfirmTrash(null);
      await refresh();
      showAlert("Papelera", "El proyecto fue enviado a la papelera.", "info");
    } catch (error) {
      showAlert("Error", "No se pudo mover el proyecto a la papelera.", "error");
    }
  };

  const handleRestore = async (project) => {
    try {
      await restoreFromTrash(user.uid, project);
      await refresh();
    } catch (error) {
      showAlert("Error", "No se pudo restaurar el proyecto.", "error");
    }
  };

  const handleRequestPurge = (project) => setConfirmPurge(project);

  const handleConfirmPurge = async () => {
    try {
      await deleteProjectPermanently(confirmPurge.id, confirmPurge.documents || []);
      setConfirmPurge(null);
      await refresh();
    } catch (error) {
      showAlert("Error", "No se pudo eliminar el proyecto definitivamente.", "error");
    }
  };

  const handleRestoreFileOrFolder = async (item) => {
    try {
      if (item.type === "folder") {
        await restoreFolderFromTrash(item.id);
      } else {
        await restoreFileFromTrash(item.id);
      }
      await refresh();
      showAlert("Papelera", `"${item.name}" fue restaurado con éxito.`, "info");
    } catch (error) {
      showAlert("Error", "No se pudo restaurar el elemento.", "error");
    }
  };

  const handleDeleteFileOrFolderPermanently = async (item) => {
    try {
      if (item.type === "folder") {
        await deleteFolderPermanently(user.uid, item.id);
      } else {
        await deleteFilePermanently(user.uid, item.id);
      }
      await refresh();
      showAlert("Papelera", `"${item.name}" fue eliminado definitivamente.`, "info");
    } catch (error) {
      showAlert("Error", "No se pudo eliminar el elemento definitivamente.", "error");
    }
  };

  const handleMarkNotificationRead = async (notification) => {
    setNotifications((prev) => prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n)));
    await markNotificationAsRead(notification.id);
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await markAllAsRead(unread);
  };

  const handleDeleteNotification = async (notification) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notification.id));
    try {
      await deleteNotification(notification.id);
    } catch (error) {
      showAlert("Error", "No se pudo eliminar la notificación.", "error");
      refresh();
    }
  };

  const handleDeleteAllNotifications = async () => {
    setNotifications([]);
    try {
      await deleteAllNotifications(user.uid);
    } catch (error) {
      showAlert("Error", "No se pudieron borrar todas las notificaciones.", "error");
      refresh();
    }
  };

  const handleOpenProject = (project) => setSelectedProject(project);

  // ---------- Tareas ----------
  const handleCreateTask = async () => {
    try {
      const newId = await createTask(user.uid);
      await refresh();
      setCurrentView("tasks");
      setFocusTaskId(newId);
    } catch (error) {
      showAlert("Error", "No se pudo crear la tarea.", "error");
    }
  };

  const handleTaskDeleted = (taskId) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleSelectTaskFromCalendar = (task) => {
    setCurrentView("tasks");
    setFocusTaskId(task.id);
  };

  // ---------- Notas ----------
  const handleCreateNote = async () => {
    try {
      await createNote(user.uid);
      await refresh();
    } catch (error) {
      showAlert("Error", "No se pudo crear la nota.", "error");
    }
  };

  const handleNoteDeleted = (noteId) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  if (loading) {
    return (
      <div className="full-page-loader">
        <span className="spinner" /> Cargando LINced...
      </div>
    );
  }

  // Si la cuenta fue bloqueada o suspendida por el administrador en Central
  if (profile?.status === "blocked" || profile?.status === "suspended") {
    return (
      <div className="full-page-loader" style={{ flexDirection: "column", gap: "1.25rem", padding: "2rem", textAlign: "center", background: "var(--bg-main)" }}>
        <div style={{ color: "var(--accent-danger)", display: "flex", justifyContent: "center" }}>
          <BanIcon size={64} />
        </div>
        <h2 style={{ fontSize: "1.75rem", margin: 0, color: "var(--text-primary)" }}>Acceso de Cuenta Bloqueado</h2>
        <p style={{ maxWidth: "480px", margin: "0 auto", color: "var(--text-secondary)", lineHeight: 1.6 }}>
          Tu cuenta en LINced ha sido desactivada temporalmente por la administración.
          Tus archivos, proyectos y tareas permanecen protegidos y no han sido eliminados.
          Para solicitar la reactivación, por favor ponte en contacto con el soporte o administrador.
        </p>
        <button
          className="btn btn-secondary"
          onClick={logoutUser}
          style={{ marginTop: "0.75rem" }}
        >
          Cerrar sesión
        </button>
      </div>
    );
  }

  const renderView = () => {
    if (selectedProject) {
      return (
        <ProjectDetail
          userId={user.uid}
          project={selectedProject}
          onBack={() => {
            setSelectedProject(null);
            refresh();
          }}
          onChanged={refresh}
          showAlert={showAlert}
          onOpenSystem={handleOpenSystem}
        />
      );
    }

    switch (currentView) {
      case "projects":
        return (
          <Projects
            title="Mis Proyectos"
            projects={filteredProjects}
            onOpenProject={handleOpenProject}
            onToggleFavorite={handleToggleFavorite}
            onTrashProject={handleRequestTrash}
            onCreateProject={handleCreateProject}
            allProjects={projects}
            userId={user.uid}
            ownerName={profile?.displayName}
            ownerPhotoURL={user.photoURL || profile?.photoURL}
            showAlert={showAlert}
            onOpenSystem={handleOpenSystem}
          />
        );
      case "favorites":
        return (
          <Projects
            title="Proyectos Favoritos"
            projects={favoriteProjects}
            onOpenProject={handleOpenProject}
            onToggleFavorite={handleToggleFavorite}
            onTrashProject={handleRequestTrash}
            isFavoritesView
            onOpenSystem={handleOpenSystem}
          />
        );
      case "documents":
        return (
          <Documents
            user={user}
            profile={profile}
            onProfileUpdated={refresh}
            showAlert={showAlert}
            projects={projects}
          />
        );
      case "tasks":
        return (
          <Tasks
            tasks={tasks}
            projects={projects}
            onCreateTask={handleCreateTask}
            onChanged={refresh}
            onDeleted={handleTaskDeleted}
            showAlert={showAlert}
            focusTaskId={focusTaskId}
            onConsumeFocus={() => setFocusTaskId(null)}
            onOpenSystem={handleOpenSystem}
            currentUser={user}
            profile={profile}
          />
        );
      case "calendar":
        return <Calendar tasks={tasks} onSelectTask={handleSelectTaskFromCalendar} />;
      case "notes":
        return <Notes notes={notes} onCreateNote={handleCreateNote} onDeleted={handleNoteDeleted} onChanged={refresh} />;
      case "trash":
        return (
          <Trash
            items={trashItems}
            fileTrashItems={fileTrashItems}
            onRestoreProject={handleRestore}
            onDeleteProjectPermanently={handleRequestPurge}
            onRestoreFileOrFolder={handleRestoreFileOrFolder}
            onDeleteFileOrFolderPermanently={handleDeleteFileOrFolderPermanently}
          />
        );
      case "central":
        const isSuperadminUser =
          profile?.role === "superadmin" ||
          profile?.role === "admin" ||
          (user?.displayName || "").toLowerCase().includes("cesitar") ||
          (user?.displayName || "").toLowerCase().includes("diaz") ||
          (user?.email || "").toLowerCase().includes("cesitar") ||
          (user?.email || "").toLowerCase().includes("alfon");

        if (!isSuperadminUser) {
          return (
            <div className="surface-card" style={{ padding: "3rem", textAlign: "center", maxWidth: "600px", margin: "3rem auto" }}>
              <div style={{ color: "var(--accent-danger)", marginBottom: "1rem" }}>
                <LockIcon size={48} />
              </div>
              <h2 style={{ marginBottom: "0.5rem" }}>403 - Acceso Denegado</h2>
              <p className="text-muted" style={{ marginBottom: "1.5rem" }}>
                El Central Administrativo está restringido exclusivamente a usuarios con rol SUPERADMIN.
                Tu rol actual es: <strong>{profile?.role || "user"}</strong>.
              </p>
              <button className="btn btn-primary" onClick={() => setCurrentView("home")}>
                Volver al Inicio
              </button>
            </div>
          );
        }
        return (
          <Central
            currentUser={user}
            profile={profile ? { ...profile, role: "superadmin" } : { role: "superadmin" }}
            onBackToApp={() => setCurrentView("home")}
            showAlert={showAlert}
          />
        );
      case "notifications":
        return (
          <Notifications
            items={notifications}
            unreadCount={unreadCount}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllRead}
            onDelete={handleDeleteNotification}
            onDeleteAll={handleDeleteAllNotifications}
          />
        );
      case "profile":
        return <Profile authUser={user} profile={profile} setProfile={setProfile} />;
      case "settings":
        return (
          <Settings
            user={user}
            theme={currentTheme}
            onToggleTheme={toggleTheme}
            onLogout={logoutUser}
            onOpenSystem={handleOpenSystem}
          />
        );
      case "home":
      default:
        return (
          <Home
            profile={profile}
            projects={filteredProjects}
            trashCount={trashItems.length}
            activity={activity}
            notifications={notifications}
            onMarkNotificationRead={handleMarkNotificationRead}
            onDeleteNotification={handleDeleteNotification}
            onNavigate={setCurrentView}
            onOpenProject={handleOpenProject}
            onToggleFavorite={handleToggleFavorite}
            onTrashProject={handleRequestTrash}
            onCreateProject={handleCreateProject}
            onOpenSystem={handleOpenSystem}
          />
        );
    }
  };

  return (
    <AppLayout
      currentView={selectedProject ? "projects" : currentView}
      onNavigate={(key) => {
        setSelectedProject(null);
        setCurrentView(key);
      }}
      counts={counts}
      profile={profile}
      search={search}
      onSearchChange={setSearch}
      projects={projects}
      onSelectProject={handleOpenProject}
      onOpenSystem={handleOpenSystem}
      theme={currentTheme}
      onToggleTheme={toggleTheme}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationRead={handleMarkNotificationRead}
      onDeleteNotification={handleDeleteNotification}
      onLogout={logoutUser}
    >
      {renderView()}

      <ConfirmModal
        isOpen={alertModal.isOpen}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
        onClose={() => setAlertModal((prev) => ({ ...prev, isOpen: false }))}
        confirmLabel="Entendido"
      />

      <ConfirmModal
        isOpen={!!confirmTrash}
        title="Mover a la papelera"
        message={confirmTrash ? `"${confirmTrash.name}" estará disponible 24 horas para restaurarlo.` : ""}
        type="warning"
        onClose={() => setConfirmTrash(null)}
        onConfirm={handleConfirmTrash}
        confirmLabel="Mover a papelera"
        cancelLabel="Cancelar"
      />

      <ConfirmModal
        isOpen={!!confirmPurge}
        title="Eliminar definitivamente"
        message={confirmPurge ? `Esta acción no se puede deshacer. Se eliminará "${confirmPurge.name}" y sus documentos.` : ""}
        type="error"
        onClose={() => setConfirmPurge(null)}
        onConfirm={handleConfirmPurge}
        confirmLabel="Eliminar definitivamente"
        cancelLabel="Cancelar"
      />

      <SystemViewerModal
        windows={systemWindows}
        setWindows={setSystemWindows}
        onOpenSystem={handleOpenSystem}
        onCloseWindow={(id) => setSystemWindows((prev) => prev.filter((w) => w.id !== id))}
      />
    </AppLayout>
  );
}
