/* KLYXORA Smooth 3D Transition Engine (powered by local GSAP)
   Zero redesign — preserves 100% of your original site & ready wallpapers,
   adding buttery 60/120/240Hz parallax, spring 3D modal transitions,
   theme-matched crossfade, 3D hover tilt on cards, and admin-only Download ZIP. */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = function () {
    return typeof window.gsap !== 'undefined' && !prefersReduced && !window.__potato;
  };

  // 1. Single-layer GPU translate3d parallax on the wallpaper host
  var targetX = 0, targetY = 0, curX = 0, curY = 0, parallaxRunning = false;
  function stepParallax() {
    if (prefersReduced || window.__potato) {
      parallaxRunning = false;
      return;
    }
    var host = document.getElementById('klyx-wallpaper');
    if (!host) {
      parallaxRunning = false;
      return;
    }
    curX += (targetX - curX) * 0.085;
    curY += (targetY - curY) * 0.085;
    var tx = (curX * -10).toFixed(2);
    var ty = (curY * -8).toFixed(2);
    host.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(1.03)';

    if (Math.abs(targetX - curX) > 0.002 || Math.abs(targetY - curY) > 0.002) {
      requestAnimationFrame(stepParallax);
    } else {
      parallaxRunning = false;
    }
  }

  window.addEventListener(
    'pointermove',
    function (e) {
      if (prefersReduced || window.__potato) return;
      targetX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      if (!parallaxRunning) {
        parallaxRunning = true;
        requestAnimationFrame(stepParallax);
      }
    },
    { passive: true }
  );

  // 2. CINEMATIC MASTER THEME TRANSITION ENGINE
  // Radial View Transition iris from the exact click origin + dual neon shockwave rings +
  // fast additive prism-spark canvas + depth settle impulse + sleek theme reveal banner.
  var lastPointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, ts: 0 };
  document.addEventListener(
    'pointerdown',
    function (e) {
      lastPointer.x = e.clientX;
      lastPointer.y = e.clientY;
      lastPointer.ts = performance.now();
    },
    { passive: true, capture: true }
  );

  var veil = document.createElement('div');
  veil.id = 'kx-theme-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);

  var burstCanvas = document.createElement('canvas');
  burstCanvas.id = 'kx-theme-burst';
  burstCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(burstCanvas);
  var bCtx = burstCanvas.getContext('2d');

  var activeTransition = null;
  var burstRaf = 0;
  var activeBanner = null;
  var lastTheme = document.documentElement.dataset.theme || 'carbon';

  function getThemeMeta(idOrObj) {
    if (idOrObj && typeof idOrObj === 'object' && idOrObj.a1) return idOrObj;
    var list = window.__kxThemes || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === idOrObj) return list[i];
    }
    return { id: String(idOrObj || 'carbon'), name: String(idOrObj || 'Carbon'), tag: '', bg: '#070709', a1: '#9333EA', a2: '#A855F7' };
  }

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return 'rgba(168,85,247,' + alpha + ')';
    var h = hex.replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return 'rgba(168,85,247,' + alpha + ')';
    var n = parseInt(h, 16);
    if (Number.isNaN(n)) return 'rgba(168,85,247,' + alpha + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  function stopBurstCanvas() {
    if (burstRaf) {
      cancelAnimationFrame(burstRaf);
      burstRaf = 0;
    }
    burstCanvas.style.display = 'none';
    if (bCtx) bCtx.clearRect(0, 0, burstCanvas.width, burstCanvas.height);
  }

  function spawnShockwaveRings(ox, oy, maxRadius, theme) {
    document.querySelectorAll('.kx-theme-wave').forEach(function (el) { el.remove(); });
    var scaleTarget = Math.max((maxRadius * 2.15) / 120, 2);
    [false, true].forEach(function (isOuter, idx) {
      var ring = document.createElement('div');
      ring.className = isOuter ? 'kx-theme-wave outer' : 'kx-theme-wave';
      ring.style.setProperty('--kx-tx', ox + 'px');
      ring.style.setProperty('--kx-ty', oy + 'px');
      ring.style.setProperty('--kx-t-a1', hexToRgba(theme.a1, 0.85));
      ring.style.setProperty('--kx-t-a2', hexToRgba(theme.a2, 0.95));
      document.body.appendChild(ring);

      var anim = ring.animate(
        [
          { transform: 'translate3d(-50%,-50%,0) scale(0.05)', opacity: isOuter ? 0.85 : 1 },
          { transform: 'translate3d(-50%,-50%,0) scale(' + (scaleTarget * (isOuter ? 0.62 : 0.45)).toFixed(2) + ')', opacity: isOuter ? 0.65 : 0.88, offset: 0.35 },
          { transform: 'translate3d(-50%,-50%,0) scale(' + (scaleTarget * (isOuter ? 1.14 : 1.0)).toFixed(2) + ')', opacity: 0 },
        ],
        {
          duration: isOuter ? 880 : 700,
          delay: idx * 55,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards',
        }
      );
      anim.onfinish = function () { ring.remove(); };
      anim.oncancel = function () { ring.remove(); };
      setTimeout(function () { if (ring.parentNode) ring.remove(); }, 1100);
    });
  }

  function spawnPrismBurst(ox, oy, maxRadius, theme) {
    if (!bCtx || prefersReduced || window.__potato) return;
    stopBurstCanvas();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = window.innerWidth;
    var H = window.innerHeight;
    burstCanvas.width = Math.round(W * dpr);
    burstCanvas.height = Math.round(H * dpr);
    bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    burstCanvas.style.display = 'block';

    var colors = [theme.a2, theme.a1, '#ffffff', theme.a2];
    var COUNT = 56;
    var parts = [];
    for (var i = 0; i < COUNT; i++) {
      var ang = (Math.PI * 2 * i) / COUNT + (Math.random() - 0.5) * 0.2;
      var speed = 0.48 + Math.random() * 0.72;
      parts.push({
        ang: ang,
        swirl: (Math.random() - 0.5) * 0.55,
        dist: 18 + Math.random() * 24,
        target: maxRadius * speed,
        size: 3 + Math.random() * 5.5,
        len: 10 + Math.random() * 22,
        rot: ang,
        color: colors[i % colors.length],
        delay: Math.random() * 0.08,
        kind: i % 3 === 0 ? 'diamond' : 'streak',
      });
    }

    var DURATION = 780;
    var t0 = performance.now();
    function frame(now) {
      var elapsed = Math.max(0, now - t0);
      var p = Math.max(0, Math.min(elapsed / DURATION, 1));
      bCtx.clearRect(0, 0, W, H);

      // Subtle glowing halo tracking the leading edge
      var waveR = Math.pow(p, 0.56) * maxRadius * 0.98;
      var haloAlpha = (1 - p) * 0.24;
      if (Number.isFinite(waveR) && waveR > 1 && Number.isFinite(ox) && Number.isFinite(oy) && haloAlpha > 0.01) {
        var grad = bCtx.createRadialGradient(ox, oy, Math.max(0, waveR - 110), ox, oy, waveR + 34);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.65, hexToRgba(theme.a1, haloAlpha));
        grad.addColorStop(0.92, hexToRgba(theme.a2, haloAlpha * 1.45));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        bCtx.fillStyle = grad;
        bCtx.fillRect(0, 0, W, H);
      }

      for (var i = 0; i < parts.length; i++) {
        var pt = parts[i];
        var lp = Math.max(0, Math.min((p - pt.delay) / (1 - pt.delay), 1));
        if (lp <= 0 || lp >= 1) continue;
        var eased = 1 - Math.pow(1 - lp, 3.2);
        var curAng = pt.ang + pt.swirl * eased;
        var r = pt.dist + (pt.target - pt.dist) * eased;
        var px = ox + Math.cos(curAng) * r;
        var py = oy + Math.sin(curAng) * r;
        var alpha = (1 - lp) * Math.min(lp * 4.5, 1) * 0.92;

        bCtx.save();
        bCtx.globalAlpha = alpha;
        bCtx.translate(px, py);
        bCtx.rotate(curAng);
        bCtx.fillStyle = pt.color;
        if (pt.kind === 'diamond') {
          var s = pt.size * (1 - lp * 0.45);
          bCtx.beginPath();
          bCtx.moveTo(s * 1.7, 0);
          bCtx.lineTo(0, s * 0.72);
          bCtx.lineTo(-s * 1.7, 0);
          bCtx.lineTo(0, -s * 0.72);
          bCtx.closePath();
          bCtx.fill();
        } else {
          var l = pt.len * (1 - lp * 0.55);
          var w = pt.size * 0.45;
          bCtx.fillRect(-l * 0.5, -w * 0.5, l, w);
        }
        bCtx.restore();
      }

      if (p < 1) {
        burstRaf = requestAnimationFrame(frame);
      } else {
        stopBurstCanvas();
      }
    }
    burstRaf = requestAnimationFrame(frame);
  }

  function showThemeBanner(theme) {
    if (activeBanner) {
      activeBanner.remove();
      activeBanner = null;
    }
    var banner = document.createElement('div');
    banner.className = 'kx-theme-banner' + (theme.id === 'sakura_light' ? ' is-light' : '');
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.style.setProperty('--kx-t-bg', theme.bg || '#09090d');
    banner.style.setProperty('--kx-t-a1', theme.a1 || '#9333EA');
    banner.style.setProperty('--kx-t-a2', theme.a2 || '#C084FC');

    var orb = document.createElement('span');
    orb.className = 'kx-theme-banner-orb';
    var wrap = document.createElement('div');
    wrap.className = 'kx-theme-banner-text';
    var title = document.createElement('span');
    title.className = 'kx-theme-banner-name';
    title.textContent = theme.name || theme.id;
    var tag = document.createElement('span');
    tag.className = 'kx-theme-banner-tag';
    tag.textContent = theme.tag || 'Theme activated';

    wrap.appendChild(title);
    wrap.appendChild(tag);
    banner.appendChild(orb);
    banner.appendChild(wrap);
    document.body.appendChild(banner);
    activeBanner = banner;

    if (hasGsap()) {
      window.gsap.fromTo(
        banner,
        { opacity: 0, y: -24, scale: 0.88, rotationX: 16, transformPerspective: 800 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotationX: 0,
          duration: 0.42,
          ease: 'back.out(1.6)',
          onComplete: function () {
            window.gsap.to(banner, {
              opacity: 0,
              y: -16,
              scale: 0.94,
              delay: 1.15,
              duration: 0.32,
              ease: 'power2.in',
              onComplete: function () {
                if (activeBanner === banner) activeBanner = null;
                banner.remove();
              },
            });
          },
        }
      );
    } else {
      banner.style.opacity = '1';
      banner.style.transform = 'translate3d(-50%, 0, 0)';
      setTimeout(function () {
        if (activeBanner === banner) activeBanner = null;
        banner.remove();
      }, 1500);
    }
  }

  function pulseDepthSettle() {
    if (!hasGsap()) return;
    var activeDialog = document.querySelector('#settings-modal:not(.hidden) .st-sheet, #profile-modal:not(.hidden) .carbon-surface, #auth-gateway:not(.hidden) .carbon-surface, #app-shell:not(.hidden)');
    if (activeDialog && !activeDialog.__kxPulseBusy) {
      activeDialog.__kxPulseBusy = true;
      window.gsap.fromTo(
        activeDialog,
        { scale: 0.985 },
        {
          scale: 1,
          duration: 0.5,
          ease: 'back.out(1.8)',
          clearProps: 'transform',
          onComplete: function () { activeDialog.__kxPulseBusy = false; },
        }
      );
    }
    var lbl = document.getElementById('current-theme-label');
    if (lbl) {
      window.gsap.fromTo(
        lbl,
        { scale: 1.24, opacity: 0.5 },
        { scale: 1, opacity: 1, duration: 0.36, ease: 'back.out(2)', clearProps: 'transform,opacity' }
      );
    }
  }

  function playMasterThemeTransition(oldThemeInput, newThemeInput, applyFn) {
    var theme = getThemeMeta(newThemeInput);
    var useRecentPointer = performance.now() - lastPointer.ts < 1200;
    var ox = useRecentPointer ? lastPointer.x : window.innerWidth * 0.5;
    var oy = useRecentPointer ? lastPointer.y : window.innerHeight * 0.5;
    var maxRadius = Math.hypot(
      Math.max(ox, window.innerWidth - ox),
      Math.max(oy, window.innerHeight - oy)
    );

    if (activeTransition && typeof activeTransition.skipTransition === 'function') {
      try { activeTransition.skipTransition(); } catch (_) {}
      activeTransition = null;
    }

    lastTheme = theme.id;

    veil.style.setProperty('--kx-tx', ox + 'px');
    veil.style.setProperty('--kx-ty', oy + 'px');
    veil.style.setProperty('--kx-t-a1', hexToRgba(theme.a1, 0.38));
    veil.style.setProperty('--kx-t-a2', hexToRgba(theme.a2, 0.52));

    if (prefersReduced || window.__potato) {
      if (typeof applyFn === 'function') applyFn();
      return;
    }

    // Immediate tactile visual blast layered right on top of the radial theme reveal
    spawnShockwaveRings(ox, oy, maxRadius, theme);
    spawnPrismBurst(ox, oy, maxRadius, theme);
    showThemeBanner(theme);

    if (typeof document.startViewTransition === 'function') {
      try {
        var transition = document.startViewTransition(function () {
          if (typeof applyFn === 'function') applyFn();
        });
        activeTransition = transition;
        transition.ready
          .then(function () {
            document.documentElement.animate(
              {
                clipPath: [
                  'circle(0px at ' + ox + 'px ' + oy + 'px)',
                  'circle(' + Math.ceil(maxRadius + 24) + 'px at ' + ox + 'px ' + oy + 'px)',
                ],
              },
              {
                duration: 680,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
            pulseDepthSettle();
          })
          .catch(function () {});
        transition.finished
          .finally(function () {
            if (activeTransition === transition) activeTransition = null;
          });
      } catch (_) {
        if (typeof applyFn === 'function') applyFn();
        pulseDepthSettle();
      }
    } else {
      // Smooth fallback for browsers without View Transitions API
      if (hasGsap()) {
        window.gsap.fromTo(
          veil,
          { opacity: 0.72, scale: 0.86 },
          { opacity: 0, scale: 1.12, duration: 0.68, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' }
        );
      }
      setTimeout(function () {
        if (typeof applyFn === 'function') applyFn();
        pulseDepthSettle();
      }, 90);
    }
  }

  window.__kxPlayThemeChange = playMasterThemeTransition;

  // Also trigger the glowing pulse + banner if data-theme changes programmatically outside setTheme
  new MutationObserver(function () {
    var nextTheme = document.documentElement.dataset.theme || 'carbon';
    if (nextTheme !== lastTheme) {
      lastTheme = nextTheme;
      if (!activeTransition && hasGsap()) {
        var meta = getThemeMeta(nextTheme);
        var ox = window.innerWidth * 0.5;
        var oy = window.innerHeight * 0.5;
        var mr = Math.hypot(ox, oy);
        spawnShockwaveRings(ox, oy, mr, meta);
        spawnPrismBurst(ox, oy, mr, meta);
        showThemeBanner(meta);
        pulseDepthSettle();
      }
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // 3. Smooth 3D spring entrance on modals, drawers, avatar studio & newly opened sheets
  function animatePanelIn(panel) {
    if (!panel || !hasGsap() || panel.__kxAnimLock) return;
    panel.__kxAnimLock = true;
    window.gsap.fromTo(
      panel,
      { opacity: 0, scale: 0.93, y: 18, rotationX: 8, transformPerspective: 1000 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        rotationX: 0,
        duration: 0.36,
        ease: 'back.out(1.38)',
        clearProps: 'transform,opacity',
        onComplete: function () {
          panel.__kxAnimLock = false;
        },
      }
    );
  }

  var modalIds = [
    'profile-modal',
    'avatar-modal',
    'call-modal',
    'amo-map-modal',
    'premium-modal',
    'quests-modal',
    'fyp-modal',
    'qr-modal',
    'wb-modal',
    'watch-modal',
    'saved-modal',
    'settings-modal',
    'admin-modal',
    'cmd-palette-modal',
  ];

  var classObserver = new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var m = mutations[i];
      var el = m.target;
      if (!(el instanceof HTMLElement)) continue;
      if (m.attributeName === 'class') {
        var wasHidden = (m.oldValue || '').indexOf('hidden') !== -1;
        var isHidden = el.classList.contains('hidden');
        if (wasHidden && !isHidden) {
          var inner = el.querySelector('.st-sheet, .carbon-surface, > div');
          animatePanelIn(inner || el);
        }
      }
    }
  });

  modalIds.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) classObserver.observe(el, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
  });

  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (node) {
        if (!(node instanceof HTMLElement)) return;
        if (node.classList && (node.classList.contains('st-sheet') || node.classList.contains('st-overlay'))) {
          var sheet = node.classList.contains('st-sheet') ? node : node.querySelector('.st-sheet');
          if (sheet) animatePanelIn(sheet);
        }
        if (node.matches && node.matches('[data-msg-id], .msg-row, .message-item') && hasGsap()) {
          window.gsap.fromTo(
            node,
            { opacity: 0, y: 10, rotationX: 5, transformPerspective: 850 },
            { opacity: 1, y: 0, rotationX: 0, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
        }
      });
    });
  }).observe(document.body, { childList: true, subtree: true });

  // 4. Smooth 3D perspective hover tilt on interactive cards (auth card, store cards, theme chips)
  var activeTilt = null;
  document.addEventListener(
    'pointermove',
    function (e) {
      if (!hasGsap()) return;
      var card = e.target && e.target.closest ? e.target.closest('.st-card, .th-chip, #auth-gateway .carbon-surface') : null;
      if (activeTilt && activeTilt !== card) {
        window.gsap.to(activeTilt, {
          rotationX: 0,
          rotationY: 0,
          duration: 0.45,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        activeTilt = null;
      }
      if (!card || card.closest('#call-modal')) return;
      activeTilt = card;
      var r = card.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      var maxDeg = card.matches('#auth-gateway .carbon-surface') ? 3.5 : 6.5;
      window.gsap.to(card, {
        transformPerspective: 1000,
        rotationY: nx * maxDeg * 2,
        rotationX: -ny * maxDeg * 2,
        duration: 0.24,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    },
    { passive: true }
  );

  // Smooth initial 3D entrance on auth card + crisp spring on tab toggle
  var authCard = document.querySelector('#auth-gateway .carbon-surface');
  if (authCard && hasGsap()) {
    window.gsap.fromTo(
      authCard,
      { opacity: 0, y: 18, rotationX: 6, scale: 0.96, transformPerspective: 1100 },
      { opacity: 1, y: 0, rotationX: 0, scale: 1, duration: 0.52, ease: 'power3.out', clearProps: 'transform' }
    );
  }
  document.addEventListener('click', function (e) {
    if (!hasGsap()) return;
    var tabBtn = e.target && e.target.closest ? e.target.closest('#auth-tab-login, #auth-tab-signup, .st-tabs button') : null;
    if (!tabBtn) return;
    window.gsap.fromTo(
      tabBtn,
      { scale: 0.92 },
      { scale: 1, duration: 0.28, ease: 'back.out(2.2)', clearProps: 'transform' }
    );
    var formPanel = tabBtn.closest('#auth-gateway .carbon-surface')?.querySelector('form');
    if (formPanel) {
      window.gsap.fromTo(
        formPanel,
        { opacity: 0.72, y: 8 },
        { opacity: 1, y: 0, duration: 0.26, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }
  });

  // 5. Admin-only Download Code (.zip) button (hidden for guests & regular users, verified server-side)
  function createZipButton() {
    var existing = document.getElementById('kx-zip-btn');
    if (existing) return existing;

    var btn = document.createElement('button');
    btn.id = 'kx-zip-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Download KLYXORA source code as ZIP (Admin only)');
    btn.setAttribute('data-kx-nofx', '1');

    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    var p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4');
    var poly = document.createElementNS(svgNS, 'polyline');
    poly.setAttribute('points', '7 10 12 15 17 10');
    var line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', '12');
    line.setAttribute('y1', '15');
    line.setAttribute('x2', '12');
    line.setAttribute('y2', '3');
    svg.appendChild(p);
    svg.appendChild(poly);
    svg.appendChild(line);

    var label = document.createElement('span');
    label.textContent = 'Admin ZIP';
    btn.appendChild(svg);
    btn.appendChild(label);

    btn.addEventListener('click', async function () {
      if (btn.classList.contains('loading')) return;
      btn.classList.add('loading');
      label.textContent = 'Packing…';
      try {
        var token = null;
        if (typeof window.__kxGetAccessToken === 'function') {
          token = await window.__kxGetAccessToken();
        }
        if (!token) throw new Error('Admin session missing.');

        var res = await fetch('/api/download-zip', {
          cache: 'no-store',
          headers: { Authorization: 'Bearer ' + token },
        });
        if (res.status === 404 || res.status === 405) {
          throw new Error('STATIC_HOST');
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);

        var blob = await res.blob();
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'klyxora-source.zip';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        label.textContent = 'Saved ZIP!';
        if (typeof window.showToast === 'function') window.showToast('KLYXORA source ZIP downloaded!', 'success');
        setTimeout(function () {
          label.textContent = 'Admin ZIP';
        }, 2200);
      } catch (err) {
        label.textContent = 'Admin ZIP';
        if (typeof window.showToast === 'function') {
          var isStatic = err && err.message === 'STATIC_HOST';
          window.showToast(
            isStatic
              ? 'ZIP download requires the Node.js server (unavailable on static hosting).'
              : 'Only signed-in admins can download the ZIP.',
            'error'
          );
        }
      } finally {
        btn.classList.remove('loading');
      }
    });

    document.body.appendChild(btn);
    if (hasGsap()) {
      window.gsap.fromTo(
        btn,
        { opacity: 0, y: 14, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }
      );
    }
    return btn;
  }

  function removeZipButton() {
    var existing = document.getElementById('kx-zip-btn');
    if (existing) existing.remove();
  }

  function syncZipButton(isAdmin) {
    if (isAdmin === true) createZipButton();
    else removeZipButton();
  }

  window.addEventListener('kx-admin-state', function (e) {
    syncZipButton(Boolean(e && e.detail && e.detail.isAdmin));
  });

  // Also observe the original #admin-btn visibility in case it toggles after load
  var adminBtn = document.getElementById('admin-btn');
  if (adminBtn) {
    new MutationObserver(function () {
      var appShell = document.getElementById('app-shell');
      var visibleAdmin = appShell && !appShell.classList.contains('hidden') && !adminBtn.classList.contains('hidden');
      syncZipButton(visibleAdmin);
    }).observe(adminBtn, { attributes: true, attributeFilter: ['class'] });
  }

  // Always start hidden until verified admin state fires
  syncZipButton(false);
})();
