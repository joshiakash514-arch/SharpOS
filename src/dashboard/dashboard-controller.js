const BUILT_IN_WIDGETS = Object.freeze({
  clock: Object.freeze({ id: "clock", name: "Clock" }),
  date: Object.freeze({ id: "date", name: "Date" }),
  search: Object.freeze({ id: "search", name: "Search" })
});

function createId(prefix, sequence) {
  return prefix + "-" + sequence;
}

function clone(value) {
  return structuredClone(value);
}

function normalizeSnapshot(snapshot) {
  if (!snapshot || snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.pages) || snapshot.pages.length === 0) {
    return null;
  }

  const pageIds = new Set();
  const widgetIds = new Set();
  const widgetTypes = new Set();
  for (const page of snapshot.pages) {
    if (!page || typeof page.id !== "string" || !page.id || pageIds.has(page.id) ||
        typeof page.title !== "string" || !Array.isArray(page.widgets)) {
      return null;
    }
    pageIds.add(page.id);
    for (const widget of page.widgets) {
      if (!widget || !BUILT_IN_WIDGETS[widget.type] || widgetTypes.has(widget.type) ||
          typeof widget.id !== "string" || !widget.id || widgetIds.has(widget.id)) {
        return null;
      }
      widgetTypes.add(widget.type);
      widgetIds.add(widget.id);
    }
  }

  if (!pageIds.has(snapshot.activePageId)) return null;
  return clone(snapshot);
}

export function createDashboardController(initialSnapshot) {
  let sequence = 0;
  let state = normalizeSnapshot(initialSnapshot) || {
    schemaVersion: 1,
    activePageId: "page-home",
    pages: [{ id: "page-home", title: "Home", widgets: [
      { id: "widget-clock", type: "clock" },
      { id: "widget-date", type: "date" }
    ] }]
  };

  function nextId(prefix) {
    let id;
    do {
      id = createId(prefix, ++sequence);
    } while (state.pages.some(page =>
      prefix === "page" ? page.id === id : page.widgets.some(widget => widget.id === id)
    ));
    return id;
  }

  function getSnapshot() {
    return clone(state);
  }

  function activePage() {
    return state.pages.find(page => page.id === state.activePageId) || state.pages[0];
  }

  function getActivePage() {
    return clone(activePage());
  }

  function addWidget(type) {
    if (!BUILT_IN_WIDGETS[type] || state.pages.some(page => page.widgets.some(widget => widget.type === type))) {
      return false;
    }
    activePage().widgets.push({ id: nextId("widget"), type });
    return true;
  }

  function removeWidget(widgetId) {
    for (const page of state.pages) {
      const index = page.widgets.findIndex(widget => widget.id === widgetId);
      if (index !== -1) {
        page.widgets.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  function moveWidget(widgetId, direction) {
    if (direction !== "up" && direction !== "down") return false;
    const page = activePage();
    const index = page.widgets.findIndex(widget => widget.id === widgetId);
    const target = index + (direction === "up" ? -1 : 1);
    if (index === -1 || target < 0 || target >= page.widgets.length) return false;
    [page.widgets[index], page.widgets[target]] = [page.widgets[target], page.widgets[index]];
    return true;
  }

  function addPage(title = "New page") {
    const cleanTitle = typeof title === "string" ? title.trim().slice(0, 32) : "";
    if (!cleanTitle) return false;
    const id = nextId("page");
    state.pages.push({ id, title: cleanTitle, widgets: [] });
    state.activePageId = id;
    return id;
  }

  function selectPage(pageId) {
    if (!state.pages.some(page => page.id === pageId) || state.activePageId === pageId) return false;
    state.activePageId = pageId;
    return true;
  }

  function removePage(pageId) {
    if (state.pages.length === 1) return false;
    const index = state.pages.findIndex(page => page.id === pageId);
    if (index === -1) return false;
    state.pages.splice(index, 1);
    if (state.activePageId === pageId) {
      state.activePageId = state.pages[Math.max(0, index - 1)].id;
    }
    return true;
  }

  function restore(snapshot) {
    const next = normalizeSnapshot(snapshot);
    if (!next) return false;
    state = next;
    return true;
  }

  return Object.freeze({
    getSnapshot,
    getActivePage,
    addWidget,
    removeWidget,
    moveWidget,
    addPage,
    selectPage,
    removePage,
    restore
  });
}

export { BUILT_IN_WIDGETS };
