/* =====================================================
   Nav Theme – transparente Navigation über Hero/Video

   Solange eine Section mit [data-nav-transparent] hinter der
   Navigation liegt, setzt das Modul data-nav-theme="transparent"
   auf die Nav: Leiste transparent, Text und Icons hell.
   Ist ein Dropdown oder das Mobile-Menü offen, setzt es
   data-nav-open: die Nav fällt auf ihren Default zurück, damit
   Leiste und Dropdown zusammenpassen.
   Das Modul setzt nur Attribute, die Farben stehen im CSS.
   Webflow-Interactions (z. B. fürs Dropdown) bleiben unberührt.

   Attribute:
     data-nav               → Nav-Wrapper (fixed/sticky), bekommt die Zustände
     data-nav-bar           → Element mit der Hintergrundfarbe der Leiste
     data-nav-fg            → Bereich, dessen Text/Icons hell werden
                              (z. B. die Leiste selbst; Dropdowns darin
                              sind ausgenommen)
     data-nav-dropdown      → Dropdown-Panel (sichtbar = offen)
     data-nav-transparent   → Section hinter transparenter Nav (Hero)
     data-nav-transparent="dark"
                            → wie oben, aber geöffnet (Dropdown/Mobile-Menü)
                              wird die Nav dunkel wie bei data-nav-dark
                              statt auf den hellen Default zurückzufallen
     data-nav-dark          → Section, hinter der die Nav schwarz wird:
                              Leiste schwarz, Text und Icons hell
                              (wie transparent, nur mit Hintergrund).
                              Optional eigene Farbe: data-nav-dark="#111"
                              data-nav-transparent hat Vorrang,
                              data-nav-dark vor data-nav-bg.
     data-nav-color="#f1f3ec" → zusätzlich auf einer Section mit
                              data-nav-dark oder data-nav-transparent:
                              Farbe für Text, Logo und Icons, solange die
                              Section dahinter liegt (statt Weiß).
                              Logo/Icons (img, SVG) werden per berechnetem
                              Filter exakt eingefärbt, ohne Markup-Änderung.
                              Beispiel: data-nav-dark="#0d2127"
                                        data-nav-color="#f1f3ec"
     data-nav-bg="#ffffff"  → Section, hinter der die Leiste diese Farbe
                              bekommt (z. B. Wechsel #fbfbfb ↔ #ffffff).
                              Ohne Attribut gilt die Farbe aus Webflow.
                              Das Dropdown (data-nav-dropdown) bekommt
                              dieselbe Farbe.
                              data-nav-transparent hat Vorrang.
                              Setzt --nav-bar-bg und data-nav-bg-active
                              auf [data-nav], z. B. für eigene CTA-Farben:
                              [data-nav][data-nav-bg-active] .button {…}

   Farben anpassen (CSS-Variablen, z. B. im Projekt-CSS):
     --nav-transparent-fg   Textfarbe über der Hero (Default #fff)
     --nav-dark-bg          Leistenfarbe bei data-nav-dark (Default #000)
     --nav-dark-fg          Textfarbe bei data-nav-dark (Default #fff)
   Diese Textfarben gelten auch für Logo und Icons.
   Reihenfolge: data-nav-color vor den Variablen.

   Seite abdunkeln, solange ein Dropdown offen ist:
     data-nav-dim           → leerer Div als erstes Kind von [data-nav]
                              (liegt dann unter der Leiste, über der Seite)
     data-nav-dim="menu"    → dunkelt zusätzlich beim Mobile-Menü ab
     --nav-dim-color        Farbe/Stärke (Default rgba(0,0,0,.4))

   Mobile-Menü: erkannt über Webflows .w-nav-button.w--open
     – Menü ist unter 992 px immer 100svh hoch (minus Leiste) und
       scrollt bei Bedarf in sich, die Seite dahinter bleibt stehen
     – nach dem Schließen wird der Nav-Zustand neu gemessen
   Scrollt die Seite in einem Container (z. B. Snap Scrolling),
   wird das ebenfalls erkannt (Scroll-Events im Capture).
   CSS: css/modules/nav-theme.css
   ===================================================== */

import { colorToFilter } from "../core/color-filter.js";

export function initNavTheme() {
  const nav = document.querySelector("[data-nav]");
  const zones = Array.from(document.querySelectorAll("[data-nav-transparent]"));
  const darkZones = Array.from(document.querySelectorAll("[data-nav-dark]"));
  const bgZones = Array.from(document.querySelectorAll("[data-nav-bg]"));
  if (!nav) return;
  let onOpenChange = null;
  initNavOpen(nav, () => onOpenChange && onOpenChange());
  if (!zones.length && !darkZones.length && !bgZones.length) return;
  const bar = nav.querySelector("[data-nav-bar]") || nav;
  let currentBg = null;
  let currentDark = null;
  let currentColor = null;
  let currentFgKey = null;

  // Transparent, solange eine markierte Section unter die Unterkante der Nav reicht
  let frame = null;
  function update() {
    frame = null;
    // Mobile-Menü offen: Webflow verschiebt den Inhalt dahinter, die Messung
    // wäre falsch – Zustand halten und nach dem Schließen neu berechnen
    if (document.documentElement.hasAttribute("data-nav-menu-open")) return;
    const navBottom = nav.getBoundingClientRect().bottom;
    const isBehind = (z) => {
      const r = z.getBoundingClientRect();
      return r.top < navBottom && r.bottom > navBottom;
    };
    const transparent = zones.find(isBehind);
    const dark = transparent ? null : darkZones.find(isBehind);
    if (transparent) nav.setAttribute("data-nav-theme", "transparent");
    else if (dark) nav.setAttribute("data-nav-theme", "dark");
    else nav.removeAttribute("data-nav-theme");
    // Geöffnet dunkel: immer bei data-nav-dark, bei transparent nur mit ="dark"
    const openDark = !!dark || (!!transparent && transparent.getAttribute("data-nav-transparent") === "dark");
    nav.toggleAttribute("data-nav-open-dark", openDark);

    // Eigene Farbe für die schwarze Version (data-nav-dark="#111")
    const darkColor = (dark && dark.getAttribute("data-nav-dark")) || null;
    if (darkColor !== currentDark) {
      currentDark = darkColor;
      if (darkColor) nav.style.setProperty("--nav-dark-bg", darkColor);
      else nav.style.removeProperty("--nav-dark-bg");
    }

    // Eigene Text-/Icon-Farbe der aktiven Section (data-nav-color="#f1f3ec")
    const active = transparent || dark;
    const color = (active && active.getAttribute("data-nav-color")) || null;
    if (color !== currentColor) {
      currentColor = color;
      if (color) nav.style.setProperty("--nav-color", color);
      else nav.style.removeProperty("--nav-color");
    }
    syncIconFilter(active ? (transparent ? "transparent" : "dark") : null);

    // Leistenfarbe: Section, die hinter der Mitte der Leiste liegt
    if (bgZones.length) {
      const b = bar.getBoundingClientRect();
      const y = b.top + b.height / 2;
      const zone = bgZones.find((z) => {
        const r = z.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      });
      const color = zone ? zone.getAttribute("data-nav-bg") : null;
      if (color !== currentBg) {
        currentBg = color;
        if (color) nav.style.setProperty("--nav-bar-bg", color);
        else nav.style.removeProperty("--nav-bar-bg");
        nav.toggleAttribute("data-nav-bg-active", !!color);
      }
    }
  }
  // Logo/Icons in der Textfarbe: Filter aus der aufgelösten --nav-theme-fg
  // berechnen (auch für Farben aus --nav-dark-fg / --nav-transparent-fg).
  // Weiß = bisheriger Default, dann bleibt die Variable leer.
  function syncIconFilter(theme) {
    const key = theme + "|" + currentColor + "|" + currentDark;
    if (key === currentFgKey) return;
    currentFgKey = key;
    const fg = theme ? getComputedStyle(nav).getPropertyValue("--nav-theme-fg").trim() : "";
    const filter = fg ? colorToFilter(fg) : null;
    if (filter && filter !== "brightness(0) invert(1)") nav.style.setProperty("--nav-icon-filter", filter);
    else nav.style.removeProperty("--nav-icon-filter");
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  // Capture: fängt auch Scrollen in Containern ab (scroll-Events bubbeln nicht)
  document.addEventListener("scroll", schedule, { capture: true, passive: true });
  window.addEventListener("resize", schedule);
  // nach Öffnen/Schließen neu messen (sofort und nach Webflows Schließ-Animation)
  onOpenChange = () => { schedule(); setTimeout(schedule, 450); };
  update();
}

// Offen: Dropdown sichtbar (Webflow-Interaction) oder Mobile-Menü offen.
// Setzt data-nav-open auf [data-nav] und – für Seiten-Abdunklung ([data-nav-dim]) –
// data-nav-dropdown-open bzw. data-nav-menu-open auf <html>.
function initNavOpen(nav, onChange) {
  const dropdowns = Array.from(nav.querySelectorAll("[data-nav-dropdown]"));
  const menuBtn = nav.querySelector(".w-nav-button");
  const bar = nav.querySelector("[data-nav-bar]") || nav;
  const root = document.documentElement;
  let wasMenuOpen = false;

  // Höhe der Leiste als CSS-Variable (Mobile-Menü = 100svh minus Leiste)
  const setBarH = () => nav.style.setProperty("--nav-bar-h", bar.offsetHeight + "px");
  setBarH();
  window.addEventListener("resize", setBarH);

  function syncOpen() {
    const dropdownOpen = dropdowns.some((d) => getComputedStyle(d).display !== "none");
    const menuOpen = !!(menuBtn && menuBtn.classList.contains("w--open"));
    nav.toggleAttribute("data-nav-open", dropdownOpen || menuOpen);
    root.toggleAttribute("data-nav-dropdown-open", dropdownOpen);
    root.toggleAttribute("data-nav-menu-open", menuOpen);
    if (menuOpen !== wasMenuOpen) {
      wasMenuOpen = menuOpen;
      // Seite hinter dem offenen Menü nicht mitscrollen (auch mit Lenis)
      const lenis = window.lenis || window.__lenis;
      if (menuOpen) { setBarH(); if (lenis && lenis.stop) lenis.stop(); }
      else if (lenis && lenis.start) lenis.start();
      if (onChange) onChange();
    }
  }

  const mo = new MutationObserver(syncOpen);
  dropdowns.forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ["style", "class"] }));
  if (menuBtn) mo.observe(menuBtn, { attributes: true, attributeFilter: ["class"] });
  syncOpen();
}
