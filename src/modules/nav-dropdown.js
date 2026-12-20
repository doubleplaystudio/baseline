/* =====================================================
   Nav Dropdown – Dropdown on Hover (Desktop), per Code statt
   Webflow Interaction

   Ab 992 px. Mobile übernimmt Nav Sub.
   Ablauf wie die bisherige Interaction:
     Öffnen:   Panel klappt auf (scaleY 0 → 1, .3s circ.out),
               Chevron dreht auf -180°,
               Unterpunkte blenden nacheinander ein
               (Fade + 3rem Hub, ab .2s, je .05s versetzt)
     Schließen: Unterpunkte blenden aus, Chevron zurück,
               Panel klappt zu, danach display: none
   Zusätzlich:
     - kurze Schließ-Verzögerung (kein Flackern beim Weg zum Panel)
     - Tastatur: Fokus öffnet, Esc schließt, aria-expanded
     - Touch-Geräte ohne Hover: Tippen auf den Trigger öffnet/schließt

   Struktur:
     [data-nav-dropdown-wrap]           → Hover-Bereich (z. B. li),
                                          enthält Trigger und Panel
       [data-nav-dropdown-toggle]       → Trigger-Link (optional, sonst
                                          der erste Link im Wrapper)
         [data-nav-dropdown-icon]       → Chevron (optional, sonst das
                                          erste img/svg im Trigger)
       [data-nav-dropdown]              → Panel (wie bei Nav Theme)
         [data-nav-dropdown-item]       → Unterpunkte (optional, sonst
                                          alle Links im Panel)

   Optionen (auf dem Wrapper):
     data-nav-dropdown-display="flex"   → Display des offenen Panels
                                          (Default flex)
     data-nav-dropdown-delay="120"      → Schließ-Verzögerung in ms

   Zustand: data-nav-dropdown-open auf dem Wrapper.
   Nav Theme erkennt das offene Panel wie bisher (display).
   Die Webflow Interaction fürs Dropdown dabei entfernen.
   CSS: css/modules/nav-dropdown.css
   ===================================================== */

let uid = 0;
const DESKTOP = "(min-width: 992px)";

export function initNavDropdown() {
  const wraps = Array.from(document.querySelectorAll("[data-nav-dropdown-wrap]"));
  if (!wraps.length || typeof gsap === "undefined") return;

  const mq = window.matchMedia(DESKTOP);
  const noHover = window.matchMedia("(hover: none)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const all = [];

  wraps.forEach((wrap) => {
    const panel = wrap.querySelector("[data-nav-dropdown]");
    if (!panel) return;
    const toggle =
      wrap.querySelector("[data-nav-dropdown-toggle]") ||
      Array.from(wrap.querySelectorAll("a, button")).find((el) => !panel.contains(el));
    const icon =
      wrap.querySelector("[data-nav-dropdown-icon]") ||
      (toggle && toggle.querySelector("img, svg"));
    const marked = panel.querySelectorAll("[data-nav-dropdown-item]");
    const items = Array.from(marked.length ? marked : panel.querySelectorAll("a"));
    const display = wrap.getAttribute("data-nav-dropdown-display") || "flex";
    const delay = parseFloat(wrap.getAttribute("data-nav-dropdown-delay")) || 120;

    const dd = { wrap, panel, toggle, icon, items, display, open: false, tl: null, timer: null };
    all.push(dd);

    // Startzustand
    gsap.set(panel, { display: "none", scaleY: 0 });
    gsap.set(items, { opacity: 0, y: "3rem" });

    // Barrierefreiheit
    if (toggle) {
      if (!panel.id) panel.id = "nav-dropdown-" + ++uid;
      toggle.setAttribute("aria-controls", panel.id);
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-haspopup", "true");
    }

    const openNow = () => { clearTimeout(dd.timer); open(dd); };
    const closeSoon = () => {
      clearTimeout(dd.timer);
      dd.timer = setTimeout(() => close(dd), delay);
    };

    wrap.addEventListener("mouseenter", () => { if (mq.matches && !noHover.matches) openNow(); });
    wrap.addEventListener("mouseleave", () => { if (mq.matches && !noHover.matches) closeSoon(); });

    // Tastatur: Fokus im Wrapper öffnet, Fokus raus schließt
    wrap.addEventListener("focusin", () => { if (mq.matches) openNow(); });
    wrap.addEventListener("focusout", (e) => {
      if (mq.matches && !wrap.contains(e.relatedTarget)) closeSoon();
    });
    wrap.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dd.open) {
        close(dd);
        if (toggle) toggle.focus({ preventScroll: true });
      }
    });

    // Touch ohne Hover: Tippen auf den Trigger öffnet/schließt
    if (toggle) {
      toggle.addEventListener("click", (e) => {
        if (!mq.matches || !noHover.matches) return;
        e.preventDefault();
        if (dd.open) close(dd);
        else { all.forEach((o) => o !== dd && o.open && close(o)); open(dd); }
      });
    }
  });

  if (!all.length) return;

  // Tippen außerhalb schließt (Touch)
  document.addEventListener("click", (e) => {
    all.forEach((dd) => { if (dd.open && !dd.wrap.contains(e.target)) close(dd); });
  });

  function open(dd) {
    if (dd.open) return;
    dd.open = true;
    dd.wrap.setAttribute("data-nav-dropdown-open", "");
    if (dd.toggle) dd.toggle.setAttribute("aria-expanded", "true");
    if (dd.tl) dd.tl.kill();

    const fast = reduced.matches;
    const tl = gsap.timeline();
    tl.set(dd.panel, { display: dd.display });
    tl.to(dd.panel, { scaleY: 1, duration: fast ? 0 : 0.3, ease: "circ.out" }, 0);
    if (dd.icon) tl.to(dd.icon, { rotation: -180, duration: fast ? 0 : 0.3, ease: "power1.inOut" }, 0);
    tl.to(dd.items, { opacity: 1, duration: fast ? 0 : 0.2, stagger: fast ? 0 : 0.05 }, fast ? 0 : 0.2);
    tl.to(dd.items, { y: 0, duration: fast ? 0 : 0.4, ease: "power1.inOut", stagger: fast ? 0 : 0.05 }, fast ? 0 : 0.2);
    dd.tl = tl;
  }

  function close(dd, instant) {
    clearTimeout(dd.timer);
    if (!dd.open && !instant) return;
    dd.open = false;
    dd.wrap.removeAttribute("data-nav-dropdown-open");
    if (dd.toggle) dd.toggle.setAttribute("aria-expanded", "false");
    if (dd.tl) dd.tl.kill();

    if (instant || reduced.matches) {
      gsap.set(dd.panel, { display: "none", scaleY: 0 });
      gsap.set(dd.items, { opacity: 0, y: "3rem" });
      if (dd.icon) gsap.set(dd.icon, { rotation: 0 });
      dd.tl = null;
      return;
    }

    const tl = gsap.timeline();
    tl.to(dd.items, { opacity: 0, duration: 0.2 }, 0);
    if (dd.icon) tl.to(dd.icon, { rotation: 0, duration: 0.3, ease: "power1.inOut" }, 0);
    tl.to(dd.panel, { scaleY: 0, duration: 0.3, ease: "circ.out" }, 0.2);
    tl.set(dd.panel, { display: "none" });
    tl.set(dd.items, { y: "3rem" });
    dd.tl = tl;
  }

  // Wechsel auf Mobile: alles zurücksetzen
  const onChange = () => { if (!mq.matches) all.forEach((dd) => close(dd, true)); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange);
}
