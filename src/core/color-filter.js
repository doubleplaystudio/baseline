/* =====================================================
   Core – Farbe als CSS-Filter

   Färbt Bilder (img, auch PNG/SVG-Dateien) und inline SVGs
   in eine beliebige Zielfarbe, ohne das Markup anzufassen.
   Grundlage: brightness(0) macht alles schwarz (Transparenz
   bleibt), danach bringt eine Filterkette Schwarz auf die
   Zielfarbe. Die Kette wird per Näherung (SPSA) berechnet,
   Abweichung visuell nicht sichtbar.

   Genutzt von: modules/nav-theme.js (Logo/Icons in data-nav-color)

   colorToFilter("#f1f3ec")
     → "brightness(0) saturate(100%) invert(96%) sepia(…) …"
   Weiß liefert den bisherigen Default brightness(0) invert(1).
   Ergebnisse werden je Farbe zwischengespeichert.
   ===================================================== */

const WHITE_FILTER = "brightness(0) invert(1)";
const cache = new Map();

/** CSS-Farbe (Hex, rgb(), Name …) → { r, g, b } oder null */
export function parseColor(value) {
  if (!value) return null;
  const probe = document.createElement("span");
  probe.style.color = "";
  probe.style.color = value.trim();
  if (!probe.style.color) return null; // ungültige Farbe
  probe.style.display = "none";
  document.body.appendChild(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  const m = rgb.match(/[\d.]+/g);
  if (!m || m.length < 3) return null;
  return { r: +m[0], g: +m[1], b: +m[2] };
}

/** Filterkette für eine CSS-Farbe, null bei ungültiger Farbe */
export function colorToFilter(value) {
  const rgb = parseColor(value);
  if (!rgb) return null;
  const key = rgb.r + "," + rgb.g + "," + rgb.b;
  if (cache.has(key)) return cache.get(key);

  let filter;
  if (rgb.r === 255 && rgb.g === 255 && rgb.b === 255) {
    filter = WHITE_FILTER;
  } else {
    // Näherung mit Zufallsanteil: bis zu 10 Durchläufe, bestes Ergebnis zählt
    const solver = new Solver(new Color(rgb.r, rgb.g, rgb.b));
    let best = null;
    for (let i = 0; i < 10 && (!best || best.loss > 0.5); i++) {
      const result = solver.solve();
      if (!best || result.loss < best.loss) best = result;
    }
    filter = "brightness(0) saturate(100%) " + best.filter;
  }
  cache.set(key, filter);
  return filter;
}


/* -----------------------------------------------------
   Farbmodell: wendet die CSS-Filterfunktionen auf eine
   RGB-Farbe an (gleiche Matrizen wie die Filter-Spezifikation)
----------------------------------------------------- */
class Color {
  constructor(r, g, b) {
    this.set(r, g, b);
  }

  set(r, g, b) {
    this.r = clamp(r);
    this.g = clamp(g);
    this.b = clamp(b);
  }

  multiply(m) {
    const r = this.r * m[0] + this.g * m[1] + this.b * m[2];
    const g = this.r * m[3] + this.g * m[4] + this.b * m[5];
    const b = this.r * m[6] + this.g * m[7] + this.b * m[8];
    this.set(r, g, b);
  }

  hueRotate(deg = 0) {
    const a = (deg / 180) * Math.PI;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    this.multiply([
      0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
      0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.140, 0.072 - cos * 0.072 - sin * 0.283,
      0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
    ]);
  }

  sepia(v = 1) {
    const i = 1 - v;
    this.multiply([
      0.393 + 0.607 * i, 0.769 - 0.769 * i, 0.189 - 0.189 * i,
      0.349 - 0.349 * i, 0.686 + 0.314 * i, 0.168 - 0.168 * i,
      0.272 - 0.272 * i, 0.534 - 0.534 * i, 0.131 + 0.869 * i,
    ]);
  }

  saturate(v = 1) {
    this.multiply([
      0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v,
      0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v,
      0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v,
    ]);
  }

  linear(slope = 1, intercept = 0) {
    this.set(
      this.r * slope + intercept * 255,
      this.g * slope + intercept * 255,
      this.b * slope + intercept * 255
    );
  }

  brightness(v = 1) {
    this.linear(v);
  }

  contrast(v = 1) {
    this.linear(v, -(0.5 * v) + 0.5);
  }

  invert(v = 1) {
    this.set(
      (v + (this.r / 255) * (1 - 2 * v)) * 255,
      (v + (this.g / 255) * (1 - 2 * v)) * 255,
      (v + (this.b / 255) * (1 - 2 * v)) * 255
    );
  }

  hsl() {
    const r = this.r / 255;
    const g = this.g / 255;
    const b = this.b / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h * 100, s: s * 100, l: l * 100 };
  }
}

function clamp(v) {
  return Math.max(0, Math.min(255, v));
}


/* -----------------------------------------------------
   Näherung: sucht Werte für invert, sepia, saturate,
   hue-rotate, brightness, contrast (erst grob, dann fein)
----------------------------------------------------- */
class Solver {
  constructor(target) {
    this.target = target;
    this.targetHSL = target.hsl();
    this.tmp = new Color(0, 0, 0);
  }

  solve() {
    const result = this.solveNarrow(this.solveWide());
    return { loss: result.loss, filter: this.css(result.values) };
  }

  solveWide() {
    const A = 5;
    const c = 15;
    const a = [60, 180, 18000, 600, 1.2, 1.2];
    let best = { loss: Infinity };
    for (let i = 0; best.loss > 25 && i < 3; i++) {
      const result = this.spsa(A, a, c, [50, 20, 3750, 50, 100, 100], 1000);
      if (result.loss < best.loss) best = result;
    }
    return best;
  }

  solveNarrow(wide) {
    const A = wide.loss;
    const c = 2;
    const A1 = A + 1;
    const a = [0.25 * A1, 0.25 * A1, A1, 0.25 * A1, 0.2 * A1, 0.2 * A1];
    return this.spsa(A, a, c, wide.values, 500);
  }

  spsa(A, a, c, start, iters) {
    const values = start.slice();
    const alpha = 1;
    const gamma = 1 / 6;
    let best = values.slice();
    let bestLoss = this.loss(values);
    const deltas = new Array(6);
    const high = new Array(6);
    const low = new Array(6);

    for (let k = 0; k < iters; k++) {
      const ck = c / Math.pow(k + 1, gamma);
      for (let i = 0; i < 6; i++) {
        deltas[i] = Math.random() > 0.5 ? 1 : -1;
        high[i] = values[i] + ck * deltas[i];
        low[i] = values[i] - ck * deltas[i];
      }
      const diff = this.loss(high) - this.loss(low);
      for (let i = 0; i < 6; i++) {
        const g = (diff / (2 * ck)) * deltas[i];
        const ak = a[i] / Math.pow(A + k + 1, alpha);
        values[i] = fix(values[i] - ak * g, i);
      }
      const loss = this.loss(values);
      if (loss < bestLoss) {
        best = values.slice();
        bestLoss = loss;
      }
    }
    return { values: best, loss: bestLoss };

    // Wertebereiche: saturate bis 7500 %, brightness/contrast bis 200 %, Hue rundum
    function fix(value, idx) {
      let max = 100;
      if (idx === 2) max = 7500;
      else if (idx === 4 || idx === 5) max = 200;
      if (idx === 3) {
        if (value > max) value %= max;
        else if (value < 0) value = max + (value % max);
      } else if (value < 0) value = 0;
      else if (value > max) value = max;
      return value;
    }
  }

  loss(f) {
    const color = this.tmp;
    color.set(0, 0, 0);
    color.invert(f[0] / 100);
    color.sepia(f[1] / 100);
    color.saturate(f[2] / 100);
    color.hueRotate(f[3] * 3.6);
    color.brightness(f[4] / 100);
    color.contrast(f[5] / 100);
    const hsl = color.hsl();
    return (
      Math.abs(color.r - this.target.r) +
      Math.abs(color.g - this.target.g) +
      Math.abs(color.b - this.target.b) +
      Math.abs(hsl.h - this.targetHSL.h) +
      Math.abs(hsl.s - this.targetHSL.s) +
      Math.abs(hsl.l - this.targetHSL.l)
    );
  }

  css(f) {
    // eine Nachkommastelle: ganze Prozent würden sichtbar von der Zielfarbe abweichen
    const n = (i, m = 1) => Math.round(f[i] * m * 10) / 10;
    return (
      `invert(${n(0)}%) sepia(${n(1)}%) saturate(${n(2)}%) ` +
      `hue-rotate(${n(3, 3.6)}deg) brightness(${n(4)}%) contrast(${n(5)}%)`
    );
  }
}
