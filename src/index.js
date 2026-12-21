/* =====================================================
   BASELINE – GLOBAL SCRIPTS
   by Double Play Studio

   Aufbau:
     1. Setup   GSAP-Check (mit Fallback), Plugins registrieren
     2. Module  je eine init-Funktion in src/modules/
     3. Boot    Lenis sofort, alle anderen Module bei DOM-Ready

   Neues Modul:
     - Datei in src/modules/ anlegen, init-Funktion exportieren
     - erste Zeile: Guard (return, wenn Elemente fehlen)
     - kein eigenes DOMContentLoaded
     - hier importieren und in die modules-Liste eintragen
     - zugehöriges CSS: src/css/modules/ + in src/css/index.css importieren
   Details: README.md
   ===================================================== */

import { onReady, run } from "./core/utils.js";
import { REVEAL_SELECTOR } from "./core/constants.js";
import { preloaderLeaving, signalPreloaderLeaving } from "./core/signals.js";

import { initLenis } from "./modules/lenis.js";
import { initNavUnderline } from "./modules/nav-underline.js";
import { initNavTheme } from "./modules/nav-theme.js";
import { initNavHide } from "./modules/nav-hide.js";
import { initNavSub } from "./modules/nav-sub.js";
import { initNavDropdown } from "./modules/nav-dropdown.js";
import { initNavBurger } from "./modules/nav-burger.js";
import { initFooterUnderline } from "./modules/footer-underline.js";
import { initCounter } from "./modules/counter.js";
import { initStroke } from "./modules/stroke.js";
import { initTabCheckbox } from "./modules/tab-checkbox.js";
import { initAdvancedFormValidation } from "./modules/forms.js";
import { initDynamicCurrentTime } from "./modules/current-time.js";
import { initSwiperSlider } from "./modules/swiper.js";
import { initFlickitySlider } from "./modules/flickity.js";
import { initFooterYear } from "./modules/footer-year.js";
import { initModalBasic } from "./modules/modal.js";
import { initFitText } from "./modules/fit-text.js";
import { initLogoRevealLoader } from "./modules/preloader.js";
import { initReveal } from "./modules/reveal.js";
import { initCopyEmailClipboard } from "./modules/copy-email.js";
import { initPageTransition } from "./modules/page-transition.js";
import { initDraggableMarquee } from "./modules/marquee.js";
import { initBouncyContentTabs } from "./modules/bouncy-tabs.js";
import { initAccordion } from "./modules/accordion.js";
import { initLineBreaks } from "./modules/line-breaks.js";


// Muss beim Laden gelesen werden, später ist document.currentScript null
const currentScript = document.currentScript;

/* -----------------------------------------------------
   0. Öffentliche API (window.Baseline)
   Für Projekt-Code, der nach Baseline geladen wird.
     preloaderDone()    → startet alles mit trigger="preloader"
                          (eigener Loader, data-load-mode="custom")
     preloaderLeaving   → Promise, löst auf, sobald der Preloader
                          rausfährt (zusätzlich Event
                          "baseline:preloader-leaving" auf document)
----------------------------------------------------- */
window.Baseline = Object.assign(window.Baseline || {}, {
  preloaderDone: signalPreloaderLeaving,
  preloaderLeaving,
});


/* -----------------------------------------------------
   1. Setup
----------------------------------------------------- */
function setup() {
  if (typeof gsap === "undefined") {
    // Fallback: Reveal-Elemente sind per CSS versteckt → sichtbar machen,
    // damit ohne GSAP nichts unsichtbar hängen bleibt
    onReady(() => {
      document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => {
        el.style.visibility = "visible";
      });
    });
    console.warn("[Baseline] GSAP nicht geladen – Framework wird nicht gestartet.");
    return false;
  }

  // Plugins einmal zentral registrieren
  gsap.registerPlugin(ScrollTrigger, Observer, CustomEase, SplitText);
  return true;
}


/* -----------------------------------------------------
   3. Boot
   Reihenfolge = Ausführungsreihenfolge.
   Module, die ein Projekt nicht braucht, einfach auskommentieren.
----------------------------------------------------- */
const modules = [
  ["line-breaks",      initLineBreaks],       // zuerst: Leerzeichen vor dem Splitten (reveal, fit-text)
  ["nav-underline",    initNavUnderline],
  ["nav-theme",        initNavTheme],
  ["nav-hide",         initNavHide],
  ["nav-sub",          initNavSub],
  ["nav-dropdown",     initNavDropdown],
  ["nav-burger",       initNavBurger],
  ["footer-underline", initFooterUnderline],
  ["counter",          initCounter],
  ["stroke",           initStroke],
  ["tab-checkbox",     initTabCheckbox],
  ["forms",            initAdvancedFormValidation],
  ["current-time",     initDynamicCurrentTime],
  ["swiper",           initSwiperSlider],
  ["flickity",         initFlickitySlider],
  ["footer-year",      initFooterYear],
  ["modal",            initModalBasic],
  ["fit-text",         initFitText],          // vor reveal: split-letter splittet in der finalen Größe
  ["preloader",        initLogoRevealLoader], // vor reveal: sendet das Preloader-Signal
  ["reveal",           initReveal],
  ["copy-email",       initCopyEmailClipboard],
  ["page-transition",  initPageTransition],
  ["marquee",          initDraggableMarquee],
  ["bouncy-tabs",      initBouncyContentTabs],
  ["accordion",        initAccordion],
];

/* Module pro Projekt abschalten, z. B. wenn das Projekt eine eigene
   Variante mit denselben Attributen mitbringt:
   <script src=".../baseline.min.js" data-skip="reveal, counter"></script>
   Namen: siehe Liste oben, plus "lenis". */
const skip = new Set(
  ((currentScript && currentScript.getAttribute("data-skip")) || "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
);

if (setup()) {
  if (!skip.has("lenis")) run(initLenis); // sofort, nicht erst bei DOM-Ready
  onReady(() => modules.forEach(([name, fn]) => {
    if (!skip.has(name)) run(fn);
  }));
}
