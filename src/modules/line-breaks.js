/* =====================================================
   Line Breaks – Umbrüche nur auf Desktop

   Shift + Enter in Webflow erzeugt ein <br>. Mit
   data-br-desktop werden diese Umbrüche auf Mobile
   (bis 767 px) ausgeblendet. Eigene Mobile-Umbrüche
   setzt man per Span mit der Klasse br-mobile.

   Webflow:
     data-br-desktop   → auf <body> (ganze Seite) oder einen Wrapper
     data-keep-br      → Ausnahme: <br> darin bleibt auch auf Mobile
                         (z. B. Adresse im Footer)
     .br-mobile        → Span um das Wort, das auf Mobile in einer
                         neuen Zeile beginnen soll (Klasse, da Spans
                         im Text keine Attribute bekommen können)

   Das JS sorgt nur dafür, dass neben jedem <br> ein Leerzeichen
   steht. Sonst würden auf Mobile die Wörter zusammenkleben
   ("Hallo<br>Welt" → "HalloWelt"). Auf Desktop ist das
   Leerzeichen am Zeilenende unsichtbar.
   CSS: css/modules/line-breaks.css
   ===================================================== */

const WS = /\s$/;
const WS_START = /^\s/;

function textBefore(node) {
  const prev = node.previousSibling;
  return prev && prev.nodeType === 3 ? prev.textContent : prev ? prev.textContent || "" : "";
}

function textAfter(node) {
  const next = node.nextSibling;
  return next && next.nodeType === 3 ? next.textContent : next ? next.textContent || "" : "";
}

export function initLineBreaks() {
  const scopes = document.querySelectorAll("[data-br-desktop]");
  if (!scopes.length) return;

  scopes.forEach((scope) => {
    scope.querySelectorAll("br").forEach((br) => {
      if (br.closest("[data-keep-br]")) return;
      const before = textBefore(br);
      const after = textAfter(br);
      // Am Anfang/Ende eines Elements oder schon mit Leerzeichen: nichts tun
      if (!before || !after) return;
      if (WS.test(before) || WS_START.test(after)) return;
      br.parentNode.insertBefore(document.createTextNode(" "), br);
    });
  });
}
