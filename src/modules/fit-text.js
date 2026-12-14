/* =====================================================
   Fit Text – Headline füllt die verfügbare Breite

   Attribute (auf die Headline):
     data-fit-text        → Text läuft einzeilig über die volle Breite
                            des Elternelements (ohne dessen Padding)
     data-fit-min="32"    → optional: Mindestgröße in px
     data-fit-max="240"   → optional: Maximalgröße in px

   Misst den Text selbst – funktioniert mit jedem Font und mit
   CMS-Text. Rechnet neu bei Größenänderung des Elternelements
   und nach dem Laden der Webfonts.
   Läuft vor initReveal, damit split-letter in der finalen Größe splittet
   (SplitText autoSplit splittet bei späteren Änderungen selbst neu).
   CSS: css/modules/fit-text.css (einzeilig)
   ===================================================== */

export function initFitText() {
  const elements = Array.from(document.querySelectorAll("[data-fit-text]"));
  if (!elements.length) return;

  // Textbreite unabhängig von der Breite des Elements messen
  // (max-content statt Range: SplitText-Zeilenmasken sind Block-Elemente)
  const textWidth = (el) => {
    const prev = el.style.width;
    el.style.width = "max-content";
    const w = el.getBoundingClientRect().width;
    el.style.width = prev;
    return w;
  };

  // Verfügbare Breite = Inhaltsbreite des Elternelements
  const available = (parent) => {
    const cs = getComputedStyle(parent);
    return parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  };

  const lastWidth = new WeakMap();

  const fit = (el, force) => {
    const parent = el.parentElement;
    if (!parent) return;
    const target = available(parent);
    if (target <= 0) return;
    if (!force && lastWidth.get(el) === target) return; // nur Höhe geändert → nichts tun
    lastWidth.set(el, target);

    const min = parseFloat(el.getAttribute("data-fit-min")) || 0;
    const max = parseFloat(el.getAttribute("data-fit-max")) || Infinity;

    // Zwei Durchgänge: fester Buchstabenabstand (px) skaliert nicht linear mit
    let size = 100;
    el.style.fontSize = size + "px";
    for (let i = 0; i < 2; i++) {
      const w = textWidth(el);
      if (!w) return;
      size = size * (target / w);
      el.style.fontSize = size + "px";
    }
    size *= 0.998; // Rundung: kein 1-px-Überstand
    el.style.fontSize = Math.min(Math.max(size, min), max) + "px";
  };

  const fitAll = (force) => elements.forEach((el) => fit(el, force));
  fitAll(true);

  // Nach dem Laden der Webfonts neu messen (Fallback-Font ist anders breit)
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => fitAll(true));
  }

  // Bei Größenänderung des Elternelements neu messen
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => fitAll(false));
  });
  elements.forEach((el) => el.parentElement && observer.observe(el.parentElement));
}
