import './styles.css';
import { bootstrapHost } from './core/bootstrap.js';

const root = document.querySelector('#app');

try {
  bootstrapHost(root);
} catch (error) {
  console.error('SharpOS host bootstrap failed.', error);

  if (root) {
    const message = document.createElement('p');
    message.className = 'host-error';
    message.setAttribute('role', 'alert');
    message.textContent = 'SharpOS could not start. Reload the page to try again.';
    root.replaceChildren(message);
  }
}
