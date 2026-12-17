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
  const narrow = matchMedia('(max-width: 820px)').matches;
  const max = (cjk.test(content) ? 76 : 70) - (narrow ? 14 : 0);
  const width = str => [...str].reduce((n, ch) => n + (cjk.test(ch) ? 2 : 1), 0);
  const tokens = content.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+|\s+/g) || [];
  const lines = [''];
  for (const tok of tokens) {
    const closing = /^[。，、；：！？）》」』”]$/.test(tok);
    if (lines.at(-1) && !closing && width(lines.at(-1) + tok) > max) lines.push(tok.trim() ? tok : '');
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

// ---------- 1.1 Open-source 4-layer KV stack vs DeepSeek Open Source Week ----------

const LAYERS = [
  { role: ['Orchestration & Routing', '编排与缓存感知路由'], tools: 'NVIDIA Dynamo · llm-d · sgl-router', col: C.good },
  { role: ['Cache Tiering', '缓存分层策略'], tools: 'LMCache (HBM / DRAM / Disk / Obj)', col: C.ice },
  { role: ['Distributed KV Pool', '分布式 KV 存储池'], tools: 'Mooncake Store (FAST 2025 Best Paper)', col: C.warn },
  { role: ['Point-to-Point Transfer', '点对点高速传输'], tools: 'NVIDIA NIXL · Mooncake Transfer Engine', col: C.good },
];

const DS_WEEK = [
  ['Day 1 · FlashMLA', 'Hopper MLA decode, ~3,000 GB/s', 'Hopper MLA 解码，近 3,000 GB/s'],
  ['Day 2 · DeepEP', 'MoE all-to-all, NVLink + RDMA', 'MoE 专家并行 All-to-All 通信'],
  ['Day 3 · DeepGEMM', 'Fine-grained FP8 GEMM kernels', 'FP8 细粒度缩放矩阵核'],
  ['Day 4 · DualPipe+EPLB', 'Overlap + expert balancing', '双向流水 + 专家负载均衡'],
  ['Day 5 · 3FS', 'RDMA + NVMe AI filesystem', 'RDMA + NVMe 分布式文件系统'],
  ['Day 6 · V3/R1 system', 'Large-EP + PD serving overview', '线上大 EP + PD 分离推理全貌'],
];

export function ossStack(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('4-layer KV stack', '四层 KV 集群栈'), t('DeepSeek Week (2025-02)', 'DeepSeek 开源周')], mode => {
    layer.replaceChildren();
    if (mode === 0) {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('SCHEMATIC · OPEN-SOURCE DISAGGREGATED KV STACK (2025–2026)', '示意图 · 开源分离式推理与 KV 四层栈（2025–2026）'));
      LAYERS.forEach((l, i) => {
        const y = 62 + i * 66;
        svg('rect', { x: 40, y, width: 560, height: 48, rx: 3, fill: C.panel, stroke: l.col, 'stroke-width': 1.4 }, layer);
        text(layer, { class: 'bar-label', x: 56, y: y + 20, style: `fill:${l.col}` }, t(...l.role));
        text(layer, { class: 'fig-note', x: 56, y: y + 38 }, l.tools);
        if (i < 3) arrow(layer, 320, y + 48, 320, y + 64, '#ffffff55');
      });
      caption(t('PD disaggregation and KV pooling converged into four composable open-source layers.', 'PD 分离与 KV 池化沉淀出四层可插拔的开源基础设施。'));
    } else {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('DATA · DEEPSEEK OPEN SOURCE WEEK (FEB 2025)', '公开记录 · DEEPSEEK 开源周（2025 年 2 月）'));
      DS_WEEK.forEach(([day, en, zh], i) => {
        const y = 62 + i * 44;
        svg('rect', { x: 40, y, width: 560, height: 34, rx: 2, fill: C.panel, stroke: i === 5 ? C.ice : C.line }, layer);
        text(layer, { class: 'fig-note', x: 54, y: y + 21, style: `fill:${i === 5 ? C.ice : C.good}` }, day);
        text(layer, { class: 'fig-note', x: 280, y: y + 21, style: 'fill:#dbe3ef' }, t(en, zh));
      });
      caption(t('Five days of open repositories plus a system overview narrowed the MoE serving gap—by May 2025 SGLang reproduced large EP on 96 H100s.', '五天开源组件加一份系统全貌，拉近了大规模 MoE 推理的基建差距——2025 年 5 月 SGLang 就在 96 张 H100 上完成复现。'));
    }
  });
}

// ---------- 1.2 Open-source 1.0 engines: data center vs edge ----------

const DC_ENGINES = [
  { name: 'vLLM V1', date: '2025-03 default', col: C.good, desc: ['Multi-process + torch.compile + piecewise CUDA Graphs', '多进程解耦 + 默认 torch.compile + 分段 CUDA Graph'] },
  { name: 'TRT-LLM 1.0', date: '2025-09 GA', col: C.ice, desc: ['PyTorch backend default + Blackwell NVFP4 + WideEP', 'PyTorch 后端默认 + Blackwell NVFP4 + WideEP'] },
  { name: 'SGLang 1.0', date: '2026-12 GA', col: C.warn, desc: ['RadixAttention + large-EP recipes + strict config', 'RadixAttention + 大 EP 方案 + 严格配置校验'] },
];

const EDGE_ENGINES = [
  { name: 'llama.cpp 1.0', date: '2026-11 GA', col: C.good, desc: ['SemVer C API + FP8 KV cache + NextN speculative API', 'C API 语义化版本 + FP8 KV + NextN 投机接口'] },
  { name: 'Apple MLX', date: '2025–2026', col: C.ice, desc: ['M5 per-core GPU Neural Accelerators + Thunderbolt RDMA', 'M5 每核 GPU 神经加速器 + 雷电 RDMA 多机互联'] },
  { name: 'KTransformers', date: '2025–2026', col: C.warn, desc: ['24 GB GPU + DDR5 + AMX → 671B R1 (Q4), ~9–14 tok/s', '单 24 GB 显卡 + DDR5 + AMX → 671B R1（Q4）约 9–14 tok/s'] },
];

export function ossEngines(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Data-center (1.0)', '数据中心（1.0 时代）'), t('Edge & hetero', '端侧与异构')], mode => {
    layer.replaceChildren();
    const list = mode === 0 ? DC_ENGINES : EDGE_ENGINES;
    text(layer, { class: 'fig-label', x: 40, y: 36 }, mode === 0
      ? t('DATA · DATA-CENTER ENGINES CONVERGE ON 1.0 & PYTHON DSLs', '公开记录 · 数据中心引擎收敛至 1.0 契约与编译栈')
      : t('DATA · EDGE & HETEROGENEOUS ENGINES BREAK THE VRAM WALL', '公开记录 · 端侧与异构引擎打破单卡显存墙'));

    list.forEach((e, i) => {
      const y = 66 + i * 82;
      svg('rect', { x: 40, y, width: 560, height: 66, rx: 3, fill: C.panel, stroke: e.col, 'stroke-width': 1.4 }, layer);
      text(layer, { class: 'bar-label', x: 56, y: y + 25, style: `fill:${e.col}` }, e.name);
      text(layer, { class: 'fig-note', x: 584, y: y + 25, 'text-anchor': 'end', style: 'fill:#8490a1' }, e.date);
      text(layer, { class: 'fig-note', x: 56, y: y + 48, style: 'fill:#dbe3ef' }, t(...e.desc));
    });

    note(layer, 322, mode === 0
      ? t('Underneath: FlashInfer, TileLang, and FlashAttention-4 (CuTe-DSL, 1,613 TFLOP/s on B200) replace C++ templates.', '算子底座同步演进：FlashInfer、TileLang 与 CuTe-DSL 编写的 FlashAttention-4 取代手写 C++ 模板。')
      : t('Edge inference no longer means tiny toy models—unified memory, RDMA, and CPU-GPU MoE bring quantized frontier-scale models to local hardware.', '端侧推理不再只跑玩具模型：统一内存、雷电 RDMA 与 CPU-GPU 异构，已能把量化后的旗舰级模型搬进本地。'));
    caption(mode === 0
      ? t('vLLM V1, TensorRT-LLM 1.0, and SGLang 1.0 moved open serving from fast prototypes to stable production contracts.', 'vLLM V1、TensorRT-LLM 1.0 与 SGLang 1.0 标志着开源推理步入生产级契约时代。')
      : t('llama.cpp 1.0, Apple MLX, and KTransformers push local and heterogeneous serving into frontier model territory.', 'llama.cpp 1.0、Apple MLX 与 KTransformers 把端侧与异构推理推进到旗舰模型领地。'));
  });
}

// ---------- 2.1 Google TPU specs ladder ----------

const TPUS = [
  { name: 'TPU v5e', bw: 819, peak: 0, col: C.base },
  { name: 'TPU v5p', bw: 2765, peak: 459, col: C.dim },
  { name: 'v6e Trillium', bw: 1638, peak: 918, col: C.ice },
  { name: 'TPU7x Ironwood', bw: 7380, peak: 4614, col: C.good },
];

export function tpuLadder(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('HBM bandwidth (GB/s)', 'HBM 带宽 (GB/s)'), t('FP8 peak (TFLOP/s)', 'FP8 算力 (TFLOP/s)')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 }, mode === 0
      ? t('OFFICIAL SPECS · GOOGLE CLOUD TPU HBM BANDWIDTH PER CHIP', '官方规格 · GOOGLE CLOUD TPU 单芯片 HBM 带宽')
      : t('OFFICIAL SPECS · PEAK FP8 PER CHIP (TPU7X DOC COMPARISON)', '官方规格 · 单芯片 FP8 峰值（TPU7X 文档对比表）'));

    const x0 = 198, w = 310;
    const maxV = mode === 0 ? 7800 : 4900;
    TPUS.forEach((d, i) => {
      const y = 76 + i * 56;
      const val = mode === 0 ? d.bw : d.peak;
      text(layer, { class: 'fig-note', x: x0 - 12, y: y + 18, 'text-anchor': 'end', style: `fill:${i === 3 ? '#e4e9f1' : '#a9b5c6'}` }, d.name);
      svg('rect', { x: x0, y, width: w, height: 24, fill: C.track }, layer);
      if (val) svg('rect', { x: x0, y, width: w * (val / maxV), height: 24, fill: d.col, opacity: 0.92 }, layer);
      const label = mode === 0 ? `${val.toLocaleString('en')} GB/s` : val ? `${val.toLocaleString('en')} T` : t('not listed', '未列出');
      text(layer, { class: 'fig-note', x: x0 + Math.max(6, w * (val / maxV)) + 8, y: y + 17, style: `fill:${d.col}` }, label);
    });

    note(layer, 314, mode === 0
      ? t('Ironwood (TPU7x) jumps to 7.38 TB/s HBM3e and 192 GiB—2.67× v5p bandwidth—directly targeting decode memory walls.', 'Ironwood（TPU7x）把 HBM3e 带宽拉到 7.38 TB/s（v5p 的 2.67 倍）、容量 192 GiB，直击自回归解码带宽墙。')
      : t('v5p FP8 is emulated (same as its BF16 peak); Ironwood runs FP8 natively at 2× its BF16 peak and scales to 9,216 chips (42.5 Exaflops).', 'v5p 的 FP8 是模拟的（与 BF16 峰值相同）；Ironwood 原生 FP8，是自身 BF16 峰值的 2 倍，最大 Pod 达 9,216 芯片（42.5 Exaflops）。'));
    caption(mode === 0
      ? t('TPU7x Ironwood was designed explicitly for the age of inference: 7.38 TB/s HBM3e per chip.', 'TPU7x Ironwood 是 Google 首个明确面向推理时代设计的芯片：单芯 7.38 TB/s HBM3e。')
      : t('Native FP8 doubles Ironwood’s peak over BF16, while vLLM-TPU and TorchTPU open the software stack.', '原生 FP8 让 Ironwood 算力相对 BF16 翻倍，软件侧则通过 vLLM-TPU 与 TorchTPU 向社区开放。'));
  });
}

// ---------- 2.2 Autoregressive vs Block Diffusion ----------

export function diffusionShift(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Autoregressive (1 tok)', '自回归（每次 1 词）'), t('Block Diffusion', '块并行扩散')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 }, mode === 0
      ? t('SCHEMATIC · AUTOREGRESSIVE DECODE (MEMORY-BANDWIDTH BOUND)', '示意图 · 传统自回归解码（显存带宽受限）')
      : t('DATA: DIFFUSIONGEMMA (2026-06) · BLOCK-PARALLEL DENOISING', '公开数据：DIFFUSIONGEMMA（2026-06）· 块并行去噪'));

    if (mode === 0) {
      // 1 weight load -> 1 token
      for (let step = 0; step < 5; step++) {
        const x = 52 + step * 112;
        svg('rect', { x, y: 84, width: 88, height: 34, rx: 2, fill: `${C.warn}22`, stroke: C.warn }, layer);
        text(layer, { class: 'fig-note', x: x + 44, y: 105, 'text-anchor': 'middle', style: `fill:${C.warn}` }, t('read W', '读一遍权重'));
        arrow(layer, x + 44, 120, x + 44, 152, C.warn);
        svg('rect', { x: x + 20, y: 156, width: 48, height: 28, rx: 2, fill: '#0f1d33', stroke: C.good }, layer);
        text(layer, { class: 'fig-note', x: x + 44, y: 174, 'text-anchor': 'middle', style: `fill:${C.good}` }, `t${step + 1}`);
      }
      text(layer, { class: 'big-number', x: 40, y: 268, style: `fill:${C.warn}` }, t('1 token per weight read', '读一整遍权重只出 1 个词'));
      note(layer, 296, t('At batch 1, each forward pass streams all active weights from HBM just to emit a single token—leaving Tensor Cores mostly idle.', '单请求下，每次前向要把活跃权重完整搬一遍却只吐 1 个词，矩阵算力几乎全程空转。'));
      caption(t('Autoregressive decoding hits the HBM bandwidth wall because arithmetic intensity stays near 1 FLOP/Byte.', '逐词自回归受困于约 1 FLOP/字节的算术强度，被显存带宽死死锁住。'));
    } else {
      // 1 weight load -> 256-token canvas refined in parallel, committing 15-20 tokens/step
      svg('rect', { x: 40, y: 78, width: 156, height: 96, rx: 3, fill: `${C.good}1a`, stroke: C.good }, layer);
      text(layer, { class: 'bar-label', x: 118, y: 116, 'text-anchor': 'middle', style: `fill:${C.good}` }, t('1 pass', '1 次前向'));
      text(layer, { class: 'fig-note', x: 118, y: 140, 'text-anchor': 'middle' }, '26B / 3.8B MoE');
      arrow(layer, 200, 126, 246, 126, C.ice);

      svg('rect', { x: 250, y: 78, width: 350, height: 96, rx: 3, fill: C.panel, stroke: C.ice }, layer);
      text(layer, { class: 'fig-note', x: 264, y: 100, style: `fill:${C.ice}` }, t('256-token canvas', '256-token 块画布'));
      for (let i = 0; i < 16; i++) {
        const bx = 264 + i * 20;
        const settled = i < 10;
        svg('rect', {
          x: bx, y: 116, width: 15, height: 38, rx: 1,
          fill: settled ? `${C.good}88` : `${C.ice}22`,
          stroke: settled ? C.good : C.ice,
          'stroke-dasharray': settled ? '' : '2 2',
        }, layer);
      }

      text(layer, { class: 'big-number', x: 40, y: 262, style: `fill:${C.ice}` }, t('1,000+ tok/s on one H100', '单 H100 超 1,000 tok/s'));
      note(layer, 290, t('DiffusionGemma commits ~15–20 tokens per forward pass (Google: up to 4× faster), turning decode compute-bound. Gemini Diffusion: 1,479 tok/s.', 'DiffusionGemma 每次前向提交约 15–20 个词（官方称最高快 4 倍），把 Decode 拉回算力受限；Gemini Diffusion 官方数据 1,479 tok/s。'));
      caption(t('Block diffusion amortizes every weight read across dozens of parallel token positions.', '块扩散把一次权重读取摊到几十个并行位置上，直接突破逐词带宽墙。'));
    }
  });
}

// ---------- 3.1 Anthropic Opus 4.6 pricing as compute economics ----------

const OPUS_IN = [
  { label: ['Cache Read', '缓存读取'], mult: 0.1, price: '$0.50', col: C.ice },
  { label: ['Batch (24h)', '异步批处理'], mult: 0.5, price: '$2.50', col: C.good },
  { label: ['Standard (1M)', '标准（全 1M）'], mult: 1.0, price: '$5.00', col: C.base },
  { label: ['Cache Write 5m', '缓存写入 5m'], mult: 1.25, price: '$6.25', col: C.warn },
  { label: ['Cache Write 1h', '缓存写入 1h'], mult: 2.0, price: '$10.00', col: C.warn },
  { label: ['Fast Mode (2.5×)', 'Fast Mode（2.5×速）'], mult: 6.0, price: '$30.00', col: C.bad },
];

const OPUS_OUT = [
  { label: ['Batch Output', '异步批处理输出'], val: 12.5, mult: '0.5×', col: C.good },
  { label: ['Standard Output', '标准同步输出'], val: 25.0, mult: '1.0×', col: C.base },
  { label: ['Fast Mode Output', 'Fast Mode 输出'], val: 150.0, mult: '6.0×', col: C.bad },
];

export function anthropicPricing(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Input multiplier', '输入费率倍率'), t('Output $/MTok', '输出单价 ($/MTok)')], mode => {
    layer.replaceChildren();
    if (mode === 0) {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('PRICING · CLAUDE OPUS 4.6 INPUT (FAST MODE AT 2026-02 LAUNCH)', '定价 · CLAUDE OPUS 4.6 输入（FAST MODE 为 2026-02 上线价）'));
      const x0 = 180, w = 330;
      OPUS_IN.forEach((r, i) => {
        const y = 62 + i * 42;
        text(layer, { class: 'fig-note', x: x0 - 12, y: y + 17, 'text-anchor': 'end', style: 'fill:#dbe3ef' }, t(...r.label));
        svg('rect', { x: x0, y, width: w, height: 22, fill: C.track }, layer);
        svg('rect', { x: x0, y, width: Math.max(5, w * (r.mult / 6.2)), height: 22, fill: r.col, opacity: 0.9 }, layer);
        text(layer, { class: 'fig-note', x: x0 + Math.max(5, w * (r.mult / 6.2)) + 8, y: y + 16, style: `fill:${r.col}` }, `${r.mult}× (${r.price})`);
      });
      note(layer, 326, t('A 60× spread from 0.1× cached reads to 6× Fast Mode. Our reading: one end skips prefill, the other buys low-batch decode.', '从 0.1× 缓存读到 6× Fast Mode 相差 60 倍。我们的解读：一头是跳过 Prefill，一头是买下低并发解码。'));
      caption(t('Anthropic’s pricing ladder directly exposes the physics of KV caching, off-peak batching, and low-batch decode.', 'Anthropic 的价目表把缓存复用、削峰填谷与低并发解码的物理成本照得一清二楚。'));
    } else {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('PRICING · CLAUDE OPUS 4.6 OUTPUT $/MTOK (FAST MODE AT LAUNCH)', '定价 · CLAUDE OPUS 4.6 输出 $/MTOK（FAST MODE 为上线价）'));
      const x0 = 180, w = 330;
      OPUS_OUT.forEach((r, i) => {
        const y = 84 + i * 64;
        text(layer, { class: 'bar-label', x: x0 - 12, y: y + 18, 'text-anchor': 'end' }, t(...r.label));
        svg('rect', { x: x0, y, width: w, height: 26, fill: C.track }, layer);
        svg('rect', { x: x0, y, width: Math.max(6, w * (r.val / 160)), height: 26, fill: r.col, opacity: 0.9 }, layer);
        text(layer, { class: 'fig-note', x: x0 + w * (r.val / 160) + 8, y: y + 18, style: `fill:${r.col}` }, `$${r.val} (${r.mult})`);
      });
      note(layer, 294, t('Same Opus 4.6 model, up to 2.5× output speed, 6× price at launch ($150/MTok). Current docs no longer offer it for Opus 4.6.', '同一个 Opus 4.6 模型，输出最高快 2.5 倍，上线价 6 倍（$150/MTok）；现行文档已不再对 Opus 4.6 提供。'));
      caption(t('Fast Mode charged 6× for up to 2.5× speed on the same model; our reading is that fast single streams cost cluster throughput.', 'Fast Mode 同一模型最高 2.5 倍速、收 6 倍价；我们的解读是：单流提速要拿集群总吞吐来换。'));
    }
  });
}

// ---------- 3.2 Anthropic 2025-09 sticky routing vs 2026-11 Rust rewrite ----------

export function stickyBug(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('2025-09 misrouting', '2025-09 误路由事故'), t('2026-11 Rust rewrite', '2026-11 迁 Rust 实测')], mode => {
    layer.replaceChildren();
    if (mode === 0) {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('SCHEMATIC FROM THE 2025-09 POSTMORTEM · STICKY ROUTING', '据 2025-09 官方复盘绘制 · 粘性路由放大误路由'));

      // User -> Router -> Healthy Pool / Faulty Pool
      svg('rect', { x: 40, y: 112, width: 120, height: 54, rx: 3, fill: C.panel, stroke: C.good }, layer);
      text(layer, { class: 'bar-label', x: 100, y: 136, 'text-anchor': 'middle', style: `fill:${C.good}` }, t('Session', '同一会话'));
      text(layer, { class: 'fig-note', x: 100, y: 154, 'text-anchor': 'middle' }, t('turns 1…N', '多轮追问'));

      arrow(layer, 164, 139, 224, 139, C.ice);
      svg('rect', { x: 228, y: 104, width: 146, height: 70, rx: 3, fill: '#0f1d33', stroke: C.ice }, layer);
      text(layer, { class: 'bar-label', x: 301, y: 132, 'text-anchor': 'middle', style: `fill:${C.ice}` }, 'Sticky Router');
      text(layer, { class: 'fig-note', x: 301, y: 154, 'text-anchor': 'middle' }, t('same host again', '追问回同一台'));

      // Healthy pool
      arrow(layer, 378, 124, 426, 96, C.dim);
      svg('rect', { x: 430, y: 68, width: 196, height: 50, rx: 3, fill: C.panel, stroke: C.dim }, layer);
      text(layer, { class: 'fig-note', x: 528, y: 90, 'text-anchor': 'middle', style: `fill:${C.good}` }, t('Healthy servers', '正常服务池'));
      text(layer, { class: 'fig-note', x: 528, y: 108, 'text-anchor': 'middle' }, t('normal output', '输出正常'));

      // Faulty pool
      arrow(layer, 378, 152, 426, 184, C.bad);
      svg('rect', { x: 430, y: 158, width: 196, height: 64, rx: 3, fill: `${C.bad}14`, stroke: C.bad }, layer);
      text(layer, { class: 'fig-note', x: 528, y: 180, 'text-anchor': 'middle', style: `fill:${C.bad}` }, t('Wrong servers', '错配服务器'));
      text(layer, { class: 'fig-note', x: 528, y: 198, 'text-anchor': 'middle' }, t('peak 16% Sonnet 4', '峰值 16% 请求'));
      text(layer, { class: 'fig-note', x: 528, y: 214, 'text-anchor': 'middle', style: `fill:${C.warn}` }, t('~30% CC users', '约 30% CC 用户'));

      note(layer, 266, t('Short-context requests were misrouted to 1M-context servers; because routing is sticky, follow-ups tended to land on the same wrong server. CC = Claude Code. Two other bugs (a TPU config error, an XLA top-k miscompile) overlapped.', '短上下文请求被错误路由到 1M 上下文服务器；路由是粘性的，后续追问往往落回同一台错配服务器。CC 即 Claude Code。同期还叠加了 TPU 配置错误与 XLA top-k 误编译两个 bug。'));
      caption(t('Sticky routing kept affected sessions on the wrong servers, so a routing bug became a persistent quality drop.', '粘性路由让中招的会话一直留在错配服务器上，一个路由 bug 就变成了持续的质量下降。'));
    } else {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('OFFICIAL DATA · API SERVING PYTHON → RUST REWRITE (2026-11)', '官方实测 · API 服务层 PYTHON → RUST 重写（2026-11）'));
      const metrics = [
        { label: ['Per-request CPU', '单请求 CPU 占用'], delta: 70, txt: '−70%', col: C.good },
        { label: ['Per-request Memory', '单请求内存占用'], delta: 80, txt: '−80%+', col: C.ice },
        { label: ['Median TTFT (CC)', '中位 TTFT（CC）'], delta: 20, txt: '−20%', col: C.warn },
      ];
      const x0 = 192, w = 316;
      metrics.forEach((m, i) => {
        const y = 84 + i * 64;
        text(layer, { class: 'bar-label', x: x0 - 12, y: y + 18, 'text-anchor': 'end' }, t(...m.label));
        svg('rect', { x: x0, y, width: w, height: 26, fill: C.track }, layer);
        svg('rect', { x: x0, y, width: w * (m.delta / 100), height: 26, fill: m.col, opacity: 0.9 }, layer);
        text(layer, { class: 'fig-note', x: x0 + w * (m.delta / 100) + 8, y: y + 18, style: `fill:${m.col}` }, m.txt);
      });
      note(layer, 294, t('After 1,800× traffic growth, a Python/Rust hybrid (3 crossings per token) saved only 8–10% CPU. TTFT is for Claude Code (CC) requests.', '流量增长 1,800 倍后，Python/Rust 混跑（每 token 来回 3 次）仅省 8–10% CPU；TTFT 为 Claude Code（CC）请求的中位数。'));
      caption(t('At frontier scale, the serving code around the accelerators becomes a measurable share of CPU, memory and TTFT.', '在超大规模流量下，加速器外围的服务代码本身就会吃掉可观的 CPU、内存与 TTFT。'));
    }
  });
}

// ---------- 4.1 OpenAI gigawatt hardware matrix ----------

const OAI_HW = [
  { name: 'NVIDIA', full: 'NVIDIA (Vera Rubin first)', gw: 10.0, role: ['General-purpose GPU backbone, from 2026H2', '通用 GPU 主力，2026H2 起上线'], col: C.good },
  { name: 'Broadcom', full: 'Broadcom (OpenAI-designed)', gw: 10.0, role: ['Own accelerators, Ethernet scale-out (to 2029)', '自研加速器，以太网扩展（至 2029）'], col: C.ice },
  { name: 'AMD', full: 'AMD Instinct', gw: 6.0, role: ['Second GPU vendor; first 1 GW is MI450 (2026H2)', '第二家 GPU 供应商，首批 1 GW 为 MI450'], col: C.warn },
  { name: 'Cerebras', full: 'Cerebras (wafer-scale SRAM)', gw: 0.75, role: ['Ultrafast preview, up to ~750 tok/s', 'Ultrafast 预览，输出最高约 750 tok/s'], col: C.bad },
];

export function openaiHardware(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Committed GW', '公开算力规模 (GW)'), t('Workload role', '对应推理角色')], mode => {
    layer.replaceChildren();
    if (mode === 0) {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('OFFICIAL ANNOUNCEMENTS (2025–2026) · OPENAI SILICON COMMITMENTS', '官方公告（2025–2026）· OPENAI 多芯片算力承诺'));
      const x0 = 150, w = 350;
      OAI_HW.forEach((h, i) => {
        const y = 76 + i * 56;
        text(layer, { class: 'fig-note', x: x0 - 12, y: y + 17, 'text-anchor': 'end', style: 'fill:#dbe3ef' }, h.name);
        svg('rect', { x: x0, y, width: w, height: 24, fill: C.track }, layer);
        svg('rect', { x: x0, y, width: Math.max(8, w * (h.gw / 11)), height: 24, fill: h.col, opacity: 0.9 }, layer);
        text(layer, { class: 'fig-note', x: x0 + Math.max(8, w * (h.gw / 11)) + 8, y: y + 17, style: `fill:${h.col}` },
          h.gw < 1 ? '750 MW' : `${h.gw} GW`);
      });
      note(layer, 314, t('Announced commitments, not deployed capacity. Alongside: Stargate ($500B) and an incremental $250B Azure commitment; how traffic splits across chips is undisclosed.', '这是公告里的承诺规模，不是已投产容量。另有 Stargate（5,000 亿美元）与新增 2,500 亿美元 Azure 采购承诺；各芯片实际分担多少流量未公开。'));
      caption(t('Power and silicon diversity replaced single-vendor GPU supply as OpenAI’s top infrastructure constraint.', '电力与芯片多元化取代单供应商供货，成了 OpenAI 推理基建的头号变量。'));
    } else {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('OUR READING · DIFFERENT CHIPS FOR DIFFERENT LATENCY TIERS', '我们的解读 · 不同延迟档位走不同硬件'));
      OAI_HW.forEach((h, i) => {
        const y = 66 + i * 64;
        svg('rect', { x: 40, y, width: 560, height: 50, rx: 3, fill: C.panel, stroke: h.col, 'stroke-width': 1.3 }, layer);
        text(layer, { class: 'bar-label', x: 56, y: y + 21, style: `fill:${h.col}` }, h.full);
        text(layer, { class: 'fig-note', x: 56, y: y + 40, style: 'fill:#dbe3ef' }, t(...h.role));
      });
      caption(t('Only the Cerebras role is tied to a product (Ultrafast); OpenAI has not said which models run on which chips.', '只有 Cerebras 明确对应到产品（Ultrafast）；哪个模型跑在哪种芯片上，OpenAI 没有公开。'));
    }
  });
}

// ---------- 4.2 OpenAI 6-tier SLA & GPT-Live ----------

const SLAS = [
  ['Ultrafast', ['Preview, up to ~750 tok/s', '预览，最高约 750 tok/s'], '6×', C.bad],
  ['Fast Mode', ['Ex-Priority, up to ~2.5×', '原 Priority，最高 ~2.5× 速'], '2×', C.warn],
  ['Standard', ['Default interactive', '默认在线交互'], '1×', C.base],
  ['Flex', ['Slower, may be unavailable', '更慢，偶尔无资源'], '0.5×', C.good],
  ['Background', ['Async mode, no HTTP timeout', '异步执行，不怕超时'], ['mode', '模式'], C.ice],
  ['Batch', ['Within 24 hours, offline', '24 小时内离线完成'], '0.5×', C.good],
];

export function openaiSla(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Latency tiers', '延迟档位'), t('GPT-Live (2026-08)', 'GPT-Live 语音架构')], mode => {
    layer.replaceChildren();
    if (mode === 0) {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('OFFICIAL DOCS, OUR GROUPING · OPENAI LATENCY & PRICE TIERS', '官方文档，我们归类 · OPENAI 延迟与价格档位'));
      SLAS.forEach(([name, desc, price, col], i) => {
        const y = 58 + i * 44;
        svg('rect', { x: 40, y, width: 560, height: 34, rx: 2, fill: C.panel, stroke: C.line }, layer);
        svg('rect', { x: 40, y, width: 5, height: 34, fill: col }, layer);
        text(layer, { class: 'fig-note', x: 56, y: y + 21, style: `fill:${col}` }, name);
        text(layer, { class: 'fig-note', x: 196, y: y + 21, style: 'fill:#dbe3ef' }, t(...desc));
        text(layer, { class: 'fig-note', x: 586, y: y + 21, 'text-anchor': 'end', style: `fill:${col}` }, Array.isArray(price) ? t(...price) : price);
      });
      note(layer, 344, t('Price multipliers vs Standard. Fast Mode figures are for GPT-5.6 Sol and vary by model.', '价格倍数相对 Standard。Fast Mode 的数字以 GPT-5.6 Sol 为准，不同模型倍率不同。'));
      caption(t('OpenAI prices latency explicitly—from 0.5× offline batches to a 6× Ultrafast preview at ~750 tok/s.', 'OpenAI 把延迟明码标价：从 0.5× 离线批处理，一路拉到 6× 价、约 750 tok/s 的 Ultrafast 预览。'));
    } else {
      text(layer, { class: 'fig-label', x: 40, y: 36 },
        t('SCHEMATIC FROM OPENAI’S 2026-08 POST · GPT-LIVE', '据 OpenAI 2026-08 工程博客绘制 · GPT-LIVE'));
      // Client <-> WARP (1 RTT) <-> Full-duplex voice <-> async delegate <-> Frontier model
      const box = (x, y, w, h, title, sub, col) => {
        svg('rect', { x, y, width: w, height: h, rx: 3, fill: C.panel, stroke: col, 'stroke-width': 1.4 }, layer);
        text(layer, { class: 'bar-label', x: x + w / 2, y: y + 24, 'text-anchor': 'middle', style: `fill:${col}` }, title);
        text(layer, { class: 'fig-note', x: x + w / 2, y: y + 44, 'text-anchor': 'middle' }, sub);
      };
      box(40, 80, 184, 62, t('WARP transport', 'WARP 传输层'), t('6 round trips → 1', '建连 6 次往返→1'), C.ice);
      arrow(layer, 228, 111, 262, 111, C.ice);
      box(266, 80, 204, 62, 'GPT-Live', t('full-duplex voice', '全双工语音模型'), C.good);
      arrow(layer, 368, 146, 368, 188, C.warn);
      box(218, 192, 300, 60, t('Background model', '后台前沿模型'), t('async reasoning & tools', '异步推理与工具调用'), C.warn);

      note(layer, 286, t('The turn detector moves out of the audio path; heavy reasoning and tool calls go to a background model (GPT-5.5 in OpenAI’s example) and flow back into the conversation.', '轮次检测移出音频路径；重推理与工具调用异步交给后台模型（官方示例是 GPT-5.5），算完再接回对话。'));
      caption(t('GPT-Live shows how real-time inference splits fast edge interaction from slow background reasoning.', 'GPT-Live 展示了实时多模态推理的新范式：边缘保流畅，重思考异步卸载。'));
    }
  });
}

// ---------- 5.1 Inline: Transparency matrix across 4 camps ----------

const DIMS = [
  ['Silicon & cluster specs', '芯片与集群规格'],
  ['Compilers & kernels', '编译器与底层核'],
  ['Serving engine code', '主力推理引擎'],
  ['PD split & KV topology', 'PD 分离与 KV 拓扑'],
  ['Quantization & draft', '生产量化与投机'],
  ['Routing & SLA economics', '线上路由与 SLA'],
];

// 2 = open/primary full, 1 = partial / open sibling only, 0 = closed black box
const CAMPS = [
  { name: ['Open Source', '开源生态'], col: C.good, scores: [2, 2, 2, 2, 2, 2], note: ['Fully inspectable across vLLM, SGLang, TRT-LLM, Mooncake, DeepSeek stack, and llama.cpp.', '从引擎、传输层、算子库到端侧全面透明可查，只需注意各家基准口径差异。'] },
  { name: ['Google / Gemini', 'Google / Gemini'], col: C.ice, scores: [2, 2, 1, 1, 1, 1], note: ['TPU specs, TorchTPU, vLLM-TPU, and DiffusionGemma are public; closed Gemini internals and its serving scheduler stay private.', 'TPU 规格、vLLM-TPU/TorchTPU、DiffusionGemma 高度公开；闭源 Gemini 精确结构与内部调度栈仍是黑盒。'] },
  { name: ['Anthropic', 'Anthropic'], col: C.warn, scores: [1, 1, 0, 0, 0, 2], note: ['Multi-cloud deals, the 2025-09 postmortem, the Rust rewrite & FlashProve are public; core serving engine, PD/KV, Fast Mode & quantization stay closed.', '多云规模、2025-09 复盘、Rust 重写与 FlashProve 公开；核心引擎、PD/KV、Fast Mode 机制与生产量化严格保密。'] },
  { name: ['OpenAI', 'OpenAI'], col: C.bad, scores: [1, 2, 0, 0, 1, 2], note: ['GW chip deals, Triton 3.x, gpt-oss MXFP4 kernels, latency tiers & GPT-Live WARP are public; flagship serving runtime, PD split & KV topology stay closed.', '吉瓦算力、Triton、gpt-oss 内核、延迟档位与 GPT-Live 公开；闭源旗舰引擎、PD 分离与 KV 拓扑完全黑盒。'] },
];

export function transparencyMatrix(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  const badge = level => level === 2
    ? [t('OPEN / PUBLIC', '公开透明'), C.good]
    : level === 1
      ? [t('PARTIAL', '部分披露'), C.warn]
      : [t('BLACK BOX', '未公开黑盒'), C.bad];

  return views(scene, CAMPS.map(c => t(...c.name)), idx => {
    layer.replaceChildren();
    const camp = CAMPS[idx];
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      `${t(...camp.name)} · ${t('WHAT IS PUBLIC VS. UNDISCLOSED (DEC 2026)', '公开与黑盒边界（截至 2026-12）')}`);

    const x0 = 220, w = 380;
    DIMS.forEach((d, i) => {
      const y = 58 + i * 38;
      const [label, col] = badge(camp.scores[i]);
      text(layer, { class: 'fig-note', x: x0 - 14, y: y + 18, 'text-anchor': 'end', style: 'fill:#dbe3ef' }, t(...d));
      svg('rect', { x: x0, y, width: w, height: 26, rx: 2, fill: `${col}18`, stroke: col }, layer);
      text(layer, { class: 'fig-note', x: x0 + w / 2, y: y + 17, 'text-anchor': 'middle', style: `fill:${col}` }, label);
    });

    note(layer, 304, t(...camp.note));
    caption(t(...camp.note));
  });
}
