(() => {
  'use strict';
  const D = window.EXPLAINER_DATA;
  if (!D) return;

  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = { qwen: '#257de0', mistral: '#00b894' };
  const NAMES = { qwen: 'Qwen3-8B', mistral: 'Mistral-7B' };
  const ORANGE = '#f36c32';

  /* ---------- helpers ---------- */
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const pow10 = (k) => '10' + String(k).split('').map((c) => SUP[c]).join('');
  const sci = (x) => {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(x));
    return (x / Math.pow(10, e)).toFixed(1) + '×10' + String(e).split('').map((c) => SUP[c]).join('');
  };
  const prettyRatio = (log10r) => {
    const v = Math.pow(10, log10r);
    const mag = Math.pow(10, Math.floor(Math.log10(v)) - 1);
    return Math.round(v / mag) * mag;
  };
  const fmtInt = (n) => n.toLocaleString('en-US');
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };

  const tip = document.getElementById('ex-tip');
  function showTip(html, evt, target) {
    tip.innerHTML = html;
    tip.hidden = false;
    const r = target.getBoundingClientRect();
    const x = evt && evt.clientX ? evt.clientX : r.left + r.width / 2;
    const y = evt && evt.clientY ? evt.clientY : r.top;
    const w = tip.offsetWidth;
    tip.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x + 12)) + 'px';
    tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  function marker(parent, model, x, y, size, cls) {
    // circle for Qwen, diamond for Mistral: identity never rests on colour alone
    if (model === 'qwen') return el('circle', { cx: x, cy: y, r: size, fill: COLORS.qwen, class: cls }, parent);
    const s = size * 1.25;
    return el('path', { d: `M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}Z`, fill: COLORS.mistral, class: cls }, parent);
  }

  /* ---------- section nav ---------- */
  (function nav() {
    const links = [...document.querySelectorAll('.ex-toc a')];
    const map = new Map(links.map((a) => [a.dataset.sec, a]));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((a) => a.classList.remove('is-current'));
          const a = map.get(e.target.id);
          if (a) a.classList.add('is-current');
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  })();

  /* ---------- experiment stepper ---------- */
  (function stepper() {
    const svg = document.getElementById('stage-svg');
    const copy = document.getElementById('step-copy');
    const tabs = [...document.querySelectorAll('.ex-steps button')];
    const prev = document.getElementById('step-prev');
    const next = document.getElementById('step-next');
    const TEXT = [
      'Take two real prompts, a host and a donor, and run each through the model’s MLP at one layer. Subtract the outputs. The result, Δu, is a natural update: both ends are things the model really produced. Replacing the host’s output with the donor’s is exactly the same as adding Δu.',
      'Freeze Δu. Its direction and size stay exactly the same from here on. It is not tuned to make any result look good, and in the main experiment it is not rescaled.',
      'Now add that same Δu to many other natural prompts, the receivers. Each one runs the rest of the model as usual. Because the vector is identical every time, any difference in what happens comes from the receiver.',
      'For each receiver, compare the next-word prediction with and without Δu (KL divergence). Then rank the receivers within this one update and check whether a local sensitivity score predicts that order. The bars in this picture are an illustration; the real numbers come next.'
    ];
    let step = 1;
    const VB = ['10 0 400 330', '10 0 400 330', '10 0 800 330', '0 0 960 330'];
    function set(n) {
      step = Math.max(1, Math.min(4, n));
      svg.setAttribute('class', 'show-' + step);
      svg.setAttribute('viewBox', VB[step - 1]);
      copy.textContent = TEXT[step - 1];
      tabs.forEach((t) => {
        const on = Number(t.dataset.step) === step;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      prev.disabled = step === 1;
      next.disabled = step === 4;
    }
    tabs.forEach((t) => t.addEventListener('click', () => set(Number(t.dataset.step))));
    prev.addEventListener('click', () => set(step - 1));
    next.addEventListener('click', () => set(step + 1));
    set(1);
  })();

  /* ---------- size finding: spread + rank charts ---------- */
  (function size() {
    const spread = document.getElementById('chart-spread');
    const rank = document.getElementById('chart-rank');
    const dSpread = document.getElementById('chart-spread-d');
    const dRank = document.getElementById('chart-rank-d');
    let model = 'qwen';
    let disp = '0';

    function rankOf(arr) {
      const idx = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
      const r = new Array(arr.length);
      idx.forEach((p, k) => { r[p[1]] = k + 1; });
      return r;
    }

    function draw() {
      const rec = D[model].displacements[disp];
      const n = rec.kl.length;
      const kl = rec.kl.map((v) => Math.max(v, 1e-12));
      const rk = rankOf(kl);
      const rq = rankOf(rec.q);
      const order = kl.map((v, i) => i).sort((a, b) => kl[a] - kl[b]);
      const color = COLORS[model];

      /* spread chart */
      clear(spread);
      const W = 560, H = 320, L = 62, R = 22, T = 22, B = 46;
      const lo = Math.floor(Math.log10(Math.min(...kl))), hi = Math.ceil(Math.log10(Math.max(...kl)));
      const y = (v) => T + (hi - Math.log10(v)) / (hi - lo) * (H - T - B);
      const x = (i) => L + (i + 0.5) / n * (W - L - R);
      for (let k = lo; k <= hi; k++) {
        const yy = y(Math.pow(10, k));
        el('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: 'ex-grid' }, spread);
        el('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end' }, spread, pow10(k));
      }
      el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'ex-axis' }, spread);
      el('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', class: 'ex-axis-title' }, spread, '31 receivers, smallest effect to largest');
      el('text', { x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${(T + H - B) / 2})`, class: 'ex-axis-title' }, spread, 'KL divergence (log scale)');
      const base = H - B;
      order.forEach((ri, i) => {
        const g = el('g', { 'data-i': ri }, spread);
        el('line', { x1: x(i), x2: x(i), y1: base, y2: y(kl[ri]), stroke: color, class: 'ex-stem' }, g);
        marker(g, model, x(i), y(kl[ri]), 5.5, 'ex-pt');
        const hit = el('circle', { cx: x(i), cy: y(kl[ri]), r: 11, class: 'ex-dot-hit', tabindex: 0, role: 'img', 'aria-label': `Receiver ${rec.receiver[ri]}: KL ${sci(kl[ri])}, rank ${rk[ri]} of ${n}` }, g);
        hit.dataset.i = ri;
      });
      const ratio = prettyRatio(rec.log10_ratio);
      el('text', { x: L + 12, y: T + 18, class: 'ex-strong' }, spread, `Largest ÷ smallest = about ${fmtInt(ratio)}×`);
      el('text', { x: L + 12, y: T + 36 }, spread, `Same vector in all ${n} receivers`);
      dSpread.textContent = `${NAMES[model]}, update ${disp}. KL ranges from ${sci(Math.min(...kl))} to ${sci(Math.max(...kl))} across ${n} receivers, a ratio of about ${fmtInt(ratio)}.`;

      /* rank chart */
      clear(rank);
      const S = 244, X0 = 84, Y0 = 26;
      const rx = (r) => X0 + (r - 1) / (n - 1) * S;
      const ry = (r) => Y0 + S - (r - 1) / (n - 1) * S;
      [1, 10, 20, 31].forEach((t) => {
        el('line', { x1: rx(t), x2: rx(t), y1: Y0, y2: Y0 + S, class: 'ex-grid' }, rank);
        el('line', { x1: X0, x2: X0 + S, y1: ry(t), y2: ry(t), class: 'ex-grid' }, rank);
        el('text', { x: rx(t), y: Y0 + S + 16, 'text-anchor': 'middle' }, rank, t);
        el('text', { x: X0 - 8, y: ry(t) + 4, 'text-anchor': 'end' }, rank, t);
      });
      el('rect', { x: X0, y: Y0, width: S, height: S, fill: 'none', class: 'ex-axis' }, rank);
      el('line', { x1: X0, y1: Y0 + S, x2: X0 + S, y2: Y0, class: 'ex-diag' }, rank);
      el('text', { x: X0 + S / 2, y: Y0 + S + 36, 'text-anchor': 'middle', class: 'ex-axis-title' }, rank, 'Predicted rank (local score)');
      el('text', { x: 16, y: Y0 + S / 2, 'text-anchor': 'middle', transform: `rotate(-90 16 ${Y0 + S / 2})`, class: 'ex-axis-title' }, rank, 'Actual rank (exact KL)');
      el('text', { x: X0 + 8, y: Y0 + 18, class: 'ex-strong' }, rank, `ρ = ${rec.rho.toFixed(3)}`);
      el('text', { x: X0 + S - 6, y: Y0 + S - 8, 'text-anchor': 'end' }, rank, 'dashed = perfect');
      for (let i = 0; i < n; i++) {
        const g = el('g', { 'data-i': i }, rank);
        marker(g, model, rx(rq[i]), ry(rk[i]), 4.5, 'ex-pt');
        const hit = el('circle', { cx: rx(rq[i]), cy: ry(rk[i]), r: 9, class: 'ex-dot-hit', tabindex: 0, role: 'img', 'aria-label': `Receiver ${rec.receiver[i]}: predicted rank ${rq[i]}, actual rank ${rk[i]}` }, g);
        hit.dataset.i = i;
      }
      dRank.textContent = `Spearman correlation between predicted and actual receiver ranks is ${rec.rho.toFixed(3)}.`;

      const all = () => [...document.querySelectorAll('#chart-spread g[data-i], #chart-rank g[data-i]')];
      function focusRecv(i, evt, target) {
        all().forEach((g) => {
          const same = Number(g.dataset.i) === i;
          const pt = g.querySelector('.ex-pt');
          pt.classList.toggle('is-on', same);
          pt.classList.toggle('is-dim', !same);
        });
        showTip(`<strong>Receiver ${rec.receiver[i]}</strong><br>KL ${sci(kl[i])}<br>Actual rank ${rk[i]} of ${n}<br>Predicted rank ${rq[i]} of ${n}`, evt, target);
      }
      function blurRecv() {
        all().forEach((g) => { const pt = g.querySelector('.ex-pt'); pt.classList.remove('is-on', 'is-dim'); });
        hideTip();
      }
      document.querySelectorAll('#chart-spread .ex-dot-hit, #chart-rank .ex-dot-hit').forEach((h) => {
        const i = Number(h.dataset.i);
        h.addEventListener('mouseenter', (e) => focusRecv(i, e, h));
        h.addEventListener('mousemove', (e) => focusRecv(i, e, h));
        h.addEventListener('focus', () => focusRecv(i, null, h));
        h.addEventListener('mouseleave', blurRecv);
        h.addEventListener('blur', blurRecv);
      });
    }

    document.querySelectorAll('input[name="size-model"]').forEach((r) => r.addEventListener('change', () => { model = r.value; if (r.checked) draw(); }));
    document.querySelectorAll('input[name="size-disp"]').forEach((r) => r.addEventListener('change', () => { disp = r.value; if (r.checked) draw(); }));
    draw();
  })();

  /* ---------- toy softmax demo ---------- */
  (function toy() {
    const P = { a: [0.90, 0.06, 0.03, 0.01], b: [0.35, 0.30, 0.20, 0.15] };
    const slider = document.getElementById('toy-push');
    const out = document.getElementById('toy-push-out');
    const WORDS = ['A', 'B', 'C', 'D'];
    function after(p, s) {
      const z = p.map((v, i) => Math.log(v) + (i === 3 ? s : 0));
      const m = Math.max(...z);
      const e = z.map((v) => Math.exp(v - m));
      const t = e.reduce((a, b) => a + b, 0);
      return e.map((v) => v / t);
    }
    const kl = (p, q) => p.reduce((a, v, i) => a + v * Math.log(v / q[i]), 0);
    function render() {
      const s = Number(slider.value);
      out.textContent = '+' + s.toFixed(1);
      ['a', 'b'].forEach((k) => {
        const p = P[k], q = after(p, s);
        const box = document.querySelector(`.ex-toy-bars[data-recv="${k}"]`);
        clear(box);
        p.forEach((v, i) => {
          const col = document.createElement('div');
          col.className = 'ex-toy-bar';
          col.innerHTML = `<div class="ex-toy-pair"><i class="b" style="height:${v * 86}px"></i><i class="a" style="height:${q[i] * 86}px"></i></div><span class="w">${WORDS[i]}</span>`;
          box.appendChild(col);
        });
        document.querySelector(`[data-kl="${k}"]`).textContent = kl(p, q).toFixed(3);
      });
    }
    slider.addEventListener('input', render);
    render();
  })();

  /* ---------- direction: line chart + dial ---------- */
  (function direction() {
    const svg = document.getElementById('chart-dir');
    const dial = document.getElementById('chart-dial');
    const dSvg = document.getElementById('chart-dir-d');
    const dDial = document.getElementById('chart-dial-d');
    const slider = document.getElementById('dir-layer');
    const outEl = document.getElementById('dir-layer-out');
    const gainBox = document.getElementById('dir-gain');
    const maxLayer = Math.min(D.qwen.layers_after.length, D.mistral.layers_after.length) - 1;
    slider.max = String(maxLayer);
    slider.value = String(maxLayer);

    const W = 560, H = 320, L = 50, R = 92, T = 20, B = 46, XM = 21;
    const x = (k) => L + k / XM * (W - L - R);
    const y = (v) => T + (1 - v) * (H - T - B);

    function path(arr, upTo) {
      let d = '';
      for (let k = 0; k <= Math.min(upTo, arr.length - 1); k++) d += (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(arr[k]).toFixed(1);
      return d;
    }

    function drawDial(k) {
      clear(dial);
      const cx = 44, cy = 140, len = 120;
      el('line', { x1: cx - 14, y1: cy, x2: cx + len + 26, y2: cy, stroke: '#eceef1' }, dial);
      [['qwen', -1], ['mistral', 1]].forEach(([m, sign]) => {
        const f = Math.max(-1, Math.min(1, D[m].fidelity[k]));
        const ang = Math.acos(f);
        const ex = cx + len * Math.cos(ang), ey = cy + sign * len * Math.sin(ang);
        el('line', { x1: cx, y1: cy, x2: ex, y2: ey, stroke: COLORS[m], 'stroke-width': 4, 'stroke-linecap': 'round' }, dial);
        marker(dial, m, ex, ey, 6, '');
        if (ang > 0.12) {
          const r = 46;
          el('path', { d: `M${cx + r} ${cy} A${r} ${r} 0 0 ${sign < 0 ? 0 : 1} ${(cx + r * Math.cos(ang)).toFixed(1)} ${(cy + sign * r * Math.sin(ang)).toFixed(1)}`, fill: 'none', stroke: COLORS[m], 'stroke-width': 1.5 }, dial);
        }
      });
      el('line', { x1: cx, y1: cy, x2: cx + len, y2: cy, stroke: ORANGE, 'stroke-width': 4, 'stroke-linecap': 'round' }, dial);
      el('path', { d: `M${cx + len} ${cy - 7}L${cx + len + 12} ${cy}L${cx + len} ${cy + 7}Z`, fill: ORANGE }, dial);
      el('text', { x: cx, y: cy + 20 }, dial, 'original');
      [['qwen', 44], ['mistral', 80]].forEach(([m, yy]) => {
        const ang = Math.round(Math.acos(Math.max(-1, Math.min(1, D[m].fidelity[k]))) * 180 / Math.PI);
        marker(dial, m, 190, yy - 4, 5, '');
        el('text', { x: 202, y: yy, class: 'ex-strong' }, dial, `${NAMES[m]}`);
        el('text', { x: 202, y: yy + 14 }, dial, `${ang}\u00b0 from original`);
      });
      dDial.textContent = `At ${k} layers after the vector is added, the median footprint angle is ${Math.round(Math.acos(D.qwen.fidelity[k]) * 180 / Math.PI)} degrees in Qwen3-8B and ${Math.round(Math.acos(D.mistral.fidelity[k]) * 180 / Math.PI)} degrees in Mistral-7B.`;
    }

    function drawChart() {
      const k = Number(slider.value);
      outEl.textContent = String(k);
      clear(svg);
      [0, 0.25, 0.5, 0.75, 1].forEach((t) => {
        el('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), class: 'ex-grid' }, svg);
        el('text', { x: L - 8, y: y(t) + 4, 'text-anchor': 'end' }, svg, t.toFixed(2));
      });
      for (let t = 0; t <= XM; t += 5) el('text', { x: x(t), y: H - B + 18, 'text-anchor': 'middle' }, svg, t);
      el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'ex-axis' }, svg);
      el('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', class: 'ex-axis-title' }, svg, 'layers after the vector is added');
      el('text', { x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${(T + H - B) / 2})`, class: 'ex-axis-title' }, svg, 'cosine with original footprint');
      el('line', { x1: x(k), x2: x(k), y1: T, y2: H - B, stroke: '#202328', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, svg);

      ['qwen', 'mistral'].forEach((m) => {
        const fid = D[m].fidelity;
        const gain = D[m].gain;
        if (gainBox.checked) el('path', { d: path(gain, 99), fill: 'none', stroke: COLORS[m], 'stroke-width': 2, 'stroke-dasharray': '5 4', opacity: 0.55 }, svg);
        el('path', { d: path(fid, 99), fill: 'none', stroke: COLORS[m], 'stroke-width': 2.5 }, svg);
        const last = fid.length - 1;
        const dy = m === 'qwen' ? -22 : -8;
        el('text', { x: x(last) + 10, y: y(fid[last]) + dy, class: 'ex-strong' }, svg, NAMES[m]);
        marker(svg, m, x(k), y(fid[k]), 5.5, 'ex-pt');
        if (gainBox.checked) marker(svg, m, x(k), y(gain[k]), 4, 'ex-pt');
      });
      el('text', { x: x(0) + 8, y: y(1) + 16 }, svg, 'same vector at the start (cosine 1)');
      if (gainBox.checked) el('text', { x: W - R, y: T + 12, 'text-anchor': 'end' }, svg, 'dashed = gain, solid = direction');
      dSvg.textContent = `Median directional fidelity falls from 1 to ${D.qwen.fidelity[D.qwen.fidelity.length - 1]} in Qwen3-8B and ${D.mistral.fidelity[D.mistral.fidelity.length - 1]} in Mistral-7B by the final layer. At ${k} layers after the intervention it is ${D.qwen.fidelity[k]} and ${D.mistral.fidelity[k]}.`;
      drawDial(k);
    }
    slider.addEventListener('input', drawChart);
    gainBox.addEventListener('change', drawChart);
    drawChart();
  })();

  /* ---------- held-out map comparison (paper Table 5) ---------- */
  (function maps() {
    const svg = document.getElementById('chart-maps');
    const d = document.getElementById('chart-maps-d');
    const ROWS = [
      ['Receiver-specific map', 0.316, 0.241, true],
      ['One global map', 0.086, 0.109],
      ['Identity (receiver = host)', 0.029, 0.037],
      ['Gain only (scaled host)', 0.021, 0.037],
      ['Wrong receiver’s map', -0.023, 0.028]
    ];
    const W = 720, H = 350, L0 = 190, R0 = 690, T = 50, pitch = 50;
    const lo = -0.05, hi = 0.36;
    const x = (v) => L0 + (v - lo) / (hi - lo) * (R0 - L0);
    [0, 0.1, 0.2, 0.3].forEach((t) => {
      el('line', { x1: x(t), x2: x(t), y1: T - 6, y2: T + pitch * ROWS.length, class: t === 0 ? 'ex-axis' : 'ex-grid' }, svg);
      el('text', { x: x(t), y: T + pitch * ROWS.length + 16, 'text-anchor': 'middle' }, svg, t.toFixed(1));
    });
    el('text', { x: (L0 + R0) / 2, y: H - 4, 'text-anchor': 'middle', class: 'ex-axis-title' }, svg, 'mean cosine between predicted and actual footprint (higher is better)');
    ROWS.forEach((r, i) => {
      const y0 = T + i * pitch;
      el('text', { x: L0 - 12, y: y0 + 26, 'text-anchor': 'end', class: r[3] ? 'ex-strong' : '' }, svg, r[0]);
      [['qwen', r[1]], ['mistral', r[2]]].forEach(([m, v], j) => {
        const by = y0 + 6 + j * 19;
        const x0 = x(0), x1 = x(v);
        el('rect', { x: Math.min(x0, x1), y: by, width: Math.max(1.5, Math.abs(x1 - x0)), height: 16, rx: 3, fill: COLORS[m] }, svg);
        el('text', { x: v >= 0 ? x1 + 6 : x0 + 6, y: by + 12.5, class: 'ex-strong' }, svg, v.toFixed(3).replace('-', '−'));
      });
    });
    [['qwen', 'Qwen3-8B'], ['mistral', 'Mistral-7B']].forEach(([m, nm], j) => {
      const lx = L0 + j * 130;
      marker(svg, m, lx, 18, 5, '');
      el('text', { x: lx + 12, y: 22 }, svg, nm);
    });
    d.textContent = ROWS.map((r) => `${r[0]}: Qwen ${r[1]}, Mistral ${r[2]}`).join('. ');
  })();
})();
