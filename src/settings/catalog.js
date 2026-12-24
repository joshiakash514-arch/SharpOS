export const SETTINGS_CATEGORIES = Object.freeze([
  Object.freeze({ id: "appearance", name: "Appearance", description: "Make SharpOS feel like your space.", icon: "◐", accent: "pink", groups: ["Theme and appearance", "Wallpaper", "Accent colors", "Typography", "Icon style", "Motion and effects", "Theme management"] }),
  Object.freeze({ id: "apps", name: "Apps", description: "Manage your mini-app experience.", icon: "▦", accent: "violet", groups: ["Installed apps", "Default apps", "App preferences", "App data"] }),
  Object.freeze({ id: "permissions", name: "Permissions", description: "Review what apps are allowed to access.", icon: "◇", accent: "blue", groups: ["Permission overview", "App access", "Permission history"] }),
  Object.freeze({ id: "storage", name: "Storage", description: "Understand storage and backup options.", icon: "▤", accent: "green", groups: ["Storage usage", "App storage", "Backups and restore", "Cleanup"] }),
  Object.freeze({ id: "notifications", name: "Notifications", description: "Choose how app alerts behave.", icon: "♧", accent: "amber", groups: ["Notification preferences", "App notifications", "Alert behavior"] }),
  Object.freeze({ id: "security", name: "Security & Privacy", description: "Privacy controls and platform protection.", icon: "⬡", accent: "rose", groups: ["Security overview", "Privacy controls", "Diagnostics and data"] }),
  Object.freeze({ id: "system", name: "System", description: "Platform behavior and recovery options.", icon: "⚙", accent: "cyan", groups: ["Language and region", "Navigation", "Performance", "Accessibility and motion", "Reset and recovery"] }),
  Object.freeze({ id: "about", name: "About", description: "Version, compatibility and help.", icon: "ⓘ", accent: "slate", groups: ["SharpOS version", "Build information", "Compatibility", "Licenses and help"] })
]);

export function filterSettingsCategories(categories = SETTINGS_CATEGORIES, query = "") {
  const normalized = String(query).trim().toLowerCase();
  if (!normalized) return [...categories];
  return categories.filter(category =>
    [category.name, category.description, ...category.groups].some(value => value.toLowerCase().includes(normalized))
  );
}

export function getSettingsCategory(id, categories = SETTINGS_CATEGORIES) {
  return categories.find(category => category.id === id) ?? null;
}
