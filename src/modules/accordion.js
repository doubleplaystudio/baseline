/* =====================================================
   Accordion – Ergänzung für Webflow-Interactions

   Öffnen und Schließen macht weiterhin die Webflow
   Interaction ("Mouse click (tap)": 1. Klick auf, 2. Klick zu).
   Das Modul ergänzt nur:
     - nur eine Frage gleichzeitig offen (optional)
     - Tastatur + aria-expanded / aria-controls

   Struktur:
     [data-accordion]                   → Wrapper, z. B. Collection List
       ="single"                        → nur eine Frage gleichzeitig offen
       [data-accordion-item]            → eine Frage (optional, sonst = Trigger)
         [data-accordion-trigger]       → Element mit der Click-Interaction
         [data-accordion-content]       → Antwort-Wrapper (geschlossen = Höhe 0)

   Startet eine Frage offen (Interaction "on page load"),
   erkennt das Modul das über die Höhe des Contents.

   SEO: FAQ-Schema bewusst nicht per JS, sondern als Microdata
   direkt in Webflow (statisches HTML, auch für AI-Crawler
   ohne JavaScript lesbar). Rezept: README → Accordion / FAQ.
   ===================================================== */

let uid = 0;

export function initAccordion() {
  const groups = document.querySelectorAll("[data-accordion]");
  if (!groups.length) return;

  groups.forEach((group) => {
    const single = group.getAttribute("data-accordion") === "single";
    const items = [];

    group.querySelectorAll("[data-accordion-trigger]").forEach((trigger) => {
      // Verschachtelte Accordions gehören zu ihrem eigenen Wrapper
      if (trigger.closest("[data-accordion]") !== group) return;

      const item = trigger.closest("[data-accordion-item]") || trigger;
      const content =
        item.querySelector("[data-accordion-content]") ||
        (item.parentElement && item.parentElement.querySelector("[data-accordion-content]"));
      if (!content) return;

      const entry = { trigger, content, open: content.offsetHeight > 0, touched: false };
      items.push(entry);

      // Barrierefreiheit
      if (!content.id) content.id = "accordion-content-" + ++uid;
      trigger.setAttribute("aria-controls", content.id);
      const native = trigger.matches("button, a[href]");
      if (!native) {
        trigger.setAttribute("role", "button");
        if (!trigger.hasAttribute("tabindex")) trigger.setAttribute("tabindex", "0");
        trigger.addEventListener("keydown", (e) => {
          if (e.target !== trigger) return; // Links in der Antwort nicht abfangen
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            trigger.click();
          }
        });
      }
    });

    const sync = (entry) => entry.trigger.setAttribute("aria-expanded", entry.open ? "true" : "false");
    items.forEach(sync);

    let syncing = false;

    items.forEach((entry) => {
      entry.trigger.addEventListener("click", () => {
        // Jeder Klick auf den Trigger toggelt auch die Interaction,
        // daher hier ohne Ausnahme mitzählen.
        // Zustand selbst mitzählen: robuster als Höhe messen,
        // falls während einer laufenden Animation geklickt wird
        entry.open = !entry.open;
        entry.touched = true;
        sync(entry);

        if (!single || syncing || !entry.open) return;
        syncing = true;
        items.forEach((other) => {
          if (other !== entry && other.open) other.trigger.click();
        });
        syncing = false;
      });
    });

    // Startzustand nach dem Laden nochmal prüfen
    // (Interactions "on page load" laufen evtl. erst nach DOM-Ready)
    window.addEventListener(
      "load",
      () => {
        items.forEach((entry) => {
          if (entry.touched) return;
          entry.open = entry.content.offsetHeight > 0;
          sync(entry);
        });
      },
      { once: true }
    );
  });
}
