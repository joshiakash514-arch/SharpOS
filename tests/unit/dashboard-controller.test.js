import test from "node:test";
import assert from "node:assert/strict";
import { createDashboardController } from "../../src/dashboard/dashboard-controller.js";

test("dashboard starts with Clock and Date on the Home page", () => {
  const dashboard = createDashboardController();
  assert.deepEqual(dashboard.getActivePage().widgets.map(widget => widget.type), ["clock", "date"]);
  assert.equal(dashboard.getSnapshot().activePageId, "page-home");
});

test("dashboard allows one instance of each supported built-in widget", () => {
  const dashboard = createDashboardController();
  assert.equal(dashboard.addWidget("search"), true);
  assert.equal(dashboard.addWidget("search"), false);
  assert.equal(dashboard.addWidget("unknown"), false);
  assert.deepEqual(dashboard.getActivePage().widgets.map(widget => widget.type), ["clock", "date", "search"]);
});

test("widgets can be reordered and removed without affecting other instances", () => {
  const dashboard = createDashboardController();
  assert.equal(dashboard.addWidget("search"), true);
  const searchId = dashboard.getActivePage().widgets[2].id;
  assert.equal(dashboard.moveWidget(searchId, "up"), true);
  assert.deepEqual(dashboard.getActivePage().widgets.map(widget => widget.type), ["clock", "search", "date"]);
  assert.equal(dashboard.removeWidget(searchId), true);
  assert.equal(dashboard.removeWidget(searchId), false);
});

test("pages can be created, selected, and removed safely", () => {
  const dashboard = createDashboardController();
  const pageId = dashboard.addPage("Work");
  assert.equal(typeof pageId, "string");
  assert.equal(dashboard.getActivePage().title, "Work");
  assert.equal(dashboard.selectPage("page-home"), true);
  assert.equal(dashboard.removePage(pageId), true);
  assert.equal(dashboard.removePage("page-home"), false);
  assert.equal(dashboard.getSnapshot().pages.length, 1);
});

test("snapshot restore rejects invalid layouts and clones accepted state", () => {
  const dashboard = createDashboardController();
  const snapshot = dashboard.getSnapshot();
  assert.equal(dashboard.restore({ schemaVersion: 1, activePageId: "missing", pages: [] }), false);
  assert.equal(dashboard.restore(snapshot), true);
  snapshot.pages[0].widgets.length = 0;
  assert.equal(dashboard.getActivePage().widgets.length, 2);
});

test("active-page reads cannot mutate the controller's internal state", () => {
  const dashboard = createDashboardController();
  const page = dashboard.getActivePage();
  page.widgets.length = 0;
  assert.equal(dashboard.getActivePage().widgets.length, 2);
});

test("restore rejects duplicate widget IDs and duplicate widget types", () => {
  const dashboard = createDashboardController();
  const duplicateIds = {
    schemaVersion: 1,
    activePageId: "one",
    pages: [{ id: "one", title: "Home", widgets: [
      { id: "same", type: "clock" },
      { id: "same", type: "date" }
    ] }]
  };
  const duplicateTypes = {
    schemaVersion: 1,
    activePageId: "one",
    pages: [{ id: "one", title: "Home", widgets: [
      { id: "clock-one", type: "clock" },
      { id: "clock-two", type: "clock" }
    ] }]
  };
  assert.equal(dashboard.restore(duplicateIds), false);
  assert.equal(dashboard.restore(duplicateTypes), false);
});


test("new page and widget IDs remain unique after restoring a snapshot", () => {
  const dashboard = createDashboardController({
    schemaVersion: 1,
    activePageId: "page-1",
    pages: [{
      id: "page-1",
      title: "Restored",
      widgets: [
        { id: "widget-1", type: "clock" },
        { id: "widget-2", type: "date" }
      ]
    }]
  });

  const pageId = dashboard.addPage("Notes");
  assert.equal(pageId, "page-2");
  assert.equal(dashboard.removeWidget("widget-2"), true);
  assert.equal(dashboard.addWidget("date"), true);
  assert.equal(dashboard.getActivePage().widgets.at(-1).id, "widget-3");
});
