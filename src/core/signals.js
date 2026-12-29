/* =====================================================
   Core – Signale zwischen Modulen

   preloaderLeaving
     Wird aufgelöst, sobald der Preloader rausfährt.
     - Gesendet von: modules/preloader.js
                     oder Projekt-Code via window.Baseline.preloaderDone()
                     (bei data-load-mode="custom")
     - Genutzt von:  core/trigger.js (trigger="preloader" in
                     modules/reveal.js und modules/stroke.js)
     Gibt es auf der Seite keinen Preloader, lösen reveal.js
     bzw. trigger.js das Signal selbst sofort aus.
     Nach außen: window.Baseline.preloaderLeaving (Promise) und
     das Event "baseline:preloader-leaving" auf document.
   ===================================================== */

let resolveLeaving;

export const preloaderLeaving = new Promise((resolve) => {
  resolveLeaving = resolve;
});

let signalled = false;

export function signalPreloaderLeaving() {
  resolveLeaving();
  if (signalled) return;
  signalled = true;
  // Für Projekt-Code ohne Zugriff auf das Promise
  document.dispatchEvent(new Event("baseline:preloader-leaving"));
}
