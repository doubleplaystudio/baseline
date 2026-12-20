/* =====================================================
   Nav Burger – Lottie im Menü-Button per Code statt
   Webflow Interaction

   Öffnet sich das Mobile-Menü, spielt die Lottie bis zu einem
   Zielwert (Default 30 % = Burger → X), beim Schließen zurück
   auf 0. Gekoppelt an den echten Menü-Zustand (Webflow setzt
   .w--open auf .w-nav-button), funktioniert also auch, wenn das
   Menü über einen Link oder per Tastatur schließt.

   Die Lottie bleibt ein normales Webflow-Lottie-Element
   (JSON in Webflow hochladen, Autoplay und Loop aus).

   Struktur:
     .w-nav-button                      → Webflow Menü-Button
       [data-nav-burger]                → das Lottie-Element im Button

   Optionen (auf dem Lottie-Element):
     data-nav-burger="30"               → Zielwert offen in % (Default 30)
     data-nav-burger-duration="400"     → Dauer in ms (Default 400)

   Die Webflow Interactions "Navbar open/close" mit der Lottie
   dabei entfernen.
   ===================================================== */

export function initNavBurger() {
  const buttons = Array.from(document.querySelectorAll(".w-nav-button"))
    .filter((b) => b.querySelector("[data-nav-burger]"));
  if (!buttons.length || typeof gsap === "undefined") return;

  buttons.forEach((btn) => {
    // Nur mit Attribut (opt-in), damit Projekte mit der alten
    // Interaction nicht doppelt animieren
    const el = btn.querySelector("[data-nav-burger]");
    if (!el) return;

    const target = (parseFloat(el.getAttribute("data-nav-burger")) || 30) / 100;
    const duration = (parseFloat(el.getAttribute("data-nav-burger-duration")) || 400) / 1000;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state = { p: 0 };
    let anim = null;
    let tween = null;

    // Lottie-Instanz von Webflow holen (lädt evtl. erst nach DOM-Ready)
    function getAnim() {
      if (anim) return anim;
      try {
        const lottie = window.Webflow && Webflow.require && Webflow.require("lottie");
        const list = lottie && lottie.lottie && lottie.lottie.getRegisteredAnimations();
        anim = (list || []).find((a) => a.wrapper === el) || null;
      } catch (e) {
        anim = null;
      }
      return anim;
    }

    function render() {
      const a = getAnim();
      if (!a || !a.totalFrames) return;
      a.goToAndStop(state.p * (a.totalFrames - 1), true);
    }

    function playTo(p) {
      if (tween) tween.kill();
      tween = gsap.to(state, {
        p,
        duration: reduced.matches ? 0 : duration,
        ease: "power1.inOut",
        onUpdate: render,
        onComplete: render,
      });
    }

    let wasOpen = btn.classList.contains("w--open");
    new MutationObserver(() => {
      const isOpen = btn.classList.contains("w--open");
      if (isOpen === wasOpen) return;
      wasOpen = isOpen;
      playTo(isOpen ? target : 0);
    }).observe(btn, { attributes: true, attributeFilter: ["class"] });

    // Startzustand setzen, sobald die Lottie bereit ist
    const init = () => {
      const a = getAnim();
      if (!a) return false;
      if (a.isLoaded) render();
      else a.addEventListener("DOMLoaded", render);
      return true;
    };
    if (!init()) {
      let tries = 0;
      const poll = setInterval(() => {
        if (init() || ++tries > 40) clearInterval(poll);
      }, 100);
    }
  });
}
