import test from "node:test";
import assert from "node:assert/strict";
import { createMockStorageAdapter } from "../../src/apps/file-manager/storage/mock-storage.js";

test("mock adapter lists root and nested directories using stable IDs", async () => {
  const storage = createMockStorageAdapter();
  assert.deepEqual((await storage.listDirectory()).map(item => item.id), ["folder-documents", "folder-downloads", "folder-pictures"]);
  assert.ok((await storage.listDirectory("folder-documents")).some(item => item.id === "file-readme"));
});

test("mock adapter creates and renames entries while rejecting invalid names", async () => {
  const storage = createMockStorageAdapter();
  const created = await storage.createFolder("root", "Scratch");
  assert.equal((await storage.rename(created.id, "Archive")).name, "Archive");
  await assert.rejects(storage.createFolder("root", " "), /name is required/i);
  await assert.rejects(storage.createFolder("root", "Documents"), /already exists/i);
});

test("copy duplicates a file with a new ID and preserves its content", async () => {
  const storage = createMockStorageAdapter();
  const copy = await storage.copy("file-readme", "root");
  assert.notEqual(copy.id, "file-readme");
  assert.equal(copy.parentId, "root");
  assert.match(await storage.readPreview(copy.id), /sample content/i);
});

test("copy recursively duplicates folders and rejects duplicate destination names", async () => {
  const storage = createMockStorageAdapter();
  const destination = await storage.createFolder("root", "Archive");
  const copy = await storage.copy("folder-documents", destination.id);
  const children = await storage.listDirectory(copy.id);
  assert.ok(children.some(item => item.name === "Read me.txt"));
  assert.ok(children.some(item => item.name === "Projects"));
  await assert.rejects(storage.copy("folder-documents", destination.id), /already exists/i);
});

test("move changes parent and prevents moving a folder into its descendant", async () => {
  const storage = createMockStorageAdapter();
  const moved = await storage.move("file-readme", "folder-downloads");
  assert.equal(moved.parentId, "folder-downloads");
  await assert.rejects(storage.move("folder-documents", "folder-projects"), /itself/i);
  await storage.createFolder("folder-downloads", "Project notes.md");
  await assert.rejects(storage.move("file-notes", "folder-downloads"), /already exists/i);
});

test("delete moves an item and its descendants to trash; restore returns the tree", async () => {
  const storage = createMockStorageAdapter();
  await storage.delete("folder-documents");
  assert.equal(await storage.getEntry("folder-documents"), null);
  assert.equal(await storage.getEntry("file-readme"), null);
  const trash = await storage.listTrash();
  assert.deepEqual(trash.map(item => item.id), ["folder-documents"]);
  await storage.restore("folder-documents");
  assert.equal((await storage.getEntry("file-readme")).parentId, "folder-documents");
  assert.equal((await storage.listTrash()).length, 0);
});

test("trash supports permanent deletion and emptying", async () => {
  const storage = createMockStorageAdapter();
  await storage.delete("file-readme");
  await storage.permanentlyDelete("file-readme");
  assert.equal((await storage.listTrash()).length, 0);
  await storage.delete("file-notes");
  await storage.delete("file-design");
  assert.equal((await storage.emptyTrash()).count, 2);
});

test("restore falls back to root if the original parent is no longer available", async () => {
  const storage = createMockStorageAdapter();
  await storage.delete("file-readme");
  await storage.delete("folder-documents");
  await storage.restore("file-readme");
  assert.equal((await storage.getEntry("file-readme")).parentId, "root");
});

test("text previews remain available only for active file entries", async () => {
  const storage = createMockStorageAdapter();
  assert.match(await storage.readPreview("file-readme"), /sample content/i);
  await assert.rejects(storage.readPreview("folder-documents"), /unavailable/i);
});


test("folder creation requires root or an existing folder parent", async () => {
  const storage = createMockStorageAdapter();
  await assert.rejects(storage.createFolder("missing-folder", "Orphan"), /existing folder/i);
  await assert.rejects(storage.createFolder("file-readme", "Not a folder"), /existing folder/i);
  assert.equal((await storage.listDirectory()).some(item => item.name === "Orphan"), false);
});
