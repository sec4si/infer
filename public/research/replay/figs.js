import { t, svg, chip, views } from '/js/util.js';

const C = { base: '#8490a1', good: '#6cb8ff', ice: '#a8ecff', warn: '#f3c070', bad: '#ff9a8a', dim: '#4d6b8f', line: '#ffffff2a' };
const still = { enter() {}, leave() {} };

function text(root, attrs, content) {
  svg('text', attrs, root).textContent = content;
}

// A note at the left of the figure, wrapped to the figure's width: by words in English, by characters in Chinese.
function note(root, y, content, color) {
  const cjk = /[\u4e00-\u9fff]/.test(content);
  const max = cjk ? 40 : 76;
  const lines = [];
  if (cjk) for (let i = 0; i < content.length; i += max) lines.push(content.slice(i, i + max));
  else content.split(' ').forEach(word => {
    if (lines.length && (lines.at(-1) + ' ' + word).length <= max) lines[lines.length - 1] += ' ' + word;
    else lines.push(word);
  });
  lines.forEach((line, k) => text(root, { class: 'fig-note', x: 40, y: y + k * 18, style: color ? `fill:${color}` : '' }, line));
}

function arrow(root, x1, y1, x2, y2, color = '#ffffff55') {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 7;
  svg('path', { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: color, fill: 'none', 'stroke-width': 1.2 }, root);
  svg('path', {
    d: `M${x2} ${y2}L${x2 - h * Math.cos(a - 0.4)} ${y2 - h * Math.sin(a - 0.4)}L${x2 - h * Math.cos(a + 0.4)} ${y2 - h * Math.sin(a + 0.4)}Z`,
    fill: color,
  }, root);
}

// A memory buffer: a small filled box with a name under it.
function buffer(root, x, y, label, color = C.dim, note = '') {
  svg('rect', { x: x - 26, y: y - 13, width: 52, height: 26, rx: 2, fill: `${color}33`, stroke: color }, root);
  text(root, { class: 'fig-note', x, y: y + 4, 'text-anchor': 'middle', style: `fill:${color}` }, label);
  if (note) text(root, { class: 'fig-note', x, y: y + 32, 'text-anchor': 'middle', style: `fill:${color}` }, note);
}

// Horizontal bars with a value at the end of each.
function hbars(root, rows, { x = 210, y = 90, w = 340, gap = 58, max, unit = '' }) {
  const top = max ?? Math.max(...rows.map(r => r.v)) * 1.08;
  rows.forEach((r, i) => {
    const yy = y + i * gap;
    text(root, { class: 'fig-note', x: x - 14, y: yy + 15, 'text-anchor': 'end', style: 'fill:#c4ccd8' }, r.label);
    if (r.sub) text(root, { class: 'fig-note', x: x - 14, y: yy + 31, 'text-anchor': 'end' }, r.sub);
    svg('rect', { x, y: yy, width: Math.max(2, w * r.v / top), height: 22, fill: r.color ?? C.good, opacity: 0.85 }, root);
    text(root, { class: 'fig-note', x: x + w * r.v / top + 8, y: yy + 16, style: `fill:${r.color ?? C.good}` }, `${r.text ?? r.v}${unit}`);
  });
}

// ---------- 1.1 two jobs inside one engine ----------

const COMPILE = [t('build the model', '搭模型'), t('pick kernels', '选核'), t('fuse operators', '融合算子'), t('lay out memory', '排显存'), t('capture graphs', '捕获图')];
const USE = [t('queue requests', '排队'), t('form batches', '组批'), t('manage KV cache', '管 KV 缓存'), t('prepare inputs', '准备输入'), t('launch graphs', '触发图'), t('sample tokens', '采样')];
const HANDOFF = [t('kernel binaries', '核的二进制'), t('launch graph', '发射图'), t('memory layout', '内存布局'), t('weight recipe', '权重配方')];

export function twoJobs(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const mark = (x, y, n) => {
    svg('circle', { cx: x, cy: y, r: 10, fill: '#060a12', stroke: C.warn }, layer);
    text(layer, { class: 'fig-note', x, y: y + 4, 'text-anchor': 'middle', style: `fill:${C.warn}` }, n);
  };
  const column = (items, x, y0, cls = '') => items.map((s, i) => chip(layer, x, y0 + i * 40, s, cls));
  return views(scene, [t('inside vLLM', 'vLLM 里面'), t('split apart', '拆开以后')], i => {
    layer.replaceChildren();
    if (i === 0) {
      svg('rect', { x: 60, y: 46, width: 520, height: 292, fill: 'none', stroke: C.line, 'stroke-dasharray': '5 5' }, layer);
      text(layer, { class: 'fig-label', x: 76, y: 70 }, t('VLLM · PYTHON + PYTORCH', 'VLLM · PYTHON + PYTORCH'));
      text(layer, { class: 'fig-note', x: 190, y: 98, 'text-anchor': 'middle' }, t('"compile": how to compute', '"编译"：决定怎么算'));
      text(layer, { class: 'fig-note', x: 450, y: 98, 'text-anchor': 'middle' }, t('"use": run each request', '"使用"：每个请求怎么跑'));
      column(COMPILE, 190, 130);
      column(USE, 450, 130);
      caption(t('One process does both jobs: once when it starts, and again on every step.', '同一个进程干两份活：一份在启动时干一次，另一份每一步都要干。'));
    } else {
      text(layer, { class: 'fig-note', x: 110, y: 50, 'text-anchor': 'middle' }, t('vLLM, run once to record', 'vLLM，只跑一遍来录制'));
      text(layer, { class: 'fig-note', x: 320, y: 50, 'text-anchor': 'middle' }, t('the recording', '录下来的东西'));
      text(layer, { class: 'fig-note', x: 530, y: 50, 'text-anchor': 'middle' }, t('our C++ runtime', '我们的 C++ 运行时'));
      column(COMPILE, 110, 90);
      column(HANDOFF, 320, 110, 'on');
      column(USE, 530, 80);
      arrow(layer, 182, 170, 240, 170);
      arrow(layer, 400, 170, 458, 170);
      text(layer, { class: 'fig-note', x: 320, y: 336, 'text-anchor': 'middle' }, t('weights: the user’s own files, laid out by the recipe', '权重：用户自己的文件，按配方摆进显存'));
      mark(20, 130, '①');
      mark(250, 150, '③');
      mark(624, 80, '②');
      text(layer, { class: 'fig-note', x: 60, y: 372 }, t('① change kernels   ② change scheduling   ③ change the launch graph', '① 改核　② 改调度　③ 改发射图'));
      caption(t('Compile stays upstream and runs once; the runtime only replays what was recorded.', '编译留在上游，只跑一遍；运行时只回放录下来的东西。'));
    }
  });
}

// ---------- 1.3 the replay runs at the upstream speed ----------

export function sameSpeed(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  return views(scene, [t('time per step', '每步耗时'), t('idle per step', '每步空闲')], i => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 48 }, i ? t('GPU IDLE BETWEEN KERNELS, MS', '核与核之间的空闲，毫秒') : t('TIME PER DECODE STEP, MS', '每个解码步耗时，毫秒'));
    hbars(layer, [
      { label: t('vLLM', 'vLLM'), sub: t('public capture', '公开记录'), v: i ? 0.36 : 120.88, color: C.base },
      { label: t('our replay', '我们的回放'), sub: t('internal, one run', '内部记录，一次运行'), v: i ? 0.29 : 120.65, color: C.good },
    ], { y: 120, gap: 80, max: i ? 0.5 : 140 });
    caption(i
      ? t('Both keep the GPU busy almost all the time.', '两边都让 GPU 几乎一直在忙。')
      : t('A 0.2% gap: the same speed, not faster.', '差 0.2%：是同速，不是更快。'));
  });
}

// ---------- 2.1 one step's book ----------

export function stepBook(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  text(root, { class: 'fig-label', x: 40, y: 48 }, t('ONE DECODE STEP, MS', '一个解码步，毫秒'));
  hbars(root, [
    { label: t('floor', '下限'), sub: t('25.47 GB ÷ 252 GB/s', '25.47 GB ÷ 252 GB/s'), v: 101.08, color: C.dim },
    { label: t('GPU busy', 'GPU 在忙'), sub: t('974 launches', '974 次发射'), v: 120.52, color: C.good },
    { label: t('idle', '空闲'), sub: t('between kernels', '核与核之间'), v: 0.36, color: C.base },
  ], { y: 100, gap: 76, max: 140 });
  caption(t('About 19 ms above what reading the weights alone would take.', '比光读一遍权重的时间多出约 19 毫秒。'));
  return still;
}

// ---------- 2.2 the same kernel, two speeds ----------

export function sameKernel(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  text(root, { class: 'fig-label', x: 40, y: 48 }, t('ONE FP8 GEMM, [6144, 5120], MEDIAN µs', '同一个 FP8 GEMM，[6144, 5120]，中位数 µs'));
  hbars(root, [
    { label: t('after attention', '跟在注意力后面'), sub: t('16 launches a step', '每步 16 次'), v: 147.3, color: C.good },
    { label: t('after the GDN kernel', '跟在 GDN 核后面'), sub: t('48 launches a step', '每步 48 次'), v: 194.6, color: C.warn },
  ], { y: 120, gap: 80, max: 240 });
  text(root, { class: 'fig-note', x: 210, y: 300 }, t('+47.3 µs a launch × 48 = 2.27 ms a step', '每次多 47.3 µs × 48 次 = 每步多 2.27 ms'));
  caption(t('Same code, grid, shape and type. What differs is the kernel before it.', '代码、网格、形状、类型都一样。不同的只是它前面那个核。'));
  return still;
}

// ---------- 2.3 dirty L2: how much was written before ----------

const SWEEP = [[0, 147.5], [2, 158.7], [4, 169.0], [8, 187.4], [12, 197.6], [24, 213.2]];

export function dirtySweep(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const box = { x: 80, y: 70, w: 470, h: 220 }, lo = 140, hi = 220;
  const xOf = mb => box.x + box.w * mb / 24, yOf = v => box.y + box.h * (hi - v) / (hi - lo);
  svg('path', { class: 'axis', d: `M${box.x} ${box.y}V${box.y + box.h}H${box.x + box.w}` }, root);
  text(root, { class: 'fig-note', x: box.x, y: box.y - 22 }, t('GEMM time, µs', 'GEMM 耗时，µs'));
  text(root, { class: 'fig-note', x: box.x + box.w, y: box.y + box.h + 40, 'text-anchor': 'end' }, t('written just before it, MB', '紧挨着它之前写入的量，MB'));
  [150, 170, 190, 210].forEach(v => text(root, { class: 'fig-note', x: box.x - 8, y: yOf(v) + 4, 'text-anchor': 'end' }, v));
  SWEEP.forEach(([mb]) => text(root, { class: 'fig-note', x: xOf(mb), y: box.y + box.h + 18, 'text-anchor': 'middle' }, mb));
  svg('path', { d: `M${xOf(12.6)} ${box.y}V${box.y + box.h}`, stroke: C.warn, 'stroke-dasharray': '4 4' }, root);
  text(root, { class: 'fig-note', x: xOf(12.6) + 6, y: box.y + 12, style: `fill:${C.warn}` }, t('GDN state of one layer: 12.6 MB', '一层 GDN 的状态：12.6 MB'));
  svg('path', { d: SWEEP.map(([m, v], k) => `${k ? 'L' : 'M'}${xOf(m)} ${yOf(v)}`).join(''), stroke: C.good, 'stroke-width': 2, fill: 'none' }, root);
  const dot = svg('circle', { r: 6, fill: C.good }, root);
  const label = svg('text', { class: 'fig-note', style: `fill:${C.good}` }, root);
  return views(scene, SWEEP.map(([mb]) => `${mb} MB`), i => {
    const [mb, v] = SWEEP[i];
    dot.setAttribute('cx', xOf(mb));
    dot.setAttribute('cy', yOf(v));
    label.setAttribute('x', xOf(mb) + (mb > 18 ? -66 : 10));
    label.setAttribute('y', yOf(v) + (mb > 18 ? 22 : -10));
    label.textContent = `${v} µs`;
    caption(i === SWEEP.length - 1
      ? t('It stops growing at 24 MB, the size of the L2 cache.', '到 24 MB，也就是 L2 缓存的大小，就不再变慢了。')
      : t('The more dirty data left in L2, the longer the GEMM waits for it to be written back.', 'L2 里留下的脏数据越多，GEMM 等它写回的时间就越长。'));
  });
}

// ---------- 3.1 which copy of the GDN state is read next step ----------

export function gdnSlots(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const names = [t('last token', '上一个 token'), t('draft 1', '草稿 1'), t('draft 2', '草稿 2'), t('draft 3', '草稿 3')];
  const labels = [0, 1, 2, 3].map(k => t(`${k} accepted`, `接受 ${k} 个`)).concat(t('deferred', '延迟写'));
  return views(scene, labels, i => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 48 }, t('ONE STEP CHECKS 4 TOKENS · STATE AFTER EACH', '一步验证 4 个 token · 每个之后都存一份状态'));
    names.forEach((n, k) => {
      const x = 110 + k * 140;
      chip(layer, x, 120, n);
      const read = i < 4 && k === i, stored = i < 4 || k === 0;
      const color = !stored ? C.base : read || i === 4 ? C.good : C.warn;
      svg('rect', { x: x - 46, y: 170, width: 92, height: 56, rx: 2, fill: stored ? `${color}2a` : 'none', stroke: color, 'stroke-dasharray': stored ? '' : '4 4' }, layer);
      text(layer, { class: 'fig-note', x, y: 196, 'text-anchor': 'middle', style: `fill:${color}` }, stored ? t('state', '状态') : t('inputs only', '只记输入'));
      text(layer, { class: 'fig-note', x, y: 214, 'text-anchor': 'middle', style: `fill:${color}` }, i === 4 ? (k ? '' : t('stored', '存下')) : read ? t('read next', '下一步读它') : t('never read', '没人读'));
      arrow(layer, x, 136, x, 166);
    });
    if (i < 4) {
      note(layer, 290, t('Written for 48 layers: 606 MB a step. Three of the four copies, 453 MB, are never read.', '48 层加起来每步写 606 MB，四份里有三份、共 453 MB 没人读。'));
      note(layer, 334, t('Which one is read is known only after the main model has checked the drafts.', '读哪一份，要等主模型验完草稿才知道。'));
      caption(t('Pick how many drafts are accepted: a different copy is read each time. (Schematic; the MB are measured.)', '选接受几个草稿：每次被读的是不同的一份。（状态切换是示意，MB 数是实测。）'));
    } else {
      note(layer, 290, t('Store the state after the first token; for the others, only record their inputs.', '只存第一个 token 之后的状态；其余几个只记下输入。'));
      note(layer, 334, t('Next step, once the count is known, replay the accepted ones first.', '下一步知道接受了几个以后，先把接受的那几个补算一遍。'));
      caption(t('Same result, bit for bit: the replay runs the same per-token update.', '结果逐位相同：补算用的是同一个逐 token 更新。'));
    }
  });
}

// ---------- 3.2 deferring the stores, measured on vLLM main ----------

export function deferResult(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  text(root, { class: 'fig-label', x: 40, y: 48 }, t('VLLM SERVE, OUTPUT TOKENS/S', 'VLLM 服务，每秒输出 token'));
  const rows = [[1, 27.14, 27.50, '+1.3%'], [4, 94.48, 99.42, '+5.2%'], [8, 164.18, 176.56, '+7.5%']];
  const x = 200, w = 330, top = 190;
  rows.forEach(([c, a, b, d], k) => {
    const y = 90 + k * 92;
    text(root, { class: 'fig-note', x: x - 14, y: y + 22, 'text-anchor': 'end', style: 'fill:#c4ccd8' }, t(`${c} at a time`, `并发 ${c}`));
    svg('rect', { x, y, width: w * a / top, height: 18, fill: C.base, opacity: 0.8 }, root);
    svg('rect', { x, y: y + 24, width: w * b / top, height: 18, fill: C.good }, root);
    text(root, { class: 'fig-note', x: x + w * a / top + 8, y: y + 14 }, a.toFixed(2));
    text(root, { class: 'fig-note', x: x + w * b / top + 8, y: y + 38, style: `fill:${C.good}` }, `${b.toFixed(2)}  ${d}`);
  });
  svg('rect', { x: 200, y: 360, width: 14, height: 10, fill: C.base }, root);
  text(root, { class: 'fig-note', x: 220, y: 369 }, t('store every copy', '每份都存'));
  svg('rect', { x: 380, y: 360, width: 14, height: 10, fill: C.good }, root);
  text(root, { class: 'fig-note', x: 400, y: 369 }, t('deferred', '延迟写'));
  caption(t('One run per point. The saving grows with load: state traffic grows with the batch, weight traffic does not.', '每个点只跑了一次。负载越大省得越多：状态流量随批增长，权重流量不随批增长。'));
  return still;
}

// ---------- 4.x the four kinds of rewrite, each before and after ----------

function kernel(root, x, y, label, cls = '') {
  return chip(root, x, y, label, cls);
}

function gone(root, x, y, label) {
  const g = chip(root, x, y, label);
  g.style.opacity = 0.25;
  svg('path', { d: `M${x - g.w / 2} ${y}H${x + g.w / 2}`, stroke: C.bad, 'stroke-width': 1.5 }, root);
}

const DRAW = {
  copy: [
    [t('before', '改之前'), r => {
      kernel(r, 100, 150, 'A'); kernel(r, 320, 150, t('copy X→Y', '拷贝 X→Y')); kernel(r, 540, 150, 'B');
      buffer(r, 210, 240, 'X'); buffer(r, 430, 240, 'Y');
      arrow(r, 112, 166, 194, 226); arrow(r, 226, 226, 300, 166); arrow(r, 340, 166, 414, 226); arrow(r, 446, 226, 528, 166);
      return t('A writes X, a copy moves it to Y, B reads Y.', 'A 写 X，拷贝搬到 Y，B 读 Y。');
    }],
    [t('A writes Y', '改写方'), r => {
      kernel(r, 100, 150, 'A', 'on'); gone(r, 320, 150, t('copy X→Y', '拷贝 X→Y')); kernel(r, 540, 150, 'B');
      buffer(r, 430, 240, 'Y', C.good);
      arrow(r, 112, 166, 414, 232, C.good); arrow(r, 446, 226, 528, 166);
      note(r, 320, t('A’s output pointer now points at Y. 92 rules per card.', 'A 的输出指针改成 Y。每卡 92 条。'), C.good);
      return t('Delete the copy, and point the producer straight at the destination.', '删掉拷贝，让上游核直接写到目的地。');
    }],
    [t('B reads X', '改读方'), r => {
      kernel(r, 100, 150, 'A'); gone(r, 320, 150, t('copy X→Y', '拷贝 X→Y')); kernel(r, 540, 150, t('B (send)', 'B（发送）'), 'on');
      buffer(r, 210, 240, 'X', C.good);
      arrow(r, 112, 166, 194, 226); arrow(r, 226, 232, 520, 166, C.good);
      note(r, 320, t('On Ascend, B is a collective: its send address now points at X. 90 rules per card.', '昇腾上 B 是一次通信：把它的发送地址改成 X。每卡 90 条。'), C.good);
      return t('Or leave the producer alone and point the reader back at the source.', '或者不动上游，让读的一方直接读源地址。');
    }],
    [t('forgot the pointer', '漏改指针'), r => {
      kernel(r, 100, 150, 'A'); gone(r, 320, 150, t('copy X→Y', '拷贝 X→Y')); kernel(r, 540, 150, 'B', 'bad');
      buffer(r, 210, 240, 'X'); buffer(r, 430, 240, 'Y', C.warn, t('stale', '旧数据'));
      arrow(r, 112, 166, 194, 226); arrow(r, 446, 226, 528, 166, C.warn);
      return t('Delete the node but not the pointer, and B quietly reads last step’s data.', '只删节点、不改指针，B 就会悄悄读到上一步留下的数据。');
    }],
  ],
  dead: [
    [t('before', '改之前'), r => {
      kernel(r, 100, 150, t('zero Y', '清零 Y')); kernel(r, 320, 150, t('C writes all of Y', 'C 写满 Y')); kernel(r, 540, 150, t('D reads Y', 'D 读 Y'));
      buffer(r, 320, 250, 'Y');
      arrow(r, 112, 166, 300, 240); arrow(r, 320, 166, 320, 234); arrow(r, 340, 240, 528, 166);
      return t('Y is cleared, then overwritten in full before anyone reads it.', 'Y 先被清零，没人读，就被整块覆盖。');
    }],
    [t('after', '改之后'), r => {
      gone(r, 100, 150, t('zero Y', '清零 Y')); kernel(r, 320, 150, t('C writes all of Y', 'C 写满 Y')); kernel(r, 540, 150, t('D reads Y', 'D 读 Y'));
      buffer(r, 320, 250, 'Y', C.good);
      arrow(r, 320, 166, 320, 234, C.good); arrow(r, 340, 240, 528, 166);
      note(r, 320, t('Safe only if nothing touches Y in between and the overwrite covers all of it. 92 rules per card.', '前提：中间没人碰 Y，覆盖也是完整的。每卡 92 条。'), C.good);
      return t('The clear can go. Compare the GDN state: there, who reads depends on the future.', '清零可以删。对比 GDN 的状态：那里谁会读，取决于以后的结果。');
    }],
  ],
  fuse: [
    [t('before', '改之前'), r => {
      ['IndexCheck', 'Index', 'NotEqual', 'Cast', 'Mul'].forEach((n, k) => {
        kernel(r, 80 + k * 120, 160, n);
        if (k) arrow(r, 80 + (k - 1) * 120 + 42, 160, 80 + k * 120 - 42, 160);
      });
      note(r, 230, t('Five small vendor kernels in a row, each reading and writing a little memory.', '五个厂商的小核排成一串，各自读写一点内存。'));
      return t('MoE routing on Ascend: five tiny launches.', '昇腾上的 MoE 路由：五次很小的发射。');
    }],
    [t('after', '改之后'), r => {
      ['IndexCheck', 'Index', 'NotEqual', 'Cast', 'Mul'].forEach((n, k) => gone(r, 80 + k * 120, 120, n));
      kernel(r, 320, 210, t('one fused kernel we wrote', '一个我们自己写的融合核'), 'bad');
      note(r, 290, t('A new kernel, not just a smaller graph: its numbers must be checked on their own.', '这里引入了新核，不只是图变小了：它的数值要单独验证。'), C.warn);
      note(r, 334, t('590 rules per card replace 2 to 5 kernels each.', '每卡 590 条，每条替换 2 到 5 个核。'));
      return t('Several launches become one.', '几次发射变成一次。');
    }],
  ],
  comm: [
    [t('before', '改之前'), r => {
      kernel(r, 120, 120, t('AllGather · 4 cards', 'AllGather · 4 卡')); kernel(r, 120, 230, t('AllGather · 8 cards', 'AllGather · 8 卡'));
      buffer(r, 330, 120, 'T'); buffer(r, 330, 230, 'E');
      arrow(r, 190, 120, 302, 120); arrow(r, 190, 230, 302, 230);
      kernel(r, 520, 120, t('reads T', '读 T')); kernel(r, 520, 230, t('reads E', '读 E'));
      arrow(r, 358, 120, 488, 120); arrow(r, 358, 230, 488, 230);
      return t('The same data is gathered across 4 cards, and again across all 8.', '同一份数据在 4 卡组里收集一次，又在 8 卡组里收集一次。');
    }],
    [t('deduplicated', '去重'), r => {
      gone(r, 120, 120, t('AllGather · 4 cards', 'AllGather · 4 卡')); kernel(r, 120, 230, t('AllGather · 8 cards', 'AllGather · 8 卡'));
      buffer(r, 330, 230, 'E', C.good);
      svg('rect', { x: 316, y: 220, width: 26, height: 20, fill: 'none', stroke: C.good, 'stroke-dasharray': '3 3' }, r);
      arrow(r, 190, 230, 302, 230); arrow(r, 340, 216, 488, 128, C.good);
      kernel(r, 520, 120, t('reads a slice of E', '读 E 里的一段'), 'on'); kernel(r, 520, 230, t('reads E', '读 E'));
      arrow(r, 358, 230, 488, 230);
      note(r, 320, t('The 4-card result is one contiguous slice of the 8-card result. 43 per graph per card.', '4 卡的结果就是 8 卡结果里连续的一段。每卡每张图 43 处。'), C.good);
      return t('Drop the smaller gather and point its readers at the slice.', '删掉小的那次收集，让读它的核改读那一段。');
    }],
    [t('overlapped', '重叠'), r => {
      note(r, 100, t('before', '改之前'));
      svg('rect', { x: 120, y: 86, width: 180, height: 22, fill: `${C.base}55`, stroke: C.base }, r);
      svg('rect', { x: 300, y: 86, width: 180, height: 22, fill: `${C.base}55`, stroke: C.base }, r);
      note(r, 190, t('after', '改之后'), C.good);
      svg('rect', { x: 120, y: 160, width: 180, height: 22, fill: `${C.good}44`, stroke: C.good }, r);
      svg('rect', { x: 120, y: 190, width: 180, height: 22, fill: `${C.good}44`, stroke: C.good }, r);
      text(r, { class: 'fig-note', x: 130, y: 101 }, 'ReduceScatter 1'); text(r, { class: 'fig-note', x: 310, y: 101 }, 'ReduceScatter 2');
      text(r, { class: 'fig-note', x: 130, y: 175 }, 'ReduceScatter 1'); text(r, { class: 'fig-note', x: 130, y: 205 }, 'ReduceScatter 2');
      note(r, 270, t('Two exchanges whose buffers do not overlap no longer wait for each other. 43 per graph per card.', '两次缓冲区互不相交的通信，不再一个等一个。每卡每张图 43 处。'));
      note(r, 314, t('Not done on big prefill chunks: the extra sync there would serialize more than it saves.', '大块预填充上不改：那里要补的同步串行化的代价，比省下的还多。'), C.warn);
      return t('Let independent communication run side by side.', '让互不相干的通信并排跑。');
    }],
  ],
};

export function rewrite(kind) {
  return (scene, caption) => {
    const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
    const layer = svg('g', {}, root);
    const list = DRAW[kind];
    return views(scene, list.map(([label]) => label), i => {
      layer.replaceChildren();
      caption(list[i][1](layer));
    });
  };
}

// ---------- 4.5 how many rules, and how many launches they save ----------

const RULES = [
  [t('delete a copy', '删拷贝'), 182, 182, 0, C.good],
  [t('delete a dead write', '删死写'), 92, 92, 0, C.good],
  [t('MoE routing, 5 → 1', 'MoE 路由，5 合 1'), 90, 450, 90, C.warn],
  [t('residual add + HcPost, 2 → 1', '残差相加 + HcPost，2 合 1'), 92, 184, 92, C.warn],
  [t('HcPre + RmsNorm, 2 → 2', 'HcPre + RmsNorm，2 换 2'), 184, 368, 368, C.warn],
  [t('RmsNorm + RoPE, 2 → 1', 'RmsNorm + RoPE，2 合 1'), 184, 368, 184, C.warn],
  [t('scale + cast, 2 → 1', '缩放 + 类型转换，2 合 1'), 40, 80, 40, C.warn],
];

export function ruleCounts(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const pick = [
    [t('rules', '规则'), r => r[1], 864, t('864 rules per card: 274 delete, 590 replace.', '每卡 864 条规则：274 条是删，590 条是换。')],
    [t('kernels skipped', '跳过的原核'), r => r[2], 1724, t('1,724 recorded kernels are skipped…', '跳过了 1,724 个录下来的核……')],
    [t('net fewer launches', '净减少的发射'), r => r[2] - r[3], 950, t('…but 774 new ones are launched: 950 fewer, over four graphs.', '……但又补发了 774 个新核：四张图合计净少 950 次。')],
  ];
  return views(scene, pick.map(p => p[0]), i => {
    layer.replaceChildren();
    const [, value, total, cap] = pick[i];
    text(layer, { class: 'fig-label', x: 40, y: 44 }, t(`PER CARD, ALL FOUR GRAPHS · TOTAL ${total.toLocaleString('en')}`, `每卡，四张图合计 · 共 ${total.toLocaleString('en')}`));
    RULES.forEach((r, k) => {
      const y = 72 + k * 40, v = value(r);
      text(layer, { class: 'fig-note', x: 250, y: y + 15, 'text-anchor': 'end', style: 'fill:#c4ccd8' }, r[0]);
      svg('rect', { x: 264, y, width: Math.max(2, 300 * v / 450), height: 20, fill: r[4], opacity: 0.85 }, layer);
      text(layer, { class: 'fig-note', x: 270 + 300 * v / 450, y: y + 15, style: `fill:${r[4]}` }, v);
    });
    caption(cap);
  });
}

// ---------- 4.7 a smaller draft head on the GPU ----------

export function draftHead(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const v = [
    [t('ms a step', '每步毫秒'), [[t('full vocabulary', '完整词表'), 120.4], [t('first 32,768 ids', '前 32,768 个词'), 106.1]], 140, t('Each step is 12% shorter…', '每一步快了 12%……')],
    [t('tokens a step', '每步产出'), [[t('full vocabulary', '完整词表'), 2.84], [t('first 32,768 ids', '前 32,768 个词'), 2.73]], 3.2, t('…but a few more drafts are rejected…', '……但被拒的草稿多了一些……')],
    [t('tokens/s', '每秒 token'), [[t('full, greedy', '完整，贪心'), 23.6], [t('32k, greedy', '32k，贪心'), 25.7], [t('full, sampled', '完整，采样'), 20.7], [t('32k, sampled', '32k，采样'), 23.4]], 30, t('…so the net gain is 9% greedy and 13% sampled.', '……所以净收益是贪心 +9%、采样 +13%。')],
  ];
  return views(scene, v.map(x => x[0]), i => {
    layer.replaceChildren();
    const [label, rows, max, cap] = v[i];
    text(layer, { class: 'fig-label', x: 40, y: 48 }, label.toUpperCase());
    hbars(layer, rows.map(([n, x], k) => ({ label: n, v: x, color: k % 2 ? C.good : C.base })), { y: 90, gap: rows.length > 2 ? 56 : 80, max });
    caption(cap);
  });
}
