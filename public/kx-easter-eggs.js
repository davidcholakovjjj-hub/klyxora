/* KLYXORA Secret Easter Eggs Engine & Codex
   18 discoverable secrets layered gently over the original KLYXORA site.
   Zero redesign, zero fake server coin mutations, GPU-only animations, safe DOM rendering. */
(function () {
  'use strict';

  var STORAGE_KEY = 'kx_easter_codex_v1';
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var EGGS = [
    { id: 'klyxora', title: 'Origin Pulse', icon: '✦', hint: 'Speak the platform’s true name.' },
    { id: 'matrix', title: 'Green Rain', icon: '⌨', hint: 'Enter the falling code stream.' },
    { id: 'party', title: 'Confetti Storm', icon: '🎉', hint: 'Type the word that starts every celebration.' },
    { id: 'aurora', title: 'Polar Curtain', icon: '🌌', hint: 'Name the lights of the far north.' },
    { id: 'rocket', title: 'Orbital Launch', icon: '🚀', hint: 'Summon a ship headed for the stars.' },
    { id: 'ufo', title: 'Night Visitor', icon: '🛸', hint: 'Three letters for an unidentified flyer.' },
    { id: 'cat', title: 'Midnight Neko', icon: '🐱', hint: 'Call for a tiny whiskered friend.' },
    { id: 'disco', title: 'Mirror Ball', icon: '🪩', hint: 'Bring back the shimmering dance floor.' },
    { id: 'gg', title: 'Good Game', icon: '🏆', hint: 'Two letters gamers say with respect.' },
    { id: 'moon', title: 'Lunar Drift', icon: '🌙', hint: 'Call the quiet silver orb in the sky.' },
    { id: 'lightning', title: 'Arc Strike', icon: '⚡', hint: 'Name the bright flash in a storm.' },
    { id: 'sakura', title: 'Petal Breeze', icon: '🌸', hint: 'Spring blossoms drifting across Japan.' },
    { id: 'heart', title: 'Warmth Burst', icon: '💜', hint: 'A soft symbol of affection.' },
    { id: 'ghost', title: 'Friendly Phantom', icon: '👻', hint: 'Boo — a playful spirit passing through.' },
    { id: 'konami', title: 'Arcade Legend', icon: '🎮', hint: 'The timeless 10-key cheat code.' },
    { id: 'logo5', title: 'Founder Hologram', icon: '👑', hint: 'Tap the KLYXORA wordmark five times quickly.' },
    { id: 'ripple', title: 'Stardust Ripple', icon: '💫', hint: 'Double-click open empty wallpaper space.' },
    { id: 'vortex', title: 'Gravity Vortex', icon: '🌀', hint: 'Hold Shift and click the wallpaper.' }
  ];

  var TYPED_WORDS = [
    'klyxora', 'matrix', 'party', 'aurora', 'rocket', 'ufo', 'cat',
    'disco', 'gg', 'moon', 'lightning', 'sakura', 'heart', 'ghost', 'star', 'eggs'
  ];

  function loadFound() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === 'string'; }) : [];
    } catch (_) {
      return [];
    }
  }

  function saveFound(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  var foundSet = new Set(loadFound());

  // Soft procedural Web Audio chime on discovery
  var audioCtx = null;
  function playChime(isNew) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      var now = audioCtx.currentTime;
      var notes = isNew ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880];
      notes.forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        gain.gain.setValueAtTime(0.0001, now + i * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.055, now + i * 0.065 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + 0.34);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.38);
      });
    } catch (_) {}
  }

  function getLayer() {
    var layer = document.getElementById('kx-ee-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'kx-ee-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(layer);
    }
    return layer;
  }

  function spawnBadge(text, icon) {
    var b = document.createElement('div');
    b.className = 'kx-ee-toast';
    b.setAttribute('role', 'status');
    b.setAttribute('aria-live', 'polite');

    var ic = document.createElement('span');
    ic.className = 'kx-ee-toast-icon';
    ic.textContent = icon || '✦';

    var tx = document.createElement('span');
    tx.className = 'kx-ee-toast-text';
    tx.textContent = text;

    b.appendChild(ic);
    b.appendChild(tx);
    document.body.appendChild(b);

    if (typeof window.gsap !== 'undefined' && !prefersReduced) {
      window.gsap.fromTo(
        b,
        { opacity: 0, y: -18, scale: 0.9, rotationX: 12, transformPerspective: 700 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotationX: 0,
          duration: 0.38,
          ease: 'back.out(1.6)',
          onComplete: function () {
            window.gsap.to(b, {
              opacity: 0,
              y: -14,
              scale: 0.95,
              delay: 2.3,
              duration: 0.3,
              ease: 'power2.in',
              onComplete: function () { b.remove(); }
            });
          }
        }
      );
    } else {
      b.style.opacity = '1';
      setTimeout(function () { b.remove(); }, 2700);
    }
  }

  function unlock(id) {
    var egg = EGGS.find(function (e) { return e.id === id; });
    if (!egg) return;
    var isNew = !foundSet.has(id);
    if (isNew) {
      foundSet.add(id);
      saveFound(Array.from(foundSet));
    }
    playChime(isNew);
    var countText = foundSet.size + '/' + EGGS.length;
    spawnBadge(
      isNew
        ? 'Secret found: ' + egg.title + ' (' + countText + ')'
        : egg.title + ' replayed (' + countText + ')',
      egg.icon
    );
    updateCodexIfOpen();
  }

  function cleanupNode(el, ms) {
    setTimeout(function () {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, ms);
  }

  function spawnParticles(chars, colors, count, mode) {
    var layer = getLayer();
    var total = prefersReduced ? Math.min(count, 8) : count;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    for (var i = 0; i < total; i++) {
      var p = document.createElement('span');
      p.className = 'kx-ee-particle';
      p.textContent = chars[i % chars.length];
      p.style.color = colors[i % colors.length];
      p.style.fontSize = (16 + Math.random() * 18).toFixed(0) + 'px';

      var startX = Math.random() * vw;
      var startY = mode === 'rise' ? vh + 30 : mode === 'rain' ? -30 - Math.random() * 140 : vh * 0.48;
      var endX = startX + (Math.random() - 0.5) * (mode === 'burst' ? vw * 0.85 : 160);
      var endY = mode === 'rise' ? -60 : mode === 'rain' ? vh + 60 : vh * 0.48 + (Math.random() - 0.5) * vh * 0.72;
      var rot = (Math.random() - 0.5) * 520;
      var dur = (1.6 + Math.random() * 1.4).toFixed(2);
      var delay = (Math.random() * 0.38).toFixed(2);

      p.style.left = '0px';
      p.style.top = '0px';
      layer.appendChild(p);

      if (p.animate && !prefersReduced) {
        p.animate(
          [
            { transform: 'translate3d(' + startX + 'px,' + startY + 'px,0) scale(0.5) rotate(0deg)', opacity: 0 },
            { transform: 'translate3d(' + ((startX + endX) * 0.5) + 'px,' + ((startY + endY) * 0.5) + 'px,0) scale(1.15) rotate(' + (rot * 0.5) + 'deg)', opacity: 1, offset: 0.25 },
            { transform: 'translate3d(' + endX + 'px,' + endY + 'px,0) scale(0.85) rotate(' + rot + 'deg)', opacity: 0 }
          ],
          { duration: Number(dur) * 1000, delay: Number(delay) * 1000, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );
      } else {
        p.style.transform = 'translate3d(' + startX + 'px,' + (vh * 0.3 + Math.random() * vh * 0.35) + 'px,0)';
        p.style.opacity = '0.9';
      }
      cleanupNode(p, (Number(dur) + Number(delay) + 0.25) * 1000);
    }
  }

  function spawnFlyer(glyph, direction, durationMs) {
    var layer = getLayer();
    var f = document.createElement('div');
    f.className = 'kx-ee-flyer';
    f.textContent = glyph;
    layer.appendChild(f);
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var frames;
    if (direction === 'diag-up') {
      frames = [
        { transform: 'translate3d(-60px,' + (vh + 40) + 'px,0) rotate(-32deg) scale(1.1)', opacity: 1 },
        { transform: 'translate3d(' + (vw + 80) + 'px,-90px,0) rotate(-25deg) scale(1.35)', opacity: 1 }
      ];
    } else if (direction === 'across-wave') {
      frames = [
        { transform: 'translate3d(-100px,' + (vh * 0.26) + 'px,0) scale(1.1)', opacity: 0.95 },
        { transform: 'translate3d(' + (vw * 0.35) + 'px,' + (vh * 0.16) + 'px,0) scale(1.25)', opacity: 1 },
        { transform: 'translate3d(' + (vw * 0.7) + 'px,' + (vh * 0.30) + 'px,0) scale(1.2)', opacity: 1 },
        { transform: 'translate3d(' + (vw + 120) + 'px,' + (vh * 0.18) + 'px,0) scale(1.0)', opacity: 0.8 }
      ];
    } else {
      frames = [
        { transform: 'translate3d(' + (vw * 0.5) + 'px,' + (vh + 60) + 'px,0) scale(0.9)', opacity: 0 },
        { transform: 'translate3d(' + (vw * 0.5) + 'px,' + (vh * 0.45) + 'px,0) scale(1.5)', opacity: 1 },
        { transform: 'translate3d(' + (vw * 0.5) + 'px,-80px,0) scale(1.1)', opacity: 0 }
      ];
    }
    if (f.animate && !prefersReduced) {
      f.animate(frames, { duration: durationMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
    } else {
      f.style.transform = 'translate3d(' + (vw * 0.5 - 24) + 'px,' + (vh * 0.35) + 'px,0)';
    }
    cleanupNode(f, durationMs + 120);
  }

  function spawnOverlayBand(className, ms) {
    var el = document.createElement('div');
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    getLayer().appendChild(el);
    cleanupNode(el, ms);
  }

  function spawnRipple(x, y, vortex) {
    var layer = getLayer();
    var rings = vortex ? 3 : 2;
    for (var i = 0; i < rings; i++) {
      var r = document.createElement('div');
      r.className = vortex ? 'kx-ee-ring kx-ee-vortex' : 'kx-ee-ring';
      r.style.left = x + 'px';
      r.style.top = y + 'px';
      layer.appendChild(r);
      if (r.animate && !prefersReduced) {
        r.animate(
          [
            { transform: 'translate(-50%,-50%) scale(0.15) rotate(0deg)', opacity: 0.95 },
            { transform: 'translate(-50%,-50%) scale(' + (vortex ? 2.6 + i * 0.8 : 2.1 + i * 0.7) + ') rotate(' + (vortex ? 220 : 0) + 'deg)', opacity: 0 }
          ],
          { duration: 920 + i * 160, delay: i * 95, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );
      }
      cleanupNode(r, 1500 + i * 160);
    }
  }

  function spawnMatrixRain() {
    var layer = getLayer();
    var wrap = document.createElement('div');
    wrap.className = 'kx-ee-matrix';
    var glyphs = '01アイウエオカキクケコKLYXORA';
    var cols = Math.min(26, Math.floor(window.innerWidth / 54));
    for (var i = 0; i < cols; i++) {
      var col = document.createElement('span');
      col.className = 'kx-ee-matrix-col';
      col.style.left = ((i / Math.max(cols, 1)) * 100).toFixed(2) + '%';
      var s = '';
      for (var j = 0; j < 14; j++) s += glyphs[Math.floor(Math.random() * glyphs.length)] + '\n';
      col.textContent = s;
      wrap.appendChild(col);
      if (col.animate && !prefersReduced) {
        col.animate(
          [
            { transform: 'translate3d(0,-110%,0)', opacity: 0.9 },
            { transform: 'translate3d(0,115vh,0)', opacity: 0.1 }
          ],
          { duration: 1500 + Math.random() * 1100, delay: Math.random() * 300, easing: 'linear', fill: 'forwards' }
        );
      }
    }
    layer.appendChild(wrap);
    cleanupNode(wrap, 3000);
  }

  function spawnCatParade() {
    var layer = getLayer();
    var cat = document.createElement('div');
    cat.className = 'kx-ee-cat';
    cat.textContent = '(=^･ω･^=)  ~  meow!';
    layer.appendChild(cat);
    if (cat.animate && !prefersReduced) {
      cat.animate(
        [
          { transform: 'translate3d(-240px,0,0)', opacity: 1 },
          { transform: 'translate3d(' + (window.innerWidth + 120) + 'px,0,0)', opacity: 1 }
        ],
        { duration: 3100, easing: 'cubic-bezier(0.25, 0.85, 0.35, 1)', fill: 'forwards' }
      );
    } else {
      cat.style.left = '50%';
      cat.style.transform = 'translateX(-50%)';
    }
    cleanupNode(cat, 3200);
  }

  function triggerEffect(id, coords) {
    switch (id) {
      case 'klyxora':
        spawnOverlayBand('kx-ee-prism', 1400);
        spawnParticles(['✦', '◆', 'K', 'X'], ['#c084fc', '#67e8f9', '#f472b6', '#fde047'], 28, 'burst');
        unlock('klyxora');
        break;
      case 'matrix':
        spawnMatrixRain();
        unlock('matrix');
        break;
      case 'party':
        spawnParticles(['■', '●', '▲', '◆', '🎉'], ['#f43f5e', '#a855f7', '#22d3ee', '#facc15', '#34d399'], 44, 'burst');
        unlock('party');
        break;
      case 'aurora':
        spawnOverlayBand('kx-ee-aurora', 2800);
        spawnParticles(['✦', '✧'], ['#67e8f9', '#34d399', '#a78bfa'], 16, 'rise');
        unlock('aurora');
        break;
      case 'rocket':
        spawnFlyer('🚀', 'diag-up', 1900);
        spawnParticles(['✦', '✨', '•'], ['#fde68a', '#fb923c', '#f472b6'], 20, 'rise');
        unlock('rocket');
        break;
      case 'ufo':
        spawnFlyer('🛸', 'across-wave', 2800);
        spawnParticles(['•', '✧'], ['#67e8f9', '#a3e635'], 14, 'rain');
        unlock('ufo');
        break;
      case 'cat':
        spawnCatParade();
        spawnParticles(['🐾', '💜'], ['#f9a8d4', '#c084fc'], 12, 'rise');
        unlock('cat');
        break;
      case 'disco':
        spawnOverlayBand('kx-ee-disco', 2600);
        spawnFlyer('🪩', 'rise', 2200);
        spawnParticles(['✦', '◆', '✧'], ['#fde047', '#f472b6', '#38bdf8', '#c084fc'], 28, 'burst');
        unlock('disco');
        break;
      case 'gg':
        spawnParticles(['GG', '🏆', '✦'], ['#facc15', '#c084fc', '#34d399'], 22, 'burst');
        unlock('gg');
        break;
      case 'moon':
        spawnOverlayBand('kx-ee-moon', 2600);
        spawnFlyer('🌙', 'across-wave', 2900);
        spawnParticles(['✦', '✧', '⋆'], ['#e0e7ff', '#c4b5fd', '#fde68a'], 20, 'rain');
        unlock('moon');
        break;
      case 'lightning':
        spawnOverlayBand('kx-ee-flash', 650);
        spawnParticles(['⚡', '✦'], ['#fef08a', '#38bdf8'], 20, 'rain');
        unlock('lightning');
        break;
      case 'sakura':
        spawnParticles(['🌸', '✿', '❀'], ['#fbcfe8', '#f9a8d4', '#f472b6'], 32, 'rain');
        unlock('sakura');
        break;
      case 'heart':
        spawnParticles(['💜', '💗', '💖', '♥'], ['#c084fc', '#f472b6', '#fb7185'], 26, 'rise');
        unlock('heart');
        break;
      case 'ghost':
        spawnFlyer('👻', 'across-wave', 2800);
        spawnParticles(['✦', '○'], ['#e2e8f0', '#a78bfa'], 14, 'rise');
        unlock('ghost');
        break;
      case 'star':
        spawnParticles(['⭐', '✦', '✧', '⋆'], ['#fde047', '#fef08a', '#c084fc'], 30, 'burst');
        openCodex();
        break;
      case 'eggs':
        openCodex();
        break;
      case 'konami':
        spawnOverlayBand('kx-ee-prism', 2200);
        spawnParticles(['▲', '◆', '●', '★', '✦'], ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'], 52, 'burst');
        unlock('konami');
        break;
      case 'logo5':
        spawnOverlayBand('kx-ee-prism', 1500);
        spawnParticles(['👑', '✦', '◆'], ['#facc15', '#c084fc', '#67e8f9'], 26, 'burst');
        unlock('logo5');
        break;
      case 'ripple':
        spawnRipple(coords ? coords.x : window.innerWidth / 2, coords ? coords.y : window.innerHeight / 2, false);
        unlock('ripple');
        break;
      case 'vortex':
        spawnRipple(coords ? coords.x : window.innerWidth / 2, coords ? coords.y : window.innerHeight / 2, true);
        spawnParticles(['✦', '🌀', '•'], ['#67e8f9', '#c084fc', '#f472b6'], 20, 'burst');
        unlock('vortex');
        break;
    }
  }

  // ---------- Secret Codex Modal (pure safe DOM creation) ----------
  function buildCodexContent(bodyEl, countEl, barEl) {
    var total = EGGS.length;
    var count = foundSet.size;
    if (countEl) countEl.textContent = count + ' / ' + total + ' secrets found';
    if (barEl) barEl.style.width = Math.round((count / total) * 100) + '%';
    if (!bodyEl) return;
    while (bodyEl.firstChild) bodyEl.removeChild(bodyEl.firstChild);

    EGGS.forEach(function (egg) {
      var found = foundSet.has(egg.id);
      var card = document.createElement('div');
      card.className = found ? 'kx-codex-card found' : 'kx-codex-card locked';

      var ic = document.createElement('div');
      ic.className = 'kx-codex-icon';
      ic.textContent = found ? egg.icon : '?';

      var meta = document.createElement('div');
      meta.className = 'kx-codex-meta';

      var title = document.createElement('div');
      title.className = 'kx-codex-name';
      title.textContent = found ? egg.title : 'Locked Secret';

      var hint = document.createElement('div');
      hint.className = 'kx-codex-hint';
      hint.textContent = found ? 'Unlocked' : egg.hint;

      meta.appendChild(title);
      meta.appendChild(hint);
      card.appendChild(ic);
      card.appendChild(meta);

      if (found) {
        var replay = document.createElement('button');
        replay.type = 'button';
        replay.className = 'kx-codex-replay';
        replay.textContent = 'Play';
        replay.addEventListener('click', function () {
          triggerEffect(egg.id);
        });
        card.appendChild(replay);
      }
      bodyEl.appendChild(card);
    });
  }

  function updateCodexIfOpen() {
    var modal = document.getElementById('kx-codex-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    buildCodexContent(
      modal.querySelector('.kx-codex-grid'),
      modal.querySelector('.kx-codex-count'),
      modal.querySelector('.kx-codex-bar-fill')
    );
  }

  function closeCodex() {
    var modal = document.getElementById('kx-codex-modal');
    if (!modal) return;
    modal.classList.add('hidden');
  }

  function openCodex() {
    var modal = document.getElementById('kx-codex-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'kx-codex-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Secret Codex');

      var sheet = document.createElement('div');
      sheet.className = 'kx-codex-sheet';

      var head = document.createElement('div');
      head.className = 'kx-codex-head';

      var titleWrap = document.createElement('div');
      var h = document.createElement('h2');
      h.className = 'kx-codex-title';
      h.textContent = 'Secret Codex';
      var sub = document.createElement('p');
      sub.className = 'kx-codex-count';
      titleWrap.appendChild(h);
      titleWrap.appendChild(sub);

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'kx-codex-close';
      closeBtn.setAttribute('aria-label', 'Close Secret Codex');
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', closeCodex);

      head.appendChild(titleWrap);
      head.appendChild(closeBtn);

      var bar = document.createElement('div');
      bar.className = 'kx-codex-bar';
      var fill = document.createElement('div');
      fill.className = 'kx-codex-bar-fill';
      bar.appendChild(fill);

      var tip = document.createElement('p');
      tip.className = 'kx-codex-tip';
      tip.textContent = 'Tip: Triple-tap the top-right corner or type "eggs" anytime to open this codex.';

      var grid = document.createElement('div');
      grid.className = 'kx-codex-grid';

      sheet.appendChild(head);
      sheet.appendChild(bar);
      sheet.appendChild(tip);
      sheet.appendChild(grid);
      modal.appendChild(sheet);

      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeCodex();
      });
      document.body.appendChild(modal);
    }

    buildCodexContent(
      modal.querySelector('.kx-codex-grid'),
      modal.querySelector('.kx-codex-count'),
      modal.querySelector('.kx-codex-bar-fill')
    );
    modal.classList.remove('hidden');

    var sheetEl = modal.querySelector('.kx-codex-sheet');
    if (sheetEl && typeof window.gsap !== 'undefined' && !prefersReduced) {
      window.gsap.fromTo(
        sheetEl,
        { opacity: 0, scale: 0.92, y: 18, rotationX: 8, transformPerspective: 1000 },
        { opacity: 1, scale: 1, y: 0, rotationX: 0, duration: 0.36, ease: 'back.out(1.4)', clearProps: 'transform,opacity' }
      );
    }
  }

  // ---------- Triggers ----------
  function isTypingTarget(target) {
    if (!target) return false;
    var tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return false;
  }

  function isInteractiveTarget(target) {
    if (!target || !target.closest) return false;
    return Boolean(target.closest('button, a, input, textarea, select, [role="button"], [role="dialog"], .st-sheet, #kx-codex-modal, #auth-gateway .carbon-surface, #left-sidebar, #right-members-drawer, #message-form'));
  }

  var wordBuf = '';
  var wordResetTimer = 0;
  var konamiSeq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var keyBuf = [];

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeCodex();
      return;
    }
    if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;

    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keyBuf.push(k);
    if (keyBuf.length > konamiSeq.length) keyBuf.shift();
    if (keyBuf.join('|') === konamiSeq.join('|')) {
      keyBuf = [];
      triggerEffect('konami');
      return;
    }

    if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
      wordBuf = (wordBuf + e.key.toLowerCase()).slice(-18);
      clearTimeout(wordResetTimer);
      wordResetTimer = setTimeout(function () { wordBuf = ''; }, 2400);
      for (var i = 0; i < TYPED_WORDS.length; i++) {
        var w = TYPED_WORDS[i];
        if (wordBuf.endsWith(w)) {
          wordBuf = '';
          triggerEffect(w);
          break;
        }
      }
    }
  });

  // Tap KLYXORA logo 5 times quickly
  var logoCount = 0;
  var logoTimer = 0;
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var heading = t.closest('h1, h2, .font-extrabold');
    if (heading && /KLYXORA/i.test(heading.textContent || '') && !heading.closest('#kx-codex-modal')) {
      logoCount++;
      clearTimeout(logoTimer);
      logoTimer = setTimeout(function () { logoCount = 0; }, 1600);
      if (logoCount >= 5) {
        logoCount = 0;
        triggerEffect('logo5');
      }
    }
  }, true);

  // Triple-tap top-right corner opens Secret Codex
  var cornerTaps = 0;
  var cornerTimer = 0;
  document.addEventListener('pointerdown', function (e) {
    if (e.clientX >= window.innerWidth - 76 && e.clientY <= 76 && !isInteractiveTarget(e.target)) {
      cornerTaps++;
      clearTimeout(cornerTimer);
      cornerTimer = setTimeout(function () { cornerTaps = 0; }, 900);
      if (cornerTaps >= 3) {
        cornerTaps = 0;
        openCodex();
      }
    }
  }, { passive: true });

  // Double-click empty wallpaper → Stardust Ripple Ring
  document.addEventListener('dblclick', function (e) {
    if (isInteractiveTarget(e.target)) return;
    triggerEffect('ripple', { x: e.clientX, y: e.clientY });
  });

  // Shift + Click empty wallpaper → Gravity Vortex
  document.addEventListener('click', function (e) {
    if (!e.shiftKey || isInteractiveTarget(e.target)) return;
    triggerEffect('vortex', { x: e.clientX, y: e.clientY });
  });

  // Safe helper API
  window.__kxEasterEggs = {
    openCodex: openCodex,
    closeCodex: closeCodex,
    trigger: triggerEffect,
    getProgress: function () { return { found: foundSet.size, total: EGGS.length, ids: Array.from(foundSet) }; }
  };
})();
