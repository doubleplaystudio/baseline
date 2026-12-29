/* =====================================================
   Stroke – Linie zeichnet sich von links nach rechts

   Attribut: animate-stroke (ohne Wert, "true" geht weiterhin)
   Früher zusätzlich an die Klasse .stroke gebunden, jetzt nur noch das Attribut.

   Trigger (auf das Element oder einen Parent), wie bei Reveal:
     ohne Attribut       → beim Scrollen (Default)
     trigger="load"      → sofort beim Laden der Seite
     trigger="preloader" → sobald der Preloader rausfährt
                           (ohne Preloader auf der Seite: sofort)

   Optional (auf das Element selbst):
     data-delay="0.2"    → Verzögerung in Sekunden
   ===================================================== */

import { getTrigger, playAfterPreloader } from "../core/trigger.js";

export function initStroke() {
  const strokes = document.querySelectorAll("[animate-stroke]");
  if (!strokes.length) return;

  strokes.forEach((stroke) => {
    const trigger = getTrigger(stroke);
    const vars = {
      scaleX: 1,
      duration: 1.2,
      ease: "power2.out",
      delay: parseFloat(stroke.getAttribute("data-delay")) || 0,
    };

    gsap.set(stroke, { scaleX: 0 });

    if (trigger === "load") {
      gsap.to(stroke, vars);
      return;
    }

    if (trigger === "preloader") {
      playAfterPreloader(gsap.to(stroke, { ...vars, paused: true }));
      return;
    }

    gsap.to(stroke, {
      ...vars,
      scrollTrigger: {
        trigger: stroke,
        start: "top 85%",
        toggleActions: "play none none none",
      },
    });
  });
}
