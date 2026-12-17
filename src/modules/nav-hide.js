/* =====================================================
   Nav Hide – Navigation beim Runterscrollen ausblenden,
   beim Hochscrollen wieder einblenden

   Die Nav schiebt sich nach oben aus dem Viewport, sobald man
   nach unten scrollt, und kommt zurück, sobald man nach oben
   scrollt. Ganz oben auf der Seite ist sie immer sichtbar.

   Attribute (auf dem Nav-Wrapper, z. B. [data-nav]):
     data-nav-hide                 → Modul aktiv
     data-nav-hide-offset="120"    → optional: erst ab so vielen px
                                     Scrollweg ausblenden
                                     (Default: 1,5 × Höhe der Nav)
     data-nav-hide-threshold="10"  → optional: so viele px Scrollweg
                                     in eine Richtung, bevor die Nav
                                     reagiert (gegen Zittern)

   Bleibt eingeblendet, solange ein Dropdown oder das Mobile-Menü
   offen ist (data-nav-open, html[data-nav-menu-open]) und wenn ein
   Element in der Nav per Tastatur den Fokus bekommt.

   Zustand: data-nav-hidden auf dem Nav-Wrapper (Styling im CSS).
   Dauer/Kurve: --nav-hide-duration, --nav-hide-ease
   Von außen steuern (z. B. eigener Code):
     window.Baseline.navHide()   window.Baseline.navShow()
   Funktioniert mit Lenis und mit Scroll-Containern (Snap Scrolling).
   CSS: css/modules/nav-hide.css
   ===================================================== */

export function initNavHide() {
  const nav = document.querySelector("[data-nav-hide]");
  if (!nav) return;

  const num = (name, fallback) => {
    const v = parseFloat(nav.getAttribute(name));
    return isNaN(v) ? fallback : v;
  };
  const threshold = num("data-nav-hide-threshold", 10);
  const offset = () => num("data-nav-hide-offset", nav.offsetHeight * 1.5);

  let hidden = false;
  let lastY = 0;
  let anchorY = 0;          // Position, an der die aktuelle Scrollrichtung begann
  let dir = 0;
  let frame = null;
  let pendingY = 0;

  const isOpen = () =>
    nav.hasAttribute("data-nav-open") ||
    document.documentElement.hasAttribute("data-nav-menu-open");

  const set = (h) => {
    if (h === hidden) return;
    hidden = h;
    nav.toggleAttribute("data-nav-hidden", h);
  };

  function update() {
    frame = null;
    const y = Math.max(0, pendingY);
    if (isOpen() || y <= offset()) {
      set(false);
    } else {
      const d = y > lastY ? 1 : y < lastY ? -1 : 0;
      if (d && d !== dir) { dir = d; anchorY = lastY; }
      if (Math.abs(y - anchorY) >= threshold) set(dir > 0);
    }
    lastY = y;
  }

  const schedule = (y) => {
    pendingY = y;
    if (!frame) frame = requestAnimationFrame(update);
  };

  // Capture: auch Scrollen in Containern (scroll-Events bubbeln nicht).
  // Nur vertikale Container, die mindestens halb so hoch wie der Viewport
  // sind – horizontale Slider & Co. werden ignoriert.
  document.addEventListener("scroll", (e) => {
    const t = e.target;
    if (t === document || t === document.documentElement || t === document.body) {
      schedule(window.scrollY);
    } else if (t instanceof Element && t.scrollHeight > t.clientHeight &&
               t.clientHeight >= window.innerHeight * 0.5) {
      schedule(t.scrollTop);
    }
  }, { capture: true, passive: true });

  // Tastatur: Fokus in der Nav holt sie zurück
  nav.addEventListener("focusin", () => set(false));

  // Öffnet sich Dropdown/Menü, sofort einblenden
  const mo = new MutationObserver(() => { if (isOpen()) set(false); });
  mo.observe(nav, { attributes: true, attributeFilter: ["data-nav-open"] });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-nav-menu-open"] });

  window.Baseline = Object.assign(window.Baseline || {}, {
    navHide: () => set(true),
    navShow: () => set(false),
  });

  lastY = anchorY = window.scrollY;
  schedule(window.scrollY);
}
