/* =====================================================
   Accordion – Ergänzung für Webflow-Interactions

   Öffnen und Schließen macht weiterhin die Webflow
   Interaction ("Mouse click (tap)": 1. Klick auf, 2. Klick zu).
   Das Modul ergänzt nur:
     - nur eine Frage gleichzeitig offen (optional)
     - Tastatur + aria-expanded / aria-controls
     - FAQPage-Schema (JSON-LD) für SEO (optional)

   Struktur:
     [data-accordion]                   → Wrapper, z. B. Collection List
       ="single"                        → nur eine Frage gleichzeitig offen
       data-accordion-schema            → FAQPage-Schema erzeugen
       [data-accordion-item]            → eine Frage (optional, sonst = Trigger)
         [data-accordion-trigger]       → Element mit der Click-Interaction
           [data-accordion-question]    → Fragetext (optional, sonst erste Überschrift)
         [data-accordion-content]       → Antwort-Wrapper (geschlossen = Höhe 0)

   Startet eine Frage offen (Interaction "on page load"),
   erkennt das Modul das über die Höhe des Contents.

   Schema: Ein FAQPage pro Seite. Mehrere Wrapper mit
   data-accordion-schema werden zusammengefasst. Hat die
   Seite schon ein FAQPage im Custom Code, wird keins erzeugt.
   ===================================================== */

const HEADING = "h1, h2, h3, h4, h5, h6";
const BLOCKS = "p, li, h2, h3, h4, h5, h6, blockquote";
let uid = 0;

const clean = (s) => (s || "").replace(/\s+/g, " ").trim();

function answerText(content) {
  const blocks = content.querySelectorAll(BLOCKS);
  if (!blocks.length) return clean(content.textContent);
  return clean([...blocks].map((b) => b.textContent).join(" "));
}

function questionText(item, trigger, content) {
  const q =
    item.querySelector("[data-accordion-question]") ||
    trigger.querySelector(HEADING) ||
    item.querySelector(HEADING);
  if (q && !content.contains(q)) return clean(q.textContent);
  // Fallback: Text des Triggers ohne den Antwort-Teil
  const copy = trigger.cloneNode(true);
  copy.querySelectorAll("[data-accordion-content]").forEach((c) => c.remove());
  return clean(copy.textContent);
}

function hasFaqSchema() {
  return [...document.querySelectorAll('script[type="application/ld+json"]')].some(
    (s) => /"FAQPage"/.test(s.textContent)
  );
}

function injectSchema(entries) {
  if (!entries.length) return;
  if (hasFaqSchema()) {
    console.info("[Baseline] Accordion: FAQPage-Schema existiert bereits, keins erzeugt.");
    return;
  }
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((e) => ({
      "@type": "Question",
      name: e.q,
      acceptedAnswer: { "@type": "Answer", text: e.a },
    })),
  };
  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.setAttribute("data-accordion-schema-output", "");
  s.textContent = JSON.stringify(schema);
  document.head.appendChild(s);
}

export function initAccordion() {
  const groups = document.querySelectorAll("[data-accordion]");
  if (!groups.length) return;

  const schemaEntries = [];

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

      if (group.hasAttribute("data-accordion-schema")) {
        const q = questionText(item, trigger, content);
        const a = answerText(content);
        if (q && a) schemaEntries.push({ q, a });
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

  injectSchema(schemaEntries);
}
