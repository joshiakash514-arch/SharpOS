const APP_TITLE = 'SharpOS';

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);

  if (className) {
    element.className = className;
  }

  if (text) {
    element.textContent = text;
  }

  return element;
}

/**
 * Mounts the temporary platform scaffold.
 *
 * This deliberately does not initialize services, register mini-apps, or
 * navigate to Home. Those behaviors belong to later host modules.
 */
export function bootstrapHost(root) {
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('A valid host root element is required.');
  }

  const shell = createElement('main', 'host-shell');
  shell.setAttribute('aria-labelledby', 'host-title');

  const eyebrow = createElement('p', 'host-shell__eyebrow', 'ANDROID HOST PLATFORM');
  const title = createElement('h1', 'host-shell__title', APP_TITLE);
  title.id = 'host-title';

  const status = createElement(
    'p',
    'host-shell__status',
    'The browser entry point is connected.',
  );

  const detail = createElement(
    'p',
    'host-shell__detail',
    'Runtime services, startup animation, onboarding, and dashboard are not implemented yet.',
  );

  shell.append(eyebrow, title, status, detail);
  root.replaceChildren(shell);
}
