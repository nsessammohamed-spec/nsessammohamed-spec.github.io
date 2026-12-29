(function () {
  const D = JSON.parse(document.getElementById('data').textContent);
  const $ = (id) => document.getElementById(id);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

  /* Tones */
  const curve = $('curve'), tabs = [...document.querySelectorAll('.tabs button')];
  let cur = 0;
  function say(text) {
    const S = window.speechSynthesis;
    const voices = S ? S.getVoices() : [];
    const zh = voices.find((v) => /^(zh[-_]CN|cmn)/i.test(v.lang)) || voices.find((v) => /^zh/i.test(v.lang) && !/HK|yue/i.test(v.lang));
    if (!S || (voices.length && !zh) || !voices.length) { $('nv').textContent = D.novoice; return; }
    $('nv').textContent = '';
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN'; u.voice = zh; u.rate = 0.75;
    S.cancel(); S.speak(u);
  }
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
  if (window.speechSynthesis) speechSynthesis.getVoices();

  /* Quiz */
  const box = $('quiz');
  let n = 0, score = 0;
  const el = (tag, cls, text, lang) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (lang) e.lang = lang;
    return e;
  };
  function ask(focus) {
    const [hz, py, words] = D.quiz[n], right = words[0];
    const opts = words.slice();
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const head = el('p', '', fill(D.qs, { n: n + 1 })); head.tabIndex = -1;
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
        const next = el('button', 'btn', n < 4 ? D.qnext : D.qend); next.type = 'button';
        next.addEventListener('click', () => { n++; n < 5 ? ask(true) : done(); });
        box.append(next); next.focus({ preventScroll: true });
      });
      row.append(b);
    });
    if (focus) head.focus({ preventScroll: true });
  }
  function done() {
    const h = el('h3', '', fill(D.qres, { s: score })); h.tabIndex = -1;
    const again = el('button', 'btn', D.qagain); again.type = 'button';
    again.addEventListener('click', () => { n = 0; score = 0; ask(true); });
    box.replaceChildren(h, el('p', '', D.qresp), again); h.focus({ preventScroll: true });
  }
  ask(false);
})();
