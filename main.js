/* Zero To Gain Education — site interactions & animations */
(function () {
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header shadow + back-to-top */
  var header = doc.querySelector('.header'), topBtn = doc.querySelector('.fab .top');
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('scrolled', y > 10);
    if (topBtn) topBtn.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (topBtn) topBtn.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* mobile menu */
  var burger = doc.querySelector('.burger'), shade = doc.querySelector('.menu-shade');
  function closeMenu() { root.classList.remove('menu-open'); if (burger) burger.setAttribute('aria-expanded', 'false'); }
  if (burger) burger.addEventListener('click', function () {
    var open = root.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  if (shade) shade.addEventListener('click', closeMenu);
  doc.querySelectorAll('.nav li.has-dd > a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (window.innerWidth <= 1024) { e.preventDefault(); a.parentNode.classList.toggle('open'); }
    });
  });
  doc.querySelectorAll('.nav .dropdown a').forEach(function (a) { a.addEventListener('click', closeMenu); });

  /* ticker: speed proportional to length, tap to pause */
  var tick = doc.querySelector('.ticker__move');
  if (tick) {
    var w = tick.scrollWidth / 2; tick.style.setProperty('--tick-dur', Math.max(18, w / 70) + 's');
    var tk = doc.querySelector('.ticker'); tk.addEventListener('click', function () { tk.classList.toggle('paused'); });
  }

  /* reveal on scroll */
  var els = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el, i) {
      var d = el.getAttribute('data-d'); if (d) el.style.transitionDelay = d + 'ms';
      io.observe(el);
    });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  /* flip word cards on tap + soft "tun" chime + Japanese pronunciation */
  var actx = null;
  function chime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      var now = actx.currentTime;
      [[880, 0, .22], [1318.5, .07, .16]].forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, now + n[1]);
        g.gain.exponentialRampToValueAtTime(n[2], now + n[1] + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n[1] + 0.9);
        o.connect(g); g.connect(actx.destination); o.start(now + n[1]); o.stop(now + n[1] + 1);
      });
    } catch (e) {}
  }
  function say(text) {
    try {
      if (!('speechSynthesis' in window) || !text) return;
      var vs = speechSynthesis.getVoices(), v = null;
      for (var i = 0; i < vs.length; i++) if (/^ja/i.test(vs[i].lang)) { v = vs[i]; break; }
      if (!v && vs.length) return; /* no Japanese voice on this device: chime only */
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.85; if (v) u.voice = v;
      setTimeout(function () { speechSynthesis.speak(u); }, 250);
    } catch (e) {}
  }
  function flip(w) {
    var on = w.classList.toggle('flip'); chime();
    if (on) { var jp = w.querySelector('.jp'); say(jp && jp.textContent); }
  }
  doc.querySelectorAll('.word').forEach(function (w) {
    w.addEventListener('click', function () { flip(w); });
    w.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(w); } });
  });

  /* country tabs (Japan / China) on the study page */
  var tabs = doc.querySelectorAll('.ctab');
  function showTab(name, scroll) {
    var found = false;
    tabs.forEach(function (tb) { var on = tb.getAttribute('data-tab') === name; if (on) found = true; tb.classList.toggle('on', on); tb.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (!found) return false;
    doc.querySelectorAll('.tabpanel').forEach(function (p) {
      var on = p.getAttribute('data-panel') === name; p.classList.toggle('on', on);
      if (on) p.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    });
    var sel = doc.querySelector('#study-form select[name="Interested in"]');
    if (sel && !sel.value) { for (var i = 0; i < sel.options.length; i++) { if ((name === 'china' && /🇨🇳/.test(sel.options[i].text)) || (name === 'japan' && /🇯🇵/.test(sel.options[i].text))) { sel.selectedIndex = i; break; } } }
    if (scroll) { var w = doc.querySelector('.ctabs-wrap'); if (w) window.scrollTo({ top: w.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' }); }
    return true;
  }
  if (tabs.length) {
    tabs.forEach(function (tb) { tb.addEventListener('click', function (e) { e.preventDefault(); var n = tb.getAttribute('data-tab'); showTab(n); if (history.replaceState) history.replaceState(null, '', '#' + n); }); });
    function fromHash() {
      var h = (location.hash || '').slice(1); if (!h) { showTab('japan'); return; }
      if (h === 'china' || h === 'japan') { showTab(h, true); return; }
      var el = doc.getElementById(h), p = el && el.closest && el.closest('.tabpanel');
      showTab(p ? p.getAttribute('data-panel') : 'japan');
      if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth' }); }, 60);
    }
    fromHash(); window.addEventListener('hashchange', fromHash);
  }

  /* floating kana in hero / page heroes */
  var kana = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん日本語夢学友桜';
  doc.querySelectorAll('.kana-bg').forEach(function (box) {
    var n = window.innerWidth < 700 ? 10 : 22;
    for (var i = 0; i < n; i++) {
      var s = doc.createElement('span');
      s.textContent = kana.charAt(Math.floor(Math.random() * kana.length));
      s.style.left = (Math.random() * 100) + '%';
      s.style.top = (Math.random() * 100) + '%';
      s.style.fontSize = (22 + Math.random() * 46) + 'px';
      s.style.animationDuration = (10 + Math.random() * 14) + 's';
      s.style.animationDelay = (-Math.random() * 14) + 's';
      s.style.animationDirection = Math.random() > .5 ? 'alternate' : 'alternate-reverse';
      box.appendChild(s);
    }
  });

  /* WhatsApp tip bubble */
  var tip = doc.querySelector('.wa-tip');
  if (tip) {
    setTimeout(function () { tip.classList.add('show'); }, 6000);
    setTimeout(function () { tip.classList.remove('show'); }, 14000);
  }

  /* forms: friendly submit state + "send on WhatsApp" with the filled details */
  doc.querySelectorAll('form.admission').forEach(function (form) {
    form.addEventListener('submit', function () {
      var b = form.querySelector('button[type=submit]');
      if (b) { b.disabled = true; b.textContent = b.getAttribute('data-sending') || '...'; }
    });
    var ws = form.querySelector('.wa-send');
    if (ws) ws.addEventListener('click', function () {
      if (!form.reportValidity()) return;
      var lines = ['Zero To Gain Education — ' + (form.querySelector('h3') ? form.querySelector('h3').textContent.replace(/^[^A-Za-z0-9\u0980-\u09FF\u3040-\u9FFF]+/, '').trim() : '')], seen = {};
      form.querySelectorAll('input,select,textarea').forEach(function (el) {
        if (!el.name || el.name.charAt(0) === '_' || el.type === 'hidden' || seen[el.name + el.value] || ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) || !String(el.value).trim()) return;
        seen[el.name + el.value] = 1;
        var f = el.closest('.field'), lb = f && (f.querySelector('label[for]') || f.querySelector('.flabel'));
        lines.push('• ' + (lb ? lb.textContent.replace(/\*/g, '').trim() : el.name) + ': ' + String(el.value).trim());
      });
      window.open('https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  });

  /* play videos only when visible (saves data on phones) */
  var vids = doc.querySelectorAll('video[data-autoplay]');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  /* sakura petals */
  var cv = doc.getElementById('sakura');
  if (cv && !reduce && cv.getContext) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), petals = [];
    var count = window.innerWidth < 700 ? 14 : 26;
    function size() { W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener('resize', size);
    function petal(init) {
      return { x: Math.random() * W, y: init ? Math.random() * H : -20, s: 7 + Math.random() * 8,
        vy: .45 + Math.random() * .8, vx: -.3 + Math.random() * .9, a: Math.random() * 6.28, va: (Math.random() - .5) * .03,
        sw: Math.random() * 6.28, o: .55 + Math.random() * .4, hue: Math.random() > .5 ? '#F7B9C8' : '#FAD1DB' };
    }
    for (var i = 0; i < count; i++) petals.push(petal(true));
    var running = true;
    doc.addEventListener('visibilitychange', function () { running = !doc.hidden; if (running) requestAnimationFrame(draw); });
    function drawPetal(p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, .62 + .38 * Math.sin(p.sw));
      ctx.globalAlpha = p.o; ctx.fillStyle = p.hue; ctx.beginPath();
      ctx.moveTo(0, -p.s); ctx.bezierCurveTo(p.s * .9, -p.s * .6, p.s * .7, p.s * .6, 0, p.s);
      ctx.bezierCurveTo(-p.s * .7, p.s * .6, -p.s * .9, -p.s * .6, 0, -p.s); ctx.fill();
      ctx.globalAlpha = p.o * .5; ctx.strokeStyle = '#E88FA6'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(0, -p.s * .6); ctx.lineTo(0, p.s * .6); ctx.stroke();
      ctx.restore();
    }
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i]; p.sw += .03; p.y += p.vy; p.x += p.vx + Math.sin(p.sw) * .6; p.a += p.va;
        if (p.y > H + 20 || p.x > W + 30 || p.x < -30) petals[i] = petal(false);
        drawPetal(p);
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
})();
