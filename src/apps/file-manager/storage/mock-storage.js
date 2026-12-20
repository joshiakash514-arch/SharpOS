const seed = [
  { id: "folder-documents", parentId: "root", name: "Documents", kind: "folder", modifiedAt: "2026-12-18T09:20:00.000Z" },
  { id: "folder-downloads", parentId: "root", name: "Downloads", kind: "folder", modifiedAt: "2026-12-19T16:05:00.000Z" },
  { id: "folder-pictures", parentId: "root", name: "Pictures", kind: "folder", modifiedAt: "2026-12-17T12:30:00.000Z" },
  { id: "folder-projects", parentId: "folder-documents", name: "Projects", kind: "folder", modifiedAt: "2026-12-16T14:10:00.000Z" },
  { id: "file-readme", parentId: "folder-documents", name: "Read me.txt", kind: "file", mimeType: "text/plain", size: 842, modifiedAt: "2026-12-18T09:22:00.000Z", preview: "Welcome to SharpOS.\n\nThis is sample content from the File Manager demo. No real device files are being accessed." },
  { id: "file-notes", parentId: "folder-documents", name: "Project notes.md", kind: "file", mimeType: "text/markdown", size: 2310, modifiedAt: "2026-12-19T10:15:00.000Z", preview: "# Project notes\n\n- Keep the UI modular\n- Connect storage through the host adapter\n- Validate every operation" },
  { id: "file-design", parentId: "folder-projects", name: "Design brief.pdf", kind: "file", mimeType: "application/pdf", size: 184320, modifiedAt: "2026-12-16T14:12:00.000Z" },
  { id: "file-image", parentId: "folder-pictures", name: "Sakura-wallpaper.png", kind: "file", mimeType: "image/png", size: 2488320, modifiedAt: "2026-12-17T12:31:00.000Z" },
  { id: "file-archive", parentId: "folder-downloads", name: "assets.zip", kind: "file", mimeType: "application/zip", size: 7340032, modifiedAt: "2026-12-19T16:06:00.000Z" },
  { id: "file-video", parentId: "folder-downloads", name: "Demo clip.mp4", kind: "file", mimeType: "video/mp4", size: 12582912, modifiedAt: "2026-12-19T16:09:00.000Z" }
];

export function createMockStorageAdapter() {
  const entries = seed.map(item => ({ ...item }));
  let nextId = 1;
  return Object.freeze({
    async listDirectory(parentId = "root") {
      return entries.filter(item => item.parentId === parentId).map(item => ({ ...item }));
    },
    async getEntry(id) {
      const item = entries.find(entry => entry.id === id);
      return item ? { ...item } : null;
    },
    async createFolder(parentId, name) {
      const cleanName = String(name).trim();
      if (!cleanName) throw new Error("A folder name is required.");
      if (entries.some(item => item.parentId === parentId && item.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) throw new Error("An item with that name already exists.");
      const item = { id: "mock-folder-" + nextId++, parentId, name: cleanName, kind: "folder", modifiedAt: new Date().toISOString() };
      entries.push(item);
      return { ...item };
    },
    async rename(id, name) {
      const item = entries.find(entry => entry.id === id);
      if (!item) throw new Error("This item is no longer available.");
      const cleanName = String(name).trim();
      if (!cleanName) throw new Error("A name is required.");
      if (entries.some(other => other.id !== id && other.parentId === item.parentId && other.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) throw new Error("An item with that name already exists.");
      item.name = cleanName;
      item.modifiedAt = new Date().toISOString();
      return { ...item };
    },
    async delete(id) {
      const item = entries.find(entry => entry.id === id);
      if (!item) throw new Error("This item is no longer available.");
      if (item.kind === "folder" && entries.some(entry => entry.parentId === id)) throw new Error("This demo only deletes empty folders.");
      entries.splice(entries.indexOf(item), 1);
      return { success: true };
    },
    async readPreview(id) {
      const item = entries.find(entry => entry.id === id);
      if (!item || item.kind !== "file") throw new Error("Preview is unavailable.");
      return item.preview || "No text preview is available for this sample file.";
    }
  });
}
