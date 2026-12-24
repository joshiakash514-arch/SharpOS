import './styles/tokens.css';
import './styles/global.css';
import { mountAppShell } from './core/app-shell.js';
import { createHostPlatform } from './core/host-platform.js';

const root = document.querySelector('#app');
let disposeShell;
let hostPlatform;

if (!root) {
  throw new Error('SharpOS app root was not found.');
}

try {
  hostPlatform = createHostPlatform({
    createRuntime() {
      throw new Error('Mini-app runtime bundles are not available in this integration build.');
    },
    createRuntimeId() {
      return globalThis.crypto?.randomUUID?.() ?? `sharpos-host-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }
  });
  disposeShell = mountAppShell(root, {
    hostReady: Promise.resolve(),
    hostAdapter: hostPlatform.uiHost
  });
} catch (error) {
  console.error('SharpOS Product UI failed to mount.', error);
  root.textContent = 'SharpOS could not start. Reload to try again.';
}

window.addEventListener('pagehide', () => {
  disposeShell?.();
  void hostPlatform?.destroy?.();
}, { once: true });
