/* =====================================================
   Preloader – Logo Reveal

   Attribute:
     data-load-wrap       → Wrapper (Pflicht, sonst läuft nichts)
     data-load-container  → Inhalt (Logo, Text, Progress)
     data-load-bg         → Hintergrund, fährt am Ende nach oben raus
     data-load-progress   → Fortschrittsbalken
     data-load-logo       → Logo, wird per clip-path aufgedeckt
     data-load-text       → zwei Texte, die nacheinander erscheinen
     data-load-reset      → Elemente, die bis zum Start unsichtbar sind (FOUC)

   Eigener Loader (z. B. Lottie, Video) statt dieser Animation:
     data-load-mode="custom"  → auf dem Wrapper. Baseline spielt keine
                                eigene Timeline ab. Der Projekt-Code ruft
                                window.Baseline.preloaderDone() auf, sobald
                                der Loader rausfährt.
     data-load-timeout="10000" → optional: Sicherheitsnetz in ms, nach dem
                                trigger="preloader" spätestens startet
                                (Default 8000, siehe core/trigger.js)

   Nur beim ersten Seitenaufruf:
     Der Loader läuft einmal pro Browser-Sitzung (Tab). Auf jeder
     weiteren Seite – auch nach Reload – wird er übersprungen:
     Wrapper bleibt versteckt, trigger="preloader" startet sofort.
     Neuer Tab oder Browser neu geöffnet = wieder erster Aufruf.
     Beim Überspringen – und wenn gar kein Preloader im DOM ist,
     z. B. per Webflow-Property ausgeblendet – gibt Baseline das
     Scrollen frei: Sperren, die
     sonst erst am Ende des Loaders gelöst würden (overflow: hidden auf
     html/body, z. B. aus einer Webflow-Interaction, oder lenis.stop()),
     werden aufgehoben – sofort, nach dem Window-Load und kurz danach,
     damit auch spät startende Interactions erfasst werden.
     data-load-always       → auf dem Wrapper: Loader bei jedem Aufruf
     Gilt nur für die Baseline-Animation, nicht für data-load-mode="custom"
     (dort entscheidet der Projekt-Code, Status über
     window.Baseline.preloaderSeen).

   Signal: Sobald der Hintergrund rausfährt, startet alles mit
   trigger="preloader" (siehe core/trigger.js, core/signals.js).
   CSS: css/base.css (Loader)
   ===================================================== */

import { signalPreloaderLeaving } from "../core/signals.js";

const SEEN_KEY = "baseline:preloader-seen";

// sessionStorage kann blockiert sein (Privatmodus, Cookie-Sperre) → dann
// gilt jeder Aufruf als erster und der Loader läuft wie bisher
function wasSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch (e) {
    return false;
  }
}

// Scroll-Sperren lösen, die ein Projekt für die Dauer des Loaders setzt
function releaseScroll() {
  [document.documentElement, document.body].forEach((el) => {
    if (!el) return;
    if (el.style.overflow === "hidden") el.style.removeProperty("overflow");
    if (el.style.overflowY === "hidden") el.style.removeProperty("overflow-y");
  });
  // Mobile-Menü offen? Dann bleibt die Seite bewusst gesperrt (nav-theme.js)
  if (document.documentElement.hasAttribute("data-nav-menu-open")) return;
  const lenis = window.lenis || window.__lenis;
  if (lenis && lenis.isStopped !== false && lenis.start) lenis.start();
}

function releaseScrollRepeatedly() {
  releaseScroll();
  const later = () => {
    releaseScroll();
    setTimeout(releaseScroll, 500);
  };
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch (e) {
    /* ignorieren */
  }
}

export function initLogoRevealLoader() {
  const wrap = document.querySelector("[data-load-wrap]");
  // Kein Preloader auf der Seite (z. B. per Webflow-Property auf hidden:
  // Webflow entfernt ihn dann ganz aus dem DOM). Sperren, die auf das
  // Loader-Ende warten, würden nie gelöst → Scrollen freigeben.
  if (!wrap) {
    releaseScrollRepeatedly();
    return;
  }

  const seen = wasSeen();
  window.Baseline = window.Baseline || {};
  window.Baseline.preloaderSeen = seen;

  if (wrap.getAttribute("data-load-mode") === "custom") return; // Projekt-Code übernimmt

  // Schon gesehen: Loader überspringen, Seite sofort freigeben
  if (seen && !wrap.hasAttribute("data-load-always")) {
    wrap.style.display = "none";
    signalPreloaderLeaving();
    releaseScrollRepeatedly();
    return;
  }
  markSeen();

  CustomEase.create("loader", "0.65, 0.01, 0.05, 0.99");

  const container = wrap.querySelector("[data-load-container]");
  const bg = wrap.querySelector("[data-load-bg]");
  const progressBar = wrap.querySelector("[data-load-progress]");
  const logo = wrap.querySelector("[data-load-logo]");
  const textElements = Array.from(wrap.querySelectorAll("[data-load-text]"));

  // Reset-Ziele, die *keine* Split-Text-Ziele sind
  const resetTargets = Array.from(
    wrap.querySelectorAll("[data-load-reset]:not([data-load-text])")
  );

  // Haupt-Timeline
  const loadTimeline = gsap.timeline({
    defaults: { ease: "loader", duration: 3 },
  })
    .set(wrap, { display: "block" })
    .to(progressBar, { scaleX: 1 })
    .to(logo, { clipPath: "inset(0% 0% 0% 0%)" }, "<")
    .to(container, { autoAlpha: 0, duration: 0.5 })
    .to(progressBar, { scaleX: 0, transformOrigin: "right center", duration: 0.5 }, "<")
    .add("hideContent", "<")
    .call(signalPreloaderLeaving, null, "hideContent") // Reveal mit trigger="preloader" startet
    .to(bg, { yPercent: -101, duration: 1 }, "hideContent")
    .set(wrap, { display: "none" })
    .call(() => ScrollTrigger.refresh()); // Layout final → Sticky & Scroll-Trigger neu berechnen (Safari)

  // FOUC-Elemente zu Beginn sichtbar machen
  if (resetTargets.length) {
    loadTimeline.set(resetTargets, { autoAlpha: 1 }, 0);
  }

  // Zwei Texte: splitten und in die Timeline einhängen
  if (textElements.length >= 2) {
    const firstWord = new SplitText(textElements[0], { type: "lines,chars", mask: "lines" });
    const secondWord = new SplitText(textElements[1], { type: "lines,chars", mask: "lines" });

    gsap.set([firstWord.chars, secondWord.chars], { autoAlpha: 0, yPercent: 125 });
    gsap.set(textElements, { autoAlpha: 1 });

    // Erster Text rein
    loadTimeline.to(firstWord.chars, {
      autoAlpha: 1,
      yPercent: 0,
      duration: 0.6,
      stagger: { each: 0.02 },
    }, 0);

    // Erster Text raus, zweiter rein
    loadTimeline.to(firstWord.chars, {
      autoAlpha: 0,
      yPercent: -125,
      duration: 0.4,
      stagger: { each: 0.02 },
    }, ">+=0.4");

    loadTimeline.to(secondWord.chars, {
      autoAlpha: 1,
      yPercent: 0,
      duration: 0.6,
      stagger: { each: 0.02 },
    }, "<");

    // Zweiter Text raus
    loadTimeline.to(secondWord.chars, {
      autoAlpha: 0,
      yPercent: -125,
      duration: 0.4,
      stagger: { each: 0.02 },
    }, "hideContent-=0.5");
  }
}
