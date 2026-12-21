import test from "node:test";
import assert from "node:assert/strict";

import { createBrowserPreviewHost } from "../../src/services/browser-preview-host.js";

test("browser preview exposes an explicitly identified ready promise", async () => {
  const preview = createBrowserPreviewHost();
  const result = await preview.ready;

  assert.deepEqual(result, {
    status: "ready",
    environment: "browser-preview"
  });
  assert.equal(Object.isFrozen(preview), true);
  assert.equal(Object.isFrozen(result), true);
});
