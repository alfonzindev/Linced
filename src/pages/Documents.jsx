/* =========================================================
   FILE: src/pages/Documents.jsx
   PURPOSE: Vista "Documentos" — Explorador de archivos tipo Google Drive
   con identidad LINced: carpetas y subcarpetas jerárquicas,
   breadcrumbs, barra de almacenamiento por perfil, previsualizador,
   compartir mediante enlaces seguros y gestión de papelera.
   ========================================================= */

import React, { useCallback, useEffect, useState } from "react";
import DriveExplorer from "../components/documents/DriveExplorer";
import StorageUsageBar from "../components/documents/StorageUsageBar";
import {
  getUserFolders,
  getAllUserFolders,
  getUserFiles,
  createFolder,
  uploadFile,
  renameFolder,
  renameFile,
  moveFolder,
  moveFile,
  moveFolderToTrash,
  moveFileToTrash,
} from "../services/fileService";
import { getPlanById } from "../services/planService";

export default function Documents({
  user,
  profile,
  onProfileUpdated,
  showAlert,
  projects = [],
}) {
  const [currentFolder, setCurrentFolder] = useState(null); // null = raíz ("Mi Unidad")
  const [folderPath, setFolderPath] = useState([]); // [{ id, name }]
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [allFolders, setAllFolders] = useState([]);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState("");

  // Cargar datos de la carpeta actual
  const loadFolderContents = useCallback(async () => {
    if (!user) return;
    try {
      const [foldersData, filesData, allFoldersData, planData] = await Promise.all([
        getUserFolders(user.uid, currentFolder?.id || null),
        getUserFiles(user.uid, currentFolder?.id || null),
        getAllUserFolders(user.uid),
        getPlanById(profile?.planId || "basic"),
      ]);
      setFolders(foldersData);
      setFiles(filesData);
      setAllFolders(allFoldersData);
      setPlan(planData);
    } catch (err) {
      showAlert?.("Error", "No se pudieron cargar los documentos.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, currentFolder, profile?.planId, showAlert]);

  useEffect(() => {
    loadFolderContents();
  }, [loadFolderContents]);

  // Navegación
  const handleNavigateToRoot = () => {
    setCurrentFolder(null);
    setFolderPath([]);
  };

  const handleNavigateToFolder = (targetFolder) => {
    // Si la carpeta ya está en la ruta (breadcrumb click), recortar la ruta hasta ella
    const existingIndex = folderPath.findIndex((f) => f.id === targetFolder.id);
    if (existingIndex >= 0) {
      setFolderPath(folderPath.slice(0, existingIndex + 1));
    } else {
      setFolderPath((prev) => [...prev, targetFolder]);
    }
    setCurrentFolder(targetFolder);
  };

  // Crear carpeta
  const handleCreateFolder = async (name, parentFolderId) => {
    try {
      await createFolder(user.uid, { name, parentFolderId });
      await loadFolderContents();
      onProfileUpdated?.();
      showAlert?.("Listo", `Carpeta "${name}" creada.`, "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo crear la carpeta.", "error");
    }
  };

  // Subir archivos individuales o múltiples
  const handleUploadFiles = async (fileList, targetFolderId) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    let successCount = 0;
    let failedCount = 0;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      setUploadProgressText(`Subiendo (${i + 1}/${fileList.length}): ${file.name}...`);
      try {
        await uploadFile(user.uid, file, targetFolderId);
        successCount++;
      } catch (err) {
        failedCount++;
        showAlert?.("Error al subir archivo", `${file.name}: ${err.message}`, "error");
      }
    }

    setUploading(false);
    setUploadProgressText("");
    await loadFolderContents();
    onProfileUpdated?.();

    if (successCount > 0) {
      showAlert?.(
        "Subida completada",
        `Se subieron ${successCount} archivo(s) correctamente.${failedCount > 0 ? ` (${failedCount} fallaron)` : ""}`,
        "success"
      );
    }
  };

  // Subir carpetas completas (lectura de FileList con webkitRelativePath)
  const handleUploadFolderFiles = async (fileList, targetFolderId) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadProgressText("Creando estructura de carpeta y subiendo archivos...");

    try {
      // 1. Extraer el nombre de la carpeta raíz del directorio seleccionado
      const firstPath = fileList[0].webkitRelativePath || fileList[0].name;
      const rootFolderName = firstPath.split("/")[0] || "Carpeta subida";

      // 2. Crear la carpeta contenedora en el nivel actual
      const rootFolderId = await createFolder(user.uid, {
        name: rootFolderName,
        parentFolderId: targetFolderId,
      });

      // 3. Subir todos los archivos dentro de esa carpeta creada
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        setUploadProgressText(`Subiendo archivo (${i + 1}/${fileList.length}): ${file.name}...`);
        await uploadFile(user.uid, file, rootFolderId).catch((err) => {
          console.warn("Error subiendo archivo de carpeta:", err);
        });
      }

      showAlert?.("Carpeta subida", `Se subió la carpeta "${rootFolderName}" con sus archivos.`, "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo completar la subida de la carpeta.", "error");
    } finally {
      setUploading(false);
      setUploadProgressText("");
      await loadFolderContents();
      onProfileUpdated?.();
    }
  };

  // Renombrar archivo o carpeta
  const handleRenameItem = async (item, isFolder, newName) => {
    try {
      if (isFolder) {
        await renameFolder(user.uid, item.id, newName);
      } else {
        await renameFile(user.uid, item.id, newName);
      }
      await loadFolderContents();
      showAlert?.("Renombrado", `Nombre actualizado a "${newName}".`, "success");
    } catch (err) {
      showAlert?.("Error", "No se pudo renombrar el elemento.", "error");
    }
  };

  // Mover archivo o carpeta
  const handleMoveItem = async (item, targetFolderId) => {
    try {
      if (item.isFolder || !item.size) {
        await moveFolder(user.uid, item.id, targetFolderId);
      } else {
        await moveFile(user.uid, item.id, targetFolderId);
      }
      await loadFolderContents();
      showAlert?.("Movido", `El elemento fue movido con éxito.`, "success");
    } catch (err) {
      showAlert?.("Error", err.message || "No se pudo mover el elemento.", "error");
    }
  };

  // Enviar a papelera
  const handleTrashItem = async (item, isFolder) => {
    try {
      if (isFolder) {
        await moveFolderToTrash(user.uid, item);
      } else {
        await moveFileToTrash(user.uid, item);
      }
      await loadFolderContents();
      onProfileUpdated?.();
      showAlert?.(
        "Enviado a la papelera",
        `"${item.name}" fue enviado a la papelera. Podrás restaurarlo en cualquier momento.`,
        "info"
      );
    } catch (err) {
      showAlert?.("Error", "No se pudo mover a la papelera.", "error");
    }
  };

  return (
    <div className="documents-page fade-in">
      <div className="page-header">
        <div>
          <h1>Documentos</h1>
          <p className="text-muted">
            Tu explorador de archivos y carpetas con almacenamiento en la nube.
          </p>
        </div>
      </div>

      {/* Barra de almacenamiento por perfil */}
      <StorageUsageBar profile={profile} plan={plan} />

      {/* Explorador tipo Drive */}
      {loading ? (
        <div className="full-page-loader" style={{ minHeight: "300px" }}>
          <span className="spinner" /> Cargando documentos...
        </div>
      ) : (
        <DriveExplorer
          currentFolder={currentFolder}
          folderPath={folderPath}
          folders={folders}
          files={files}
          allFolders={allFolders}
          profile={profile}
          userId={user?.uid}
          ownerName={profile?.displayName || user?.displayName}
          onNavigateToRoot={handleNavigateToRoot}
          onNavigateToFolder={handleNavigateToFolder}
          onCreateFolder={handleCreateFolder}
          onUploadFiles={handleUploadFiles}
          onUploadFolderFiles={handleUploadFolderFiles}
          onRenameItem={handleRenameItem}
          onMoveItem={handleMoveItem}
          onTrashItem={handleTrashItem}
          showAlert={showAlert}
          uploading={uploading}
          uploadProgressText={uploadProgressText}
        />
      )}
    </div>
  );
}
