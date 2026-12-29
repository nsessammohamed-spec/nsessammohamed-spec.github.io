(function () {
  const D = JSON.parse(document.getElementById('data').textContent);
  const $ = (id) => document.getElementById(id);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

  /* Speech */
  const S = window.speechSynthesis, toast = $('toast');
  let timer, told = false;
  function note(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => toast.classList.remove('on'), 5000); }
  if (S) S.getVoices();
  function say(text, btn) {
    const v = S ? S.getVoices() : [];
    const zh = v.find((x) => /^(zh[-_]CN|cmn)/i.test(x.lang)) || v.find((x) => /^zh/i.test(x.lang) && !/HK|yue/i.test(x.lang));
    if (!zh) { if (btn || !told) note(D.novoice); told = true; return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN'; u.voice = zh; u.rate = 0.75;
    if (btn) { btn.classList.add('on'); u.onend = u.onerror = () => btn.classList.remove('on'); }
    S.cancel(); S.speak(u);
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say, b); });

  /* Menu */
  const menu = document.querySelector('.menu'), nav = $('nav');
  const setMenu = (o) => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

  const dd = document.querySelector('.dd');
  document.addEventListener('click', (e) => { if (dd.open && !dd.contains(e.target) && getComputedStyle(menu).display === 'none') dd.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dd.open) { dd.open = false; dd.querySelector('summary').focus(); } });

  /* Lesson switches */
  document.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
    $('lesson').classList.toggle(b.dataset.toggle, !on);
  }));

  /* Open the level a link points to */
  const reveal = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); const d = t && t.querySelector(':scope > details'); if (d) { d.open = true; t.scrollIntoView(); } };
  window.addEventListener('hashchange', reveal); reveal();

  /* Word search */
  if ($('find')) {
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '').replace(/[\u0622\u0623\u0625]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064a').toLowerCase();
    const topics = [...document.querySelectorAll('.topic')].map((t) => ({ el: t, name: t.querySelector('h2').textContent, key: norm(t.querySelector('h2').textContent), rows: [...t.querySelectorAll('li')].map((li) => { const s = norm(li.querySelector('div').innerText || li.textContent); return { li, s, c: s.replace(/\s+/g, '') }; }) }));
    const run = () => {
      const q = norm($('q').value.trim()), c = q.replace(/\s+/g, ''), only = $('topic').value;
      let total = 0;
      topics.forEach((t) => {
        let k = 0;
        t.rows.forEach((r) => { const ok = (!only || only === t.name) && (!q || r.s.includes(q) || r.c.includes(c) || (q.length > 3 && t.key.includes(q))); r.li.hidden = !ok; if (ok) k++; });
        t.el.hidden = !k; total += k;
      });
      $('count').textContent = fill(D.n, { n: total });
      $('none').hidden = total > 0;
    };
    $('q').addEventListener('input', run); $('topic').addEventListener('change', run);
    $('find').addEventListener('submit', (e) => e.preventDefault());
    run();
  }

  /* Writing pad */
  document.querySelectorAll('.writer').forEach((w) => {
    if (!window.HanziWriter || !window.SINOUS_STROKES) return;
    const ink = w.querySelector('.ink'), fb = w.querySelector('.wfb'), picks = [...w.querySelectorAll('.pick button')];
    let hw, ch = picks[0].textContent;
    const make = () => {
      ink.replaceChildren(); fb.textContent = '';
      const size = ink.clientWidth;
      hw = HanziWriter.create(ink, ch, { width: size, height: size, padding: size * 0.07, strokeColor: '#34122E', radicalColor: '#B71F34', outlineColor: '#EBCFD7', drawingColor: '#34122E', highlightColor: '#F2B24B', drawingWidth: 26, strokeAnimationSpeed: 1.2, delayBetweenStrokes: 220, charDataLoader: (c) => window.SINOUS_STROKES[c] });
    };
    picks.forEach((b) => b.addEventListener('click', () => {
      ch = b.textContent; picks.forEach((x) => x.setAttribute('aria-pressed', x === b));
      w.querySelector('.scount').textContent = fill(D.strokes, { n: window.SINOUS_STROKES[ch].strokes.length }); make();
    }));
    w.querySelector('[data-w=watch]').addEventListener('click', () => { make(); hw.animateCharacter(); });
    w.querySelector('[data-w=trace]').addEventListener('click', () => { make(); fb.textContent = D.wmsg[0]; hw.quiz({ showHintAfterMisses: 2, onComplete: (r) => { fb.textContent = fill(D.wmsg[1], { m: r.totalMistakes }); } }); });
    make();
  });

  if (D.tones) {
  /* Tones */
  const curve = $('curve'), tabs = [...document.querySelectorAll('.tabs button')];
  let cur = 0;
  function show(i) {
    cur = i;
    const t = D.tones[i];
    tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('hz').textContent = D.hz[i];
    $('mean').textContent = t[2];
    $('tn').textContent = (D.ar ? D.tone + ' ' + t[0] : t[0] + ' ' + D.tone) + ': ' + t[1];
    curve.setAttribute('d', D.cur[i]);
    curve.classList.remove('draw'); void curve.getBoundingClientRect(); curve.classList.add('draw');
  }
  tabs.forEach((b, i) => b.addEventListener('click', () => { show(i); say(D.hz[i]); }));
  $('say').addEventListener('click', () => { show(cur); say(D.hz[cur]); });
  }

  /* Helpers */
  const el = (tag, cls, text, lang) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== '') e.textContent = text; if (lang) e.lang = lang; if (tag === 'button') e.type = 'button'; return e; };
  const mix = (l) => { const r = l.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const store = { get(k, d) { try { const v = localStorage.getItem('sinous.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('sinous.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } } };
  const zhEl = (t, c) => el('span', 'zh' + (c ? ' ' + c : ''), t, 'zh-Hans');
  const pyEl = (t) => { const e = el('span', 'py', t, 'zh-Latn'); e.dir = 'ltr'; return e; };
  const btn = (t, c, f) => { const b = el('button', 'btn' + (c ? ' ' + c : ''), t); b.addEventListener('click', f); return b; };
  const isZh = (s) => /[\u3400-\u9fff]/.test(s);

  /* Pinyin table */
  if (D.pin) {
    const T = ['M12 30H188', 'M12 118C70 108 130 70 188 20', 'M12 74C50 130 90 146 112 134C140 118 165 80 188 44', 'M12 18C70 40 130 90 188 142'];
    const pick = (s, talk) => {
      document.querySelectorAll('.prow button').forEach((b) => b.classList.toggle('on', b.dataset.s === s));
      $('psyl').textContent = s;
      $('ptones').replaceChildren(...D.pin[s].map((x, i) => {
        const li = el('li');
        if (!x) { const o = el('span', 'off', D.pno); o.dir = D.ar ? 'rtl' : 'ltr'; li.append(o); return li; }
        const b = el('button'); b.dataset.say = x[1]; b.setAttribute('aria-label', D.spk + ': ' + x[0] + ' ' + x[1]);
        b.innerHTML = '<svg viewBox="0 0 200 160" aria-hidden="true"><path d="' + T[i] + '"/></svg>';
        b.append(pyEl(x[0]), zhEl(x[1])); li.append(b); return li;
      }));
      if (talk) { const f = D.pin[s].find(Boolean); say(f[1]); }
    };
    $('ptable').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) pick(b.dataset.s, true); });
    const tabs = [...document.querySelectorAll('.ini button')];
    tabs.forEach((b) => b.addEventListener('click', () => {
      tabs.forEach((x) => x.setAttribute('aria-pressed', x === b));
      document.querySelectorAll('.prow').forEach((r) => { r.hidden = b.dataset.i !== '*' && r.id !== 'i-' + b.dataset.i; });
    }));
    pick('ma');
  }

  /* Practice */
  if (D.g) {
    const G = D.g, W = D.w, games = {}, tabs = [...document.querySelectorAll('[data-g]')];
    let stopSpeed = () => {};
    const open = (id) => {
      stopSpeed();
      tabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === id));
      document.querySelectorAll('.game').forEach((s) => { s.hidden = s.id !== 'g-' + id; });
      games[id]();
    };
    tabs.forEach((b) => b.addEventListener('click', () => { open(b.dataset.g); history.replaceState(null, '', '#' + b.dataset.g); }));

    /* cards */
    const known = new Set(store.get('known', []));
    let deck = [];
    const inTopic = (v) => W.filter((w) => v === '' || w[3] === +v);
    const stat = () => { const l = inTopic($('ctopic').value); $('cknown').textContent = fill(G.known, { k: l.filter((w) => known.has(w[0])).length, n: l.length }); };
    const card = () => {
      stat();
      if (!deck.length) {
        $('cbox').replaceChildren(el('p', 'sub', G.cdone), (() => { const d = el('div', 'gbtn'); d.append(btn(G.reset, '', () => { inTopic($('ctopic').value).forEach((w) => known.delete(w[0])); store.set('known', [...known]); games.cards(); })); return d; })());
        return;
      }
      const w = deck[0], c = el('button', 'card'); let back = false;
      const face = () => { c.className = 'card' + (back ? ' back' : ''); c.replaceChildren(zhEl(w[0]), ...(back ? [pyEl(w[1]), el('strong', '', w[2])] : [el('small', '', G.flip)])); };
      face(); c.addEventListener('click', () => { back = !back; face(); if (back) say(w[0]); });
      const row = el('div', 'gbtn');
      const go = (k) => () => { deck.shift(); if (k) known.add(w[0]); else { known.delete(w[0]); deck.push(w); } store.set('known', [...known]); card(); $('cbox').querySelector('button').focus({ preventScroll: true }); };
      row.append(btn(G.know, '', go(true)), btn(G.again, 'line', go(false)));
      $('cbox').replaceChildren(c, row);
    };
    games.cards = () => { deck = mix(inTopic($('ctopic').value).filter((w) => !known.has(w[0]))); card(); };
    $('ctopic').addEventListener('change', games.cards);

    /* match */
    games.match = () => {
      const seen = new Set(), set = mix(inTopic($('mtopic').value)).filter((w) => !seen.has(w[2]) && seen.add(w[2])).slice(0, 6);
      let sel = null, left = set.length, miss = 0;
      const grid = el('div', 'mgrid');
      $('mstat').textContent = fill(G.mhint, { n: left });
      grid.append(...mix(set.flatMap((w) => [[w, 0], [w, 1]])).map(([w, side]) => {
        const b = side ? el('button', 'tile', w[2]) : el('button', 'tile zh', w[0], 'zh-Hans');
        b.addEventListener('click', () => {
          grid.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
          if (!side) say(w[0]);
          if (!sel || sel.side === side) { if (sel) sel.b.classList.remove('sel'); if (sel && sel.b === b) { sel = null; return; } sel = { b, w, side }; b.classList.add('sel'); return; }
          sel.b.classList.remove('sel');
          if (sel.w === w) { b.disabled = sel.b.disabled = true; left--; $('mstat').textContent = left ? fill(G.mhint, { n: left }) : fill(G.mdone, { m: miss }); if (!left) { const r = el('div', 'gbtn'); r.append(btn(G.replay, '', games.match)); $('mbox').append(r); r.firstChild.focus({ preventScroll: true }); } }
          else { miss++; b.classList.add('bad'); sel.b.classList.add('bad'); }
          sel = null;
        });
        return b;
      }));
      $('mbox').replaceChildren(grid);
    };
    $('mtopic').addEventListener('change', () => games.match());

    /* speed */
    games.speed = (msg) => {
      const best = store.get('speed', 0), r = el('div', 'gbtn');
      $('sstat').replaceChildren(el('span', '', fill(G.best, { b: best })));
      r.append(btn(msg ? G.replay : G.start, '', play));
      $('sbox').replaceChildren(...(msg ? [el('h3', 'sq', msg)] : []), r);
      if (msg) r.firstChild.focus({ preventScroll: true });
    };
    function play() {
      const end = Date.now() + 30000; let score = 0, last = null;
      const bar = el('div', 'bar'), fillBar = el('i'); bar.append(fillBar);
      const q = el('div', 'sq'), o = el('div', 'opts');
      $('sbox').replaceChildren(bar, q, o);
      const tick = () => {
        const ms = end - Date.now();
        if (ms <= 0) { stopSpeed(); if (score > store.get('speed', 0)) store.set('speed', score); games.speed(fill(G.sdone, { s: score })); return; }
        fillBar.style.width = ms / 300 + '%';
        $('sstat').replaceChildren(el('span', '', fill(G.time, { t: Math.ceil(ms / 1000) })), el('span', '', fill(G.score, { s: score })));
      };
      const ask = () => {
        let w; do { w = W[Math.floor(Math.random() * W.length)]; } while (w === last); last = w;
        const wrong = mix(W.filter((x) => x[2] !== w[2] && x[0] !== w[0])), a = wrong[0], b2 = wrong.find((x) => x[2] !== a[2]);
        q.replaceChildren(zhEl(w[0]), pyEl(w[1]));
        o.replaceChildren(...mix([w, a, b2]).map((x) => { const b = el('button', '', x[2]); b.addEventListener('click', () => { if (x === w) score++; tick(); if (Date.now() < end) ask(); }); return b; }));
      };
      const id = setInterval(tick, 200); stopSpeed = () => { clearInterval(id); stopSpeed = () => {}; };
      ask(); tick();
    }

    /* order */
    let n = 0;
    const sentence = () => {
      const [words, py, mean, also] = D.sen[n], right = [words.join(''), ...also];
      $('ostat').textContent = fill(G.on, { i: n + 1, n: D.sen.length });
      let shuffled; do { shuffled = mix(words); } while (right.includes(shuffled.join('')));
      const line = el('div', 'oline'), bank = el('div', 'bank'), fb = el('p', 'fb'), row = el('div', 'gbtn');
      line.setAttribute('role', 'group'); line.setAttribute('aria-label', G.answer); bank.setAttribute('role', 'group'); bank.setAttribute('aria-label', G.bank); fb.setAttribute('role', 'status');
      let done = false;
      bank.append(...shuffled.map((w) => { const b = el('button', 'tok zh', w, 'zh-Hans'); b.addEventListener('click', () => { if (done) return; (b.parentNode === bank ? line : bank).append(b); fb.textContent = ''; b.focus({ preventScroll: true }); }); return b; }));
      const check = btn(G.check, '', () => {
        const got = [...line.children].map((b) => b.textContent).join('');
        if (!right.includes(got)) { fb.textContent = G.wrong; return; }
        done = true; fb.replaceChildren(G.right, pyEl(py)); say(got);
        const last = n === D.sen.length - 1;
        row.replaceChildren(btn(last ? G.replay : G.next, '', () => { n = last ? 0 : n + 1; sentence(); }));
        if (last) fb.append(' ' + G.odone); row.firstChild.focus({ preventScroll: true });
      });
      row.append(check, btn(G.clear, 'line', () => { if (!done) { bank.append(...line.children); fb.textContent = ''; } }));
      $('obox').replaceChildren(el('p', 'meaning', mean), line, bank, fb, row);
    };
    games.order = sentence;
    const h0 = location.hash.slice(1);
    open(games[h0] ? h0 : 'cards');
  }

  /* Placement */
  if (D.lq) {
    const L = D.lt, box2 = $('level');
    let i = 0, ok = [];
    const step = (focus) => {
      const [text, big, opts] = D.lq[i];
      const p = el('p', '', fill(D.qs, { n: i + 1, t: D.lq.length })), bar = el('div', 'bar'), f = el('i'); f.style.width = (i / D.lq.length) * 100 + '%'; bar.append(f);
      const h = el('h2', '', text); h.tabIndex = -1;
      const o = el('div', 'opts');
      const ans = (v) => () => { ok[i] = v; i++; i < D.lq.length ? step(true) : result(); };
      o.append(...mix(opts).map((t) => { const b = isZh(t) ? el('button', 'zh', t, 'zh-Hans') : el('button', '', t); b.addEventListener('click', ans(t === opts[0])); return b; }));
      const d = el('button', 'dk', L.dunno); d.addEventListener('click', ans(false)); o.append(d);
      box2.replaceChildren(p, bar, h, ...(big ? [zhEl(big, 'big')] : []), o);
      if (focus) h.focus({ preventScroll: true });
    };
    const result = () => {
      const part = (a) => ok.slice(a, a + 4).filter(Boolean).length;
      const r = D.rec[part(0) < 3 ? 0 : part(4) < 3 ? 1 : part(8) < 3 ? 2 : 3];
      const c = el('div', 'res'), h = el('h2', '', fill(L.lres, { x: r[0] })), g = el('div', 'gbtn'), a = el('a', 'btn', L.lgo); h.tabIndex = -1; a.href = r[2];
      g.append(a, btn(L.lagain, 'line', () => { i = 0; ok = []; step(true); }));
      c.append(h, el('p', '', r[1]), el('p', '', fill(L.lscore, { s: ok.filter(Boolean).length })), g); box2.replaceChildren(c, el('p', 'sub', L.lnote)); h.focus({ preventScroll: true });
    };
    step(false);
  }

  if (D.quiz) {
  /* Quiz */
  const box = $('quiz');
  let n = 0, score = 0;
  function ask(focus) {
    const [hz, py, words] = D.quiz[n], right = words[0];
    const opts = words.slice();
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const head = el('p', '', fill(D.qs, { n: n + 1, t: D.quiz.length })); head.tabIndex = -1;
    const row = el('div', 'opts'), fb = el('p', 'fb'); fb.setAttribute('role', 'status');
    const pinyin = el('p', 'py qpy', py, 'zh-Latn'); pinyin.dir = 'ltr'; pinyin.style.textAlign = 'start';
    box.replaceChildren(head, el('p', 'zh qw', hz, 'zh-Hans'), pinyin, row, fb);
    if (document.documentElement.dir === 'rtl') pinyin.style.textAlign = 'right';
    opts.forEach((o) => {
      const b = el('button', '', o); b.type = 'button';
      b.addEventListener('click', () => {
        const ok = o === right; if (ok) score++;
        [...row.children].forEach((c) => { c.disabled = true; if (c.textContent === right) c.className = 'ok'; });
        if (!ok) b.className = 'no';
        fb.textContent = ok ? D.qok : fill(D.qno, { a: right });
        const next = el('button', 'btn', n < D.quiz.length - 1 ? D.qnext : D.qend); next.type = 'button';
        next.addEventListener('click', () => { n++; n < D.quiz.length ? ask(true) : done(); });
        box.append(next); next.focus({ preventScroll: true });
      });
      row.append(b);
    });
    if (focus) head.focus({ preventScroll: true });
  }
  function done() {
    const h = el('h3', '', fill(D.qres, { s: score, t: D.quiz.length })); h.tabIndex = -1;
    const again = el('button', 'btn', D.qagain); again.type = 'button';
    again.addEventListener('click', () => { n = 0; score = 0; ask(true); });
    box.replaceChildren(h, el('p', '', D.qresp), again); h.focus({ preventScroll: true });
  }
  ask(false);
  }

})();
