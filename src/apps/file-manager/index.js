import "./file-manager.css";
import { createMockStorageAdapter } from "./storage/mock-storage.js";
import { getSelectableEntry } from "./selection.js";

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const formatSize = bytes => bytes < 1024 ? bytes + " B" : bytes < 1048576 ? (bytes / 1024).toFixed(1) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
const formatDate = value => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
const iconFor = item => item.kind === "folder" ? "▰" : item.mimeType?.startsWith("image/") ? "▧" : item.mimeType?.startsWith("video/") ? "▷" : item.mimeType?.includes("zip") ? "▤" : "▱";
const emptyDetails = '<div class="fm-details-empty"><span>▱</span><strong>Select an item</strong><p>Choose a file or folder to see its details and actions.</p></div>';

export function mountFileManager(container, storage = createMockStorageAdapter()) {
  let currentFolder = "root", breadcrumbs = [{ id: "root", name: "My files" }];
  let query = "", sort = "name", view = "grid", selected = null, entries = [], showingTrash = false;
  container.innerHTML = '<section class="file-manager" aria-labelledby="fm-title"><header class="fm-header"><div><span class="eyebrow">FIRST-PARTY MINI-APP · DEMO</span><h2 id="fm-title">File Manager</h2><p>Browse and organize your files in one place.</p></div><span class="fm-demo-badge">MOCK FILES</span></header><div class="fm-demo-notice"><span aria-hidden="true">ⓘ</span><span>Demo data only. These are sample files, not files on your computer or Android device.</span></div><div class="fm-toolbar"><label class="fm-search"><span aria-hidden="true">⌕</span><input type="search" data-fm-search placeholder="Search this folder" aria-label="Search this folder"></label><button type="button" class="fm-primary" data-fm-create>＋ New folder</button><button type="button" class="fm-secondary" data-fm-trash>Recycle Bin</button></div><div class="fm-location"><div class="fm-breadcrumbs" data-fm-breadcrumbs></div><div class="fm-view-switch" role="group" aria-label="File layout"><button type="button" data-fm-view="grid" aria-pressed="true">▦</button><button type="button" data-fm-view="list" aria-pressed="false">☷</button></div></div><div class="fm-content"><section class="fm-browser"><div class="fm-list-head"><span data-fm-count>Items</span><label>Sort <select data-fm-sort><option value="name">Name</option><option value="modified">Last modified</option><option value="size">Size</option></select></label></div><div class="fm-items" data-fm-items></div><p class="fm-empty" data-fm-empty hidden>No items found in this folder.</p></section><aside class="fm-details" data-fm-details aria-live="polite">' + emptyDetails + '</aside></div><p class="fm-footnote">Storage adapter: mock · Android SAF and Core Platform storage are not connected.</p><dialog class="fm-dialog" data-fm-dialog><form method="dialog" data-fm-dialog-form><button type="button" class="fm-dialog-close" data-fm-dialog-cancel aria-label="Close">×</button><span class="eyebrow" data-fm-dialog-kicker>FILE MANAGER</span><h3 data-fm-dialog-title>New folder</h3><label class="fm-dialog-label" data-fm-dialog-label>Name<input data-fm-dialog-input maxlength="120" autocomplete="off"></label><label class="fm-dialog-label" data-fm-destination-wrap hidden>Destination<select data-fm-destination></select></label><p class="fm-dialog-error" data-fm-dialog-error role="alert"></p><div class="fm-dialog-actions"><button type="button" data-fm-dialog-cancel>Cancel</button><button type="submit" value="confirm" class="fm-primary" data-fm-dialog-confirm>Continue</button></div></form></dialog></section>';

  const $ = selector => container.querySelector(selector);
  const itemsNode = $("[data-fm-items]"), detailNode = $("[data-fm-details]"), searchNode = $("[data-fm-search]");
  const dialog = $("[data-fm-dialog]"), dialogInput = $("[data-fm-dialog-input]");
  let dialogAction = null, dialogItem = null;

  function showError(error) { detailNode.innerHTML = '<div class="fm-error" role="alert">' + escapeHtml(error?.message || "Something went wrong.") + '</div>'; }
  async function refresh() {
    try { entries = showingTrash ? await storage.listTrash() : await storage.listDirectory(currentFolder); render(); }
    catch (error) { showError(error); }
  }
  function render() {
    $("[data-fm-breadcrumbs]").innerHTML = showingTrash
      ? '<strong>Recycle Bin</strong>'
      : breadcrumbs.map((crumb, index) => '<button type="button" data-fm-breadcrumb="' + index + '" ' + (index === breadcrumbs.length - 1 ? 'aria-current="page"' : '') + '>' + escapeHtml(crumb.name) + '</button>' + (index < breadcrumbs.length - 1 ? '<span aria-hidden="true">/</span>' : '')).join("");
    const filtered = entries.filter(item => item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a, b) => sort === "modified" ? new Date(b.modifiedAt) - new Date(a.modifiedAt) : sort === "size" ? (b.size || 0) - (a.size || 0) : (a.kind === b.kind ? 0 : a.kind === "folder" ? -1 : 1) || a.name.localeCompare(b.name));
    $("[data-fm-count]").textContent = filtered.length + (filtered.length === 1 ? " item" : " items");
    itemsNode.classList.toggle("is-list", view === "list");
    itemsNode.innerHTML = filtered.map(item => '<article class="fm-item ' + (selected?.id === item.id ? "is-selected" : "") + '"><button type="button" class="fm-item-open" data-fm-open="' + escapeHtml(item.id) + '" aria-label="' + (item.kind === "folder" ? "Open folder " : "Select ") + escapeHtml(item.name) + '"><span class="fm-item-icon ' + (item.kind === "folder" ? "is-folder" : "") + '">' + iconFor(item) + '</span><strong>' + escapeHtml(item.name) + '</strong><small>' + (item.kind === "folder" ? "Folder" : formatSize(item.size || 0)) + '</small></button><button type="button" class="fm-item-more" data-fm-select="' + escapeHtml(item.id) + '" aria-label="Actions for ' + escapeHtml(item.name) + '">···</button></article>').join("");
    $("[data-fm-empty]").hidden = filtered.length > 0;
  }
  async function renderDetails() {
    if (!selected) { detailNode.innerHTML = emptyDetails; return; }
    const item = showingTrash ? (await storage.listTrash()).find(entry => entry.id === selected.id) : await storage.getEntry(selected.id);
    if (!item) { selected = null; detailNode.innerHTML = emptyDetails; return; }
    const actions = showingTrash
      ? '<button type="button" data-fm-restore="' + escapeHtml(item.id) + '">Restore</button><button type="button" class="is-danger" data-fm-permanent="' + escapeHtml(item.id) + '">Delete forever</button>'
      : '<button type="button" data-fm-rename="' + escapeHtml(item.id) + '">Rename</button><button type="button" data-fm-copy="' + escapeHtml(item.id) + '">Copy</button><button type="button" data-fm-move="' + escapeHtml(item.id) + '">Move</button><button type="button" class="is-danger" data-fm-delete="' + escapeHtml(item.id) + '">Move to bin</button>';
    detailNode.innerHTML = '<button type="button" class="fm-details-close" data-fm-clear aria-label="Close details">×</button><span class="fm-detail-icon">' + iconFor(item) + '</span><h3>' + escapeHtml(item.name) + '</h3><span class="fm-detail-kind">' + (item.kind === "folder" ? "Folder" : "File") + '</span><dl><div><dt>Modified</dt><dd>' + formatDate(item.modifiedAt) + '</dd></div>' + (item.kind === "file" ? '<div><dt>Size</dt><dd>' + formatSize(item.size || 0) + '</dd></div><div><dt>Type</dt><dd>' + escapeHtml(item.mimeType || "Unknown") + '</dd></div>' : "") + '</dl><div class="fm-detail-actions">' + actions + '</div>' + (!showingTrash && item.kind === "file" ? '<button type="button" class="fm-preview-button" data-fm-preview="' + escapeHtml(item.id) + '">Preview file</button><pre class="fm-preview" data-fm-preview-content hidden></pre>' : "");
  }
  function openDialog(action, item = null) {
    dialogAction = action; dialogItem = item;
    const config = { create: ["New folder", "Folder name", "Create"], rename: ["Rename item", "New name", "Save"], copy: ["Copy item", "Copy name", "Copy"], move: ["Move item", "", "Move"], remove: ["Move to Recycle Bin", "", "Move to bin"], permanent: ["Delete permanently", "", "Delete forever"] }[action];
    $("[data-fm-dialog-title]").textContent = config[0];
    $("[data-fm-dialog-label]").firstChild.textContent = config[1] || " ";
    const needsName = action === "create" || action === "rename" || action === "copy";
    dialogInput.value = action === "rename" || action === "copy" ? item.name : "";
    $("[data-fm-dialog-label]").hidden = !needsName;
    $("[data-fm-destination-wrap]").hidden = action !== "copy" && action !== "move";
    $("[data-fm-dialog-error]").textContent = "";
    $("[data-fm-dialog-confirm]").textContent = config[2];
    if (action === "copy" || action === "move") {
      const folders = [{ id: "root", name: "My files" }, ...(awaitFolderCache || [])];
      $("[data-fm-destination]").innerHTML = folders.filter(folder => folder.id !== item.id).map(folder => '<option value="' + escapeHtml(folder.id) + '">' + escapeHtml(folder.name) + '</option>').join("");
      $("[data-fm-destination]").value = currentFolder;
    }
    dialog.showModal();
    if (!dialogInput.hidden) dialogInput.focus();
  }
  let awaitFolderCache = [];
  async function loadFolders() {
    const all = [];
    async function walk(parentId) { for (const item of await storage.listDirectory(parentId)) if (item.kind === "folder") { all.push(item); await walk(item.id); } }
    await walk("root"); awaitFolderCache = all;
  }
  async function runDialog() {
    try {
      if (dialogAction === "create") await storage.createFolder(currentFolder, dialogInput.value);
      if (dialogAction === "rename") { selected = await storage.rename(dialogItem.id, dialogInput.value); }
      if (dialogAction === "copy") { selected = await storage.copy(dialogItem.id, $("[data-fm-destination]").value); }
      if (dialogAction === "move") { selected = await storage.move(dialogItem.id, $("[data-fm-destination]").value); }
      if (dialogAction === "remove") { await storage.delete(dialogItem.id); selected = null; }
      if (dialogAction === "permanent") { await storage.permanentlyDelete(dialogItem.id); selected = null; }
      dialog.close(); await refresh(); if (selected) await renderDetails();
    } catch (error) { $("[data-fm-dialog-error]").textContent = error.message || "The operation failed."; }
  }

  container.addEventListener("input", event => { if (event.target.matches("[data-fm-search]")) { query = event.target.value; render(); } });
  container.addEventListener("change", event => { if (event.target.matches("[data-fm-sort]")) { sort = event.target.value; render(); } });
  $("[data-fm-dialog-form]").addEventListener("submit", event => { event.preventDefault(); runDialog(); });
  $("[data-fm-dialog-form]").querySelectorAll("[data-fm-dialog-cancel]").forEach(button => button.addEventListener("click", () => dialog.close()));
  container.addEventListener("click", async event => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.matches("[data-fm-open]")) { const item = showingTrash ? (await storage.listTrash()).find(entry => entry.id === button.dataset.fmOpen) : await storage.getEntry(button.dataset.fmOpen); if (!item) { selected = null; await refresh(); await renderDetails(); return; } if (item.kind === "folder" && !showingTrash) { currentFolder = item.id; breadcrumbs.push({ id: item.id, name: item.name }); selected = null; query = ""; searchNode.value = ""; await refresh(); await renderDetails(); return; } selected = item; await renderDetails(); render(); return; }
    if (button.matches("[data-fm-select]")) { selected = await getSelectableEntry(storage, button.dataset.fmSelect, showingTrash); await renderDetails(); render(); return; }
    if (button.matches("[data-fm-breadcrumb]")) { const index = Number(button.dataset.fmBreadcrumb); breadcrumbs = breadcrumbs.slice(0, index + 1); currentFolder = breadcrumbs[index].id; selected = null; await refresh(); await renderDetails(); return; }
    if (button.matches("[data-fm-clear]")) { selected = null; await renderDetails(); render(); return; }
    if (button.matches("[data-fm-view]")) { view = button.dataset.fmView; container.querySelectorAll("[data-fm-view]").forEach(node => node.setAttribute("aria-pressed", String(node === button))); render(); return; }
    if (button.matches("[data-fm-trash]")) { showingTrash = !showingTrash; selected = null; button.textContent = showingTrash ? "Back to files" : "Recycle Bin"; $("[data-fm-create]").hidden = showingTrash; await refresh(); await renderDetails(); return; }
    if (button.matches("[data-fm-create]")) { openDialog("create"); return; }
    for (const action of ["rename", "copy", "move"]) if (button.matches("[data-fm-" + action + "]")) { const item = await storage.getEntry(button.dataset["fm" + action[0].toUpperCase() + action.slice(1)]); if (!item) return; await loadFolders(); openDialog(action, item); return; }
    if (button.matches("[data-fm-delete]")) { const item = await storage.getEntry(button.dataset.fmDelete); if (item) openDialog("remove", item); return; }
    if (button.matches("[data-fm-restore]")) { await storage.restore(button.dataset.fmRestore); selected = null; await refresh(); await renderDetails(); return; }
    if (button.matches("[data-fm-permanent]")) { const item = (await storage.listTrash()).find(entry => entry.id === button.dataset.fmPermanent); if (item) openDialog("permanent", item); return; }
    if (button.matches("[data-fm-preview]")) { try { const value = await storage.readPreview(button.dataset.fmPreview); const node = detailNode.querySelector("[data-fm-preview-content]"); node.textContent = value; node.hidden = false; } catch (error) { showError(error); } }
  });
  refresh();
  return () => container.replaceChildren();
}
