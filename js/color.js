/* ==========================================================================
   Color utilities — derive accessible supporting shades from a family color.
   The family color itself is never changed; only the shades used for text
   and tinted backgrounds are adjusted to meet WCAG contrast targets.
   ========================================================================== */
window.FC = window.FC || {};

FC.color = (function () {
  var INK = '#18181B';
  var PAPER = '#FBFAF7';

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) {
      var s = Math.round(Math.max(0, Math.min(255, v))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('').toUpperCase();
  }

  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  /* Linear mix: t = 0 → a, t = 1 → b */
  function mix(a, b, t) {
    var ra = hexToRgb(a), rb = hexToRgb(b);
    return rgbToHex(ra.map(function (v, i) { return v + (rb[i] - v) * t; }));
  }

  /* Text color (white or ink) to sit on a solid background. Prefers white
     when it passes AA (4.5:1); otherwise whichever contrasts more. */
  function onColor(bg) {
    var w = contrast(bg, '#FFFFFF');
    if (w >= 4.5) return '#FFFFFF';
    return contrast(bg, INK) >= w ? INK : '#FFFFFF';
  }

  /* Darken a color until it reaches `target` contrast against `bg`. */
  function readable(color, bg, target) {
    target = target || 4.5;
    var c = color, step = 0;
    while (contrast(c, bg) < target && step < 20) {
      step++;
      c = mix(color, INK, step * 0.05);
    }
    return c;
  }

  /* Full accent palette for a family color. */
  function palette(accent) {
    var tint = mix(accent, PAPER, 0.91);
    return {
      accent: accent,
      on: onColor(accent),
      text: readable(accent, PAPER, 4.5),
      textOnTint: readable(accent, tint, 4.5),
      tint: tint,
      tintStrong: mix(accent, PAPER, 0.8),
      line: mix(accent, PAPER, 0.62)
    };
  }

  return { INK: INK, PAPER: PAPER, contrast: contrast, mix: mix, onColor: onColor, readable: readable, palette: palette };
})();
