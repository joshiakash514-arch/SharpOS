export function createNavigation(root) {
  const anchor = root.querySelector(".nav-anchor");
  const pill = root.querySelector(".nav-pill");
  const toggle = root.querySelector(".nav-toggle");
  // The OS launcher uses a persistent dock; retain this adapter for older layouts.
  if (!anchor || !pill || !toggle) return { hide() {}, toggle() {}, destroy() {} };
  let hideTimer;
  function setVisible(visible) {
    pill.classList.toggle("is-visible", visible);
    pill.setAttribute("aria-hidden", String(!visible));
    toggle.setAttribute("aria-expanded", String(visible));
    toggle.setAttribute("aria-label", visible ? "Hide navigation" : "Show navigation");
    clearTimeout(hideTimer);
    if (visible) hideTimer = setTimeout(hide, 5000);
  }
  function hide() { setVisible(false); }
  function toggleNav() { setVisible(!pill.classList.contains("is-visible")); }
  anchor.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  anchor.addEventListener("mouseleave", () => { if (pill.classList.contains("is-visible")) hideTimer = setTimeout(hide, 1600); });
  pill.addEventListener("focusin", () => clearTimeout(hideTimer));
  pill.addEventListener("focusout", event => { if (!pill.contains(event.relatedTarget)) hideTimer = setTimeout(hide, 1600); });
  return { hide, toggle: toggleNav, destroy() { clearTimeout(hideTimer); } };
}
