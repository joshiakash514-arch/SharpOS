import './styles/tokens.css';
import './styles/global.css';
import { mountAppShell } from './core/app-shell.js';

const root = document.querySelector('#app');
let disposeShell;

if (!root) {
  throw new Error('SharpOS app root was not found.');
}

try {
  disposeShell = mountAppShell(root);
} catch (error) {
  console.error('SharpOS Product UI failed to mount.', error);
  root.textContent = 'SharpOS could not start. Reload to try again.';
}

window.addEventListener('pagehide', () => {
  disposeShell?.();
}, { once: true });
