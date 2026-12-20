import "./file-manager.css";
import { createMockStorageAdapter } from "./storage/mock-storage.js";

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const formatSize = bytes => bytes < 1024 ? bytes + " B" : bytes < 1048576 ? (bytes / 1024).toFixed(1) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
const formatDate = value => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
const iconFor = item => item.kind === "folder" ? "▰" : item.mimeType?.startsWith("image/") ? "▧" : item.mimeType?.startsWith("video/") ? "▷" : item.mimeType?.includes("zip") ? "▤" : "▱";

export function mountFileManager(container, storage = createMockStorageAdapter()) {
  let currentFolder = "root";
  let breadcrumbs = [{ id: "root", name: "My files" }];
  let query = "";
  let sort = "name";
  let view = "grid";
  let selected = null;
  let entries = [];
  let busy = false;

  container.innerHTML = '<section class="file-manager" aria-labelledby="fm-title"><header class="fm-header"><div><span class="eyebrow">FIRST-PARTY MINI-APP · DEMO</span><h2 id="fm-title">File Manager</h2><p>Browse and organize your files in one place.</p></div><span class="fm-demo-badge">MOCK FILES</span></header><div class="fm-demo-notice"><span aria-hidden="true">ⓘ</span><span>Demo data only. These are sample files, not files on your computer or Android device.</span></div><div class="fm-toolbar"><label class="fm-search"><span aria-hidden="true">⌕</span><input type="search" data-fm-search placeholder="Search this folder" aria-label="Search this folder"></label><button type="button" class="fm-primary" data-fm-create>＋ New folder</button></div><div class="fm-location"><div class="fm-breadcrumbs" data-fm-breadcrumbs></div><div class="fm-view-switch" role="group" aria-label="File layout"><button type="button" data-fm-view="grid" aria-pressed="true">▦</button><button type="button" data-fm-view="list" aria-pressed="false">☷</button></div></div><div class="fm-content"><section class="fm-browser"><div class="fm-list-head"><span data-fm-count>Items</span><label>Sort <select data-fm-sort><option value="name">Name</option><option value="modified">Last modified</option><option value="size">Size</option></select></label></div><div class="fm-items" data-fm-items></div><p class="fm-empty" data-fm-empty hidden>No items found in this folder.</p></section><aside class="fm-details" data-fm-details aria-live="polite"><div class="fm-details-empty"><span>▱</span><strong>Select a file</strong><p>Choose an item to see its details and available actions.</p></div></aside></div><p class="fm-footnote">Storage adapter: mock · Android SAF and Core Platform storage are not connected.</p></section>';

  const itemsNode = container.querySelector("[data-fm-items]");
  const detailNode = container.querySelector("[data-fm-details]");
  const breadcrumbsNode = container.querySelector("[data-fm-breadcrumbs]");
  const searchNode = container.querySelector("[data-fm-search]");
  const sortNode = container.querySelector("[data-fm-sort]");
  const countNode = container.querySelector("[data-fm-count]");
  const emptyNode = container.querySelector("[data-fm-empty]");

  async function refresh() {
    busy = true;
    try {
      entries = await storage.listDirectory(currentFolder);
      render();
    } catch (error) { showError(error); }
    finally { busy = false; }
  }
  function render() {
    breadcrumbsNode.innerHTML = breadcrumbs.map((crumb, index) => '<button type="button" data-fm-breadcrumb="' + index + '" ' + (index === breadcrumbs.length - 1 ? 'aria-current="page"' : '') + '>' + escapeHtml(crumb.name) + '</button>' + (index < breadcrumbs.length - 1 ? '<span aria-hidden="true">/</span>' : '')).join("");
    const filtered = entries.filter(item => item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a, b) => {
      if (sort === "modified") return new Date(b.modifiedAt) - new Date(a.modifiedAt);
      if (sort === "size") return (b.size || 0) - (a.size || 0);
      return (a.kind === b.kind ? 0 : a.kind === "folder" ? -1 : 1) || a.name.localeCompare(b.name);
    });
    countNode.textContent = filtered.length + (filtered.length === 1 ? " item" : " items");
    itemsNode.classList.toggle("is-list", view === "list");
    itemsNode.innerHTML = filtered.map(item => '<article class="fm-item ' + (selected?.id === item.id ? "is-selected" : "") + '" data-fm-entry="' + escapeHtml(item.id) + '"><button type="button" class="fm-item-open" data-fm-open="' + escapeHtml(item.id) + '" aria-label="' + (item.kind === "folder" ? "Open folder " : "Select file ") + escapeHtml(item.name) + '"><span class="fm-item-icon ' + (item.kind === "folder" ? "is-folder" : "") + '">' + iconFor(item) + '</span><strong>' + escapeHtml(item.name) + '</strong><small>' + (item.kind === "folder" ? "Folder" : formatSize(item.size || 0)) + '</small></button><button type="button" class="fm-item-more" data-fm-select="' + escapeHtml(item.id) + '" aria-label="More actions for ' + escapeHtml(item.name) + '">···</button></article>').join("");
    emptyNode.hidden = filtered.length > 0;
    if (selected) renderDetails();
  }
  async function renderDetails() {
    const item = await storage.getEntry(selected.id);
    if (!item) { selected = null; detailNode.innerHTML = '<div class="fm-details-empty"><strong>Item unavailable</strong></div>'; return; }
    detailNode.innerHTML = '<button type="button" class="fm-details-close" data-fm-clear aria-label="Close details">×</button><span class="fm-detail-icon">' + iconFor(item) + '</span><h3>' + escapeHtml(item.name) + '</h3><span class="fm-detail-kind">' + (item.kind === "folder" ? "Folder" : "File") + '</span><dl><div><dt>Modified</dt><dd>' + formatDate(item.modifiedAt) + '</dd></div>' + (item.kind === "file" ? '<div><dt>Size</dt><dd>' + formatSize(item.size || 0) + '</dd></div><div><dt>Type</dt><dd>' + escapeHtml(item.mimeType || "Unknown") + '</dd></div>' : "") + '</dl><div class="fm-detail-actions"><button type="button" data-fm-rename="' + escapeHtml(item.id) + '">Rename</button><button type="button" class="is-danger" data-fm-delete="' + escapeHtml(item.id) + '">Delete</button></div>' + (item.kind === "file" ? '<button type="button" class="fm-preview-button" data-fm-preview="' + escapeHtml(item.id) + '">Preview file</button><pre class="fm-preview" data-fm-preview-content hidden></pre>' : '<p class="fm-detail-hint">Open this folder to browse its contents.</p>');
  }
  function showError(error) {
    detailNode.innerHTML = '<div class="fm-error" role="alert">' + escapeHtml(error?.message || "Something went wrong.") + '</div>';
  }
  async function openFolder(id) {
    const item = await storage.getEntry(id);
    if (!item || item.kind !== "folder") return;
    currentFolder = item.id;
    breadcrumbs.push({ id: item.id, name: item.name });
    selected = null;
    query = "";
    searchNode.value = "";
    detailNode.innerHTML = '<div class="fm-details-empty"><span>▱</span><strong>Select a file</strong><p>Choose an item to see its details and available actions.</p></div>';
    await refresh();
  }
  container.addEventListener("input", event => {
    if (event.target.matches("[data-fm-search]")) { query = event.target.value; render(); }
  });
  container.addEventListener("change", event => {
    if (event.target.matches("[data-fm-sort]")) { sort = event.target.value; render(); }
  });
  container.addEventListener("click", async event => {
    const open = event.target.closest("[data-fm-open]");
    if (open) {
      const item = await storage.getEntry(open.dataset.fmOpen);
      if (item?.kind === "folder") await openFolder(item.id);
      else { selected = item; await renderDetails(); render(); }
      return;
    }
    const crumb = event.target.closest("[data-fm-breadcrumb]");
    if (crumb) {
      const index = Number(crumb.dataset.fmBreadcrumb);
      breadcrumbs = breadcrumbs.slice(0, index + 1);
      currentFolder = breadcrumbs[index].id;
      selected = null;
      await refresh();
      return;
    }
    const select = event.target.closest("[data-fm-select]");
    if (select) { selected = await storage.getEntry(select.dataset.fmSelect); await renderDetails(); render(); return; }
    if (event.target.closest("[data-fm-clear]")) { selected = null; detailNode.innerHTML = '<div class="fm-details-empty"><span>▱</span><strong>Select a file</strong><p>Choose an item to see its details and available actions.</p></div>'; render(); return; }
    const viewButton = event.target.closest("[data-fm-view]");
    if (viewButton) { view = viewButton.dataset.fmView; container.querySelectorAll("[data-fm-view]").forEach(button => button.setAttribute("aria-pressed", String(button === viewButton))); render(); return; }
    if (event.target.closest("[data-fm-create]")) {
      const name = window.prompt("Name your new folder:");
      if (name === null) return;
      try { await storage.createFolder(currentFolder, name); await refresh(); } catch (error) { showError(error); }
      return;
    }
    const rename = event.target.closest("[data-fm-rename]");
    if (rename) {
      const item = await storage.getEntry(rename.dataset.fmRename);
      if (!item) return;
      const name = window.prompt("Rename item:", item.name);
      if (name === null) return;
      try { selected = await storage.rename(item.id, name); await refresh(); await renderDetails(); } catch (error) { showError(error); }
      return;
    }
    const remove = event.target.closest("[data-fm-delete]");
    if (remove) {
      const item = await storage.getEntry(remove.dataset.fmDelete);
      if (!item || !window.confirm('Delete "' + item.name + '" from this demo?')) return;
      try { await storage.delete(item.id); selected = null; await refresh(); detailNode.innerHTML = '<div class="fm-details-empty"><strong>Item deleted from demo.</strong></div>'; } catch (error) { showError(error); }
      return;
    }
    const preview = event.target.closest("[data-fm-preview]");
    if (preview) {
      try { const value = await storage.readPreview(preview.dataset.fmPreview); const node = detailNode.querySelector("[data-fm-preview-content]"); node.textContent = value; node.hidden = false; } catch (error) { showError(error); }
    }
  });
  refresh();
  return () => { container.replaceChildren(); };
}
