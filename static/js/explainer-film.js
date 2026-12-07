(() => {
  'use strict';
  const root = document.getElementById('film');
  const svg = document.getElementById('film-svg');
  if (!root || !svg) return;

  const OR = '#f36c32';
  const GREY = '#8a8f96';
  const D = window.EXPLAINER_DATA;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- drawing helpers (all return SVG strings) ---------- */
  const st = (d = 0, t) => `style="--d:${d}s${t ? `;--t:${t}s` : ''}"`;
  const txt = (x, y, s, cls = 'f-sm', d = 0, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="f-t ${cls} f-fade" ${st(d)}>${s}</text>`;
  const vec = (x, y, len, deg, col, d = 0, t = 0.7, w = 6) =>
    `<g transform="translate(${x} ${y}) rotate(${deg})"><g class="f-growx" ${st(d, t)}>` +
    `<line x1="0" y1="0" x2="${len - 12}" y2="0" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` +
    `<polygon points="${len},0 ${len - 17},-10 ${len - 17},10" fill="${col}"/></g></g>`;
  const slabs = (x, y, w, n, h, gap, hot, d0, labels) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const yy = y + i * (h + gap);
      const d = d0 + (n - 1 - i) * 0.14;
      const isHot = i === hot;
      s += `<g class="f-pop" ${st(d)}><rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="7" class="${isHot ? 'f-slab-hot' : 'f-slab'}"/>` +
        `<text x="${x + w / 2}" y="${yy + h / 2 + 5}" text-anchor="middle" class="f-t f-slab-text">${labels[i]}</text></g>`;
    }
    return s;
  };
  const card = (x, y, w, h, label, d, cls = 'f-box', size = 'f-md') =>
    `<g class="f-up" ${st(d)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" class="${cls}"/>` +
    `<text x="${x + w / 2}" y="${y + h / 2 + 7}" text-anchor="middle" class="f-t ${size}">${label}</text></g>`;
  const rankOf = (arr) => {
    const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
    const r = new Array(arr.length);
    idx.forEach((p, k) => { r[p[1]] = k + 1; });
    return r;
  };

  /* ---------- scenes ---------- */
  function s1() {
    let h = '';
    h += txt(180, 184, 'You type some text', 'f-sm', 0.1);
    h += card(50, 200, 260, 90, 'The cat sat on the', 0.2);
    h += vec(322, 245, 84, 0, GREY, 0.9, 0.5, 4);
    h += txt(510, 108, 'Language model', 'f-md', 0.4);
    h += slabs(420, 129, 180, 5, 40, 8, -1, 0.5, ['layer 5', 'layer 4', 'layer 3', 'layer 2', 'layer 1']);
    h += `<circle cx="510" cy="378" r="9" fill="#257de0" class="f-rise" style="--d:1.7s;--t:2.4s;--dy:-250px"/>`;
    h += vec(612, 245, 66, 0, GREY, 3.8, 0.5, 4);
    h += txt(690, 150, 'Next word, as probabilities', 'f-sm', 3.9, 'start');
    [['mat', 0.55], ['sofa', 0.2], ['floor', 0.15], ['roof', 0.1]].forEach(([w, p], i) => {
      const y = 172 + i * 48, bw = Math.round(p * 220);
      h += txt(690, y + 20, w, 'f-md', 4 + i * 0.15, 'start');
      h += `<g transform="translate(770 ${y})"><rect class="f-growx" ${st(4.2 + i * 0.15, 0.8)} x="0" y="0" width="${bw}" height="28" rx="5" fill="#257de0" opacity="${i === 0 ? 1 : 0.55}"/></g>`;
      h += txt(770 + bw + 8, y + 20, Math.round(p * 100) + '%', 'f-sm', 4.8 + i * 0.15, 'start');
    });
    h += txt(690, 392, 'example numbers, made up', 'f-sm', 5.4, 'start');
    return h;
  }

  function s2() {
    let h = '';
    const run = (cx, name, prompt, d) => {
      let r = txt(cx, 158, name, 'f-md', d);
      r += slabs(cx - 80, 190, 160, 5, 34, 6, 2, d + 0.1, ['layer 5', 'layer 4', 'MLP', 'layer 2', 'layer 1']);
      r += card(cx - 112, 424, 224, 44, prompt, d, 'f-box', 'f-sm');
      r += vec(cx, 420, 28, -90, GREY, d + 0.2, 0.4, 3);
      return r;
    };
    h += run(250, 'Run A', 'The cat sat on the', 0.1);
    h += run(710, 'Run B', 'Stocks fell sharply on', 0.4);
    h += vec(338, 287, 100, -28, '#6f9fe0', 1.9, 0.8, 5);
    h += txt(392, 312, 'signal from A', 'f-sm', 2.4);
    h += vec(622, 287, 100, -152, '#2a5fb0', 2.8, 0.8, 5);
    h += txt(568, 312, 'signal from B', 'f-sm', 3.3);
    h += txt(480, 120, 'Each run produces its own internal signals', 'f-md', 1.4);
    return h;
  }

  function s3() {
    let h = '';
    const O = [120, 430];
    h += vec(O[0], O[1], 212, -19.3, '#6f9fe0', 0.3, 0.8, 6);
    h += txt(240, 424, 'host signal', 'f-sm', 0.9);
    h += vec(O[0], O[1], 283, -45, '#2a5fb0', 1.0, 0.8, 6);
    h += txt(190, 286, 'donor signal', 'f-sm', 1.6, 'end');
    h += vec(320, 360, 130, -90, OR, 2.0, 0.8, 8);
    h += `<text x="334" y="288" class="f-t f-md f-or f-fade" ${st(2.6)}>the update</text>`;
    h += txt(334, 310, '(donor minus host)', 'f-sm', 2.6, 'start');
    h += vec(474, 300, 76, 0, GREY, 3.6, 0.5, 4);
    h += `<g class="f-up" ${st(3.8)}><rect x="560" y="130" width="340" height="300" rx="16" class="f-box-or"/>` +
      `<text x="730" y="172" text-anchor="middle" class="f-t f-md">The update</text></g>`;
    h += vec(730, 336, 110, -90, OR, 4.2, 0.8, 8);
    h += txt(730, 372, 'Swap the host’s signal for the donor’s', 'f-sm', 5.0);
    h += `<text x="730" y="402" text-anchor="middle" class="f-t f-md f-or f-fade" ${st(5.4)}>= add this arrow</text>`;
    return h;
  }

  function s4() {
    let h = '';
    h += `<g class="f-up" ${st(0.1)}><rect x="50" y="170" width="230" height="200" rx="16" class="f-box-or"/>` +
      `<text x="165" y="210" text-anchor="middle" class="f-t f-md">The update</text></g>`;
    h += vec(165, 340, 100, -90, OR, 0.5, 0.8, 8);
    const prompts = ['The cat sat on the', 'Stocks fell sharply on', 'Translate to French: good'];
    const ys = [110, 235, 360];
    ys.forEach((y, i) => {
      h += card(470, y, 330, 70, prompts[i], 1.0 + i * 0.25, 'f-box', 'f-md');
      const cy = y + 35;
      const len = 330 + Math.abs(cy - 270) * 0.4;
      h += `<path d="M290 270 C 380 270 380 ${cy} 460 ${cy}" fill="none" stroke="${OR}" stroke-width="4" stroke-linecap="round" class="f-draw" style="--len:${Math.round(len)};--d:${1.8 + i * 0.3}s;--t:.9s"/>`;
      h += `<polygon points="470,${cy} 452,${cy - 9} 452,${cy + 9}" fill="${OR}" class="f-fade" ${st(2.6 + i * 0.3, 0.3)}/>`;
    });
    h += txt(375, 84, 'the same arrow, added to each', 'f-sm', 1.8);
    h += `<text x="878" y="300" text-anchor="middle" class="f-t f-fade" style="--d:3.8s;font-size:120px;font-weight:700;fill:#c9ced4">?</text>`;
    h += txt(878, 336, 'same effect?', 'f-md', 4.2);
    h += txt(480, 508, 'The paper calls these prompts “receivers”', 'f-sm', 4.6);
    return h;
  }

  function s5() {
    let h = '';
    const cols = [
      { cx: 170, p: 'The cat sat on the', before: [90, 40, 25, 15], after: [88, 41, 25, 16], label: 'barely moves' },
      { cx: 480, p: 'Stocks fell sharply on', before: [90, 40, 25, 15], after: [58, 62, 30, 12], label: 'shifts a bit' },
      { cx: 790, p: 'Translate to French: good', before: [90, 40, 25, 15], after: [22, 30, 40, 95], label: 'swings a lot' }
    ];
    h += txt(480, 40, 'Same arrow. Same strength.', 'f-md', 0.2);
    cols.forEach((c, k) => {
      const d = 0.4 + k * 0.3;
      h += slabs(c.cx - 65, 290, 130, 4, 26, 6, 1, d, ['', 'MLP', '', '']);
      h += vec(c.cx - 150, 335, 82, 0, OR, d + 0.9, 0.6, 6);
      h += card(c.cx - 110, 436, 220, 40, c.p, d, 'f-box', 'f-sm');
      const x0 = c.cx - 62;
      c.before.forEach((v, i) => {
        h += `<rect x="${x0 + i * 34}" y="${244 - v}" width="22" height="${v}" rx="3" fill="#c9ced4" class="f-fade" ${st(d + 0.3)}/>`;
      });
      c.after.forEach((v, i) => {
        h += `<rect x="${x0 + i * 34 + 5}" y="${244 - v}" width="12" height="${v}" rx="3" fill="#257de0" class="f-growy" ${st(2.9 + k * 0.5, 0.9)}/>`;
      });
      h += txt(c.cx, 266, c.label, 'f-md', 3.8 + k * 0.5);
    });
    h += txt(480, 112, 'grey: prediction before · blue: after adding the arrow', 'f-sm', 2.6);
    h += txt(480, 78, 'Very different effects.', 'f-lg', 5.8).replace('f-lg', 'f-lg f-or');
    h += `<g class="f-up" ${st(7.2)}><rect x="170" y="490" width="620" height="34" rx="17" fill="#fff5ef" stroke="${OR}" stroke-width="1.5"/>` +
      `<text x="480" y="512" text-anchor="middle" class="f-t f-or" style="font-size:16px;font-weight:700">Across 31 prompts, largest ÷ smallest effect is typically over 1,000×</text></g>`;
    h += txt(940, 516, 'bars are illustrative', 'f-sm', 0.2, 'end');
    return h;
  }

  function s6() {
    let h = '';
    const X0 = 330, Y0 = 66, S = 330;
    let pts = [], rho = 0.92;
    const rec = D && D.qwen && D.qwen.displacements && D.qwen.displacements['0'];
    if (rec) {
      const rq = rankOf(rec.q), rk = rankOf(rec.kl);
      pts = rq.map((r, i) => [r, rk[i]]);
      rho = rec.rho;
    } else {
      for (let i = 1; i <= 31; i++) pts.push([i, Math.max(1, Math.min(31, i + ((i * 7) % 5) - 2))]);
    }
    h += `<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="#fff" stroke="#aeb3ba" stroke-width="1.5" class="f-fade" ${st(0.1)}/>`;
    h += `<line x1="${X0}" y1="${Y0 + S}" x2="${X0 + S}" y2="${Y0}" stroke="#aeb3ba" stroke-width="1.5" stroke-dasharray="5 5" class="f-fade" ${st(0.5)}/>`;
    h += txt(X0 + S / 2, Y0 + S + 36, 'predicted reaction (a local score)', 'f-sm', 0.3);
    h += `<text transform="rotate(-90 ${X0 - 34} ${Y0 + S / 2})" x="${X0 - 34}" y="${Y0 + S / 2}" text-anchor="middle" class="f-t f-sm f-fade" ${st(0.3)}>actual reaction (measured)</text>`;
    pts.sort((a, b) => a[0] - b[0]).forEach(([a, b], i) => {
      const x = X0 + (a - 1) / 30 * S, y = Y0 + S - (b - 1) / 30 * S;
      h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#257de0" stroke="#fff" stroke-width="2" class="f-pop" ${st(1.0 + i * 0.07, 0.4)}/>`;
    });
    h += txt(60, 160, 'One arrow', 'f-md', 0.4, 'start');
    h += txt(60, 190, '31 different prompts', 'f-md', 0.6, 'start');
    h += txt(60, 224, 'each dot is one prompt', 'f-sm', 0.8, 'start');
    h += txt(700, 170, 'Rank agreement', 'f-sm', 3.6, 'start');
    h += `<text x="700" y="238" class="f-t f-lg f-bl f-fade" style="--d:4s;font-size:64px">${rho.toFixed(2)}</text>`;
    h += txt(700, 270, '1.0 = perfect match', 'f-sm', 4.2, 'start');
    h += txt(700, 322, 'Real data', 'f-md', 4.6, 'start');
    h += txt(700, 346, 'Qwen3-8B, one update,', 'f-sm', 4.6, 'start');
    h += txt(700, 366, '31 prompts', 'f-sm', 4.6, 'start');
    return h;
  }

  function s7() {
    let h = '';
    const fid = (D && D.qwen && D.qwen.fidelity) || [1, 0.72, 0.56, 0.45, 0.36, 0.3, 0.26, 0.23, 0.2, 0.17, 0.15, 0.13, 0.11, 0.1, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.035, 0.03];
    const picks = [0, 1, 3, 8, fid.length - 1];
    const xs = [130, 295, 460, 625, 790];
    h += txt(480, 78, 'Do the two effects still point the same way?', 'f-md', 0.1);
    picks.forEach((k, i) => {
      const f = Math.max(-1, Math.min(1, fid[k]));
      const ang = Math.round(Math.acos(f) * 1800 / Math.PI) / 10;
      const d = 0.4 + i * 1.5;
      h += `<g transform="translate(${xs[i]} 250)"><g class="f-pop" ${st(d)}>` +
        `<circle cx="0" cy="0" r="66" fill="#fff" stroke="#dfe2e6" stroke-width="2"/>` +
        `<line x1="-66" y1="0" x2="66" y2="0" stroke="#eef0f2" stroke-width="1.5"/>` +
        `<g class="f-rot" transform="rotate(${-ang})" style="--a:${-ang}deg;--d:${d + 0.5}s;--t:1.1s"><line x1="0" y1="0" x2="50" y2="0" stroke="#257de0" stroke-width="6" stroke-linecap="round"/><polygon points="62,0 46,-10 46,10" fill="#257de0"/></g>` +
        `<line x1="0" y1="0" x2="50" y2="0" stroke="${OR}" stroke-width="6" stroke-linecap="round" opacity=".95"/><polygon points="62,0 46,-10 46,10" fill="${OR}"/>` +
        `</g></g>`;
      h += txt(xs[i], 350, `layer +${D && D.qwen ? D.qwen.layers_after[k] : k}`, 'f-md', d + 0.2);
      h += txt(xs[i], 376, `cosine ${f.toFixed(2)}`, 'f-sm', d + 1.2);
    });
    h += vec(100, 420, 760, 0, '#c9ced4', 0.3, 5.5, 3);
    h += txt(480, 452, 'deeper into the model', 'f-sm', 0.6);
    h += `<circle cx="300" cy="490" r="7" fill="${OR}"/><text x="314" y="495" class="f-t f-sm">original effect</text>`;
    h += `<circle cx="500" cy="490" r="7" fill="#257de0"/><text x="514" y="495" class="f-t f-sm">effect in a different prompt (median)</text>`;
    return h;
  }

  function s8() {
    let h = '';
    h += vec(480, 60, 80, 90, OR, 0.1, 0.7, 8);
    h += `<text x="480" y="214" text-anchor="middle" class="f-t f-lg f-fade" ${st(0.8)}>An internal update has no fixed effect.</text>`;
    h += `<text x="480" y="266" text-anchor="middle" class="f-t f-lg f-bl f-fade" ${st(2.2)}>What it does depends on where it lands.</text>`;
    h += txt(480, 350, 'So when you move a signal between runs, the destination is part of the experiment.', 'f-md', 3.8);
    h += txt(480, 420, 'Keep scrolling for the evidence, the charts and what it means.', 'f-sm', 5.0);
    return h;
  }

  const SCENES = [
    { title: 'A model predicts the next word', dur: 9, build: s1,
      cap: 'A language model reads some text and predicts the next word. Inside, the text passes through many layers of computation.' },
    { title: 'Layers produce internal signals', dur: 7, build: s2,
      cap: 'Along the way, the model produces internal signals, drawn here as arrows. Different text produces different signals.' },
    { title: 'Copying a signal means adding a difference', dur: 9, build: s3,
      cap: 'Researchers copy signals between runs to find out what they do, or to steer a model. Swapping one signal for another is the same as adding the difference between them: the update.' },
    { title: 'The question', dur: 6.5, build: s4,
      cap: 'So here is the question. If we add this exact same arrow to different prompts, will it do the same thing every time?' },
    { title: 'The answer is no', dur: 10, build: s5,
      cap: 'It does not. The same arrow barely moves one prediction and swings another. For a typical update, the largest and smallest effects across 31 prompts differ by more than 1,000 times.' },
    { title: 'It is not random', dur: 9, build: s6,
      cap: 'The pattern is predictable. A standard local score can rank which prompts will react most. Here is the real result for one update and 31 prompts.' },
    { title: 'The direction changes too', dur: 10, build: s7,
      cap: 'The effect does not only get bigger or smaller. As it moves through the layers, the receiving prompt can turn it: by the last layer the two effects are almost unrelated.' },
    { title: 'The takeaway', dur: 7.5, build: s8,
      cap: 'A vector’s effect is not carried by the vector alone. When you move an activation, the place it lands is part of the intervention.' }
  ];

  /* ---------- build DOM ---------- */
  svg.innerHTML = SCENES.map((s, i) => `<g class="film-scene" id="film-s${i}">${s.build()}</g>`).join('');
  const scenes = [...svg.querySelectorAll('.film-scene')];
  const segsBox = document.getElementById('film-segs');
  segsBox.innerHTML = SCENES.map((s, i) => `<button type="button" class="ex-film-seg" data-i="${i}" aria-label="Scene ${i + 1}: ${s.title}" title="${i + 1}. ${s.title}"><i></i></button>`).join('');
  const segs = [...segsBox.querySelectorAll('.ex-film-seg')];
  const sceneEl = document.getElementById('film-scene');
  const textEl = document.getElementById('film-text');
  const countEl = document.getElementById('film-count');
  const playBtn = document.getElementById('film-play');
  const startBtn = document.getElementById('film-start');
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg><span>Play</span>';
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5h3.2v11H3.5zM9.3 2.5h3.2v11H9.3z"/></svg><span>Pause</span>';
  const REPLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5a5.5 5.5 0 1 0 5.4 6.6h-1.7A3.8 3.8 0 1 1 8 4.2c1 0 1.8.4 2.5 1L8.8 7H14V1.8l-1.9 1.9A5.5 5.5 0 0 0 8 2.5z"/></svg><span>Replay</span>';

  let idx = 0, elapsed = 0, playing = false, last = 0, raf = 0, started = false, finished = false, userPaused = false;
  root.classList.add('film-ready');

  function setSegs() {
    segs.forEach((b, i) => {
      b.classList.toggle('is-done', i < idx);
      b.classList.toggle('is-now', i === idx);
      b.firstChild.style.width = i === idx ? '0%' : '';
    });
  }
  function show(i) {
    idx = Math.max(0, Math.min(SCENES.length - 1, i));
    elapsed = 0; finished = false;
    scenes.forEach((s) => s.classList.remove('is-active'));
    void svg.getBoundingClientRect();
    scenes[idx].classList.add('is-active');
    sceneEl.textContent = `${idx + 1} of ${SCENES.length} · ${SCENES[idx].title}`;
    textEl.textContent = SCENES[idx].cap;
    countEl.textContent = `${idx + 1} / ${SCENES.length}`;
    setSegs();
  }
  function setBtn() {
    playBtn.innerHTML = finished ? REPLAY : (playing ? PAUSE : PLAY);
    playBtn.setAttribute('aria-label', finished ? 'Replay animation' : (playing ? 'Pause animation' : 'Play animation'));
  }
  function tick(ts) {
    if (!playing) return;
    const dt = Math.min(0.1, (ts - last) / 1000);
    last = ts;
    elapsed += dt;
    const cur = segs[idx];
    if (cur) cur.firstChild.style.width = Math.min(100, elapsed / SCENES[idx].dur * 100) + '%';
    if (elapsed >= SCENES[idx].dur) {
      if (idx < SCENES.length - 1) show(idx + 1);
      else { playing = false; finished = true; segs.forEach((b) => b.classList.add('is-done')); root.classList.add('film-paused'); setBtn(); return; }
    }
    raf = requestAnimationFrame(tick);
  }
  function begin(fromScene) {
    started = true;
    startBtn.hidden = true;
    root.classList.add('film-go');
    root.classList.remove('film-paused');
    show(fromScene == null ? 0 : fromScene);
    playing = !reduced;
    finished = false;
    last = performance.now();
    cancelAnimationFrame(raf);
    if (playing) raf = requestAnimationFrame(tick); else root.classList.add('film-paused');
    setBtn();
  }
  let staticFrame = false;
  function pause() { playing = false; userPaused = true; root.classList.add('film-paused'); cancelAnimationFrame(raf); setBtn(); }
  function resume() {
    if (finished) { begin(0); return; }
    if (staticFrame) { staticFrame = false; root.classList.add('film-go'); show(idx); }
    playing = !reduced; userPaused = false; root.classList.remove('film-paused');
    last = performance.now(); cancelAnimationFrame(raf);
    if (playing) raf = requestAnimationFrame(tick); else root.classList.add('film-paused');
    setBtn();
  }

  playBtn.addEventListener('click', () => { if (!started) begin(0); else if (playing) pause(); else resume(); });
  startBtn.addEventListener('click', () => begin(0));
  document.getElementById('film-prev').addEventListener('click', () => jump(idx - 1));
  document.getElementById('film-next').addEventListener('click', () => jump(idx + 1));
  segs.forEach((b) => b.addEventListener('click', () => jump(Number(b.dataset.i))));
  function jump(i) {
    i = Math.max(0, Math.min(SCENES.length - 1, i));
    if (!started) { begin(i); return; }
    if (playing) { show(i); last = performance.now(); }
    else { staticFrame = true; root.classList.remove('film-go'); show(i); }
    finished = false;
    setBtn();
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { jump(idx + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { jump(idx - 1); e.preventDefault(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { playing = false; root.classList.add('film-paused'); setBtn(); } });

  /* first frame at rest: finished picture of scene 1, nothing hidden */
  show(0);
  setBtn();
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting && !started && !userPaused) { begin(0); io.disconnect(); } });
    }, { threshold: 0.55 });
    io.observe(svg);
  }
})();
