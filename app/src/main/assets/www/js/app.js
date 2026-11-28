/* Armory Forge - app controller */
(function () {
  'use strict';
  var A = window.ARMORY, R = window.RENDER, S = window.AUDIO;
  var $ = function (id) { return document.getElementById(id); };
  var LS_STATE = 'af.state.v1', LS_LOAD = 'af.loadouts.v1', LS_SET = 'af.settings.v1';

  function load(key, def) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function store(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var state = load(LS_STATE, null) || {
    faction: 'spartan', name: 'PLAYER', tag: 'F001',
    spartan: clone(A.factions.spartan.defaults), elite: clone(A.factions.elite.defaults)
  };
  // fill any keys added in later versions
  ['spartan', 'elite'].forEach(function (f) {
    var d = A.factions[f].defaults;
    for (var k in d) if (state[f][k] == null) state[f][k] = d[k];
  });
  var settings = load(LS_SET, { sfx: true, amb: true, motion: true, scan: true });
  var loadouts = load(LS_LOAD, []);
  var ui = { cat: 'helmet', colorSlot: 'p', emblemSlot: 'fg', screen: 'title' };

  function fac() { return A.factions[state.faction]; }
  function cfg() { return state[state.faction]; }
  function persist() { store(LS_STATE, state); }

  // ------------------------------------------------------------------ categories
  function categories() {
    var base = [['helmet', 'HELMET'], ['chest', 'CHEST'], ['shoulders', 'SHOULDERS'], ['arms', 'ARMS'], ['legs', 'LEGS'], ['colors', 'COLORS']];
    if (state.faction === 'spartan') base.push(['visor', 'VISOR']);
    else { base.push(['energy', 'ENERGY']); base.push(['skin', 'SKIN']); }
    base.push(['emblem', 'EMBLEM'], ['aura', 'EFFECT']);
    return base;
  }

  // ------------------------------------------------------------------ screens
  function show(name) {
    var map = { title: 'scr-title', customize: 'scr-custom', loadouts: 'scr-loadouts', settings: 'scr-settings' };
    Object.keys(map).forEach(function (k) { $(map[k]).classList.toggle('active', k === name); });
    ui.screen = name;
    if (name === 'customize') { renderCustomizer(); }
    if (name === 'loadouts') renderLoadouts();
    if (name === 'title') renderTitleArt();
    Aura.setActive(name === 'customize');
  }

  // ------------------------------------------------------------------ title
  var started = false;
  function renderTitleArt() {
    var sp = A.factions.spartan, el = A.factions.elite;
    $('title-art').innerHTML =
      '<svg class="ta-r" viewBox="0 0 240 440">' + R.figure(el, state.elite) + '</svg>' +
      '<svg class="ta-l" viewBox="0 0 240 440">' + R.figure(sp, state.spartan) + '</svg>';
  }
  function begin() {
    if (started) return;
    started = true;
    S.unlock(); S.play('start');
    if (settings.amb) S.startAmbient();
    $('press-start').classList.add('hide');
    $('main-menu').classList.add('show');
    setMenuSel(0);
  }
  var menuItems = [].slice.call(document.querySelectorAll('.menu-item'));
  function setMenuSel(i) { menuItems.forEach(function (m, j) { m.classList.toggle('sel', i === j); }); }
  $('scr-title').addEventListener('click', function (e) { if (!started) { e.stopPropagation(); begin(); } }, true);
  menuItems.forEach(function (m, i) {
    m.addEventListener('touchstart', function () { setMenuSel(i); S.play('move'); }, { passive: true });
    m.addEventListener('click', function () {
      setMenuSel(i); S.play('select');
      var go = m.getAttribute('data-go');
      if (m.getAttribute('data-faction')) { state.faction = m.getAttribute('data-faction'); ui.cat = 'helmet'; ui.colorSlot = 'p'; persist(); }
      setTimeout(function () { show(go); }, 120);
    });
  });

  // ------------------------------------------------------------------ customizer
  function renderFigure(animate) {
    var f = fac(), c = cfg();
    $('figure').innerHTML = R.figure(f, c);
    if (animate) {
      var w = $('figure-wrap'); w.classList.remove('swap'); void w.offsetWidth; w.classList.add('swap');
    }
    var lbl = f.parts.helmet[c.helmet].name + ' / ' + f.parts.chest[c.chest].name;
    $('viewer-label').innerHTML = '<b>' + esc(state.name || 'PLAYER') + '</b>' + lbl;
    Aura.set(c.aura, auraColor());
  }
  function auraColor() {
    var c = cfg();
    if (state.faction === 'spartan') return A.COLORS[c.a][1];
    return A.VISORS[c.g][1];
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

  function renderCustomizer() {
    $('tb-kicker').textContent = fac().label + ' ARMOR';
    $('tb-name').textContent = state.name || 'PLAYER';
    $('tb-tag').textContent = state.tag || '----';
    var cats = categories();
    if (!cats.some(function (c) { return c[0] === ui.cat; })) ui.cat = 'helmet';
    $('cats').innerHTML = cats.map(function (c) {
      return '<button class="cat' + (c[0] === ui.cat ? ' sel' : '') + '" data-cat="' + c[0] + '">' + c[1] + '</button>';
    }).join('');
    renderFigure(true);
    renderPanel();
  }

  $('cats').addEventListener('click', function (e) {
    var b = e.target.closest('.cat'); if (!b) return;
    ui.cat = b.getAttribute('data-cat'); S.play('move');
    [].forEach.call(document.querySelectorAll('.cat'), function (x) { x.classList.toggle('sel', x === b); });
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    renderPanel();
  });

  function itemCard(sel, svg, name, attrs) {
    return '<button class="item' + (sel ? ' sel' : '') + '" ' + attrs + '>' + svg + '<span class="nm">' + name + '</span></button>';
  }
  function swatch(sel, color, attrs, title, grad) {
    var bg = grad || color;
    return '<button class="swatch' + (sel ? ' sel' : '') + '" style="background:' + bg + '" title="' + title + '" ' + attrs + '></button>';
  }
  function slotRow(slots, active, kind) {
    return '<div class="slot-row">' + slots.map(function (s) {
      return '<button class="slot-btn' + (s[0] === active ? ' sel' : '') + '" data-' + kind + '="' + s[0] + '"><i style="background:' + s[2] + '"></i>' + s[1] + '</button>';
    }).join('') + '</div>';
  }

  function renderPanel() {
    var f = fac(), c = cfg(), cat = ui.cat, box = $('items'), html = '';
    var title = categories().filter(function (x) { return x[0] === cat; })[0][1];
    $('panel-title').textContent = title;
    box.className = 'items';
    var sub = '';

    if (f.parts[cat]) {
      var list = f.parts[cat];
      sub = list[c[cat]].name;
      html = list.map(function (p, i) { return itemCard(i === c[cat], R.partThumb(f, c, cat, i), p.name, 'data-part="' + i + '"'); }).join('');
    } else if (cat === 'colors') {
      var slots = state.faction === 'spartan' ? ['p', 's', 'a'] : ['p', 's'];
      if (slots.indexOf(ui.colorSlot) < 0) ui.colorSlot = 'p';
      var cur = c[ui.colorSlot];
      sub = A.COLORS[cur][0];
      html = '<div style="grid-column:1/-1">' + slotRow(slots.map(function (s) { return [s, f.slotNames[s], A.COLORS[c[s]][1]]; }), ui.colorSlot, 'slot') + '</div>';
      box.className = 'items colors';
      html += A.COLORS.map(function (col, i) { return swatch(i === cur, col[1], 'data-color="' + i + '"', col[0]); }).join('');
    } else if (cat === 'visor' || cat === 'energy') {
      var key = cat === 'visor' ? 'v' : 'g';
      sub = A.VISORS[c[key]][0];
      box.className = 'items colors';
      html = A.VISORS.map(function (v, i) {
        var g = 'linear-gradient(160deg,' + R.shade(v[1], .5) + ' 0%,' + v[1] + ' 45%,' + v[2] + ' 100%)';
        return swatch(i === c[key], v[1], 'data-vis="' + i + '" data-key="' + key + '"', v[0], g);
      }).join('');
      html += '<div class="color-name" style="grid-column:1/-1">' + sub + '</div>';
    } else if (cat === 'skin') {
      sub = A.SKINS[c.k][0];
      box.className = 'items colors';
      html = A.SKINS.map(function (k, i) { return swatch(i === c.k, k[1], 'data-skin="' + i + '"', k[0]); }).join('');
      html += '<div class="color-name" style="grid-column:1/-1">' + sub + '</div>';
    } else if (cat === 'emblem') {
      var es = ui.emblemSlot;
      html = '<div style="grid-column:1/-1">' + slotRow([
        ['fg', 'SYMBOL', A.COLORS[c.ep][1]], ['bg', 'BACKING', A.COLORS[c.es][1]],
        ['ep', 'SYM. COLOR', A.COLORS[c.ep][1]], ['es', 'BACK COLOR', A.COLORS[c.es][1]]
      ], es, 'eslot') + '</div>';
      if (es === 'fg' || es === 'bg') {
        var arr = es === 'fg' ? A.EMBLEM_FG : A.EMBLEM_BG, k2 = es === 'fg' ? 'emblemFg' : 'emblemBg';
        sub = arr[c[k2]][0];
        html += arr.map(function (e, i) {
          var t = clone(c); t[k2] = i;
          return itemCard(i === c[k2], R.emblem(t), e[0], 'data-emb="' + i + '" data-ek="' + k2 + '"');
        }).join('');
      } else {
        box.className = 'items colors';
        sub = A.COLORS[c[es]][0];
        html += A.COLORS.map(function (col, i) { return swatch(i === c[es], col[1], 'data-ecol="' + i + '"', col[0]); }).join('');
      }
    } else if (cat === 'aura') {
      sub = A.AURAS[c.aura];
      html = A.AURAS.map(function (n, i) {
        var icon = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="18" fill="none" stroke="' + (i ? auraColor() : '#4a5a66') + '" stroke-width="2" stroke-dasharray="' + (i ? (i * 3) + ' 4' : '2 6') + '"/>' +
          (i ? '<circle cx="30" cy="30" r="6" fill="' + auraColor() + '" opacity=".8"/>' : '<path d="M20 20 L40 40" stroke="#4a5a66" stroke-width="2"/>') + '</svg>';
        return itemCard(i === c.aura, icon, n, 'data-aura="' + i + '"');
      }).join('');
    }
    $('panel-sub').textContent = sub;
    box.innerHTML = html;
  }

  $('items').addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var c = cfg(), d = t.dataset, changed = true, sfx = 'equip';
    if (d.part != null) c[ui.cat] = +d.part;
    else if (d.slot) { ui.colorSlot = d.slot; changed = false; }
    else if (d.color != null) { c[ui.colorSlot] = +d.color; sfx = 'select'; }
    else if (d.vis != null) { c[d.key] = +d.vis; sfx = 'select'; }
    else if (d.skin != null) { c.k = +d.skin; sfx = 'select'; }
    else if (d.eslot) { ui.emblemSlot = d.eslot; changed = false; }
    else if (d.emb != null) { c[d.ek] = +d.emb; sfx = 'select'; }
    else if (d.ecol != null) { c[ui.emblemSlot] = +d.ecol; sfx = 'select'; }
    else if (d.aura != null) { c.aura = +d.aura; }
    else return;
    S.play(changed ? sfx : 'move');
    if (changed) { persist(); renderFigure(sfx === 'equip'); }
    var scroll = $('items').scrollTop;
    renderPanel();
    $('items').scrollTop = scroll;
  });

  $('btn-back').addEventListener('click', function () { S.play('back'); show('title'); });
  [].forEach.call(document.querySelectorAll('[data-back]'), function (b) { b.addEventListener('click', function () { S.play('back'); show('title'); }); });

  $('btn-rand').addEventListener('click', function () {
    var f = fac(), c = cfg(), r = function (n) { return Math.floor(Math.random() * n); };
    Object.keys(f.parts).forEach(function (k) { c[k] = r(f.parts[k].length); });
    c.p = r(A.COLORS.length); c.s = r(A.COLORS.length);
    if (state.faction === 'spartan') { c.a = r(A.COLORS.length); c.v = r(A.VISORS.length); }
    else { c.g = r(A.VISORS.length); c.k = r(A.SKINS.length); }
    c.emblemFg = r(A.EMBLEM_FG.length); c.emblemBg = r(A.EMBLEM_BG.length); c.ep = r(A.COLORS.length); c.es = r(A.COLORS.length);
    S.play('equip'); persist(); renderFigure(true); renderPanel();
  });

  $('btn-photo').addEventListener('click', function () { document.body.classList.add('photo'); S.play('select'); toast('TAP TO EXIT PHOTO MODE'); });
  $('viewer').addEventListener('click', function (e) {
    if (document.body.classList.contains('photo') && !e.target.closest('.tool')) { document.body.classList.remove('photo'); S.play('back'); }
  });

  // ------------------------------------------------------------------ service id
  function openModal(id) { $(id).classList.add('open'); }
  function closeModals() { [].forEach.call(document.querySelectorAll('.modal.open'), function (m) { m.classList.remove('open'); }); }
  [].forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', function () { S.play('back'); closeModals(); }); });
  $('btn-id').addEventListener('click', function () {
    $('in-name').value = state.name; $('in-tag').value = state.tag; S.play('select'); openModal('modal-id');
  });
  $('btn-id-ok').addEventListener('click', function () {
    state.name = ($('in-name').value || 'PLAYER').toUpperCase().trim().slice(0, 16);
    state.tag = ($('in-tag').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || '----';
    persist(); closeModals(); S.play('save'); renderCustomizer();
  });

  // ------------------------------------------------------------------ loadouts
  $('btn-save').addEventListener('click', function () {
    loadouts.unshift({ id: Date.now(), faction: state.faction, name: state.name, tag: state.tag, cfg: clone(cfg()) });
    if (loadouts.length > 40) loadouts.length = 40;
    store(LS_LOAD, loadouts); S.play('save'); toast('LOADOUT SAVED');
  });

  function renderLoadouts() {
    var el = $('loadout-list');
    if (!loadouts.length) { el.innerHTML = '<div class="empty">NO SAVED LOADOUTS<br>SAVE ONE FROM THE ARMORY</div>'; return; }
    el.innerHTML = loadouts.map(function (l, i) {
      var f = A.factions[l.faction];
      return '<div class="lo"><svg viewBox="40 10 160 420" preserveAspectRatio="xMidYMid meet">' + R.figure(f, l.cfg) + '</svg>' +
        '<div class="lo-n">' + esc(l.name) + ' <span style="color:var(--cyan)">' + esc(l.tag) + '</span></div>' +
        '<div class="lo-m">' + f.label + '</div>' +
        '<div class="lo-a"><button class="act primary" data-equip="' + i + '">EQUIP</button><button class="act" data-del="' + i + '">DELETE</button></div></div>';
    }).join('');
  }
  $('loadout-list').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.equip != null) {
      var l = loadouts[+b.dataset.equip];
      state.faction = l.faction; state[l.faction] = clone(l.cfg); state.name = l.name; state.tag = l.tag;
      for (var k in A.factions[l.faction].defaults) if (state[l.faction][k] == null) state[l.faction][k] = A.factions[l.faction].defaults[k];
      persist(); S.play('equip'); ui.cat = 'helmet'; show('customize');
    } else if (b.dataset.del != null) {
      var idx = +b.dataset.del;
      confirmBox('DELETE LOADOUT', 'Remove "' + loadouts[idx].name + '" from the archive?', function () {
        loadouts.splice(idx, 1); store(LS_LOAD, loadouts); renderLoadouts();
      });
    }
  });

  var cfCb = null;
  function confirmBox(title, body, cb) { $('cf-title').textContent = title; $('cf-body').textContent = body; cfCb = cb; S.play('error'); openModal('modal-confirm'); }
  $('cf-ok').addEventListener('click', function () { closeModals(); S.play('back'); if (cfCb) cfCb(); cfCb = null; });

  // ------------------------------------------------------------------ settings
  function applySettings() {
    $('set-sfx').checked = settings.sfx; $('set-amb').checked = settings.amb;
    $('set-motion').checked = settings.motion; $('set-scan').checked = settings.scan;
    S.setSfx(settings.sfx);
    document.body.classList.toggle('no-scan', !settings.scan);
    BG.setOn(settings.motion);
  }
  ['sfx', 'amb', 'motion', 'scan'].forEach(function (k) {
    $('set-' + k).addEventListener('change', function () {
      settings[k] = this.checked; store(LS_SET, settings); applySettings();
      if (k === 'amb') S.setAmb(settings.amb);
      S.play('select');
    });
  });
  $('btn-wipe').addEventListener('click', function () {
    confirmBox('ERASE ARCHIVE', 'Delete all ' + loadouts.length + ' saved loadouts? This cannot be undone.', function () {
      loadouts = []; store(LS_LOAD, loadouts); toast('ARCHIVE ERASED');
    });
  });

  var toastT;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }

  // ------------------------------------------------------------------ android hooks
  window.onAndroidBack = function () {
    if (document.querySelector('.modal.open')) { closeModals(); S.play('back'); return true; }
    if (document.body.classList.contains('photo')) { document.body.classList.remove('photo'); return true; }
    if (ui.screen !== 'title') { S.play('back'); show('title'); return true; }
    return false;
  };
  window.onAppPause = function () { S.suspend(); };
  document.addEventListener('visibilitychange', function () { if (document.hidden) S.suspend(); else S.resume(); });

  // ------------------------------------------------------------------ background FX (dust + light shafts)
  var BG = (function () {
    var cv = $('fx-bg'), cx = cv.getContext('2d'), parts = [], on = true, last = 0, w, h, dpr;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = cv.width = Math.floor(innerWidth * dpr); h = cv.height = Math.floor(innerHeight * dpr);
    }
    size(); addEventListener('resize', size);
    for (var i = 0; i < 46; i++) parts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .4, v: Math.random() * .00025 + .00008, a: Math.random() * .5 + .15 });
    function frame(t) {
      requestAnimationFrame(frame);
      if (!on || t - last < 33) return; last = t;
      cx.clearRect(0, 0, w, h);
      var sway = Math.sin(t / 9000);
      var gr = cx.createLinearGradient(w * .3, 0, w * .7, h);
      gr.addColorStop(0, 'rgba(120,200,255,.07)'); gr.addColorStop(1, 'rgba(120,200,255,0)');
      cx.fillStyle = gr;
      cx.beginPath(); cx.moveTo(w * (.42 + sway * .05), 0); cx.lineTo(w * (.58 + sway * .05), 0); cx.lineTo(w * .9, h); cx.lineTo(w * .2, h); cx.fill();
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.v; p.x += Math.sin(t / 3000 + i) * .00008;
        if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        cx.fillStyle = 'rgba(170,225,255,' + (p.a * (.6 + .4 * Math.sin(t / 700 + i))) + ')';
        cx.fillRect(p.x * w, p.y * h, p.r * dpr, p.r * dpr);
      }
    }
    requestAnimationFrame(frame);
    return { setOn: function (v) { on = v; if (!v) cx.clearRect(0, 0, w, h); } };
  })();

  // ------------------------------------------------------------------ armor effect particles
  var Aura = (function () {
    var cv = $('fx-aura'), cx = cv.getContext('2d'), kind = 0, color = '#fff', active = false, ps = [], last = 0, w = 0, h = 0;
    function size() { var r = cv.getBoundingClientRect(); w = cv.width = Math.floor(r.width); h = cv.height = Math.floor(r.height); }
    addEventListener('resize', size);
    function spawn() {
      var cxm = w / 2, top = h * .08, bot = h * .95, fw = Math.min(w, (bot - top) * .55) * .5;
      var p = { x: cxm + (Math.random() - .5) * fw * 1.6, y: top + Math.random() * (bot - top), life: 1, vx: 0, vy: 0, s: 1 };
      if (kind === 1) { p.y = bot - Math.random() * (bot - top) * .5; p.vy = -(.6 + Math.random()); p.vx = (Math.random() - .5) * .4; p.s = 1.5 + Math.random() * 2; }
      if (kind === 2) { p.seg = []; var x = p.x, y = p.y; for (var i = 0; i < 6; i++) { p.seg.push([x, y]); x += (Math.random() - .5) * 18; y += (Math.random() - .5) * 18; } p.life = .5; }
      if (kind === 3) { p.vy = .25 + Math.random() * .4; p.vx = (Math.random() - .5) * .3; p.s = 1 + Math.random() * 2; }
      if (kind === 4) { p.a = Math.random() * 6.28; p.rad = fw * (.5 + Math.random() * .6); p.y = top + Math.random() * (bot - top) * .8; p.s = 2 + Math.random() * 2; }
      if (kind === 5) { p.y = top - 10; p.vy = 1.5 + Math.random() * 1.5; p.s = 1 + Math.random() * 1.5; }
      ps.push(p);
    }
    function frame(t) {
      requestAnimationFrame(frame);
      if (!active || !kind || t - last < 33) return; last = t;
      if (!w) size();
      cx.clearRect(0, 0, w, h);
      var max = kind === 2 ? 4 : 40;
      if (ps.length < max && Math.random() < (kind === 2 ? .35 : .9)) spawn();
      cx.globalCompositeOperation = 'lighter';
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i];
        p.life -= kind === 2 ? .08 : .012;
        if (p.life <= 0) { ps.splice(i, 1); continue; }
        cx.globalAlpha = Math.max(0, p.life);
        cx.fillStyle = cx.strokeStyle = color;
        if (kind === 2) {
          cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(p.seg[0][0], p.seg[0][1]);
          for (var j = 1; j < p.seg.length; j++) cx.lineTo(p.seg[j][0], p.seg[j][1]);
          cx.stroke();
        } else if (kind === 4) {
          p.a += .03; var x = w / 2 + Math.cos(p.a) * p.rad, y = p.y + Math.sin(p.a * 2) * 6;
          cx.beginPath(); cx.arc(x, y, p.s, 0, 6.28); cx.fill();
        } else if (kind === 5) {
          p.y += p.vy; cx.fillRect(p.x, p.y, p.s, p.s * 6);
        } else {
          p.x += p.vx; p.y += p.vy;
          if (kind === 3) { cx.beginPath(); cx.moveTo(p.x, p.y - p.s * 2); cx.lineTo(p.x + p.s, p.y); cx.lineTo(p.x, p.y + p.s * 2); cx.lineTo(p.x - p.s, p.y); cx.fill(); }
          else { cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 6.28); cx.fill(); }
        }
      }
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(frame);
    return {
      set: function (k, c) { if (k !== kind) ps = []; kind = k; color = c; if (!k) cx.clearRect(0, 0, w, h); size(); },
      setActive: function (v) { active = v; if (!v) cx.clearRect(0, 0, w, h); }
    };
  })();

  // ------------------------------------------------------------------ boot
  applySettings();
  show('title');
})();
