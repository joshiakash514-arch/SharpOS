import test from "node:test";
import assert from "node:assert/strict";
import { createMockStorageAdapter } from "../../src/apps/file-manager/storage/mock-storage.js";

test("mock adapter lists a root and nested directory using stable IDs", async () => {
  const storage = createMockStorageAdapter();
  const root = await storage.listDirectory();
  assert.deepEqual(root.map(item => item.id), ["folder-documents", "folder-downloads", "folder-pictures"]);
  const documents = await storage.listDirectory("folder-documents");
  assert.ok(documents.some(item => item.id === "file-readme"));
});

test("mock adapter creates, renames and deletes an empty folder", async () => {
  const storage = createMockStorageAdapter();
  const created = await storage.createFolder("root", "Scratch");
  assert.equal((await storage.getEntry(created.id)).name, "Scratch");
  const renamed = await storage.rename(created.id, "Archive");
  assert.equal(renamed.name, "Archive");
  await storage.delete(created.id);
  assert.equal(await storage.getEntry(created.id), null);
});

test("mock adapter rejects empty and duplicate names", async () => {
  const storage = createMockStorageAdapter();
  await assert.rejects(storage.createFolder("root", " "), /name is required/i);
  await assert.rejects(storage.createFolder("root", "Documents"), /already exists/i);
});

test("mock adapter prevents deleting a non-empty folder and provides text previews", async () => {
  const storage = createMockStorageAdapter();
  await assert.rejects(storage.delete("folder-documents"), /empty folders/i);
  assert.match(await storage.readPreview("file-readme"), /sample content/i);
  await assert.rejects(storage.readPreview("folder-documents"), /unavailable/i);
});
