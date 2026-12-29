/* =====================================================
   Core – Trigger

   Gemeinsame Start-Logik für alles mit dem Attribut
   trigger (auf dem Element oder einem Parent):
     ohne Attribut       → "scroll" (Default)
     trigger="load"      → sofort beim Laden der Seite
     trigger="preloader" → sobald der Preloader rausfährt
                           (ohne Preloader auf der Seite: sofort)
   Genutzt von: modules/reveal.js, modules/stroke.js
   ===================================================== */

import { preloaderLeaving, signalPreloaderLeaving } from "./signals.js";

// Sicherheitsnetz, falls der Preloader hängt (ms),
// überschreibbar per data-load-timeout auf [data-load-wrap]
const PRELOADER_TIMEOUT = 8000;

/** Trigger vom Element oder nächsten Parent: "scroll", "load" oder "preloader" */
export function getTrigger(el) {
  const host = el.closest("[trigger]");
  const value = host ? host.getAttribute("trigger") : "";
  return value === "load" || value === "preloader" ? value : "scroll";
}

/**
 * Startet eine pausierte Animation (Tween oder Timeline), sobald der
 * Preloader rausfährt, spätestens nach dem Timeout.
 */
export function playAfterPreloader(anim) {
  // Kein Preloader auf der Seite → verhält sich wie "load"
  const loadWrap = document.querySelector("[data-load-wrap]");
  if (!loadWrap) signalPreloaderLeaving();

  const timeout =
    parseInt(loadWrap && loadWrap.getAttribute("data-load-timeout"), 10) ||
    PRELOADER_TIMEOUT;

  // Starten bzw. fortsetzen, solange nicht fertig.
  // Nach einem Re-Split (Resize, Font-Load, Fit Text) übernimmt SplitText
  // den bisherigen Fortschritt auf die neue, pausierte Timeline –
  // die muss dann an dieser Stelle weiterlaufen, nicht bei 0 hängen bleiben.
  const start = () => {
    const p = anim.progress();
    if (p === 0) anim.restart(true); // true = Delay behalten
    else if (p < 1) anim.play();
  };
  preloaderLeaving.then(start);
  setTimeout(start, timeout);
}
