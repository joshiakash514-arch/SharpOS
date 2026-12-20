export const APP_CATALOG = Object.freeze([
  Object.freeze({
    id: "file-manager",
    name: "File Manager",
    description: "Browse and organize files you choose to share with SharpOS.",
    category: "Utility",
    icon: "folder",
    accent: "pink",
    status: "planned",
    tags: Object.freeze(["files", "storage", "documents"])
  }),
  Object.freeze({
    id: "theme-studio",
    name: "Theme Studio",
    description: "Create and manage the look of your SharpOS workspace.",
    category: "Personalization",
    icon: "palette",
    accent: "violet",
    status: "planned",
    tags: Object.freeze(["themes", "appearance", "colors"])
  }),
  Object.freeze({
    id: "sakura-customizer",
    name: "Sakura Customizer",
    description: "Shape the startup scene, blossoms, lighting and motion.",
    category: "Personalization",
    icon: "flower",
    accent: "rose",
    status: "planned",
    tags: Object.freeze(["sakura", "startup", "animation"])
  })
]);

export function filterAppCatalog(apps, { query = "", category = "All" } = {}) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return apps.filter(app => {
    const matchesCategory = category === "All" || app.category === category;
    const searchable = [app.name, app.description, app.category, ...app.tags].join(" ").toLocaleLowerCase();
    return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
  });
}

export function sortAppCatalog(apps, sortBy = "name") {
  const copy = [...apps];
  if (sortBy === "category") {
    return copy.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  }
  return copy.sort((a, b) => a.name.localeCompare(b.name));
}
