/**
 * Small, replaceable Sakura loading experience for the first browser host.
 *
 * Completion is driven by the renderer's CSS animationend event. The startup
 * coordinator does not guess a duration or advance Home on a timer.
 */
export function createSakuraLoadingExperience({ root, documentRef = document } = {}) {
  if (!root || typeof root.append !== 'function') {
    throw new TypeError('A valid loading-experience root is required.');
  }
  if (!documentRef || typeof documentRef.createElement !== 'function') {
    throw new TypeError('A valid document is required.');
  }

  const overlay = documentRef.createElement('section');
  overlay.className = 'sakura-loading';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.setAttribute('aria-label', 'SharpOS is starting');

  const mark = documentRef.createElement('div');
  mark.className = 'sakura-loading__mark';
  mark.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 5; index += 1) {
    const petal = documentRef.createElement('span');
    petal.className = 'sakura-loading__petal';
    petal.style?.setProperty('--petal-index', String(index));
    mark.append(petal);
  }

  const title = documentRef.createElement('p');
  title.className = 'sakura-loading__title';
  title.textContent = 'SharpOS';

  const detail = documentRef.createElement('p');
  detail.className = 'sakura-loading__detail';
  detail.textContent = 'Preparing your space';

  overlay.append(mark, title, detail);
  root.append(overlay);

  let settled = false;
  let resolveFinished;
  const finished = new Promise((resolve) => {
    resolveFinished = resolve;
  });

  function finish(status) {
    if (settled) return;
    settled = true;
    overlay.removeEventListener('animationend', handleAnimationEnd);
    resolveFinished(Object.freeze({ status }));
  }

  function handleAnimationEnd(event) {
    if (event.target === mark) finish('completed');
  }

  mark.addEventListener('animationend', handleAnimationEnd);

  function cancel() {
    if (settled) return;
    finish('cancelled');
    overlay.remove();
  }

  function complete() {
    if (settled) return;
    finish('completed');
    overlay.remove();
  }

  return Object.freeze({ finished, cancel, complete });
}
