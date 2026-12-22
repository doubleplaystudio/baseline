/* =====================================================
   Nav Hide – Navigation nach oben aus dem Viewport schieben

   Zwei Arten, einzeln oder kombiniert:

   1. In bestimmten Sections (Zonen)
      Solange eine Section mit [data-nav-hide-zone] hinter der Nav
      liegt, ist die Nav ausgeblendet; danach kommt sie zurück.
        data-nav-hide-zone    → auf jeder Section, in der die Nav
                                verschwinden soll
      Auf der Nav reicht data-nav (kein data-nav-hide nötig). So kann
      die Nav ein Symbol sein: Seiten ohne Zone bleiben unberührt.
      Gibt es Zonen auf der Seite, gilt nur dieses Verhalten.

   2. Nach Scrollrichtung
      data-nav-hide auf dem Nav-Wrapper: Runterscrollen → Nav raus,
      Hochscrollen → Nav rein (nur auf Seiten ohne Zone).
      Ganz oben auf der Seite ist sie immer sichtbar.
      data-nav-hide="scroll" → immer nach Scrollrichtung, auch mit Zonen
      data-nav-hide="zone"   → nie nach Scrollrichtung, nur Zonen

   Optionen (auf dem Nav-Wrapper, nur für die Scrollrichtung):
     data-nav-hide-offset="120"    → optional: erst ab so vielen px
                                     Scrollweg ausblenden
                                     (Default: 1,5 × Höhe der Nav)
     data-nav-hide-threshold="10"  → optional: so viele px Scrollweg
                                     in eine Richtung, bevor die Nav
                                     reagiert (gegen Zittern)

   Bleibt eingeblendet, solange ein Dropdown oder das Mobile-Menü
   offen ist (data-nav-open, html[data-nav-menu-open]) und wenn ein
   Element in der Nav per Tastatur den Fokus bekommt.

   Zustand: data-nav-hide-on (Modul aktiv) und data-nav-hidden auf dem
   Nav-Wrapper (Styling im CSS).
   Dauer/Kurve: --nav-hide-duration, --nav-hide-ease
   Von außen steuern (z. B. eigener Code):
     window.Baseline.navHide()   window.Baseline.navShow()
   Funktioniert mit Lenis und mit Scroll-Containern (Snap Scrolling).
   CSS: css/modules/nav-hide.css
   ===================================================== */

export function initNavHide() {
  const zones = Array.from(document.querySelectorAll("[data-nav-hide-zone]"));
  // Zonen allein reichen: dann genügt [data-nav] auf der Nav (Nav-Symbol
  // braucht kein data-nav-hide, Seiten ohne Zone bleiben unberührt).
  const nav = document.querySelector("[data-nav-hide]") ||
              (zones.length ? document.querySelector("[data-nav]") : null);
  if (!nav) return;
  const mode = nav.getAttribute("data-nav-hide");          // null = nicht gesetzt
  const byScroll = mode === "scroll" || (mode !== null && mode !== "zone" && !zones.length);
  if (!byScroll && !zones.length) return;                  // nichts zu tun auf dieser Seite
  nav.setAttribute("data-nav-hide-on", "");                // aktiviert Transition/Styles

  const num = (name, fallback) => {
    const v = parseFloat(nav.getAttribute(name));
    return isNaN(v) ? fallback : v;
  };
  const threshold = num("data-nav-hide-threshold", 10);
  const offset = () => num("data-nav-hide-offset", nav.offsetHeight * 1.5);

  let hidden = false;
  let scrollHidden = false;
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

  // Zone liegt hinter der Nav: Unterkante der Nav (Layout-Höhe, nicht die
  // verschobene Position) liegt innerhalb der Section
  const inZone = () => {
    const line = nav.offsetHeight;
    return zones.some((z) => {
      const r = z.getBoundingClientRect();
      return r.top < line && r.bottom > line;
    });
  };

  function update() {
    frame = null;
    const y = Math.max(0, pendingY);
    if (byScroll) {
      if (y <= offset()) scrollHidden = false;
      else {
        const d = y > lastY ? 1 : y < lastY ? -1 : 0;
        if (d && d !== dir) { dir = d; anchorY = lastY; }
        if (Math.abs(y - anchorY) >= threshold) scrollHidden = dir > 0;
      }
    }
    set(!isOpen() && ((zones.length && inZone()) || (byScroll && scrollHidden)));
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

  window.addEventListener("resize", () => schedule(pendingY), { passive: true });

  // Tastatur: Fokus in der Nav holt sie zurück
  nav.addEventListener("focusin", () => { scrollHidden = false; set(false); });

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
