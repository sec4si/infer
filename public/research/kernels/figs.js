import { t, svg, views } from '/js/util.js';

const C = {
  base: '#8490a1',
  good: '#6cb8ff',
  ice: '#a8ecff',
  warn: '#f3c070',
  bad: '#ff9a8a',
  dim: '#4d6b8f',
  line: '#ffffff2a',
  track: '#ffffff0c',
  panel: '#0b111c',
};

function text(root, attrs, content) {
  svg('text', attrs, root).textContent = content;
}

function note(root, y, content, color) {
  const cjk = /[\u3000-\u9fff\uff00-\uffef]/;
  const narrow = matchMedia('(max-width: 820px)').matches; // mobile CSS bumps fig-note to 15px
  const max = (cjk.test(content) ? 76 : 70) - (narrow ? 14 : 0); // width units: CJK = 2, others = 1
  const width = str => [...str].reduce((n, ch) => n + (cjk.test(ch) ? 2 : 1), 0);
  const tokens = content.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+|\s+/g);
  const lines = [''];
  for (const tok of tokens) {
    if (lines.at(-1) && width(lines.at(-1) + tok) > max) lines.push(tok.trim() ? tok : '');
    else lines[lines.length - 1] += tok;
  }
  lines.forEach((line, k) => text(root, { class: 'fig-note', x: 40, y: y + k * 17, style: color ? `fill:${color}` : '' }, line.trim()));
}

function arrow(root, x1, y1, x2, y2, color = '#ffffff55') {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 6.5;
  svg('path', { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: color, fill: 'none', 'stroke-width': 1.4 }, root);
  svg('path', {
    d: `M${x2} ${y2}L${x2 - h * Math.cos(a - 0.42)} ${y2 - h * Math.sin(a - 0.42)}L${x2 - h * Math.cos(a + 0.42)} ${y2 - h * Math.sin(a + 0.42)}Z`,
    fill: color,
  }, root);
}

// ---------- 1.1 Roofline: H100 FP16 vs FP8 ----------

const OPS = [
  { name: ['RMSNorm', 'RMSNorm'], ai: 0.5 },
  { name: ['Decode GEMV (B=1)', '解码 GEMV (B=1)'], ai: 1.0 },
  { name: ['Decode Attn', '解码注意力'], ai: 4.0 },
  { name: ['Prefill GEMM (B=512)', '预填充 GEMM (B=512)'], ai: 410 },
  { name: ['Large GEMM (4096)', '大矩阵乘 (4096)'], ai: 1365 },
];

export function roofline(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const x0 = 64, x1 = 600, y0 = 310, y1 = 64;
  const loX = -0.6, hiX = 3.6; // 0.25 to 3981 FLOP/B
  const loY = -0.25, hiY = 4;  // 0.56 to 10000 TFLOP/s
  const X = v => x0 + (x1 - x0) * (Math.log10(v) - loX) / (hiX - loX);
  const Y = v => y0 - (y0 - y1) * (Math.log10(v) - loY) / (hiY - loY);
  const BW = 3.35; // TB/s = TFLOP/s per (FLOP/B)

  return views(scene, ['H100 FP16', 'H100 FP8'], mode => {
    layer.replaceChildren();
    const peak = mode === 0 ? 989 : 1979;
    const ridge = peak / BW;
    const col = mode === 0 ? C.good : C.ice;

    text(layer, { class: 'fig-label', x: x0, y: 34 }, mode === 0
      ? t('H100 SXM5 · FP16 TENSOR CORE · LOG-LOG', 'H100 SXM5 · FP16 矩阵核 · 双对数坐标')
      : t('H100 SXM5 · FP8 TENSOR CORE · LOG-LOG', 'H100 SXM5 · FP8 矩阵核 · 双对数坐标'));

    // Grid & axes
    svg('path', { class: 'axis', d: `M${x0} ${y1}V${y0}H${x1}` }, layer);
    for (const v of [1, 10, 100, 1000]) {
      const x = X(v);
      svg('path', { d: `M${x} ${y0}V${y0 + 5}`, stroke: '#ffffff40' }, layer);
      text(layer, { class: 'fig-note', x, y: y0 + 20, 'text-anchor': 'middle' }, `${v}`);
    }
    for (const v of [1, 10, 100, 1000]) {
      const y = Y(v);
      svg('path', { d: `M${x0 - 5} ${y}H${x1}`, stroke: '#ffffff12' }, layer);
      text(layer, { class: 'fig-note', x: x0 - 10, y: y + 4, 'text-anchor': 'end' }, `${v}`);
    }
    text(layer, { class: 'fig-note', x: x1, y: y0 + 38, 'text-anchor': 'end' }, t('arithmetic intensity (FLOP / Byte)', '算术强度（FLOP / 字节）'));
    text(layer, { class: 'fig-note', x: x0 + 6, y: y1 - 8 }, 'TFLOP/s');

    // Memory-bound / compute-bound regions
    const rx = X(ridge), ry = Y(peak);
    svg('rect', { x: x0, y: y1, width: rx - x0, height: y0 - y1, fill: `${C.warn}09` }, layer);
    svg('rect', { x: rx, y: y1, width: x1 - rx, height: y0 - y1, fill: `${col}09` }, layer);
    svg('path', { d: `M${rx} ${ry}V${y0}`, stroke: C.warn, 'stroke-dasharray': '4 4' }, layer);
    svg('path', { d: `M${x0} ${ry}H${rx}`, stroke: `${col}66`, 'stroke-dasharray': '2 4' }, layer);
    text(layer, { class: 'fig-note', x: x0 + 12, y: y1 + 18, style: `fill:${C.warn}` }, t('MEMORY-BOUND', '带宽受限区'));
    text(layer, { class: 'fig-note', x: x1 - 8, y: ry + 20, 'text-anchor': 'end', style: `fill:${col}` }, t('COMPUTE-BOUND', '算力受限区'));
    text(layer, { class: 'fig-note', x: x0 + 12, y: ry - 6, style: `fill:${col}` },
      t(`peak ${peak.toLocaleString('en')} TFLOP/s`, `峰值 ${peak.toLocaleString('en')} TFLOP/s`));

    // Roofline polyline
    svg('path', {
      d: `M${x0} ${Y(Math.pow(10, loX) * BW)} L${rx} ${ry} L${x1} ${ry}`,
      fill: 'none', stroke: col, 'stroke-width': 2.5,
    }, layer);

    // Ridge annotation: at the foot of the dashed line, on the memory-bound side
    svg('circle', { cx: rx, cy: ry, r: 5, fill: C.warn }, layer);
    text(layer, { class: 'fig-note', x: rx - 6, y: y0 - 10, 'text-anchor': 'end', style: `fill:${C.warn}` },
      t(`ridge ${Math.round(ridge)} FLOP/B`, `拐点 ${Math.round(ridge)} FLOP/B`));

    // Operator dots (FP8 halves bytes -> doubles arithmetic intensity).
    // Memory-bound labels sit below-right of the slope; compute-bound labels stack above the roof.
    const scale = mode === 0 ? 1 : 2;
    let above = 0;
    for (const op of OPS) {
      const ai = op.ai * scale;
      const px = X(ai), py = Y(Math.min(peak, ai * BW));
      const memBound = ai < ridge;
      svg('circle', { cx: px, cy: py, r: 4.5, fill: '#060a12', stroke: memBound ? C.warn : col, 'stroke-width': 2 }, layer);
      if (memBound) {
        text(layer, { class: 'fig-note', x: px + 10, y: py + 14, style: 'fill:#dbe3ef' }, t(...op.name));
        continue;
      }
      const ly = py - 12 - 16 * above++;
      svg('path', { d: `M${px} ${py - 6}V${ly + 3}`, stroke: '#ffffff40' }, layer);
      text(layer, { class: 'fig-note', x: px + 4, y: ly, 'text-anchor': 'end', style: 'fill:#dbe3ef' }, t(...op.name));
    }

    caption(mode === 0
      ? t('Below 295 FLOP/Byte, HBM bandwidth sets the speed; faster math buys nothing.', '算术强度低于 295 FLOP/字节时，HBM 带宽封顶；算力再快也没用。')
      : t('FP8 doubles peak compute while HBM stays at 3.35 TB/s—pushing the ridge to 591 FLOP/Byte.', 'FP8 把峰值算力翻了一倍，HBM 还是 3.35 TB/s，拐点被推远到 591 FLOP/字节。'));
  });
}

// ---------- 1.2 Same 4096x4096 FP16 linear layer across batch sizes ----------

const BATCHES = [1, 32, 128, 345, 512, 1024];

export function batchSweep(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const N = 4096;
  const BW = 3350e9;      // B/s
  const PEAK = 989.4e12;  // FLOP/s

  return views(scene, BATCHES.map(b => `B=${b}`), idx => {
    layer.replaceChildren();
    const B = BATCHES[idx];
    const flops = 2 * B * N * N;
    const bytes = 2 * (N * N + 2 * B * N);
    const ai = flops / bytes;
    const tMem = (bytes / BW) * 1e6;    // µs
    const tComp = (flops / PEAK) * 1e6; // µs
    const tMin = Math.max(tMem, tComp);
    const util = Math.min(100, (tComp / tMin) * 100);
    const memBound = tMem >= tComp;

    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('4096 × 4096 FP16 LINEAR LAYER · H100 FLOOR', '4096 × 4096 FP16 线性层 · H100 理论下限'));

    const maxUs = 36;
    const x0 = 180, w = 360;
    const rows = [
      { label: t('HBM load time', '显存搬运时间'), v: tMem, col: memBound ? C.warn : C.base },
      { label: t('Compute time', '矩阵计算时间'), v: tComp, col: memBound ? C.dim : C.good },
    ];
    rows.forEach((r, i) => {
      const y = 78 + i * 64;
      text(layer, { class: 'bar-label', x: x0 - 14, y: y + 18, 'text-anchor': 'end' }, r.label);
      svg('rect', { x: x0, y, width: w, height: 26, fill: C.track }, layer);
      svg('rect', { x: x0, y, width: Math.max(3, w * Math.min(1, r.v / maxUs)), height: 26, fill: r.col }, layer);
      text(layer, { class: 'fig-note', x: x0 + w * Math.min(1, r.v / maxUs) + 10, y: y + 18, style: `fill:${r.col}` },
        `${r.v < 1 ? r.v.toFixed(3) : r.v.toFixed(1)} µs`);
    });

    // Summary stats
    svg('path', { d: 'M40 214H600', stroke: C.line }, layer);
    const stat = (x, label, val, color) => {
      text(layer, { class: 'fig-note', x, y: 242 }, label);
      text(layer, { class: 'big-number', x, y: 282, style: `fill:${color}` }, val);
    };
    stat(40, t('ARITHMETIC INTENSITY', '算术强度'), `${ai < 10 ? ai.toFixed(1) : Math.round(ai)} F/B`, memBound ? C.warn : C.good);
    stat(240, t('STEP FLOOR', '单层下限'), `${tMin.toFixed(1)} µs`, '#e4e9f1');
    stat(430, t('TENSOR CORE UTIL', '算力利用率'), `${util < 1 ? util.toFixed(1) : Math.round(util)}%`, memBound ? C.warn : C.good);

    text(layer, { class: 'fig-note', x: 40, y: 318, style: `fill:${memBound ? C.warn : C.good}` }, memBound
      ? t(`bottleneck: HBM bandwidth · ${B} token${B > 1 ? 's share' : ' shares'} one 33.6 MB weight read`, `瓶颈：HBM 带宽 · ${B} 个 token 共享同一份 33.6 MB 权重读取`)
      : t(`bottleneck: Tensor Core compute · weights are fully amortized`, `瓶颈：Tensor Core 算力 · 权重读取已完全摊薄`));

    caption(B === 1
      ? t('At B = 1, the GPU spends 10 µs loading weights and 0.034 µs multiplying.', 'B = 1 时，读权重花 10 µs，计算只花 0.034 µs。')
      : B === 128
        ? t('128× more tokens, almost the same runtime—the weights were being loaded anyway.', 'token 数翻了 128 倍，耗时几乎没变——权重本来就得读一遍。')
        : B === 345
          ? t('Right at the ridge point: load time and compute time meet at 11.7 µs.', '正好踩在拐点上：搬运时间和计算时间在 11.7 µs 交汇。')
          : B < 345
            ? t('Still memory-bound: adding batch size keeps raising throughput for free.', '仍在带宽墙下：继续加大批大小，吞吐几乎白涨。')
            : t('Past the ridge: now Tensor Core throughput sets the pace.', '越过拐点：现在真正由 Tensor Core 算力定速度。'));
  });
}

// ---------- 2.1 Four tiers inside the chip ----------

const CHIP_TIERS = [
  { name: ['Registers (132 SMs)', '寄存器（132 个 SM）'], capMB: 33.8, lat: 1, note: ['256 KB / SM', '每 SM 256 KB'] },
  { name: ['Shared / L1 SRAM', '共享内存 / L1 SRAM'], capMB: 30.1, lat: 25, note: ['228 KB / SM', '每 SM 228 KB'] },
  { name: ['L2 cache', 'L2 缓存'], capMB: 50, lat: 200, note: ['chip-wide', '全片共享'] },
  { name: ['HBM3 (GPU memory)', 'HBM3 显存'], capMB: 81920, lat: 500, note: ['3.35 TB/s', '3.35 TB/s'] },
];

export function onChipTiers(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const x0 = 40, w = 390;
  text(root, { class: 'fig-label', x: x0, y: 36 }, t('H100 SXM5 · INSIDE THE CHIP · LOG SCALE', 'H100 SXM5 · 芯片内部存储 · 对数刻度'));
  const rows = CHIP_TIERS.map((tier, i) => {
    const y = 76 + i * 66;
    text(root, { class: 'bar-label', x: x0, y }, `${t(...tier.name)} · ${t(...tier.note)}`);
    svg('rect', { class: 'bar-track', x: x0, y: y + 10, width: w, height: 22 }, root);
    return {
      bar: svg('rect', { class: 'bar-fill tier', x: x0, y: y + 10, width: 0, height: 22 }, root),
      val: svg('text', { class: 'bar-value', y: y + 26 }, root),
    };
  });

  return views(scene, [t('access latency', '访问延迟'), t('total capacity', '总容量')], v => {
    CHIP_TIERS.forEach((tier, i) => {
      const { bar, val } = rows[i];
      const k = v === 0
        ? (Math.log10(tier.lat) + 0.2) / (Math.log10(600) + 0.2)
        : (Math.log10(tier.capMB) - 1.2) / (Math.log10(100000) - 1.2);
      const bw = w * Math.max(0.05, Math.min(1, k));
      bar.setAttribute('width', bw);
      bar.style.fill = v === 0 ? (i === 3 ? C.bad : i === 2 ? C.warn : C.good) : C.ice;
      val.setAttribute('x', x0 + bw + 10);
      val.style.fill = v === 0 ? (i === 3 ? C.bad : i === 2 ? C.warn : C.good) : C.ice;
      val.textContent = v === 0
        ? t(`~${tier.lat} cycle${tier.lat > 1 ? 's' : ''}`, `约 ${tier.lat} 周期`)
        : tier.capMB >= 1024 ? `${(tier.capMB / 1024).toFixed(0)} GB` : `${tier.capMB.toFixed(1)} MB`;
    });
    caption(v === 0
      ? t('Going out to HBM costs ~500× more cycles than reading a register.', '跑一趟 HBM 的延迟，比读寄存器慢大约 500 倍。')
      : t('On-chip registers and SRAM together hold ~64 MB—over 1,200× smaller than HBM.', '片上寄存器和 SRAM 加起来只有约 64 MB，比 HBM 小 1,200 多倍。'));
  });
}

// ---------- 2.2 Coalesced vs strided warp memory access ----------

export function coalescing(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('stride = 1 (coalesced)', '步长 = 1（合并）'), t('stride = 32 (strided)', '步长 = 32（跨步）')], v => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('WARP OF 32 THREADS · 32-BYTE HBM SECTORS', '32 线程 WARP · 32 字节 HBM 扇区'));

    // Top: 8 representative threads of a warp (shown as 0..7 + ...31)
    text(layer, { class: 'fig-note', x: 40, y: 68 }, t('warp threads (each loads 4 B)', 'Warp 线程（每个读 4 字节）'));
    const tx = i => 48 + i * 56;
    for (let i = 0; i < 8; i++) {
      svg('rect', { x: tx(i), y: 78, width: 42, height: 26, rx: 2, fill: '#0f1d33', stroke: C.good }, layer);
      text(layer, { class: 'fig-note', x: tx(i) + 21, y: 95, 'text-anchor': 'middle', style: `fill:${C.good}` }, `T${i}`);
    }
    text(layer, { class: 'fig-note', x: 506, y: 95 }, '… T31');

    // Bottom: sectors in HBM
    text(layer, { class: 'fig-note', x: 40, y: 252 }, t('HBM 32-byte sectors fetched', '实际从 HBM 搬回来的 32 字节扇区'));

    if (v === 0) {
      // 4 contiguous 32B sectors = 1 cache line (128 B) holding all 32 threads
      svg('rect', { x: 48, y: 188, width: 520, height: 42, rx: 2, fill: `${C.good}22`, stroke: C.good, 'stroke-width': 1.5 }, layer);
      for (let i = 0; i < 8; i++) {
        svg('rect', { x: 52 + i * 56, y: 192, width: 48, height: 34, fill: `${C.good}55` }, layer);
        text(layer, { class: 'fig-note', x: 76 + i * 56, y: 213, 'text-anchor': 'middle', style: 'fill:#060a12' }, `a[${i}]`);
        arrow(layer, tx(i) + 21, 106, 76 + i * 56, 186, C.good);
      }
      text(layer, { class: 'fig-note', x: 528, y: 213, 'text-anchor': 'middle', style: `fill:${C.good}` }, '… a[31]');

      text(layer, { class: 'big-number', x: 40, y: 302, style: `fill:${C.good}` }, t('4 sectors (128 B) · 100% used', '4 个扇区（128 B）· 100% 有效'));
      text(layer, { class: 'fig-note', x: 40, y: 330 }, t('128 bytes fetched for 128 bytes needed — full HBM bus efficiency', '需要 128 字节，搬回 128 字节 —— 显存总线零浪费'));
      caption(t('Adjacent threads hit adjacent addresses: 4 contiguous 32-byte sectors (1 cache line) serve the whole warp.', '相邻线程读相邻地址：4 个连续 32 字节扇区（1 条缓存行）喂饱整个 Warp。'));
    } else {
      // 8 representative 32B sectors shown (representing 32 sectors = 1,024 B)
      for (let i = 0; i < 8; i++) {
        const cx = 48 + i * 64;
        svg('rect', { x: cx, y: 188, width: 54, height: 42, rx: 2, fill: `${C.bad}14`, stroke: C.bad }, layer);
        svg('rect', { x: cx + 2, y: 190, width: 8, height: 38, fill: C.warn }, layer);
        text(layer, { class: 'fig-note', x: cx + 33, y: 213, 'text-anchor': 'middle', style: `fill:${C.bad}` }, '87.5%');
        arrow(layer, tx(i) + 21, 106, cx + 6, 186, C.warn);
      }
      text(layer, { class: 'fig-note', x: 570, y: 213, style: `fill:${C.bad}` }, '×32');

      text(layer, { class: 'big-number', x: 40, y: 302, style: `fill:${C.bad}` }, t('32 sectors (1,024 B) · 12.5% used', '32 个扇区（1,024 B）· 仅 12.5% 有效'));
      text(layer, { class: 'fig-note', x: 40, y: 330 }, t('1,024 bytes hauled over HBM to keep 128 bytes — 87.5% discarded on arrival', '为了拿 128 字节，从 HBM 拉了 1,024 字节 —— 87.5% 落地即扔'));
      caption(t('Strided access scatters the warp across 32 separate 32-byte sectors, wasting 87.5% of the bus.', '跨步访问把一个 Warp 打散到 32 个独立扇区上，总线 87.5% 都在搬废料。'));
    }
  });
}

// ---------- 2.3 Matrix tiling: HBM reads vs tile size ----------

const TILES = [
  { T: 1, label: ['Naive (T=1)', '朴素 (T=1)'], hbmGB: 274.9, sramKB: 0, reuse: 1 },
  { T: 16, label: ['T = 16', 'T = 16'], hbmGB: 17.2, sramKB: 2, reuse: 16 },
  { T: 64, label: ['T = 64', 'T = 64'], hbmGB: 4.29, sramKB: 32, reuse: 64 },
  { T: 128, label: ['T = 128', 'T = 128'], hbmGB: 2.15, sramKB: 128, reuse: 128 },
];

export function tiling(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, TILES.map(d => t(...d.label)), idx => {
    layer.replaceChildren();
    const d = TILES[idx];
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('4096 × 4096 FP16 GEMM · HBM READS VS. TILE SIZE', '4096 × 4096 FP16 矩阵乘 · 分块与 HBM 读取量'));

    // Left: A x B = C schematic
    const drawMat = (x, y, s, title, hi) => {
      svg('rect', { x, y, width: s, height: s, fill: C.panel, stroke: C.line }, layer);
      text(layer, { class: 'fig-note', x: x + s / 2, y: y - 8, 'text-anchor': 'middle' }, title);
      if (hi) svg('rect', { x: x + hi.x, y: y + hi.y, width: hi.w, height: hi.h, fill: `${hi.col}44`, stroke: hi.col }, layer);
    };
    const sz = 78;
    const tPx = d.T === 1 ? 6 : d.T === 16 ? 12 : d.T === 64 ? 22 : 30;
    drawMat(40, 82, sz, 'A', { x: 18, y: 20, w: tPx, h: tPx, col: C.ice });
    text(layer, { class: 'fig-note', x: 130, y: 126, 'text-anchor': 'middle' }, '×');
    drawMat(144, 82, sz, 'B', { x: 24, y: 18, w: tPx, h: tPx, col: C.warn });
    text(layer, { class: 'fig-note', x: 234, y: 126, 'text-anchor': 'middle' }, '=');
    drawMat(248, 82, sz, 'C', { x: 24, y: 20, w: tPx, h: tPx, col: C.good });

    // Right: metrics
    const rx = 368;
    text(layer, { class: 'fig-note', x: rx, y: 84 }, t('TOTAL HBM READS', '总 HBM 读取量'));
    text(layer, { class: 'big-number', x: rx, y: 122, style: `fill:${d.T === 1 ? C.bad : C.good}` }, `${d.hbmGB} GB`);
    text(layer, { class: 'fig-note', x: rx, y: 150, style: `fill:${C.ice}` },
      t(`each loaded element reused ${d.reuse}×`, `每个搬进来的元素复用 ${d.reuse} 次`));

    // HBM log bar
    const bx = 40, bw = 560;
    const logFrac = (Math.log10(d.hbmGB) - 0) / (Math.log10(300) - 0);
    text(layer, { class: 'fig-note', x: bx, y: 206 }, t('HBM traffic (log scale)', 'HBM 读取量（对数刻度）'));
    svg('rect', { x: bx, y: 216, width: bw, height: 22, fill: C.track }, layer);
    svg('rect', { x: bx, y: 216, width: bw * Math.max(0.05, logFrac), height: 22, fill: d.T === 1 ? C.bad : C.good }, layer);

    // SRAM footprint vs 228 KB SM budget
    const sramFrac = d.sramKB / 228;
    text(layer, { class: 'fig-note', x: bx, y: 274 },
      t(`SRAM used (2 buffers): ${d.sramKB} KB / 228 KB per SM`, `双缓冲 SRAM 占用：${d.sramKB} KB / 228 KB（每 SM 上限）`));
    svg('rect', { x: bx, y: 284, width: bw, height: 20, fill: C.track }, layer);
    svg('rect', { x: bx, y: 284, width: Math.max(2, bw * sramFrac), height: 20, fill: C.ice }, layer);

    caption(d.T === 1
      ? t('No tiling (ignoring L1/L2 caches): every input element is requested 4,096 times (274.9 GB total).', '不分块（不计 L1/L2 缓存时）：每个输入元素被重复请求 4,096 遍，总共 274.9 GB。')
      : d.T === 128
        ? t('At T = 128, HBM reads drop 128× to 2.15 GB while still fitting double-buffered in 228 KB SRAM.', 'T = 128 时，HBM 读取暴降 128 倍到 2.15 GB，双缓冲也装得进 228 KB SRAM。')
        : t(`Tiling by ${d.T} cuts HBM reads by ${d.T}× using only ${d.sramKB} KB of on-chip SRAM.`, `按 ${d.T} 分块，只花 ${d.sramKB} KB 片上 SRAM，就把 HBM 读取缩小了 ${d.T} 倍。`));
  });
}

// ---------- 3.1 Warp latency hiding ----------

export function warpHide(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('1 warp', '1 个 Warp'), t('4 warps', '4 个 Warp'), t('16 warps', '16 个 Warp')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('SM ISSUE TIMELINE · HIDING A 500-CYCLE HBM LOAD', 'SM 发射时间轴 · 隐藏 500 周期 HBM 等待'));

    const x0 = 112, w = 480;
    const drawLane = (y, label, segs) => {
      text(layer, { class: 'fig-note', x: x0 - 12, y: y + 15, 'text-anchor': 'end' }, label);
      svg('rect', { x: x0, y, width: w, height: 22, fill: C.track }, layer);
      for (const [s, len, kind] of segs) {
        if (s >= 1) continue;
        const sx = x0 + s * w, sw = Math.min(len, 1 - s) * w;
        if (kind === 'stall') {
          svg('rect', { x: sx, y, width: sw, height: 22, fill: 'none', stroke: C.bad, 'stroke-dasharray': '3 3' }, layer);
        } else {
          svg('rect', { x: sx, y, width: sw, height: 22, fill: kind === 'load' ? C.warn : C.good, opacity: 0.85 }, layer);
        }
      }
    };

    if (mode === 0) {
      drawLane(78, 'Warp 0', [[0, 0.06, 'load'], [0.06, 0.56, 'stall'], [0.62, 0.14, 'comp'], [0.76, 0.06, 'load'], [0.82, 0.18, 'stall']]);
      drawLane(172, t('SM ALU', 'SM 算术单元'), [[0, 0.62, 'stall'], [0.62, 0.14, 'comp'], [0.76, 0.24, 'stall']]);
      text(layer, { class: 'big-number', x: 40, y: 294, style: `fill:${C.bad}` }, t('14% active · 86% stalled', '14% 忙碌 · 86% 空等'));
      caption(t('One warp spends almost all its life waiting for HBM to answer.', '只有一个 Warp 时，芯片几乎全程在干等 HBM 回信。'));
    } else if (mode === 1) {
      drawLane(66, 'Warp 0', [[0, 0.05, 'load'], [0.05, 0.45, 'stall'], [0.50, 0.12, 'comp'], [0.62, 0.38, 'stall']]);
      drawLane(96, 'Warp 1', [[0.08, 0.05, 'load'], [0.13, 0.45, 'stall'], [0.58, 0.12, 'comp'], [0.70, 0.30, 'stall']]);
      drawLane(126, 'Warp 2', [[0.16, 0.05, 'load'], [0.21, 0.45, 'stall'], [0.66, 0.12, 'comp']]);
      drawLane(156, 'Warp 3', [[0.24, 0.05, 'load'], [0.29, 0.45, 'stall'], [0.74, 0.12, 'comp']]);
      drawLane(200, t('SM ALU', 'SM 算术单元'), [[0, 0.50, 'stall'], [0.50, 0.36, 'comp'], [0.86, 0.14, 'stall']]);
      text(layer, { class: 'big-number', x: 40, y: 294, style: `fill:${C.warn}` }, t('~36% active · gaps remain', '约 36% 忙碌 · 仍有空泡'));
      caption(t('Four warps overlap part of the wait, but bubbles still expose the memory latency.', '四个 Warp 盖住了一部分等待，但算术单元依然有明显空泡。'));
    } else {
      for (let i = 0; i < 4; i++) {
        const s = i * 0.06;
        drawLane(66 + i * 28, `Warp ${i}`, [[s, 0.04, 'load'], [s + 0.04, 0.32, 'stall'], [s + 0.36, 0.12, 'comp'], [s + 0.48, 0.04, 'load'], [s + 0.52, 0.32, 'stall'], [s + 0.84, 0.12, 'comp']]);
      }
      text(layer, { class: 'fig-note', x: x0, y: 189 }, t('… plus Warps 4–15 issuing during the gaps', '… 其余 Warp 4–15 在空档里无缝接力'));
      drawLane(200, t('SM ALU', 'SM 算术单元'), [[0, 0.06, 'stall'], [0.06, 0.94, 'comp']]);
      text(layer, { class: 'big-number', x: 40, y: 294, style: `fill:${C.good}` }, t('~94% active · wait hidden', '约 94% 忙碌 · 延迟藏住'));
      caption(t('With enough warps resident, the scheduler always has ready instructions while others wait on HBM.', '驻留 Warp 足够多时，调度器永远有现成指令可发，500 周期延迟被彻底藏住。'));
    }

    // Legend
    const leg = (x, col, label, dashed) => {
      svg('rect', { x, y: 316, width: 12, height: 10, fill: dashed ? 'none' : col, stroke: col, 'stroke-dasharray': dashed ? '2 2' : '' }, layer);
      text(layer, { class: 'fig-note', x: x + 18, y: 325 }, label);
    };
    leg(40, C.warn, t('issue load', '发出访存'), false);
    leg(160, C.bad, t('stall (wait)', '空等（泡）'), true);
    leg(280, C.good, t('compute', '计算执行'), false);
  });
}

// ---------- 3.2 Double buffering & software pipelining ----------

export function pipeline(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('serial (1 buf)', '串行（单缓冲）'), t('2-stage (double)', '双缓冲流水'), t('3-stage pipeline', '三级深度流水')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('4 TILES · SAME LOAD TIMES (L1 = 1.6u JITTER, OTHERS = 1.0u)', '4 块分块 · 相同加载耗时（L1 抖动为 1.6 拍，其余 1.0 拍）'));

    const x0 = 128, u = 52, trackW = 456; // 8.6u = 447px
    const block = (rowY, h, startU, lenU, label, col) => {
      const bx = x0 + startU * u, bw = Math.max(8, lenU * u - 2.5);
      svg('rect', { x: bx, y: rowY, width: bw, height: h, rx: 2, fill: `${col}33`, stroke: col }, layer);
      text(layer, { class: 'fig-note', x: bx + bw / 2, y: rowY + h / 2 + 4, 'text-anchor': 'middle', style: `fill:${col}` }, label);
    };
    const bubble = (rowY, h, startU, lenU) => {
      const bx = x0 + startU * u, bw = Math.max(4, lenU * u - 2.5);
      svg('rect', { x: bx, y: rowY, width: bw, height: h, fill: 'none', stroke: C.bad, 'stroke-dasharray': '3 3' }, layer);
    };

    if (mode === 0) {
      // Serial: L0[0,1] C0[1,2] L1[2,3.6] C1[3.6,4.6] L2[4.6,5.6] C2[5.6,6.6] L3[6.6,7.6] C3[7.6,8.6]
      text(layer, { class: 'fig-note', x: x0 - 12, y: 102, 'text-anchor': 'end', style: `fill:${C.warn}` }, t('Async Copy', '异步拷贝'));
      text(layer, { class: 'fig-note', x: x0 - 12, y: 162, 'text-anchor': 'end', style: `fill:${C.good}` }, t('Tensor Core', '矩阵计算'));
      svg('rect', { x: x0, y: 80, width: trackW, height: 34, fill: C.track }, layer);
      svg('rect', { x: x0, y: 140, width: trackW, height: 34, fill: C.track }, layer);

      const loads = [[0, 1.0, 'L0', C.warn], [2.0, 1.6, 'L1', C.bad], [4.6, 1.0, 'L2', C.warn], [6.6, 1.0, 'L3', C.warn]];
      const comps = [[1.0, 1.0, 'C0'], [3.6, 1.0, 'C1'], [5.6, 1.0, 'C2'], [7.6, 1.0, 'C3']];
      loads.forEach(([s, l, name, col]) => { block(80, 34, s, l, name, col); bubble(140, 34, s, l); });
      comps.forEach(([s, l, name]) => { block(140, 34, s, l, name, C.good); bubble(80, 34, s, l); });

      text(layer, { class: 'big-number', x: 40, y: 274, style: `fill:${C.bad}` }, t('8.6 units · 4.6u stalled', '8.6 拍完成 · 空等 4.6 拍'));
      note(layer, 302, t('Copy and math take turns: T = sum(T_load) + sum(T_compute) = 4.6 + 4.0 = 8.6 units.', '搬运和计算串行接力：总耗时 = 搬运 4.6 + 计算 4.0 = 8.6 拍。'));
      caption(t('One SRAM buffer forces each tile to finish computing before the next load can start.', '只有一份 SRAM 缓冲，必须等这一块算完才能搬下一块。'));
    } else if (mode === 1) {
      // 2-stage double buffer (at most 1 load in flight):
      // L0[0,1.0] L1[1.0,2.6] L2[2.6,3.6] L3[3.6,4.6]
      // C0[1.0,2.0] stall[2.0,2.6] C1[2.6,3.6] C2[3.6,4.6] C3[4.6,5.6]
      text(layer, { class: 'fig-note', x: x0 - 12, y: 102, 'text-anchor': 'end', style: `fill:${C.warn}` }, t('Async Copy', '异步拷贝'));
      text(layer, { class: 'fig-note', x: x0 - 12, y: 162, 'text-anchor': 'end', style: `fill:${C.good}` }, t('Tensor Core', '矩阵计算'));
      svg('rect', { x: x0, y: 80, width: trackW, height: 34, fill: C.track }, layer);
      svg('rect', { x: x0, y: 140, width: trackW, height: 34, fill: C.track }, layer);

      block(80, 34, 0, 1.0, 'L0', C.warn);
      block(80, 34, 1.0, 1.6, 'L1 (1.6u)', C.bad);
      block(80, 34, 2.6, 1.0, 'L2', C.warn);
      block(80, 34, 3.6, 1.0, 'L3', C.warn);
      bubble(80, 34, 4.6, 1.0);

      bubble(140, 34, 0, 1.0);
      block(140, 34, 1.0, 1.0, 'C0', C.good);
      bubble(140, 34, 2.0, 0.6);
      block(140, 34, 2.6, 1.0, 'C1', C.good);
      block(140, 34, 3.6, 1.0, 'C2', C.good);
      block(140, 34, 4.6, 1.0, 'C3', C.good);

      text(layer, { class: 'fig-note', x: x0 + u * 2.3, y: 198, 'text-anchor': 'middle', style: `fill:${C.bad}` },
        t('0.6u bubble waiting on L1', '等 L1 卡出 0.6 拍空泡'));
      text(layer, { class: 'big-number', x: 40, y: 274, style: `fill:${C.warn}` }, t('5.6 units · 0.6u mid-loop stall', '5.6 拍完成 · 中途空等 0.6 拍'));
      note(layer, 302, t('At most 1 load in flight: C0 finishes at 2.0u, but L1 does not arrive until 2.6u, stalling Tensor Cores for 0.6u.', '同一时刻最多 1 块在途：C0 在 2.0 拍算完，但 L1 要到 2.6 拍才到，计算轨被迫空等 0.6 拍。'));
      caption(t('Double buffering cuts runtime from 8.6u to 5.6u, but a slow load (L1) still stalls the compute lane.', '双缓冲把总耗时从 8.6 拍压到 5.6 拍，但 L1 变慢仍会在计算轨上卡出 0.6 拍空泡。'));
    } else {
      // 3-stage pipeline (3 SRAM buffers A/B/C, up to 2 loads in flight concurrently):
      // DMA lane 0: L0[0,1.0](A), L2[1.0,2.0](C), L3[2.0,3.0](A)
      // DMA lane 1: L1[0.2,1.8](B, 1.6u)
      // Compute:    stall[0,1.0], C0[1.0,2.0](A), C1[2.0,3.0](B), C2[3.0,4.0](C), C3[4.0,5.0](A)
      text(layer, { class: 'fig-note', x: x0 - 12, y: 82, 'text-anchor': 'end', style: `fill:${C.warn}` }, t('Copy 1', '拷贝轨 1'));
      text(layer, { class: 'fig-note', x: x0 - 12, y: 112, 'text-anchor': 'end', style: `fill:${C.bad}` }, t('Copy 2', '拷贝轨 2'));
      text(layer, { class: 'fig-note', x: x0 - 12, y: 166, 'text-anchor': 'end', style: `fill:${C.good}` }, t('Tensor Core', '矩阵计算'));
      svg('rect', { x: x0, y: 66, width: trackW, height: 24, fill: C.track }, layer);
      svg('rect', { x: x0, y: 96, width: trackW, height: 24, fill: C.track }, layer);
      svg('rect', { x: x0, y: 144, width: trackW, height: 34, fill: C.track }, layer);

      block(66, 24, 0.0, 1.0, 'L0', C.warn);
      block(96, 24, 0.2, 1.6, 'L1 (1.6u)', C.bad);
      block(66, 24, 1.0, 1.0, 'L2', C.warn);
      block(66, 24, 2.0, 1.0, 'L3', C.warn);

      bubble(144, 34, 0, 1.0);
      block(144, 34, 1.0, 1.0, 'C0', C.good);
      block(144, 34, 2.0, 1.0, 'C1', C.good);
      block(144, 34, 3.0, 1.0, 'C2', C.good);
      block(144, 34, 4.0, 1.0, 'C3', C.good);

      text(layer, { class: 'fig-note', x: x0 + u * 3.0, y: 202, 'text-anchor': 'middle', style: `fill:${C.ice}` },
        t('L1 issued at 0.2u arrives at 1.8u — before C0 finishes at 2.0u', 'L1 在 0.2 拍提前发出、1.8 拍到达，赶在 C0（2.0 拍）结束前到位'));
      text(layer, { class: 'big-number', x: 40, y: 274, style: `fill:${C.ice}` }, t('5.0 units · 0 mid-loop stalls', '5.0 拍完成 · 中途零空泡'));
      note(layer, 302, t('With 3 SRAM buffers and 2 loads in flight, L1 is prefetched during L0; C0 starts at 1.0u and compute runs uninterrupted to 5.0u.', '3 份缓冲允许 2 块同时在途：L1 在搬 L0 时就已发出，C0 在 1.0 拍即开算，计算轨连续跑到 5.0 拍结束。'));
      caption(t('Under the exact same 1.6u jitter on L1, a 3-stage pipeline hides the stall and finishes 0.6u sooner (5.0u vs 5.6u).', '同样面对 L1 的 1.6 拍抖动，三级流水把空泡彻底吃掉，总耗时比双缓冲少 0.6 拍（5.0 vs 5.6 拍）。'));
    }
  });
}

// ---------- 4.1 Elementwise kernel fusion ----------

const CHAIN = ['Add', 'RMSNorm', 'γ Scale'];

export function fuseChain(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('3 separate kernels', '3 个独立核'), t('1 fused kernel', '1 个融合核')], v => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('2048 × 4096 FP16 ACTIVATION (16 MiB PER TENSOR)', '2048 × 4096 FP16 激活（每张张量 16 MiB）'));

    // Top zone: On-chip registers / SRAM
    svg('rect', { x: 40, y: 58, width: 560, height: 84, rx: 3, fill: '#0f1d33', stroke: C.good }, layer);
    text(layer, { class: 'fig-note', x: 54, y: 78, style: `fill:${C.good}` }, t('ON-CHIP REGISTERS / SRAM', '片上寄存器 / SRAM'));

    // Bottom zone: HBM
    svg('rect', { x: 40, y: 208, width: 560, height: 50, rx: 3, fill: C.panel, stroke: C.ice }, layer);
    text(layer, { class: 'fig-note', x: 54, y: 237, style: `fill:${C.ice}` }, t('HBM (GPU MEMORY · 3.35 TB/s)', 'HBM 显存（3.35 TB/s）'));

    const xs = [140, 320, 500];
    CHAIN.forEach((name, i) => {
      const cx = xs[i];
      svg('rect', { x: cx - 56, y: 92, width: 112, height: 34, rx: 2, fill: '#060a12', stroke: v ? C.good : C.line }, layer);
      text(layer, { class: 'fig-note', x: cx, y: 113, 'text-anchor': 'middle', style: 'fill:#e4e9f1' }, name);
    });

    if (v === 0) {
      xs.forEach((cx, i) => {
        arrow(layer, cx - 18, 206, cx - 18, 128, C.ice);  // read from HBM
        arrow(layer, cx + 18, 128, cx + 18, 206, C.warn); // write back to HBM
        if (i === 0) {
          text(layer, { class: 'fig-note', x: cx - 24, y: 174, 'text-anchor': 'end', style: `fill:${C.ice}` }, 'X, R');
          text(layer, { class: 'fig-note', x: cx + 24, y: 174, style: `fill:${C.warn}` }, "R'");
        } else if (i === 1) {
          text(layer, { class: 'fig-note', x: cx - 24, y: 174, 'text-anchor': 'end', style: `fill:${C.ice}` }, "R'");
          text(layer, { class: 'fig-note', x: cx + 24, y: 174, style: `fill:${C.warn}` }, 'H');
        } else {
          text(layer, { class: 'fig-note', x: cx - 24, y: 174, 'text-anchor': 'end', style: `fill:${C.ice}` }, 'H');
          text(layer, { class: 'fig-note', x: cx + 24, y: 174, style: `fill:${C.warn}` }, 'Y');
        }
      });
      text(layer, { class: 'big-number', x: 40, y: 304, style: `fill:${C.warn}` }, t('112 MiB · 3 launches', '112 MiB · 发射 3 次'));
      note(layer, 326, t("7 full-tensor trips across HBM · R' is reread and temporary H is written then immediately discarded", "7 次整张张量搬运 · R' 被重复读出，临时结果 H 写回显存立刻读出扔掉"));
      caption(t('Three separate launches bounce R′ and temporary H back and forth through HBM.', '拆成三个核发射，残差 R′ 被重复读，临时结果 H 在 HBM 里白白来回折腾。'));
    } else {
      svg('rect', { x: 64, y: 84, width: 512, height: 50, rx: 3, fill: 'none', stroke: C.good, 'stroke-dasharray': '5 4', 'stroke-width': 1.5 }, layer);
      arrow(layer, xs[0] - 18, 206, xs[0] - 18, 136, C.ice);
      text(layer, { class: 'fig-note', x: xs[0] - 24, y: 174, 'text-anchor': 'end', style: `fill:${C.ice}` }, 'X, R (32 MiB)');
      arrow(layer, xs[0] + 18, 136, xs[0] + 18, 206, C.warn);
      text(layer, { class: 'fig-note', x: xs[0] + 24, y: 174, style: `fill:${C.warn}` }, "R' (16 MiB)");
      for (let i = 0; i < 2; i++) arrow(layer, xs[i] + 58, 109, xs[i + 1] - 58, 109, C.good);
      arrow(layer, xs[2], 136, xs[2], 206, C.warn);
      text(layer, { class: 'fig-note', x: xs[2] + 10, y: 174, style: `fill:${C.warn}` }, 'Y (16 MiB)');

      text(layer, { class: 'big-number', x: 40, y: 304, style: `fill:${C.good}` }, t('64 MiB · 1 launch (43% less)', '64 MiB · 发射 1 次（省 43%）'));
      note(layer, 326, t("4 tensor trips across HBM · writes both R' (for the next residual) and Y, skips temporary H", "只搬 4 次整张张量 · 同时写回下一层要用的 R' 和 Y，彻底省掉临时结果 H"));
      caption(t('One fused kernel reads X and R once, writes back only R′ and Y, and cuts HBM traffic by 43%.', '融成一个核后，只读一次 X 和 R，只写回 R′ 和 Y，HBM 流量省掉 43%。'));
    }
  });
}

// ---------- 4.2 FlashAttention vs Standard Attention ----------

export function flashAttn(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Standard Attention', '标准 Attention'), 'FlashAttention'], v => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('HBM TRAFFIC · N = 8,192 · 32 HEADS · d = 128 · FP16', 'HBM 流量 · N = 8,192 · 32 头 · d = 128 · FP16'));

    const x0 = 40, w = 560;
    if (v === 0) {
      // Bar 1: Q, K, V, O (0.25 GiB)
      text(layer, { class: 'bar-label', x: x0, y: 88 }, t('Q, K, V, O (actual inputs & output) · 0.25 GiB', 'Q、K、V、O（真正的输入输出）· 0.25 GiB'));
      svg('rect', { x: x0, y: 98, width: w, height: 24, fill: C.track }, layer);
      svg('rect', { x: x0, y: 98, width: w * (0.25 / 16.5), height: 24, fill: C.good }, layer);

      // Bar 2: S = QK^T and P = softmax(S) round trips (16.0 GiB)
      text(layer, { class: 'bar-label', x: x0, y: 168 }, t('S and P (N×N intermediates: write + read each) · 16.0 GiB', 'S 与 P（N×N 中间矩阵，各自写回再读出）· 16.0 GiB'));
      svg('rect', { x: x0, y: 178, width: w, height: 28, fill: C.track }, layer);
      svg('rect', { x: x0, y: 178, width: w * (16.0 / 16.5), height: 28, fill: C.bad }, layer);

      text(layer, { class: 'big-number', x: x0, y: 286, style: `fill:${C.bad}` }, t('16.25 GiB · O(N²) traffic', '16.25 GiB · O(N²) 流量'));
      text(layer, { class: 'fig-note', x: x0, y: 314 }, t('98.5% of HBM bandwidth is spent shuttling temporary score matrices S and P', '98.5% 的显存带宽都花在搬运临时得分矩阵 S 和 P 上'));
      caption(t('Standard attention materializes two 4 GiB intermediate matrices in HBM and reads them right back.', '标准 Attention 在 HBM 里生出两张各 4 GiB 的中间矩阵，刚写完又立刻读回来。'));
    } else {
      // Bar 1: Q, K, V, O minimum 0.25 GiB + illustrative tiled rereads
      text(layer, { class: 'bar-label', x: x0, y: 88 }, t('Q, K, V, O · ≥0.25 GiB floor (tiled K/V rereads, illustrative)', 'Q、K、V、O · 理论最少 0.25 GiB（含分块重读，示意）'));
      svg('rect', { x: x0, y: 98, width: w, height: 24, fill: C.track }, layer);
      svg('rect', { x: x0, y: 98, width: w * (0.25 / 16.5), height: 24, fill: C.good }, layer);
      svg('rect', { x: x0 + w * (0.25 / 16.5), y: 98, width: w * (0.55 / 16.5), height: 24, fill: C.ice, opacity: 0.45 }, layer);

      // Bar 2: S and P in HBM = 0
      text(layer, { class: 'bar-label', x: x0, y: 168 }, t('S and P in HBM · 0 GiB (eliminated via online softmax)', '落到 HBM 的 S 与 P · 0 GiB（靠 Online Softmax 彻底消掉）'));
      svg('rect', { x: x0, y: 178, width: w, height: 28, fill: C.track }, layer);
      svg('rect', { x: x0, y: 178, width: 2, height: 28, fill: C.ice }, layer);

      text(layer, { class: 'big-number', x: x0, y: 282, style: `fill:${C.good}` }, t('16 GiB of S/P: gone', '16 GiB 中间往返归零'));
      note(layer, 304, t('Actual HBM bytes scale as Θ(N²d²/M) depending on tile size and L2 hits, but S and P never touch HBM.', '实际流量为 Θ(N²d²/M)，取决于分块大小与 L2 命中，但 S 和 P 从不落地到 HBM。'));
      caption(t('FlashAttention eliminates the 16 GiB S/P round trip completely; remaining traffic is only tiled Q/K/V/O passes.', 'FlashAttention 彻底消掉 16 GiB 的 S/P 往返；剩下的只是分块读写 Q/K/V/O。'));
    }
  });
}

// ---------- 5.1 Scalar cores vs Tensor Cores ----------

const UNITS = [
  { name: ['FP32 CUDA Core (scalar)', 'FP32 标量核（CUDA Core）'], peak: 67, ridge: 20, col: C.base },
  { name: ['FP16 Tensor Core', 'FP16 矩阵核（Tensor Core）'], peak: 989, ridge: 295, col: C.good },
  { name: ['FP8 Tensor Core', 'FP8 矩阵核（Tensor Core）'], peak: 1979, ridge: 591, col: C.ice },
];

export function units(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const x0 = 40, w = 410;
  text(root, { class: 'fig-label', x: x0, y: 36 }, t('H100 SXM5 · DENSE PEAK VS. RIDGE POINT', 'H100 SXM5 · 稠密峰值算力与拐点'));
  const rows = UNITS.map((u, i) => {
    const y = 84 + i * 76;
    text(root, { class: 'bar-label', x: x0, y }, t(...u.name));
    svg('rect', { class: 'bar-track', x: x0, y: y + 12, width: w, height: 26 }, root);
    return {
      bar: svg('rect', { class: 'bar-fill', x: x0, y: y + 12, width: 0, height: 26, style: `fill:${u.col}` }, root),
      val: svg('text', { class: 'bar-value', y: y + 30, style: `fill:${u.col}` }, root),
    };
  });

  return views(scene, [t('peak compute', '峰值算力'), t('ridge point', '算术强度拐点')], v => {
    UNITS.forEach((u, i) => {
      const { bar, val } = rows[i];
      const frac = v === 0 ? u.peak / 2000 : u.ridge / 620;
      const bw = w * Math.max(0.03, frac);
      bar.setAttribute('width', bw);
      val.setAttribute('x', x0 + bw + 10);
      val.textContent = v === 0
        ? `${u.peak.toLocaleString('en')} TFLOP/s`
        : `${u.ridge} FLOP/B`;
    });
    caption(v === 0
      ? t('Tensor Cores deliver 15× to 30× the throughput of scalar FP32 cores—if your layout and alignment qualify.', '只要排布和对齐合乎规矩，Tensor Core 算力是标量核的 15 到 30 倍。')
      : t('Faster math pushes the ridge point higher: FP8 needs 591 FLOPs per byte to stay compute-bound.', '算力越快，拐点越靠右：FP8 每搬 1 字节得配 591 次运算才能喂饱。'));
  });
}

// ---------- 5.2 Precision & fused dequantization ----------

const FMTS = [
  { label: 'FP16', gb: 140, ms: 41.8, col: C.base, note: ['2 B/param · direct Tensor Core load', '每参数 2 字节 · 直接进 Tensor Core'] },
  { label: 'FP8', gb: 70, ms: 20.9, col: C.good, note: ['1 B/param · 2× less weight traffic', '每参数 1 字节 · 权重搬运直接减半'] },
  { label: ['INT4 (fused)', 'INT4（融合）'], gb: 36.1, ms: 10.8, col: C.ice, note: ['0.516 B/param (group-128 scales) · unpacked in registers', '每参数 0.516 字节（128 分组缩放）· 寄存器内就地反量化'] },
  { label: ['INT4 (unfused)', 'INT4（未融合）'], gb: 316.1, ms: 94.4, col: C.bad, note: ['36 GB read + 140 GB write FP16 + 140 GB read FP16 — >2× the time of FP16!', '读 36 GB + 写 140 GB FP16 + 读 140 GB FP16 —— 耗时是不量化的两倍多！'] },
];

export function precision(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, FMTS.map(f => Array.isArray(f.label) ? t(...f.label) : f.label), idx => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('70B DENSE MODEL · 1 DECODE TOKEN WEIGHT TRAFFIC ON H100', '70B 稠密模型 · H100 单步解码权重搬运下限'));

    const x0 = 156, w = 360, maxMs = 125;
    FMTS.forEach((f, i) => {
      const y = 76 + i * 50;
      const active = i === idx;
      const name = Array.isArray(f.label) ? t(...f.label) : f.label;
      text(layer, { class: 'fig-note', x: x0 - 12, y: y + 17, 'text-anchor': 'end', style: `fill:${active ? '#e4e9f1' : '#6f7c90'}` }, name);
      svg('rect', { x: x0, y, width: w, height: 24, fill: C.track }, layer);
      svg('rect', { x: x0, y, width: w * (f.ms / maxMs), height: 24, fill: f.col, opacity: active ? 0.95 : 0.28 }, layer);
      text(layer, { class: 'fig-note', x: x0 + w * (f.ms / maxMs) + 10, y: y + 17, style: `fill:${active ? f.col : '#6f7c90'}` },
        `${f.ms} ms (${f.gb} GB)`);
    });

    const cur = FMTS[idx];
    text(layer, { class: 'big-number', x: 40, y: 298, style: `fill:${cur.col}` }, `${cur.ms} ms / token`);
    note(layer, 322, t(...cur.note));

    caption(idx === 3
      ? t('Dequantizing to HBM before multiplying destroys the bandwidth win—always fuse dequant into the GEMM.', '先反量化写回 HBM 再乘，把带宽优势败个精光——反量化必须融进 GEMM 里。')
      : idx === 2
        ? t('Fused INT4 cuts weight traffic nearly 4×, dropping the 70B decode floor from 41.8 ms to 10.8 ms.', '融合 INT4 把权重流量砍掉近 4 倍，70B 单步解码下限从 41.8 ms 降到 10.8 ms。')
        : t('In memory-bound decode, smaller weights translate straight into a lower time floor.', '在带宽受限的解码阶段，权重每小一半，时间下限就直接砍一半。'));
  });
}

// ---------- 6.1 Inline: Speed-of-light decision check (illustrative) ----------

const CASES = [
  {
    short: ['Unfused Norm', '未融合 Norm'],
    title: ['Residual Add + RMSNorm + γ Scale (3 launches · illustrative)', '残差相加 + RMSNorm + γ 缩放（拆成 3 次发射 · 示意）'],
    sol: 20.0, real: 48.0, eff: 42, col: C.warn,
    verdict: ['WRITE / FUSE IT', '值得写（融合）'],
    detail: ['At 42% of theoretical speed (64 MiB floor = 20.0 µs vs 112 MiB unfused). A 20-line Triton fused kernel recovers most of the gap.', '仅达到理论速度的 42%（融合下限 64 MiB 约 20.0 µs，未融合搬 112 MiB）。20 行 Triton 融合核就能收回绝大部分差距。'],
  },
  {
    short: ['Naive Attn', '朴素注意力'],
    title: ['Standard Attention · N = 4,096, 32 heads, causal (illustrative)', '标准注意力 · N = 4,096、32 头、因果掩码（示意）'],
    sol: 139, real: 820, eff: 17, col: C.bad,
    verdict: ['SWAP BACKEND', '换现成核'],
    detail: ['17% of theoretical speed (causal floor ≈ 139 µs; non-causal ≈ 278 µs). Do not rewrite from scratch—switch to FlashAttention / FlashInfer.', '仅达理论速度的 17%（因果下限约 139 µs，非因果约 278 µs）。别从零手写，直接切到 FlashAttention / FlashInfer。'],
  },
  {
    short: ['Decode GEMV', '解码 GEMV'],
    title: ['FP16 Linear Layer · B = 1, 4096 × 4096 (illustrative)', 'B = 1 的 FP16 线性层 · 4096 × 4096（示意）'],
    sol: 10.0, real: 11.4, eff: 88, col: C.good,
    verdict: ['DO NOT HAND-WRITE', '别手写核'],
    detail: ['Already at 88% of HBM bandwidth. Hand-tuning CUDA buys <1 µs; quantize weights or batch requests instead.', '已达到 HBM 带宽的 88%。手调 CUDA 省不到 1 µs；要快得靠量化权重或增大组批。'],
  },
  {
    short: ['cuBLAS GEMM', 'cuBLAS 矩阵乘'],
    title: ['FP16 Prefill GEMM · B = 1024, 4096 × 4096 (illustrative)', 'FP16 预填充矩阵乘 · B = 1024、4096 × 4096（示意）'],
    sol: 34.7, real: 40.5, eff: 86, col: C.ice,
    verdict: ['KEEP LIBRARY', '留用官方库'],
    detail: ['86% of H100 FP16 Tensor Core peak. Beating cuBLAS here takes weeks of SASS tuning—look elsewhere in the step.', '已达 H100 FP16 峰值的 86%。这里想赢 cuBLAS 得啃几周汇编——不如去查整步里别的浪费。'],
  },
];

export function solCheck(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, CASES.map(c => t(...c.short)), idx => {
    layer.replaceChildren();
    const c = CASES[idx];
    text(layer, { class: 'fig-label', x: 40, y: 36 }, t(...c.title));

    const x0 = 156, w = 360, top = c.real * 1.12;
    const bar = (y, label, val, col) => {
      text(layer, { class: 'bar-label', x: x0 - 12, y: y + 18, 'text-anchor': 'end' }, label);
      svg('rect', { x: x0, y, width: w, height: 26, fill: C.track }, layer);
      svg('rect', { x: x0, y, width: Math.max(4, w * (val / top)), height: 26, fill: col }, layer);
      text(layer, { class: 'fig-note', x: x0 + w * (val / top) + 10, y: y + 18, style: `fill:${col}` }, `${val} µs`);
    };
    bar(78, t('SOL floor', '理论下限 (SOL)'), c.sol, C.good);
    bar(134, t('Example', '示意耗时'), c.real, c.col);

    svg('path', { d: 'M40 194H600', stroke: C.line }, layer);
    text(layer, { class: 'fig-note', x: 40, y: 224 }, t('THEORETICAL SPEED', '理论速度达成率'));
    text(layer, { class: 'big-number', x: 40, y: 266, style: `fill:${c.col}` }, `${c.eff}%`);

    text(layer, { class: 'fig-note', x: 220, y: 224 }, t('RECOMMENDED MOVE', '建议动作'));
    text(layer, { class: 'big-number', x: 220, y: 266, style: `fill:${c.col}` }, t(...c.verdict));

    note(layer, 304, t(...c.detail));
    caption(t(...c.detail));
  });
}
