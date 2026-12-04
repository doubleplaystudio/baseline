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

   Seite abdunkeln, solange ein Dropdown offen ist:
     data-nav-dim           → leerer Div als erstes Kind von [data-nav]
                              (liegt dann unter der Leiste, über der Seite)
     data-nav-dim="menu"    → dunkelt zusätzlich beim Mobile-Menü ab
     --nav-dim-color        Farbe/Stärke (Default rgba(0,0,0,.4))

   Mobile-Menü: erkannt über Webflows .w-nav-button.w--open
   Scrollt die Seite in einem Container (z. B. Snap Scrolling),
   wird das ebenfalls erkannt (Scroll-Events im Capture).
   CSS: css/modules/nav-theme.css
   ===================================================== */

export function initNavTheme() {
  const nav = document.querySelector("[data-nav]");
  const zones = Array.from(document.querySelectorAll("[data-nav-transparent]"));
  const bgZones = Array.from(document.querySelectorAll("[data-nav-bg]"));
  if (!nav) return;
  initNavOpen(nav);
  if (!zones.length && !bgZones.length) return;
  const bar = nav.querySelector("[data-nav-bar]") || nav;
  let currentBg = null;

  // Transparent, solange eine markierte Section unter die Unterkante der Nav reicht
  let frame = null;
  function update() {
    frame = null;
    const navBottom = nav.getBoundingClientRect().bottom;
    const behind = zones.some((z) => {
      const r = z.getBoundingClientRect();
      return r.top < navBottom && r.bottom > navBottom;
    });
    if (behind) nav.setAttribute("data-nav-theme", "transparent");
    else nav.removeAttribute("data-nav-theme");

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
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  // Capture: fängt auch Scrollen in Containern ab (scroll-Events bubbeln nicht)
  document.addEventListener("scroll", schedule, { capture: true, passive: true });
  window.addEventListener("resize", schedule);
  update();
}

// Offen: Dropdown sichtbar (Webflow-Interaction) oder Mobile-Menü offen.
// Setzt data-nav-open auf [data-nav] und – für Seiten-Abdunklung ([data-nav-dim]) –
// data-nav-dropdown-open bzw. data-nav-menu-open auf <html>.
function initNavOpen(nav) {
  const dropdowns = Array.from(nav.querySelectorAll("[data-nav-dropdown]"));
  const menuBtn = nav.querySelector(".w-nav-button");
  const root = document.documentElement;

  function syncOpen() {
    const dropdownOpen = dropdowns.some((d) => getComputedStyle(d).display !== "none");
    const menuOpen = !!(menuBtn && menuBtn.classList.contains("w--open"));
    nav.toggleAttribute("data-nav-open", dropdownOpen || menuOpen);
    root.toggleAttribute("data-nav-dropdown-open", dropdownOpen);
    root.toggleAttribute("data-nav-menu-open", menuOpen);
  }

  const mo = new MutationObserver(syncOpen);
  dropdowns.forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ["style", "class"] }));
  if (menuBtn) mo.observe(menuBtn, { attributes: true, attributeFilter: ["class"] });
  syncOpen();
}
