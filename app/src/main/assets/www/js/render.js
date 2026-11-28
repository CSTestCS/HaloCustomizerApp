/* Armory Forge - SVG figure renderer */
(function () {
  'use strict';
  var A = window.ARMORY;
  var uid = 0;

  // Shared defs (gradients/patterns) injected once into the document.
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="sh" x1="0" y1="0" x2="0.35" y2="1">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".32"/>' +
      '<stop offset=".35" stop-color="#fff" stop-opacity=".06"/>' +
      '<stop offset=".6" stop-color="#000" stop-opacity=".08"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>' +
    '<pattern id="mesh" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="4" height="4" fill="#2a2f33"/><rect width="2" height="4" fill="#343a3f"/></pattern>' +
    '<radialGradient id="fshadow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '</defs></svg>';
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', DEFS);
  });

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var f = function (c) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); };
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }

  function palette(fac, st) {
    var C = A.COLORS, pal = {
      p: C[st.p % C.length][1],
      s: C[st.s % C.length][1],
      u: 'url(#mesh)', d: '#121518', m: '#6e767c'
    };
    if (fac.id === 'spartan') {
      pal.a = C[st.a % C.length][1];
      var v = A.VISORS[st.v % A.VISORS.length];
      pal.v = v[1]; pal.vd = v[2];
      pal.g = v[1];
      pal.k = '#555';
    } else {
      var gv = A.VISORS[st.g % A.VISORS.length];
      pal.g = gv[1];
      pal.a = shade(C[st.s % C.length][1], 0.25);
      pal.k = A.SKINS[st.k % A.SKINS.length][1];
      pal.v = gv[1]; pal.vd = gv[2];
    }
    return pal;
  }

  var MIRROR = ' transform="matrix(-1 0 0 1 240 0)"';

  function layerSvg(L, pal, vid) {
    var key = L[0], d = L[1], fl = L[2] || '';
    var centered = fl.indexOf('c') >= 0, noShade = fl.indexOf('n') >= 0, noLine = fl.indexOf('o') >= 0;
    var fill, extra = '';
    if (key === 'v') fill = 'url(#' + vid + ')';
    else fill = pal[key] || key;
    var stroke = noLine ? '' : ' stroke="#06090c" stroke-width="1.1" stroke-linejoin="round"';
    if (key === 'g') {
      // cheap glow: wide translucent stroke under a bright core
      extra = '<path d="' + d + '" fill="' + fill + '" stroke="' + fill + '" stroke-width="4" stroke-opacity=".28" stroke-linejoin="round"/>';
      noShade = true; stroke = '';
    }
    var one = extra + '<path d="' + d + '" fill="' + fill + '"' + stroke + '/>';
    if (!noShade) one += '<path d="' + d + '" fill="url(#sh)"/>';
    if (key === 'v') one += '<path d="' + d + '" fill="url(#' + vid + 'g)"/>';
    if (centered) return one;
    return one + '<g' + MIRROR + '>' + one + '</g>';
  }

  function visorDefs(pal, vid) {
    return '<defs><linearGradient id="' + vid + '" x1="0" y1="0" x2=".4" y2="1">' +
      '<stop offset="0" stop-color="' + shade(pal.v, 0.45) + '"/>' +
      '<stop offset=".45" stop-color="' + pal.v + '"/>' +
      '<stop offset="1" stop-color="' + pal.vd + '"/></linearGradient>' +
      '<linearGradient id="' + vid + 'g" x1="0" y1="0" x2="1" y2=".6">' +
      '<stop offset=".18" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset=".26" stop-color="#fff" stop-opacity=".55"/>' +
      '<stop offset=".34" stop-color="#fff" stop-opacity="0"/>' +
      '<stop offset=".48" stop-color="#fff" stop-opacity=".18"/>' +
      '<stop offset=".54" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
  }

  function emblemSvg(st, x, y, s, centered) {
    var bg = A.EMBLEM_BG[st.emblemBg % A.EMBLEM_BG.length][1];
    var fg = A.EMBLEM_FG[st.emblemFg % A.EMBLEM_FG.length][1];
    var cp = A.COLORS[st.ep % A.COLORS.length][1], cs = A.COLORS[st.es % A.COLORS.length][1];
    var out = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity=".92">';
    if (bg) out += '<path d="' + bg + '" fill="' + cs + '" fill-rule="evenodd" stroke="#06090c" stroke-width="5"/>';
    out += '<path d="' + fg + '" fill="' + cp + '" fill-rule="evenodd" stroke="#06090c" stroke-width="' + (bg ? 3 : 5) + '" transform="translate(12 12) scale(.76)"/>';
    return out + '</g>';
  }

  // Standalone emblem (for emblem picker thumbnails & loadout cards)
  function emblem(st) {
    return '<svg viewBox="-4 -4 108 108">' + emblemSvg(st, 0, 0, 1) + '</svg>';
  }

  function figureInner(fac, st, onlyCat) {
    var pal = palette(fac, st), vid = 'vg' + (++uid);
    var out = visorDefs(pal, vid);
    if (!onlyCat) {
      out += '<ellipse cx="120" cy="424" rx="64" ry="9" fill="url(#fshadow)"/>';
    }
    var drawBase = !onlyCat || onlyCat === 'helmet' && fac.id === 'elite';
    if (drawBase) {
      fac.base.forEach(function (L) {
        if (onlyCat === 'helmet' && L[1].indexOf('M120 34') !== 0 && L[1].indexOf('M104 60') !== 0 && L[1].indexOf('M120 70') !== 0) return;
        out += layerSvg(L, pal, vid);
      });
    }
    fac.order.forEach(function (cat) {
      if (onlyCat && onlyCat !== cat) return;
      var part = fac.parts[cat][st[cat] % fac.parts[cat].length];
      part.layers.forEach(function (L) { out += layerSvg(L, pal, vid); });
      if (!onlyCat && cat === 'chest' && (st.emblemBg || true)) {
        var e = fac.emblemAt;
        out += emblemSvg(st, e.x, e.y, e.s);
      }
    });
    return out;
  }

  function figure(fac, st) { return figureInner(fac, st); }

  function partThumb(fac, st, cat, idx) {
    var s2 = {}; for (var k in st) s2[k] = st[k];
    s2[cat] = idx;
    return '<svg viewBox="' + fac.thumbs[cat] + '" preserveAspectRatio="xMidYMid meet">' + figureInner(fac, s2, cat) + '</svg>';
  }

  window.RENDER = { figure: figure, partThumb: partThumb, emblem: emblem, shade: shade, palette: palette };
})();
