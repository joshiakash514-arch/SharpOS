import './styles.css';
import { createBrowserHostApplication } from './core/browser-host.js';

const root = document.querySelector('#app');

function showStartupError(error) {
  console.error('SharpOS host bootstrap failed.', error);

  if (!root) return;

  const message = document.createElement('p');
  message.className = 'host-error';
  message.setAttribute('role', 'alert');
  message.textContent = 'SharpOS could not start. Reload the page to try again.';
  root.replaceChildren(message);
}

if (!root) {
  showStartupError(new Error('The SharpOS root element was not found.'));
} else {
  const application = createBrowserHostApplication({ root });

  application.ready.catch(showStartupError);

  window.addEventListener('pagehide', () => {
    application.destroy().catch((error) => {
      console.error('SharpOS host shutdown failed.', error);
    });
  }, { once: true });
}
