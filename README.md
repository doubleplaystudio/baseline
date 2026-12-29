# Baseline

Globales Webflow-Framework von **Double Play Studio**: Animationen, Formulare, Slider, Modals und mehr. Alles läuft über Attribute, die du in Webflow setzt.

Diese Single Source of Truth wird per jsDelivr in jedes Projekt geladen. Jedes Projekt ist auf eine feste Version gepinnt.

---

## Einbindung in Webflow

| Wo | Was | Datei |
|---|---|---|
| Site Settings → Custom Code → **Head** | Baseline-CSS | [`webflow/head.html`](webflow/head.html) |
| Site Settings → Custom Code → **Footer** | Libraries + Baseline-JS | [`webflow/footer.html`](webflow/footer.html) |
| Embed in der globalen Component | Typo-Clamps, Designer-Fixes | [`webflow/embed.html`](webflow/embed.html) |

```html
<!-- Head -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/doubleplaystudio/baseline@1.25.2/dist/baseline.min.css">

<!-- Footer, nach allen Libraries -->
<script src="https://cdn.jsdelivr.net/gh/doubleplaystudio/baseline@1.25.2/dist/baseline.min.js"></script>
```

**Module abschalten:** Bringt ein Projekt eine eigene Variante mit denselben Attributen mit (z. B. einen eigenen Counter), schaltet `data-skip` auf dem Script-Tag die Baseline-Module ab. Namen wie in der `modules`-Liste in `src/index.js`, plus `lenis`:

```html
<script src="https://cdn.jsdelivr.net/gh/doubleplaystudio/baseline@1.25.2/dist/baseline.min.js" data-skip="reveal, counter"></script>
```

> **Immer eine feste Version angeben** (`@1.0.0`), niemals `@latest` oder `@main`. Sonst kann ein Update für Projekt C unbemerkt Projekt A verändern.

**Warum das Embed in Webflow bleibt:** Der Designer rendert nur Embeds, keinen Head- oder Footer-Code. Alles, was im Canvas korrekt aussehen muss, gehört deshalb ins Embed oder in native Webflow-Variablen.

---

## Attribute – Übersicht

### Reveal (Text- & Block-Animationen)

| Attribut | Wirkung | Typischer Einsatz |
|---|---|---|
| `split-letter` | Buchstabe für Buchstabe von unten | Headlines |
| `split-lines` | Zeile für Zeile von unten | Paragraphen |
| `fade-block` | Einfaden | Buttons, Bilder, Cards |

**Trigger** (auf dem Element oder einem Parent):

| Attribut | Startet … | Typischer Einsatz |
|---|---|---|
| *(keins)* | beim Scrollen (85 % Viewport) | Standard |
| `trigger="load"` | sofort beim Laden | Hero auf Subpages |
| `trigger="preloader"` | sobald der Preloader rausfährt | Hero auf der Homepage |

Ohne Preloader auf der Seite verhält sich `trigger="preloader"` wie `load`.

Projekt-Code, der auf den Preloader warten muss: `window.Baseline.preloaderLeaving` (Promise) oder das Event `baseline:preloader-leaving` auf `document`.

**Preloader nur beim ersten Aufruf:** Der Loader läuft einmal pro Browser-Sitzung. Auf jeder weiteren Seite und nach einem Reload wird er übersprungen, alles mit `trigger="preloader"` startet dann sofort. Neuer Tab oder Browser neu geöffnet zählt wieder als erster Aufruf. Beim Überspringen – und wenn der Preloader per Webflow-Property ausgeblendet ist – gibt Baseline das Scrollen frei, auch wenn das Projekt es für die Dauer des Loaders sperrt (`overflow: hidden` auf html/body, `lenis.stop()`). Soll er bei jedem Aufruf laufen: `data-load-always` auf `[data-load-wrap]`. Eigene Loader (`data-load-mode="custom"`) können den Status über `window.Baseline.preloaderSeen` abfragen.

**Eigener Loader statt Baseline-Animation** (z. B. Lottie): `data-load-mode="custom"` auf `[data-load-wrap]` setzen. Baseline spielt dann nichts ab, der Projekt-Code ruft `window.Baseline.preloaderDone()` auf, sobald der Loader rausfährt. Dauert der Loader länger als 8 s, zusätzlich `data-load-timeout="12000"` (ms) setzen.

**Optional:** `data-delay="0.2"` (Sekunden, nur auf dem Element selbst).

```html
<section trigger="preloader">
  <h1 split-letter>Headline</h1>
  <p split-lines data-delay="0.3">Subline …</p>
  <a fade-block data-delay="0.6">Button</a>
</section>
```

### Weitere Module

| Modul | Wichtigste Attribute | Datei |
|---|---|---|
| Nav Underline | `underline` auf `.nav-link-txt` / `.nav-link-txt-transparent` | `nav-underline.js` |
| Footer Underline | `underline` auf `.footer-link` | `footer-underline.js` |
| Nav Theme | `data-nav`, `data-nav-bar`, `data-nav-fg`, `data-nav-dropdown`, `data-nav-transparent`, `data-nav-dark`, `data-nav-color`, `data-nav-bg="#ffffff"`, `data-nav-dim` | `nav-theme.js` |
| Counter | `counter="true"`, `data-count`, `counter-delay`, `counter-trigger="load"`, `counter-tip="true"` | `counter.js` |
| Stroke | `animate-stroke`, optional `trigger="load"` / `trigger="preloader"` (auch auf einem Parent), `data-delay` | `stroke.js` |
| Tab Checkbox | Checkbox in `.tab-item` | `tab-checkbox.js` |
| Forms | `data-form-validate`, `data-validate`, `data-radiocheck-group`, `data-submit` | `forms.js` |
| Live-Uhr | `data-current-time="Europe/Berlin"` + `-hours`, `-minutes`, `-seconds`, `-timezone` | `current-time.js` |
| Swiper | `data-swiper-group`, `data-swiper-wrap`, `data-swiper-prev/next`, `data-desktop` | `swiper.js` |
| Flickity | `data-flickity-type="cards"`, `data-flickity-list`, `-item`, `-control`, `-dot`, `-desktop-cols` | `flickity.js` |
| Jahr | `id="year"` | `footer-year.js` |
| Modal | `data-modal-target`, `data-modal-name`, `data-modal-group-status`, `data-modal-close` | `modal.js` |
| Fit Text | `data-fit-text`, optional `data-fit-min`, `data-fit-max` (px) | `fit-text.js` |
| Line Breaks | `data-br-desktop` (body/Wrapper), `data-keep-br`, Klasse `.br-mobile` | `line-breaks.js` |
| Preloader | `data-load-wrap`, `-container`, `-bg`, `-progress`, `-logo`, `-text`, `-reset`, `-mode="custom"`, `-timeout`, `-always` | `preloader.js` |
| Copy Email | `.copy-email-button`, `data-copy-email`, `data-copy-email-element` | `copy-email.js` |
| Page Transition | `.page-transition`, optional `data-no-transition` auf Links | `page-transition.js` |
| Marquee | `data-draggable-marquee-init`, `-collection`, `-list`, `data-duration`, `data-direction` | `marquee.js` |
| Bouncy Tabs | `data-bouncy-tabs-init`, `-nav`, `-button`, `-indicator`, `-panel`, `-auto` … | `bouncy-tabs.js` |
| Accordion | `data-accordion` (`="single"`), `data-accordion-item`, `-trigger`, `-content` | `accordion.js` |
| Nav Stagger | `data-nav-stagger` auf der Liste der Menüpunkte | nur CSS: `css/modules/nav-stagger.css` |
| Nav Hide | `data-nav-hide-zone` (Section), optional `data-nav-hide` (Nav), optional `data-nav-hide-offset`, `data-nav-hide-threshold` | `nav-hide.js` |
| Nav Dropdown | `data-nav-dropdown-wrap`, `data-nav-dropdown`, optional `-toggle`, `-icon`, `-item`, `-display`, `-delay` | `nav-dropdown.js` |
| Nav Burger | `data-nav-burger` (Lottie im Menü-Button), optional `="30"`, `data-nav-burger-duration` | `nav-burger.js` |
| Nav Sub | `data-nav-sub`, `data-nav-sub-toggle`, `data-nav-sub-list`, optional `data-nav-sub-icon` | `nav-sub.js` |

**Mobile-Menü (unter 992 px):** immer bildschirmhoch (`100dvh`, Fallback `100svh`) (minus Leiste, über `--nav-bar-h`), scrollt bei langen Menüs in sich, die Seite dahinter bleibt stehen (auch mit Lenis). Nach dem Schließen misst die Nav ihren Zustand neu, z. B. transparent über der Hero. `<html>` trägt `data-nav-menu-open`, solange das Menü offen ist – gut für eigene Einblend-Animationen der Menüpunkte.

**Menüpunkte nacheinander einblenden:** `data-nav-stagger` auf die Liste der Menüpunkte setzen (z. B. `.nav-items-list`). Unter 992 px blenden die direkten Kinder beim Öffnen weich mit Blur nacheinander ein. Funktioniert mit dem Baseline Nav Theme und mit der normalen Webflow Navbar (die setzt `data-nav-menu-open` auf `.w-nav-menu`). Timing per `--nav-stagger-start`, `--nav-stagger-step`, `--nav-stagger-duration`.

**Dropdown on Hover (Desktop) per Code:** ersetzt die Webflow Interaction. `data-nav-dropdown-wrap` auf den Hover-Bereich (z. B. das `li` mit Trigger und Panel), das Panel trägt wie gehabt `data-nav-dropdown`. Ab 992 px: Panel klappt auf (scaleY, Richtung über `transform-origin` in Webflow), Chevron dreht auf -180°, die Unterpunkte blenden nacheinander mit 3rem Hub ein. Schließen umgekehrt, mit kurzer Verzögerung gegen Flackern (`data-nav-dropdown-delay`, Default 120 ms). Tastatur: Fokus öffnet, Esc schließt, `aria-expanded`. Touch ohne Hover: Tippen öffnet/schließt. Trigger, Chevron und Unterpunkte werden automatisch erkannt (erster Link, erstes Icon darin, alle Links im Panel), sonst `data-nav-dropdown-toggle`, `-icon`, `-item`. Display des offenen Panels: `data-nav-dropdown-display` (Default `flex`). Die Webflow Interaction fürs Dropdown dabei entfernen.

**Burger-Lottie per Code:** ersetzt die Interactions „Navbar open/close“. `data-nav-burger` auf das Lottie-Element im Menü-Button (`.w-nav-button`). Öffnet sich das Menü, spielt die Lottie bis 30 % (Burger → X), beim Schließen zurück auf 0, in 400 ms. Gekoppelt an den echten Menü-Zustand, also auch beim Schließen über einen Link oder die Tastatur. Anpassen: `data-nav-burger="30"` (Zielwert in %), `data-nav-burger-duration="400"` (ms). Die Lottie bleibt ein normales Webflow-Lottie-Element (Autoplay und Loop aus).

**Unterpunkte im Mobile-Menü aufklappen:** Desktop bleibt beim Dropdown on Hover. Unter 992 px öffnet ein Menüpunkt seine Unterpunkte als Text-Links direkt darunter: Die Höhe klappt weich auf, und jeder Unterpunkt blendet im Stil von Nav Stagger ein, sobald seine halbe Zeile Platz hat (ohne Maske, der Blur bleibt weich). Beim Schließen blenden erst die Punkte aus, dann klappt die Höhe zu. Chevron dreht um 180°, alle anderen Menüpunkte werden ausgegraut. Immer nur ein Punkt offen, zweiter Klick schließt, beim Schließen des Menüs klappt alles zu.

```
[data-nav-stagger]                → Liste der Menüpunkte
  [data-nav-sub]                  → Menüpunkt mit Unterpunkten (z. B. li)
    [data-nav-sub-toggle]         → Text + Chevron (Link oder Div)
      [data-nav-sub-icon]         → Chevron (optional, sonst letztes img/svg im Toggle)
    [data-nav-sub-list]           → Wrapper, je Unterpunkt ein direktes Kind
```

Zustände: `data-nav-sub-open` (offener Punkt), `data-nav-sub-in` (eingeblendeter Unterpunkt), `data-nav-sub-closing`, `data-nav-sub-active` (Liste). Anpassen: `--nav-sub-height` (Aufklappen in s, Default `.5`), `--nav-sub-buffer` (Einblend-Zeitpunkt in px, positiv = später), `--nav-sub-duration` (Chevron, Default `.5s`), `--nav-sub-out` (Ausblenden beim Schließen in s, Default `.25`), `--nav-sub-offset` (Abstand Toggle zu Unterpunkten, Default `2rem`, ersetzt den Gap des Menüpunkts), `--nav-sub-dim-opacity` (Default `.35`), `--nav-sub-start`, `--nav-sub-step`. Toggle bekommt `aria-expanded` / `aria-controls`, Divs zusätzlich Tastatur-Bedienung.

**Seite abdunkeln bei offenem Dropdown:** leeren Div mit `data-nav-dim` als **erstes Kind** von `[data-nav]` anlegen. Er liegt unter der Leiste und über der Seite und blendet ein, solange ein `data-nav-dropdown` offen ist. `data-nav-dim="menu"` dunkelt zusätzlich beim Mobile-Menü ab. Stärke/Farbe: `--nav-dim-color` (Default `rgba(0,0,0,.4)`). Im Designer darf der Div Höhe 0 haben, live wird er trotzdem bildschirmfüllend. Für eigene Effekte setzt Baseline außerdem `data-nav-dropdown-open` / `data-nav-menu-open` auf `<html>`.

**Schwarze Nav:** `data-nav-dark` auf einer Section macht die Leiste schwarz und Text und Icons hell, solange die Section dahinter liegt (wie `data-nav-transparent`, nur mit Hintergrund). Eigene Farbe: `data-nav-dark="#111"`, oder global per `--nav-dark-bg` / `--nav-dark-fg`. Mit `data-nav-transparent="dark"` auf einer Hero-Section wird die Nav dort beim Öffnen ebenfalls dunkel (geschlossen bleibt sie transparent). Geöffnet bleibt sie dunkel: Dropdown-Panel und Mobile-Menü bekommen die Dark-Farbe, Text und Icons darin werden hell. Fotos bleiben dabei unverändert, hell werden nur SVG-Grafiken; Rahmen werden hell (`--nav-dark-border`). Buttons (`.button`, `.w-button`) behalten immer ihre eigenen Farben, weitere Elemente nimmst du mit `data-nav-keep` aus.

**Eigene Text-, Logo- und Icon-Farbe:** `data-nav-color="#f1f3ec"` zusätzlich auf eine Section mit `data-nav-dark` oder `data-nav-transparent` setzen. Solange die Section hinter der Nav liegt, werden Text, Logo und Icons in dieser Farbe statt in Weiß angezeigt. Logo und Icons (inline SVG, SVG-Datei oder PNG) färbt Baseline über einen berechneten Filter exakt ein, am Markup ändert sich nichts. Beispiel für eine dunkle Nav in Markenfarben: `data-nav-dark="#0d2127" data-nav-color="#f1f3ec"`. Projektweit geht das auch per `--nav-dark-fg` / `--nav-transparent-fg`, Logo und Icons folgen dann ebenfalls. Buttons und `data-nav-keep` bleiben ausgenommen.

**Nav-Farbe je Section:** `data-nav-bg="#ffffff"` auf einer Section färbt die Leiste (`data-nav-bar`), das Dropdown-Panel (`data-nav-dropdown`) und das offene Mobile-Menü, solange die Section dahinter liegt. Sections ohne Attribut behalten die Farbe aus Webflow, `data-nav-transparent` hat Vorrang. Die Nav bekommt dabei `--nav-bar-bg` und `data-nav-bg-active`. Damit lassen sich z. B. Buttons in der Nav projektweise anpassen: `[data-nav][data-nav-bg-active] .button { background: #f1f1f1; }`

**Nav in bestimmten Sections ausblenden:** `data-nav-hide-zone` auf jede Section, in der die Nav verschwinden soll. Auf der Nav reicht `data-nav`, ein `data-nav-hide` ist dafür nicht nötig – so kann die Nav ein Symbol sein, Seiten ohne Zone bleiben unberührt. Solange so eine Section hinter der Nav liegt, schiebt sich die Nav nach oben aus dem Viewport, danach kommt sie zurück.

**Nav nach Scrollrichtung aus- und einblenden:** `data-nav-hide` auf dem Nav-Wrapper: runter → raus, hoch → rein, ganz oben immer sichtbar (nur auf Seiten ohne Zone). `data-nav-hide="scroll"`: immer nach Scrollrichtung, auch mit Zonen. `data-nav-hide="zone"`: nie nach Scrollrichtung. Optional: `data-nav-hide-offset="120"` (erst ab so vielen px, Default 1,5 × Nav-Höhe) und `data-nav-hide-threshold="10"` (px in eine Richtung, bevor sie reagiert).

Offenes Dropdown/Mobile-Menü und Tastatur-Fokus halten die Nav immer eingeblendet. Tempo: `--nav-hide-duration` (Default `0.5s`), `--nav-hide-ease`. Eigener Code: `window.Baseline.navHide()` / `navShow()`.

**Accordion / FAQ:** Öffnen und Schließen bleibt bei der Webflow Interaction (Trigger "Mouse click (tap)", 1. Klick auf, 2. Klick zu, geschlossen = Höhe 0). Baseline ergänzt:

| Attribut | Wo | Funktion |
|---|---|---|
| `data-accordion` | Wrapper, z. B. Collection List | Gruppe. `="single"`: nur eine Frage gleichzeitig offen |
| `data-accordion-trigger` | Element mit der Click-Interaction | bekommt `role="button"`, Tastatur (Enter/Leertaste), `aria-expanded`, `aria-controls` |
| `data-accordion-content` | Antwort-Wrapper | erkennt offen/zu. Erstes Kind bekommt `margin-top: var(--accordion-gap, 0.5rem)` als Abstand zur Frage |
| `data-accordion-item` | eine Frage (optional) | nur nötig, wenn Trigger und Antwort Geschwister sind |

**FAQ-Schema (Microdata, direkt in Webflow):** nicht per JS, damit es im statischen HTML steht und auch AI-Crawler ohne JavaScript es lesen. Nur ein FAQPage pro Seite.

| Element | Attribute |
|---|---|
| Collection List Wrapper | `itemscope`, `itemtype="https://schema.org/FAQPage"` |
| Collection Item | `itemscope`, `itemprop="mainEntity"`, `itemtype="https://schema.org/Question"` |
| Frage (Heading) | `itemprop="name"` |
| Antwort-Wrapper | `itemscope`, `itemprop="acceptedAnswer"`, `itemtype="https://schema.org/Answer"` |
| Rich Text der Antwort | `itemprop="text"` |

**Umbrüche Desktop / Mobile:** `data-br-desktop` auf `<body>` (oder einem Wrapper). Danach gilt:

| Was | Desktop | Mobile (bis 767 px) |
|---|---|---|
| Shift + Enter (`<br>`) | Umbruch | kein Umbruch, Wörter bleiben durch ein Leerzeichen getrennt |
| Span mit Klasse `br-mobile` um das erste Wort der neuen Zeile | kein Umbruch | Umbruch |
| `<br>` in einem Element mit `data-keep-br` (z. B. Adresse) | Umbruch | Umbruch |

`.br-mobile` funktioniert auch ohne `data-br-desktop`.

Attribute ohne Wert (`underline`, `animate-stroke`) funktionieren auch mit dem alten `="true"`.

Die vollständige Doku zu jedem Modul steht im Kopf der jeweiligen Datei in `src/modules/`.

---

## Aufbau

```
src/
├── index.js            ← Setup, Imports, Boot (modules-Liste)
├── core/
│   ├── utils.js        ← onReady, run (Fehler-Isolation)
│   ├── signals.js      ← Signale zwischen Modulen (Preloader → Reveal, Stroke)
│   ├── trigger.js      ← trigger="load" / "preloader" für Reveal und Stroke
│   └── constants.js
├── modules/            ← ein Modul = eine Datei
└── css/
    ├── index.css       ← importiert alles in fester Reihenfolge
    ├── base.css        ← Page Transition, Loader
    ├── modules/        ← CSS zu den JS-Modulen, gleiche Namen
    ├── vendor/         ← Swiper, Flickity, Bunny
    └── a11y.css        ← Reduced Motion (immer zuletzt)
dist/                   ← gebaut, wird von Webflow geladen. Nicht von Hand bearbeiten.
webflow/                ← Snippets zum Kopieren nach Webflow
```

---

## Neues Modul anlegen

1. **Datei anlegen:** `src/modules/mein-modul.js`

   ```js
   /* =====================================================
      Mein Modul
      Attribute: data-mein-modul …
      ===================================================== */

   export function initMeinModul() {
     const items = document.querySelectorAll("[data-mein-modul]");
     if (!items.length) return; // Guard

     items.forEach((el) => {
       // …
     });
   }
   ```

2. **In `src/index.js` importieren und in die `modules`-Liste eintragen.**
3. **CSS (falls nötig):** `src/css/modules/mein-modul.css` anlegen und in `src/css/index.css` importieren.

### Regeln

- **Guard zuerst:** Ohne passende Elemente sofort `return`. Wird eine Library gebraucht: `if (typeof Swiper === "undefined") return;`
- **Kein eigenes `DOMContentLoaded`:** Das Timing übernimmt der Boot. Bei Code von Osmo, Codepen & Co. den Listener entfernen und nur die `init`-Funktion übernehmen.
- **Selektoren über `data-`Attribute, nicht über Webflow-Klassen.** Klassen werden im Designer umbenannt, Attribute bleiben. Pro Modul ein Präfix (`data-mein-modul-*`).
- **Styling ins CSS, nicht ins JS.** JS setzt nur Zustände (`data-status="active"`, `is--active`).
- **Neue GSAP-Plugins** in `src/index.js` bei `gsap.registerPlugin(...)` ergänzen und in `webflow/footer.html` laden.
- **Nichts global machen**, außer es ist gewollt: dann explizit `window.xyz = …`.
- **Reihenfolge in der Liste** spielt nur eine Rolle, wenn Module voneinander abhängen (z. B. Preloader vor Reveal).

### Testen

Konsole öffnen. Scheitert ein Modul, steht dort `[Baseline] initXyz failed`, und alle anderen Module laufen trotzdem weiter. Auch eine Seite **ohne** das neue Modul testen. Bleibt sie fehlerfrei, sitzt der Guard richtig.

---

## Workflow & Versionen

1. Änderung in `src/`, über GitHub im Browser (Taste `.`), lokal oder per Claude.
2. Push auf `main` → die GitHub Action baut `dist/` automatisch und committet es.
3. **Release:** Tag setzen (Releases → „Draft a new release“ → Tag `v1.1.0`).
4. Im Kundenprojekt die Version in **beiden** URLs (Head + Footer) hochsetzen, aber nur dort, wo du das Update willst.

Jede Änderung wird im [`CHANGELOG.md`](CHANGELOG.md) dokumentiert. Jede Änderung bekommt ein eigenes Release.

| Änderung | Version | Beispiel |
|---|---|---|
| Bugfix, keine Auswirkung auf bestehende Seiten | dritte Stelle | `1.0.0` → `1.0.1` |
| Neues Modul / neue Option | zweite Stelle | `1.0.1` → `1.1.0` |
| Attribut umbenannt oder Verhalten geändert, alte Seiten brechen | erste Stelle | `1.1.0` → `2.0.0` |

**Lokal bauen (optional):**

```bash
npm install
npm run build   # einmal bauen
npm run watch   # JS bei jeder Änderung neu bauen
```

### Cache

jsDelivr cached Tags dauerhaft, `@1.0.0` liefert also immer genau diese Version. Deshalb **nie einen bestehenden Tag überschreiben**, sondern immer eine neue Version taggen.

---

## Bekannte Punkte

- **Bunny Player:** Das CSS liegt in Baseline (`css/vendor/bunny.css`), das JS noch lokal auf den Seiten, die den Player nutzen. Es ist ein Kandidat für ein eigenes Modul.
- **Tab Checkbox:** Die Farben werden per JS gesetzt. Sie könnten über `.tab-item:has(input:checked)` ins CSS wandern, dann entfällt das Modul.
- **Farben:** Die Hex-Werte sind noch im CSS verteilt. Später können sie als Tokens (`--bl-color-*`) zentral gesammelt und auf Webflow-Variablen gemappt werden.
