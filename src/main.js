import "./styles/tokens.css";
import "./styles/global.css";
import { mountAppShell } from "./core/app-shell.js";
const root = document.querySelector("#app");
if (!root) throw new Error("SharpOS root element was not found.");
const disposeAppShell = mountAppShell(root);

// Browser preview owns the mounted UI lifetime. The production host bootstrap
// will retain this same disposer through its host cleanup registrar.
window.addEventListener("pagehide", disposeAppShell, { once: true });
