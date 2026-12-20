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
     data-nav-sub-active  → auf der Liste, solange ein Punkt offen ist

   Anpassen per CSS-Variable:
     --nav-sub-duration      Dauer Auf-/Zuklappen (Default .5s)
     --nav-sub-offset        Abstand zwischen Toggle und Unterpunkten
                             (Default 1rem; der Gap des Menüpunkts wird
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

    const item = { sub, toggle, list, open: false };
    items.push(item);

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

    // Nach dem Aufklappen auf auto, damit sich die Höhe anpassen kann
    list.addEventListener("transitionend", (e) => {
      if (e.target === list && e.propertyName === "height" && item.open) {
        list.style.height = "auto";
      }
    });
  });

  if (!items.length) return;

  function open(item) {
    item.open = true;
    item.sub.setAttribute("data-nav-sub-open", "");
    item.toggle.setAttribute("aria-expanded", "true");
    // Zielhöhe mit height:auto messen – scrollHeight ist bei
    // justify-content:center und Höhe 0 zu klein (Inhalt ragt nach oben raus)
    const list = item.list;
    const from = list.offsetHeight;
    list.style.height = "auto";
    const to = list.offsetHeight;
    list.style.height = from + "px";
    void list.offsetHeight;
    list.style.height = to + "px";
    syncActive();
  }

  function close(item, instant) {
    item.open = false;
    item.sub.removeAttribute("data-nav-sub-open");
    item.toggle.setAttribute("aria-expanded", "false");
    const list = item.list;
    if (instant) {
      list.style.height = "";
    } else {
      // von der aktuellen Höhe (auto) zurück auf 0 animieren
      list.style.height = list.offsetHeight + "px";
      void list.offsetHeight;
      list.style.height = "0px";
    }
    syncActive();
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
