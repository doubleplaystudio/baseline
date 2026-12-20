/* =====================================================
   Nav Sub – aufklappbare Unterpunkte im Mobile-Menü

   Desktop bleibt beim Dropdown on Hover (Webflow Interaction).
   Unter 992 px klappt ein Menüpunkt seine Unterpunkte als
   Text-Links direkt darunter auf:
     - Chevron dreht um 180°
     - alle anderen Menüpunkte werden ausgegraut
     - die Unterpunkte blenden im selben Stil ein wie die
       Menüpunkte beim Öffnen des Menüs (Nav Stagger)
   Es ist immer nur ein Punkt offen. Ein zweiter Klick schließt
   ihn wieder, beim Schließen des Menüs klappt alles zu.

   Struktur:
     [data-nav-stagger]                 → Liste der Menüpunkte (wie gehabt)
       [data-nav-sub]                   → Menüpunkt mit Unterpunkten (z. B. li)
         [data-nav-sub-toggle]          → klickbarer Teil (Text + Chevron)
           [data-nav-sub-icon]          → Chevron (optional, sonst das
                                          letzte img/svg im Toggle)
         [data-nav-sub-list]            → Wrapper der Unterpunkte
           a / div …                    → je Unterpunkt ein direktes Kind

   Zustände (Styling im CSS):
     data-nav-sub-open    → auf dem offenen [data-nav-sub]
     data-nav-sub-in      → auf jedem Unterpunkt, sobald er einblendet
     data-nav-sub-closing → kurz beim Schließen (Ausblenden)
     data-nav-sub-active  → auf der Liste, solange ein Punkt offen ist

   Anpassen per CSS-Variable:
     --nav-sub-height        Auf-/Zuklappen der Höhe in s (Default .5)
     --nav-sub-duration      Drehung des Chevrons (Default .5s)
     --nav-sub-out           Ausblenden beim Schließen in s (Default .25)
     --nav-sub-buffer        verschiebt den Einblend-Zeitpunkt in px: positiv
                             = später, negativ = früher (Default 0 = sobald
                             die halbe Zeile Platz hat)
     --nav-sub-offset        Abstand zwischen Toggle und Unterpunkten
                             (Default 2rem; der Gap des Menüpunkts wird
                             dafür auf 0 gesetzt, damit geschlossen kein
                             Leerraum bleibt)
     --nav-sub-dim-opacity   Deckkraft der ausgegrauten Punkte (Default .35)
     --nav-sub-start         Verzögerung vor dem ersten Unterpunkt (Default .05s)
     --nav-sub-step          Abstand zwischen den Unterpunkten (Default .06s)
   CSS: css/modules/nav-sub.css
   ===================================================== */

let uid = 0;
const MOBILE = "(max-width: 991px)";

export function initNavSub() {
  const subs = Array.from(document.querySelectorAll("[data-nav-sub]"));
  if (!subs.length) return;

  const mq = window.matchMedia(MOBILE);
  const items = [];

  subs.forEach((sub) => {
    const toggle = sub.querySelector("[data-nav-sub-toggle]");
    const list = sub.querySelector("[data-nav-sub-list]");
    if (!toggle || !list) return;

    // Chevron: markiert oder letztes Icon im Toggle
    if (!toggle.querySelector("[data-nav-sub-icon]")) {
      const icons = toggle.querySelectorAll("img, svg");
      if (icons.length) icons[icons.length - 1].setAttribute("data-nav-sub-icon", "");
    }

    // Barrierefreiheit
    if (!list.id) list.id = "nav-sub-" + ++uid;
    toggle.setAttribute("aria-controls", list.id);
    toggle.setAttribute("aria-expanded", "false");
    if (!toggle.matches("button, a[href]")) {
      toggle.setAttribute("role", "button");
      if (!toggle.hasAttribute("tabindex")) toggle.setAttribute("tabindex", "0");
      toggle.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle.click();
        }
      });
    }

    const item = { sub, toggle, list, open: false, timer: null, frame: 0, onEnd: null };
    items.push(item);

    list.addEventListener("transitionend", (e) => {
      if (e.target === list && e.propertyName === "height" && item.onEnd) {
        clearTimeout(item.timer);
        const fn = item.onEnd;
        item.onEnd = null;
        fn();
      }
    });

    toggle.addEventListener("click", (e) => {
      if (!mq.matches) return; // Desktop: Hover-Dropdown bleibt unberührt
      e.preventDefault();
      // Webflow schließt das Mobile-Menü bei Klicks auf Links darin –
      // für den Toggle verhindern
      e.stopPropagation();
      if (item.open) close(item);
      else {
        items.forEach((other) => other !== item && other.open && close(other));
        open(item);
      }
    });

  });

  if (!items.length) return;

  const dur = (item, name, fallback) =>
    parseFloat(getComputedStyle(item.sub).getPropertyValue(name)) * 1000 || fallback;

  // Öffnen: die Höhe klappt weich auf (die Punkte darunter rutschen nach).
  // Jeder Unterpunkt blendet ein, sobald genug Höhe für ihn da ist –
  // inklusive Puffer für Hub und Blur. Die Liste hat keine Maske,
  // der Blur wird also nie abgeschnitten.
  function open(item) {
    clearTimeout(item.timer);
    cancelAnimationFrame(item.frame);
    item.open = true;
    item.sub.removeAttribute("data-nav-sub-closing");
    item.sub.setAttribute("data-nav-sub-open", "");
    item.toggle.setAttribute("aria-expanded", "true");
    syncActive();

    // Zielhöhe mit height:auto messen (scrollHeight ist bei
    // justify-content:center oder height:100 % der Kinder zu klein)
    const list = item.list;
    const from = list.offsetHeight;
    list.style.height = "auto";
    const to = list.offsetHeight;
    const kids = Array.from(list.children).map((el) => ({
      el,
      // ab hier ist genug Platz: halbe Zeilenhöhe frei (der Rest fällt in
      // den Abstand zum nächsten Menüpunkt, es gibt keine Maske)
      at: el.offsetTop - list.offsetTop + el.offsetHeight * 0.5,
    }));
    list.style.height = from + "px";
    void list.offsetHeight;
    list.style.height = to + "px";

    const buffer = parseFloat(getComputedStyle(item.sub).getPropertyValue("--nav-sub-buffer")) || 0;
    const reveal = (h) => kids.forEach((k) => {
      if (h >= Math.min(k.at + buffer, to - 1)) k.el.setAttribute("data-nav-sub-in", "");
    });

    const step = () => {
      if (!item.open) return;
      const h = list.getBoundingClientRect().height;
      reveal(h);
      if (h < to - 0.5) item.frame = requestAnimationFrame(step);
    };
    item.frame = requestAnimationFrame(step);

    const done = () => {
      if (!item.open) return;
      cancelAnimationFrame(item.frame);
      list.style.height = "auto";
      reveal(Infinity);
    };
    item.onEnd = done;
    item.timer = setTimeout(done, dur(item, "--nav-sub-height", 500) + 80);
  }

  // Schließen: erst die Unterpunkte ausblenden, dann die Höhe zuklappen
  function close(item, instant) {
    clearTimeout(item.timer);
    cancelAnimationFrame(item.frame);
    item.onEnd = null;
    item.open = false;
    item.sub.removeAttribute("data-nav-sub-open");
    item.toggle.setAttribute("aria-expanded", "false");
    const list = item.list;
    const shown = Array.from(list.children).filter((el) => el.hasAttribute("data-nav-sub-in"));
    syncActive();

    const collapse = () => {
      shown.forEach((el) => el.removeAttribute("data-nav-sub-in"));
      item.sub.removeAttribute("data-nav-sub-closing");
      list.style.height = list.offsetHeight + "px";
      void list.offsetHeight;
      list.style.height = "0px";
    };

    if (instant) {
      shown.forEach((el) => el.removeAttribute("data-nav-sub-in"));
      item.sub.removeAttribute("data-nav-sub-closing");
      list.style.height = "";
      return;
    }

    if (shown.length) {
      item.sub.setAttribute("data-nav-sub-closing", "");
      item.timer = setTimeout(collapse, dur(item, "--nav-sub-out", 250));
    } else {
      collapse();
    }
  }

  // Die Liste um den offenen Punkt bekommt data-nav-sub-active
  function syncActive() {
    const lists = new Set(items.map((i) => i.sub.parentElement).filter(Boolean));
    lists.forEach((parent) => {
      const active = items.some((i) => i.open && i.sub.parentElement === parent);
      parent.toggleAttribute("data-nav-sub-active", active);
    });
  }

  const resetAll = () => items.forEach((i) => i.open && close(i, true));

  // Menü geschlossen (Baseline Nav Theme setzt das Attribut auf <html>):
  // alles zuklappen, damit es beim nächsten Öffnen frisch startet
  const root = document.documentElement;
  new MutationObserver(() => {
    if (root.hasAttribute("data-nav-menu-open")) return;
    setTimeout(() => { if (!root.hasAttribute("data-nav-menu-open")) resetAll(); }, 400);
  }).observe(root, { attributes: true, attributeFilter: ["data-nav-menu-open"] });

  // Wechsel auf Desktop: Zustand zurücksetzen
  const onChange = () => { if (!mq.matches) resetAll(); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange);
}
