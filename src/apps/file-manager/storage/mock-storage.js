const seed = [
  { id: "folder-documents", parentId: "root", name: "Documents", kind: "folder", modifiedAt: "2026-12-18T09:20:00.000Z" },
  { id: "folder-downloads", parentId: "root", name: "Downloads", kind: "folder", modifiedAt: "2026-12-19T16:05:00.000Z" },
  { id: "folder-pictures", parentId: "root", name: "Pictures", kind: "folder", modifiedAt: "2026-12-17T12:30:00.000Z" },
  { id: "folder-projects", parentId: "folder-documents", name: "Projects", kind: "folder", modifiedAt: "2026-12-16T14:10:00.000Z" },
  { id: "file-readme", parentId: "folder-documents", name: "Read me.txt", kind: "file", mimeType: "text/plain", size: 842, modifiedAt: "2026-12-18T09:22:00.000Z", preview: "Welcome to SharpOS.\\n\\nThis is sample content from the File Manager demo. No real device files are being accessed." },
  { id: "file-notes", parentId: "folder-documents", name: "Project notes.md", kind: "file", mimeType: "text/markdown", size: 2310, modifiedAt: "2026-12-19T10:15:00.000Z", preview: "# Project notes\\n\\n- Keep the UI modular\\n- Connect storage through the host adapter\\n- Validate every operation" },
  { id: "file-design", parentId: "folder-projects", name: "Design brief.pdf", kind: "file", mimeType: "application/pdf", size: 184320, modifiedAt: "2026-12-16T14:12:00.000Z" },
  { id: "file-image", parentId: "folder-pictures", name: "Sakura-wallpaper.png", kind: "file", mimeType: "image/png", size: 2488320, modifiedAt: "2026-12-17T12:31:00.000Z" },
  { id: "file-archive", parentId: "folder-downloads", name: "assets.zip", kind: "file", mimeType: "application/zip", size: 7340032, modifiedAt: "2026-12-19T16:06:00.000Z" },
  { id: "file-video", parentId: "folder-downloads", name: "Demo clip.mp4", kind: "file", mimeType: "video/mp4", size: 12582912, modifiedAt: "2026-12-19T16:09:00.000Z" }
];

export function createMockStorageAdapter() {
  const entries = seed.map(item => ({ ...item }));
  const trash = [];
  let nextId = 1;
  const find = id => entries.find(item => item.id === id);
  const descendants = id => {
    const result = [];
    const visit = parentId => entries.filter(item => item.parentId === parentId).forEach(item => { result.push(item); if (item.kind === "folder") visit(item.id); });
    visit(id);
    return result;
  };
  const uniqueName = (parentId, name, ignoreId) => entries.some(item => item.parentId === parentId && item.id !== ignoreId && item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  const cleanName = name => { const value = String(name).trim(); if (!value) throw new Error("A name is required."); return value; };
  const cloneTree = (source, parentId) => {
    const copy = { ...source, id: "mock-copy-" + nextId++, parentId, modifiedAt: new Date().toISOString() };
    entries.push(copy);
    if (source.kind === "folder") entries.filter(item => item.parentId === source.id).slice().forEach(child => cloneTree(child, copy.id));
    return copy;
  };
  return Object.freeze({
    async listDirectory(parentId = "root") { return entries.filter(item => item.parentId === parentId).map(item => ({ ...item })); },
    async getEntry(id) { const item = find(id); return item ? { ...item } : null; },
    async createFolder(parentId, name) {
      const value = cleanName(name);
      const parent = parentId === "root" ? null : find(parentId);
      if (parentId !== "root" && (!parent || parent.kind !== "folder")) {
        throw new Error("Choose an existing folder as the destination.");
      }
      if (uniqueName(parentId, value)) throw new Error("An item with that name already exists.");
      const item = { id: "mock-folder-" + nextId++, parentId, name: value, kind: "folder", modifiedAt: new Date().toISOString() };
      entries.push(item); return { ...item };
    },
    async rename(id, name) {
      const item = find(id); if (!item) throw new Error("This item is no longer available.");
      const value = cleanName(name);
      if (uniqueName(item.parentId, value, id)) throw new Error("An item with that name already exists.");
      item.name = value; item.modifiedAt = new Date().toISOString(); return { ...item };
    },
    async copy(id, destinationId) {
      const source = find(id);
      if (!source || (destinationId !== "root" && !find(destinationId))) throw new Error("Source or destination is unavailable.");
      if (destinationId !== "root" && find(destinationId).kind !== "folder") throw new Error("Choose a folder as the destination.");
      if (source.kind === "folder" && (destinationId === source.id || descendants(source.id).some(item => item.id === destinationId))) throw new Error("A folder cannot be copied into itself.");
      if (uniqueName(destinationId, source.name)) throw new Error("An item with that name already exists in the destination.");
      return { ...cloneTree(source, destinationId) };
    },
    async move(id, destinationId) {
      const source = find(id);
      if (!source || (destinationId !== "root" && !find(destinationId))) throw new Error("Source or destination is unavailable.");
      if (destinationId !== "root" && find(destinationId).kind !== "folder") throw new Error("Choose a folder as the destination.");
      if (source.parentId === destinationId) return { ...source };
      if (source.kind === "folder" && (destinationId === source.id || descendants(source.id).some(item => item.id === destinationId))) throw new Error("A folder cannot be moved into itself.");
      if (uniqueName(destinationId, source.name, id)) throw new Error("An item with that name already exists in the destination.");
      source.parentId = destinationId; source.modifiedAt = new Date().toISOString(); return { ...source };
    },
    async delete(id) {
      const item = find(id); if (!item) throw new Error("This item is no longer available.");
      const subtree = [item, ...descendants(id)];
      const trashedAt = new Date().toISOString();
      subtree.forEach(entry => { trash.push({ ...entry, originalParentId: entry.parentId, trashedAt }); entries.splice(entries.findIndex(candidate => candidate.id === entry.id), 1); });
      return { success: true, count: subtree.length };
    },
    async listTrash() { return trash.filter(item => !trash.some(parent => parent.id === item.parentId)).map(item => ({ ...item })); },
    async restore(id) {
      const item = trash.find(entry => entry.id === id); if (!item) throw new Error("This trash item is no longer available.");
      const parentExists = item.originalParentId === "root" || entries.some(entry => entry.id === item.originalParentId && entry.kind === "folder");
      const parentId = parentExists ? item.originalParentId : "root";
      if (uniqueName(parentId, item.name)) throw new Error("A same-named item already exists. Rename or move the existing item first.");
      const subtree = trash.filter(entry => entry.id === id || entry.parentId === id || trash.some(parent => parent.id === entry.parentId && parent.id === id));
      const ids = new Set([id, ...descendantsInTrash(id)]);
      trash.filter(entry => ids.has(entry.id)).forEach(entry => {
        const restored = { ...entry, parentId: entry.id === id ? parentId : entry.parentId, modifiedAt: new Date().toISOString() };
        delete restored.originalParentId; delete restored.trashedAt; entries.push(restored);
      });
      for (let index = trash.length - 1; index >= 0; index--) if (ids.has(trash[index].id)) trash.splice(index, 1);
      return { ...find(id) };
    },
    async permanentlyDelete(id) {
      if (!trash.some(entry => entry.id === id)) throw new Error("This trash item is no longer available.");
      const ids = new Set([id, ...descendantsInTrash(id)]);
      for (let index = trash.length - 1; index >= 0; index--) if (ids.has(trash[index].id)) trash.splice(index, 1);
      return { success: true, count: ids.size };
    },
    async emptyTrash() { const count = trash.length; trash.splice(0); return { success: true, count }; },
    async readPreview(id) { const item = find(id); if (!item || item.kind !== "file") throw new Error("Preview is unavailable."); return item.preview || "No text preview is available for this sample file."; }
  });
  function descendantsInTrash(id) {
    const result = [];
    const visit = parentId => trash.filter(item => item.parentId === parentId).forEach(item => { result.push(item.id); if (item.kind === "folder") visit(item.id); });
    visit(id); return result;
  }
}
