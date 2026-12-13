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
  const max = (cjk.test(content) ? 74 : 68) - (narrow ? 14 : 0);
  const width = str => [...str].reduce((n, ch) => n + (cjk.test(ch) ? 2 : 1), 0);
  const tokens = content.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+|\s+/g) || [];
  const lines = [''];
  for (const tok of tokens) {
    const closing = /^[。，、；：！？）》」』”]$/.test(tok); // never start a line with closing punctuation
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

// ---------- 1.1 Three ways to shrink a model ----------

export function threeWays(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  const drawGrid = (x0, y0, cols, rows, cellW, cellH, gap, fn) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        fn(x0 + c * (cellW + gap), y0 + r * (cellH + gap), c, r);
      }
    }
  };

  return views(scene, [t('Quantization', '量化'), t('Pruning', '剪枝'), t('Distillation', '蒸馏')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('SCHEMATIC · HOW EACH METHOD SHRINKS A MODEL', '示意图 · 三种缩小模型的方式'));

    // Left: original 70B teacher block (6x4 grid)
    text(layer, { class: 'fig-note', x: 40, y: 70 }, t('Original model (e.g. 70B FP16)', '原模型（如 70B FP16）'));
    svg('rect', { x: 40, y: 80, width: 196, height: 132, rx: 3, fill: C.panel, stroke: C.line }, layer);
    drawGrid(52, 92, 6, 4, 24, 22, 6, (x, y) => {
      svg('rect', { x, y, width: 24, height: 22, rx: 2, fill: `${C.good}38`, stroke: C.good }, layer);
    });

    arrow(layer, 250, 146, 316, 146, C.ice);

    if (mode === 0) {
      text(layer, { class: 'fig-note', x: 332, y: 70 }, t('Same graph · fewer bits per weight', '骨架不变 · 每个权重存更少位数'));
      svg('rect', { x: 332, y: 80, width: 196, height: 132, rx: 3, fill: C.panel, stroke: C.ice }, layer);
      drawGrid(344, 92, 6, 4, 24, 22, 6, (x, y) => {
        svg('rect', { x: x + 6, y: y + 5, width: 12, height: 12, rx: 1, fill: `${C.ice}66`, stroke: C.ice }, layer);
      });
      text(layer, { class: 'big-number', x: 40, y: 274, style: `fill:${C.ice}` }, t('Same 70B graph · 2–4× smaller', '同骨架 70B · 体积缩 2–4 倍'));
      note(layer, 300, t('Every layer and parameter stays; only precision shrinks (e.g. FP16 → INT4).', '层数和参数量不变，只是把每个数从 FP16 压到 FP8 或 INT4。'));
      caption(t('Quantization keeps the exact architecture and shrinks the bit-width of each weight.', '量化保留完整骨架，只把每个权重的存储位数变窄。'));
    } else if (mode === 1) {
      text(layer, { class: 'fig-note', x: 332, y: 70 }, t('Same graph · parts pruned', '原骨架上删掉不重要的连接或层'));
      svg('rect', { x: 332, y: 80, width: 196, height: 132, rx: 3, fill: C.panel, stroke: C.warn }, layer);
      const drop = new Set(['1,0', '4,0', '0,1', '2,1', '5,1', '1,2', '3,2', '4,2', '0,3', '2,3', '5,3']);
      drawGrid(344, 92, 6, 4, 24, 22, 6, (x, y, c, r) => {
        const gone = drop.has(`${c},${r}`);
        svg('rect', {
          x, y, width: 24, height: 22, rx: 2,
          fill: gone ? 'none' : `${C.warn}33`,
          stroke: gone ? '#ffffff22' : C.warn,
          'stroke-dasharray': gone ? '2 2' : '',
        }, layer);
      });
      text(layer, { class: 'big-number', x: 40, y: 274, style: `fill:${C.warn}` }, t('Sparse / trimmed graph', '原图裁剪 · 留主干删枝叶'));
      note(layer, 300, t('Removes low-importance weights, heads, or layers from the existing checkpoint.', '在已有模型里删掉贡献小的权重、注意力头或层，仍受原结构牵制。'));
      caption(t('Pruning cuts parts out of the original network rather than designing a smaller one.', '剪枝是在原模型上做减法，受限于原来的网络骨架。'));
    } else {
      text(layer, { class: 'fig-note', x: 332, y: 70 }, t('New smaller student (e.g. 7B)', '全新小骨架学生（如 7B）'));
      svg('rect', { x: 332, y: 108, width: 112, height: 76, rx: 3, fill: '#0f1d33', stroke: C.good, 'stroke-width': 1.5 }, layer);
      drawGrid(344, 120, 3, 2, 24, 22, 8, (x, y) => {
        svg('rect', { x, y, width: 24, height: 22, rx: 2, fill: `${C.good}66`, stroke: C.good }, layer);
      });
      text(layer, { class: 'fig-note', x: 458, y: 142, style: `fill:${C.ice}` }, t('+ can still', '+ 训完还能'));
      text(layer, { class: 'fig-note', x: 458, y: 160, style: `fill:${C.ice}` }, t('quantize!', '再做量化'));
      text(layer, { class: 'big-number', x: 40, y: 274, style: `fill:${C.good}` }, t('New 7B graph · 10× smaller', '换小骨架 7B · 直接缩 10 倍'));
      note(layer, 300, t('Trains a brand-new smaller architecture from teacher supervision—and stacks with quantization afterward.', '用老师的输出重新训一个小架构，训完后还能再叠加 FP8 / INT4 量化。'));
      caption(t('Distillation changes the architecture itself, allowing 10×+ size reductions that multiply with quantization.', '蒸馏直接换小架构，可跨数量级缩小，并且还能再叠加量化。'));
    }
  });
}

// ---------- 1.2 Supervision signal: SFT vs White-box vs Black-box ----------

export function supervision(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  const box = (x, y, w, h, title, sub, col) => {
    svg('rect', { x, y, width: w, height: h, rx: 3, fill: C.panel, stroke: col, 'stroke-width': 1.4 }, layer);
    text(layer, { class: 'bar-label', x: x + w / 2, y: y + (sub ? 22 : h / 2 + 4), 'text-anchor': 'middle', style: `fill:${col}` }, title);
    if (sub) text(layer, { class: 'fig-note', x: x + w / 2, y: y + 40, 'text-anchor': 'middle' }, sub);
  };

  return views(scene, [t('Ground truth (SFT)', '标准答案 SFT'), t('White-box (Logits)', '白盒（Logits）'), t('Black-box (Traces)', '黑盒（轨迹）')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('WHAT SUPERVISION SIGNAL REACHES THE STUDENT?', '学生每一步到底拿到了什么监督信号？'));

    if (mode === 0) {
      box(40, 86, 150, 56, t('Dataset', '数据集'), t('gold token', '标准答案词元'), C.base);
      arrow(layer, 194, 114, 248, 114, C.base);
      box(252, 86, 154, 56, t('1-hot target', '1-hot 标签'), '[1, 0, 0, …, 0]', C.warn);
      arrow(layer, 410, 114, 464, 114, C.warn);
      box(468, 86, 132, 56, t('Student', '学生模型'), t('cross-entropy', '交叉熵训练'), C.good);

      text(layer, { class: 'big-number', x: 40, y: 256, style: `fill:${C.base}` }, t('1 correct token per step', '每步只标出 1 个正确词'));
      note(layer, 286, t('No teacher involved. Every non-target word in the 100k+ vocabulary gets the exact same zero.', '不涉及老师模型。词表里其余十万多个候选词统统被标成 0，看不出远近。'));
      caption(t('Standard SFT tells the student only which single token appeared in the corpus.', '标准微调只告诉学生语料里出现了哪一个词。'));
    } else if (mode === 1) {
      box(40, 74, 146, 56, t('Teacher', '本地老师模型'), t('weights visible', '权重可见'), C.ice);
      arrow(layer, 190, 102, 244, 102, C.ice);
      box(248, 74, 166, 56, t('Full probs', '全词表软分布'), '[.78, .13, .06, …]', C.good);
      arrow(layer, 418, 102, 466, 102, C.good);
      box(470, 74, 130, 56, t('Student', '学生模型'), t('KL divergence', '对齐 KL 散度'), C.good);

      // Mini distribution bars
      const probs = [0.78, 0.13, 0.06, 0.03, 0.01];
      probs.forEach((p, i) => {
        svg('rect', { x: 254 + i * 31, y: 186 - p * 40, width: 22, height: Math.max(3, p * 40), fill: i === 0 ? C.good : C.ice }, layer);
      });
      text(layer, { class: 'fig-note', x: 331, y: 204, 'text-anchor': 'middle', style: `fill:${C.ice}` }, t('rich tail signal', '丰富的次优词尾部信号'));

      text(layer, { class: 'big-number', x: 40, y: 266, style: `fill:${C.good}` }, t('Full distribution every step', '每步对齐完整概率分布'));
      note(layer, 296, t('Highest information density per token, but requires running the teacher locally or storing top-k logits.', '单步信息密度最高，但需要本地跑老师，或提前存下 top-k logits。'));
      caption(t('White-box distillation exposes the teacher’s probability landscape at every token position.', '白盒蒸馏把老师在每个位置上的整张概率地形直接交给学生。'));
    } else {
      box(40, 86, 146, 56, t('Teacher API', '老师 API'), t('weights hidden', '权重不可见'), C.warn);
      arrow(layer, 190, 114, 244, 114, C.warn);
      box(248, 86, 166, 56, t('Sampled traces', '采样轨迹 / 思维链'), t('CoT + final answer', '思考过程 + 最终答案'), C.ice);
      arrow(layer, 418, 114, 466, 114, C.ice);
      box(470, 86, 130, 56, t('Student', '学生模型'), t('SFT on traces', '在轨迹上微调'), C.good);

      text(layer, { class: 'big-number', x: 40, y: 256, style: `fill:${C.warn}` }, t('Text / CoT trajectories only', '只看采出来的文本与思路'));
      note(layer, 286, t('Zero access to logits, easy to scale offline—this is how DeepSeek-R1 distilled ~800K curated samples into 1.5B–70B models.', '不需要访问 logits，离线极易扩展——DeepSeek-R1 正是用约 80 万条样本蒸出了 1.5B–70B 系列。'));
      caption(t('Black-box distillation trades per-token logit richness for simplicity and transfer of full reasoning chains.', '黑盒蒸馏放弃了单步 logits，换来极低门槛与整条推理链的直接迁移。'));
    }
  });
}

// ---------- 2.1 Dark knowledge & softmax temperature (exact math) ----------

const WORDS = [
  { en: 'cat', zh: 'cat（猫）', z: 6.0 },
  { en: 'fox', zh: 'fox（狐狸）', z: 4.2 },
  { en: 'dog', zh: 'dog（狗）', z: 3.5 },
  { en: 'wolf', zh: 'wolf（狼）', z: 2.8 },
  { en: 'truck', zh: 'truck（卡车）', z: -1.0 },
];
const TEMPS = [
  { key: 'hard', label: ['Hard label', '硬标签'] },
  { key: 1, label: ['T = 1', 'T = 1'] },
  { key: 2, label: ['T = 2', 'T = 2'] },
  { key: 4, label: ['T = 4', 'T = 4'] },
];

function softmaxAt(T) {
  if (T === 'hard') return [1, 0, 0, 0, 0];
  const mx = Math.max(...WORDS.map(w => w.z / T));
  const ex = WORDS.map(w => Math.exp(w.z / T - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map(v => v / sum);
}

export function temperature(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, TEMPS.map(m => t(...m.label)), idx => {
    layer.replaceChildren();
    const T = TEMPS[idx].key;
    const probs = softmaxAt(T);
    const entropy = probs.reduce((h, p) => (p > 1e-9 ? h - p * Math.log2(p) : h), 0);
    const tailPct = (1 - probs[0]) * 100;

    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('ILLUSTRATIVE LOGITS z = [6.0, 4.2, 3.5, 2.8, −1.0] · EXACT SOFTMAX', '算例 LOGITS z = [6.0, 4.2, 3.5, 2.8, −1.0] · 精确 SOFTMAX'));

    const x0 = 152, w = 368;
    WORDS.forEach((word, i) => {
      const y = 66 + i * 38;
      const p = probs[i];
      const col = i === 0 ? C.good : i === 4 ? C.bad : C.ice;
      text(layer, { class: 'fig-note', x: x0 - 12, y: y + 17, 'text-anchor': 'end', style: `fill:${i === 0 ? '#e4e9f1' : '#a9b5c6'}` },
        t(word.en, word.zh));
      svg('rect', { x: x0, y, width: w, height: 22, fill: C.track }, layer);
      svg('rect', { x: x0, y, width: Math.max(p > 0 ? 3 : 0, w * p), height: 22, fill: col, opacity: 0.9 }, layer);
      const pctStr = p === 0 ? '0.0%' : p < 0.01 ? `${(p * 100).toFixed(2)}%` : `${(p * 100).toFixed(1)}%`;
      text(layer, { class: 'fig-note', x: x0 + Math.max(p > 0 ? 3 : 0, w * p) + 8, y: y + 16, style: `fill:${col}` }, pctStr);
    });

    svg('path', { d: 'M40 264H600', stroke: C.line }, layer);
    text(layer, { class: 'fig-note', x: 40, y: 290 }, t('RUNNER-UP PROBABILITY MASS', '次优词总概率'));
    text(layer, { class: 'big-number', x: 40, y: 326, style: `fill:${T === 'hard' ? C.base : C.ice}` }, `${tailPct.toFixed(1)}%`);

    text(layer, { class: 'fig-note', x: 310, y: 290 }, t('DISTRIBUTION ENTROPY', '分布信息熵'));
    text(layer, { class: 'big-number', x: 310, y: 326, style: `fill:${C.good}` }, `${entropy.toFixed(2)} bits`);

    caption(T === 'hard'
      ? t('Hard labels set every runner-up to 0: fox and truck look equally wrong.', '硬标签把所有次优词全归零：狐狸和卡车看起来错得一样离谱。')
      : T === 1
        ? t('At T = 1, the teacher already ranks fox > dog > wolf >> truck, though the tail is steep.', 'T = 1 时老师已经排出 fox > dog > wolf >> truck，但尾部依然很陡。')
        : T === 2
          ? t('Raising T to 2 lifts runner-up mass from 22.4% to 48.1%, passing clear similarity gradients to the student.', '升温到 T = 2，次优词总概率从 22.4% 抬到 48.1%，相似度梯度清清楚楚传给学生。')
          : t(`At T = 4, the distribution flattens further (${entropy.toFixed(2)} bits), exposing even distant negative relationships.`, `T = 4 时分布进一步摊平（${entropy.toFixed(2)} bits），连远处负样本之间的差距也浮出水面。`));
  });
}

// ---------- 2.2 Forward KL vs Reverse KL on bimodal teacher ----------

export function klDirection(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  const gauss = (x, mu, s) => Math.exp(-0.5 * ((x - mu) / s) ** 2);
  const x0 = 56, x1 = 584, y0 = 248, amp = 152;
  const curvePath = fn => {
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const u = i / 120; // [0, 1]
      const px = x0 + u * (x1 - x0);
      const py = y0 - fn(u) * amp;
      pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const teacher = u => 0.92 * gauss(u, 0.28, 0.08) + 0.84 * gauss(u, 0.72, 0.08);
  const fwdStudent = u => 0.56 * gauss(u, 0.50, 0.24);
  const revStudent = u => 0.90 * gauss(u, 0.28, 0.085);

  return views(scene, [t('Forward KL (cover)', 'Forward KL（摊平）'), t('Reverse KL (seek)', 'Reverse KL（盯峰）')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('ILLUSTRATIVE · UNIMODAL STUDENT FITTING A BIMODAL TEACHER', '示意 · 容量受限的单峰学生拟合双峰老师'));

    // Axis
    svg('path', { class: 'axis', d: `M${x0} ${y0}H${x1}` }, layer);
    text(layer, { class: 'fig-note', x: x0 + 0.28 * (x1 - x0), y: y0 + 18, 'text-anchor': 'middle' }, t('phrasing A', '合理接法 A'));
    text(layer, { class: 'fig-note', x: x0 + 0.50 * (x1 - x0), y: y0 + 18, 'text-anchor': 'middle', style: `fill:${mode === 0 ? C.bad : '#6f7c90'}` }, t('valley', '低概率低谷'));
    text(layer, { class: 'fig-note', x: x0 + 0.72 * (x1 - x0), y: y0 + 18, 'text-anchor': 'middle' }, t('phrasing B', '合理接法 B'));

    // Teacher bimodal curve (dashed)
    svg('path', { d: curvePath(teacher), fill: 'none', stroke: C.ice, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, layer);

    // Student curve
    const stFn = mode === 0 ? fwdStudent : revStudent;
    const stCol = mode === 0 ? C.warn : C.good;
    const stPath = curvePath(stFn);
    svg('path', { d: `${stPath} L${x1} ${y0} L${x0} ${y0} Z`, fill: `${stCol}24` }, layer);
    svg('path', { d: stPath, fill: 'none', stroke: stCol, 'stroke-width': 2.5 }, layer);

    // Legend top-right
    svg('path', { d: 'M410 64H436', stroke: C.ice, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, layer);
    text(layer, { class: 'fig-note', x: 444, y: 68, style: `fill:${C.ice}` }, t('Teacher P', '老师分布 P'));
    svg('path', { d: 'M410 84H436', stroke: stCol, 'stroke-width': 2.5 }, layer);
    text(layer, { class: 'fig-note', x: 444, y: 88, style: `fill:${stCol}` }, t('Student Q', '学生分布 Q'));

    if (mode === 0) {
      text(layer, { class: 'big-number', x: 40, y: 304, style: `fill:${C.warn}` }, t('Mode-covering · smears mass', '覆盖所有峰 · 摊进低谷'));
      note(layer, 326, t('Forward KL D(P‖Q) punishes missing either peak, forcing a small student to place peak mass in the invalid valley.', 'Forward KL 惩罚漏掉任何一峰，逼着小模型把最高概率摊在老师根本不认可的中间低谷。'));
      caption(t('Under Forward KL, a capacity-limited student stretches across both modes and risks generating low-quality middle ground.', 'Forward KL 下，容量受限的学生为了兼顾两峰，反而在中间低谷堆出高概率。'));
    } else {
      text(layer, { class: 'big-number', x: 40, y: 304, style: `fill:${C.good}` }, t('Mode-seeking · locks on peak', '盯紧主峰 · 放弃次峰'));
      note(layer, 326, t('Reverse KL D(Q‖P) punishes putting mass where P is near zero—so the student commits cleanly to one high-quality mode.', 'Reverse KL 严惩“学生给高概率但老师给零”的区域，逼着学生稳稳锁死在一个高质量主峰上。'));
      caption(t('Under Reverse KL, the student ignores one mode rather than hallucinating in the valley—sharp outputs, slightly less diversity.', 'Reverse KL 让小模型宁可少一种答法也不胡说——生成锐利，代价只是多样性略降。'));
    }
  });
}

// ---------- 3.1 Off-policy vs On-policy distillation ----------

export function onPolicy(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Off-policy (fixed)', 'Off-policy（静态前缀）'), t('On-policy (rollout)', 'On-policy（自生成纠偏）')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('SCHEMATIC · TOKEN GENERATION TRAJECTORY', '示意图 · 自回归生成轨迹与纠偏'));

    const xs = [72, 180, 288, 396, 504];
    const yTop = 104;

    // Teacher / dataset reference rail
    svg('path', { d: `M${xs[0]} ${yTop}H${xs[4]}`, stroke: C.ice, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, layer);
    text(layer, { class: 'fig-note', x: xs[0], y: yTop - 40, style: `fill:${C.ice}` }, t('fixed dataset prefix', '固定语料参考轨迹'));
    xs.forEach((x, i) => {
      svg('circle', { cx: x, cy: yTop, r: 5, fill: '#060a12', stroke: C.ice, 'stroke-width': 2 }, layer);
      text(layer, { class: 'fig-note', x, y: yTop + 20, 'text-anchor': 'middle' }, `t${i + 1}`);
    });

    if (mode === 0) {
      // Student drifts away at serving time
      const sy = [yTop, yTop, 148, 192, 224];
      const d = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x} ${sy[i]}`).join(' ');
      svg('path', { d, fill: 'none', stroke: C.bad, 'stroke-width': 2.2 }, layer);
      xs.forEach((x, i) => {
        if (i >= 2) {
          svg('circle', { cx: x, cy: sy[i], r: 5, fill: C.bad }, layer);
          text(layer, { class: 'fig-note', x: x + 10, y: sy[i] + 4, style: `fill:${C.bad}` },
            i === 2 ? t('1 small slip', '一处小偏') : i === 4 ? t('unseen prefix', '从未见过的上下文') : '');
        }
      });
      // Teacher supervision only on top rail
      for (let i = 1; i <= 4; i++) arrow(layer, xs[i], yTop - 32, xs[i], yTop - 9, C.ice);

      text(layer, { class: 'big-number', x: 40, y: 294, style: `fill:${C.bad}` }, t('Exposure bias at serving', '推理时出现暴露偏差'));
      note(layer, 318, t('Teacher only scores fixed prefixes; once the student slips at inference, it enters states it was never coached on.', '老师只在静态前缀上给信号；推理时学生稍微走偏，就掉进训练从未教过的盲区。'));
      caption(t('Off-policy distillation only grades the student on gold prefixes, leaving it unguided once it drifts.', 'Off-policy 只在完美前缀上批改，学生推理走偏后没人拉回来。'));
    } else {
      // Student generates its own path; teacher gives feedback right on the student's drifted nodes and pulls it back
      const sy = [yTop, yTop, 160, 146, 132];
      const d = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x} ${sy[i]}`).join(' ');
      svg('path', { d, fill: 'none', stroke: C.good, 'stroke-width': 2.4 }, layer);
      xs.forEach((x, i) => {
        if (i >= 2) {
          svg('circle', { cx: x, cy: sy[i], r: 5, fill: C.good }, layer);
          arrow(layer, x, sy[i] + 34, x, sy[i] + 9, C.warn);
        }
      });
      text(layer, { class: 'fig-note', x: xs[3], y: 196, 'text-anchor': 'middle', style: `fill:${C.warn}` },
        t('teacher scores student’s own prefix', '老师沿着学生自己的前缀当场给分布'));

      text(layer, { class: 'big-number', x: 40, y: 294, style: `fill:${C.good}` }, t('Coached on its own mistakes', '在自己走偏处当场纠偏'));
      note(layer, 318, t('GKD lets the student roll out first, then aligns logits on the student’s actual contexts—closing the train/serve gap.', 'GKD 先让学生自己生成，再由老师在学生真实走出的上下文里对齐分布，补齐训推落差。'));
      caption(t('On-policy distillation moves teacher feedback onto the student’s own rollouts, teaching recovery from mistakes.', 'On-policy 把老师的批改搬到学生自己的生成轨迹上，教会学生怎么从偏航里拉回来。'));
    }
  });
}

// ---------- 3.2 Real data: DeepSeek-R1 Table 6 (Qwen2.5-32B RL vs Distill) ----------

const R1_ROWS = [
  { name: 'AIME 2024', rl: 47.0, dist: 72.6 },
  { name: 'MATH-500', rl: 91.6, dist: 94.3 },
  { name: 'GPQA Diamond', rl: 55.0, dist: 62.1 },
  { name: 'LiveCodeBench', rl: 40.2, dist: 57.2 },
];

export function r1Distill(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('Compare both', '两者对照'), t('Gain from distill', '蒸馏净增益')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('QWEN2.5-32B · PURE RL VS. R1 DISTILLATION (DEEPSEEK-R1 TABLE 6)', 'QWEN2.5-32B · 纯 RL vs R1 蒸馏（DEEPSEEK-R1 论文表 6）'));

    const x0 = 156, w = 364;
    if (mode === 0) {
      // Legend
      svg('rect', { x: 40, y: 52, width: 12, height: 10, fill: C.warn }, layer);
      text(layer, { class: 'fig-note', x: 58, y: 61 }, t('R1-Zero-Qwen-32B (pure RL)', 'R1-Zero-Qwen-32B（纯 RL）'));
      svg('rect', { x: 318, y: 52, width: 12, height: 10, fill: C.good }, layer);
      text(layer, { class: 'fig-note', x: 336, y: 61 }, t('R1-Distill-Qwen-32B', 'R1-Distill-Qwen-32B（蒸馏）'));

      R1_ROWS.forEach((r, i) => {
        const y = 84 + i * 62;
        text(layer, { class: 'bar-label', x: x0 - 12, y: y + 24, 'text-anchor': 'end' }, r.name);
        // RL bar
        svg('rect', { x: x0, y, width: w, height: 16, fill: C.track }, layer);
        svg('rect', { x: x0, y, width: w * (r.rl / 100), height: 16, fill: C.warn, opacity: 0.85 }, layer);
        text(layer, { class: 'fig-note', x: x0 + w * (r.rl / 100) + 8, y: y + 12, style: `fill:${C.warn}` }, `${r.rl.toFixed(1)}%`);
        // Distill bar
        svg('rect', { x: x0, y: y + 20, width: w, height: 16, fill: C.track }, layer);
        svg('rect', { x: x0, y: y + 20, width: w * (r.dist / 100), height: 16, fill: C.good }, layer);
        text(layer, { class: 'fig-note', x: x0 + w * (r.dist / 100) + 8, y: y + 32, style: `fill:${C.good}` }, `${r.dist.toFixed(1)}%`);
      });
      caption(t('Same 32B base model: fine-tuning on ~800K samples from 671B R1 beats direct large-scale RL on every benchmark.', '同一个 32B 基座：拿 671B R1 的约 80 万条样本一蒸，四项推理基准全面胜过直接跑大规模 RL。'));
    } else {
      R1_ROWS.forEach((r, i) => {
        const y = 84 + i * 56;
        const delta = r.dist - r.rl;
        text(layer, { class: 'bar-label', x: x0 - 12, y: y + 18, 'text-anchor': 'end' }, r.name);
        svg('rect', { x: x0, y, width: w, height: 24, fill: C.track }, layer);
        svg('rect', { x: x0, y, width: Math.max(6, w * (delta / 30)), height: 24, fill: C.ice }, layer);
        text(layer, { class: 'fig-note', x: x0 + w * (delta / 30) + 8, y: y + 17, style: `fill:${C.ice}` }, `+${delta.toFixed(1)} pts`);
      });
      note(layer, 326, t('Pass@1 percentage-point gain of R1-Distill-Qwen-32B over R1-Zero-Qwen-32B', 'R1-Distill-Qwen-32B 相比 R1-Zero-Qwen-32B 的 Pass@1 百分点提升'));
      caption(t('Hardest multi-step tasks (AIME +25.6, LiveCodeBench +17.0) gain the most from inheriting a giant teacher’s reasoning patterns.', '越难的多步推理任务（AIME +25.6、LiveCodeBench +17.0），继承大模型思考模式的收益越悬殊。'));
    }
  });
}

// ---------- 4.1 Inference economics: H100 FP16 decode weight floor ----------

const SIZES = [
  { name: ['70B teacher', '70B 老师模型'], gb: 140, ms: 41.8, col: C.bad },
  { name: ['32B student', '32B 学生模型'], gb: 64, ms: 19.1, col: C.warn },
  { name: ['7B student', '7B 学生模型'], gb: 14, ms: 4.18, col: C.good },
  { name: ['1.5B edge', '1.5B 端侧模型'], gb: 3, ms: 0.90, col: C.ice },
];

export function econFloor(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, [t('weight-read time (ms)', '单步读权重时间 (ms)'), t('weight VRAM (GB)', '权重显存占用 (GB)')], mode => {
    layer.replaceChildren();
    text(layer, { class: 'fig-label', x: 40, y: 36 }, mode === 0
      ? t('ONE H100’S BANDWIDTH (3.35 TB/s) · FP16 WEIGHT-READ TIME PER TOKEN', '按单张 H100 带宽（3.35 TB/s）· FP16 单步读权重时间')
      : t('FP16 WEIGHT FOOTPRINT VS. ONE 80 GB H100', 'FP16 权重体积 vs 单张 80 GB H100'));

    const x0 = 152, w = 368;
    const maxV = mode === 0 ? 46 : 155;

    if (mode === 1) {
      const capX = x0 + w * (80 / maxV);
      svg('path', { d: `M${capX} 68V296`, stroke: C.warn, 'stroke-dasharray': '4 4' }, layer);
      text(layer, { class: 'fig-note', x: capX + 6, y: 74, style: `fill:${C.warn}` }, t('1 × H100 (80 GB)', '单卡 80 GB 上限'));
    }

    SIZES.forEach((s, i) => {
      const y = 86 + i * 54;
      const val = mode === 0 ? s.ms : s.gb;
      text(layer, { class: 'bar-label', x: x0 - 12, y: y + 18, 'text-anchor': 'end' }, t(...s.name));
      svg('rect', { x: x0, y, width: w, height: 24, fill: C.track }, layer);
      svg('rect', { x: x0, y, width: Math.max(5, w * (val / maxV)), height: 24, fill: s.col, opacity: 0.9 }, layer);
      text(layer, { class: 'fig-note', x: x0 + w * (val / maxV) + 8, y: y + 17, style: `fill:${s.col}` },
        mode === 0 ? `${s.ms < 10 ? s.ms.toFixed(2) : s.ms.toFixed(1)} ms` : `${s.gb} GB`);
    });

    note(layer, 312, mode === 0
      ? t('70B → 7B cuts HBM weight traffic 10× (41.8 ms → 4.18 ms/token) before any quantization is even applied.', '70B 蒸到 7B，还没叠量化，单步读权重下限就先砍掉 10 倍（41.8 ms → 4.18 ms）。')
      : t('70B FP16 needs at least two 80 GB GPUs; 7B fits on one GPU with >60 GB left for KV cache and large batches.', '70B FP16 至少要两张 80 GB 卡；7B 单卡轻松装下，还剩 60 多 GB 给 KV 缓存和大批量。'));
    caption(mode === 0
      ? t('Decode speed scales inversely with active weight bytes—distillation cuts the floor by an order of magnitude.', '解码速度和活跃权重字节数成反比——蒸馏直接把耗时下限砍掉一个数量级。')
      : t('Smaller students not only run faster; they cross hardware tiers from multi-GPU nodes to single GPUs and laptops.', '更小的学生不仅跑得快，还能直接跨越硬件门槛：从多卡集群降到单卡乃至笔记本。'));
  });
}

// ---------- 4.2 Speculative decoding analytical speedup (gamma = 4) ----------

const ALPHAS = [0.4, 0.6, 0.8, 0.9];

export function specDecode(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);
  const gamma = 4;

  return views(scene, ALPHAS.map(a => `α = ${a.toFixed(1)}`), idx => {
    layer.replaceChildren();
    const a = ALPHAS[idx];
    const expected = (1 - Math.pow(a, gamma + 1)) / (1 - a);

    text(layer, { class: 'fig-label', x: 40, y: 36 },
      t('ANALYTICAL MODEL · γ = 4 DRAFT TOKENS · E = (1 − α⁵) / (1 − α)', '解析公式 · 每轮草拟 γ = 4 步 · 期望产出 = (1 − α⁵) / (1 − α)'));

    // Draw 4 draft slots + 1 bonus/resample slot showing probability each token survives
    text(layer, { class: 'fig-note', x: 40, y: 74 },
      t('probability that draft position k is reached and accepted (αᵏ)', '草稿第 k 个位置被大老师接受的累积概率（αᵏ）'));

    const x0 = 56, gap = 112;
    for (let k = 1; k <= gamma; k++) {
      const p = Math.pow(a, k);
      const bx = x0 + (k - 1) * gap;
      const barH = 110;
      svg('rect', { x: bx, y: 92, width: 78, height: barH, fill: C.track, stroke: C.line }, layer);
      const fh = barH * p;
      const col = p >= 0.5 ? C.good : p >= 0.25 ? C.warn : C.bad;
      svg('rect', { x: bx, y: 92 + (barH - fh), width: 78, height: fh, fill: col, opacity: 0.85 }, layer);
      text(layer, { class: 'fig-note', x: bx + 39, y: 92 + barH + 18, 'text-anchor': 'middle' }, t(`draft #${k}`, `草稿 #${k}`));
      text(layer, { class: 'fig-note', x: bx + 39, y: 92 + (barH - fh) - 6, 'text-anchor': 'middle', style: `fill:${col}` }, `${Math.round(p * 100)}%`);
    }
    // Always get +1 token from teacher verification step itself
    const bonusX = x0 + gamma * gap;
    svg('rect', { x: bonusX, y: 92, width: 78, height: 110, fill: `${C.ice}22`, stroke: C.ice, 'stroke-dasharray': '4 3' }, layer);
    text(layer, { class: 'fig-note', x: bonusX + 39, y: 150, 'text-anchor': 'middle', style: `fill:${C.ice}` }, '+1');
    text(layer, { class: 'fig-note', x: bonusX + 39, y: 220, 'text-anchor': 'middle', style: `fill:${C.ice}` }, t('teacher', '老师保底'));

    svg('path', { d: 'M40 242H600', stroke: C.line }, layer);
    text(layer, { class: 'fig-note', x: 40, y: 268 }, t('EXPECTED TOKENS / TEACHER PASS', '老师每验证 1 步期望产出'));
    text(layer, { class: 'big-number', x: 40, y: 306, style: `fill:${a >= 0.8 ? C.good : a >= 0.6 ? C.warn : C.bad}` },
      t(`${expected.toFixed(2)} tokens`, `${expected.toFixed(2)} 个 token`));

    note(layer, 326, a <= 0.4
      ? t('Poorly aligned draft: most guesses are rejected; barely faster than running the teacher alone.', '未对齐的普通小模型：草稿多数被拒，几乎白跑草稿。')
      : a >= 0.9
        ? t('Teacher-distilled draft: 4.10 tokens per teacher pass, with the teacher’s exact output distribution.', '专项蒸馏对齐的草稿：老师每验证一次产出 4.10 个 token，输出分布与老师完全一致。')
        : t('Closer logit alignment raises α and compounds across all γ draft steps.', '分布对齐越紧，α 越高，收益沿 γ 步指数放大。'));

    caption(a >= 0.9
      ? t('At α = 0.9 (γ = 4), each teacher pass yields 4.10 tokens while guaranteeing the teacher’s exact output distribution.', '接受率 α = 0.9（γ = 4）时，老师每验证一次出 4.10 个 token，且输出分布与老师完全等价。')
      : t('Better distillation raises the draft acceptance rate α, turning alignment directly into speculative decoding speedup.', '蒸馏越准，草稿接受率 α 越高，直接把对齐度换算成投机采样的提速比。'));
  });
}

// ---------- 5.1 Inline: Choosing the right distillation strategy ----------

const SCENARIOS = [
  {
    short: ['Edge / Laptop', '端侧 / 笔记本'],
    title: ['Running a 1.5B–7B model locally on laptop or phone', '在笔记本或手机本地跑 1.5B–7B 模型'],
    strategy: ['DISTILL + QUANTIZE', '先蒸馏 + 再量化'],
    method: ['White-box logits or curated CoT traces + INT4', '白盒 logits 或精选思维链轨迹 + INT4'],
    risk: ['Capacity gap if teacher is 100× larger; use staged distillation or a mid-sized assistant.', '老师大 100 倍时容易出现容量鸿沟，可先经中等尺寸助教模型过渡。'],
    col: C.good,
  },
  {
    short: ['High-QPS API', '高并发服务'],
    title: ['Cutting serving cost on a well-defined enterprise task', '在明确业务场景下压低推理成本'],
    strategy: ['BLACK-BOX + ON-POLICY', '黑盒轨迹 + On-policy'],
    method: ['Collect teacher traces and filter by verifier; add on-policy refinement if you have teacher weights', '采老师轨迹 + 规则/验证器过滤，有权重再补 On-policy'],
    risk: ['Student inherits teacher blind spots; always validate on real user traffic.', '会继承老师盲区，必须用真实业务流量做回归评测。'],
    col: C.ice,
  },
  {
    short: ['Exact Parity', '零损等价'],
    title: ['Zero quality drop allowed — must match teacher exactly', '不允许任何质量下降，必须与老师分布完全等价'],
    strategy: ['SPECULATIVE DRAFT', '蒸成投机草稿'],
    method: ['White-box logit distillation targeting high α', '白盒 logits 蒸馏，把草稿接受率 α 拉满'],
    risk: ['Draft must stay tiny relative to teacher so drafting overhead stays negligible.', '草稿必须足够小，否则草拟本身耗时抵消收益。'],
    col: C.warn,
  },
  {
    short: ['Push Frontier', '突破上限'],
    title: ['Trying to surpass the strongest available teacher', '目标是超过当前最强老师的上限'],
    strategy: ['DISTILL THEN RL', '先蒸基座，再跑 RL'],
    method: ['Distill to warm-start reasoning, then RL with external verifiers', '先用蒸馏冷启动推理模式，再接外部验证器跑强化学习'],
    risk: ['Pure distillation alone cannot cross the teacher’s ceiling—and repeated self-distillation collapses.', '纯蒸馏越不过老师天花板，反复自蒸馏还会引发模型坍缩。'],
    col: C.bad,
  },
];

export function limitsCheck(scene, caption) {
  const root = svg('svg', { viewBox: '0 0 640 400' }, scene);
  const layer = svg('g', {}, root);

  return views(scene, SCENARIOS.map(s => t(...s.short)), idx => {
    layer.replaceChildren();
    const s = SCENARIOS[idx];
    text(layer, { class: 'fig-label', x: 40, y: 36 }, t(...s.title));

    text(layer, { class: 'fig-note', x: 40, y: 78 }, t('RECOMMENDED STRATEGY', '建议方案'));
    text(layer, { class: 'big-number', x: 40, y: 120, style: `fill:${s.col}` }, t(...s.strategy));

    svg('path', { d: 'M40 148H600', stroke: C.line }, layer);
    text(layer, { class: 'fig-note', x: 40, y: 176, style: `fill:${C.ice}` }, t('HOW TO DO IT', '核心做法'));
    note(layer, 198, t(...s.method), '#dbe3ef');

    svg('path', { d: 'M40 242H600', stroke: C.line }, layer);
    text(layer, { class: 'fig-note', x: 40, y: 268, style: `fill:${C.warn}` }, t('WATCH OUT FOR', '主要风险与边界'));
    note(layer, 290, t(...s.risk));

    caption(t(...s.risk));
  });
}
