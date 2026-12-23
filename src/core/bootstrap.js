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
 * Mounts the temporary Core-owned status surface.
 *
 * Product UI remains a separate workstream. This surface confirms that the
 * browser entry point and host composition are connected without pretending
 * that first-party mini-app screens or the finished SharpOS shell exist.
 */
export function bootstrapHost(root, { host } = {}) {
  if (!(root instanceof HTMLElement)) {
    throw new TypeError('A valid host root element is required.');
  }
  if (host !== undefined &&
      (!host || typeof host !== 'object' ||
       !host.navigation || typeof host.navigation.open !== 'function')) {
    throw new TypeError('A valid host UI adapter is required.');
  }

  const shell = createElement('main', 'host-shell');
  shell.setAttribute('aria-labelledby', 'host-title');

  const eyebrow = createElement('p', 'host-shell__eyebrow', 'ANDROID HOST PLATFORM');
  const title = createElement('h1', 'host-shell__title', APP_TITLE);
  title.id = 'host-title';

  const status = createElement(
    'p',
    'host-shell__status',
    host ? 'Core host foundation initialized.' : 'The browser entry point is connected.',
  );

  const detail = createElement(
    'p',
    'host-shell__detail',
    host
      ? 'Host navigation and runtime coordination are connected. First-party mini-apps, production services, startup experience, and the dashboard are still under development.'
      : 'Host services, startup experience, onboarding, and the dashboard are not initialized yet.',
  );

  shell.append(eyebrow, title, status, detail);
  root.replaceChildren(shell);

  return () => {
    if (shell.parentNode === root) {
      root.replaceChildren();
    }
  };
}
