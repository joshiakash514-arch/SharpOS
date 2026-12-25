export async function getSelectableEntry(storage, id, showingTrash) {
  if (showingTrash) {
    return (await storage.listTrash()).find(entry => entry.id === id) || null;
  }
  return storage.getEntry(id);
}
