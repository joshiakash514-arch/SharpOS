import test from "node:test";
import assert from "node:assert/strict";
import { createMockStorageAdapter } from "../../src/apps/file-manager/storage/mock-storage.js";
import { getSelectableEntry } from "../../src/apps/file-manager/selection.js";

test("Recycle Bin selection resolves entries from trash instead of active storage", async () => {
  const storage = createMockStorageAdapter();
  await storage.delete("file-readme");

  assert.equal(await getSelectableEntry(storage, "file-readme", false), null);
  const selected = await getSelectableEntry(storage, "file-readme", true);
  assert.equal(selected.id, "file-readme");
});
