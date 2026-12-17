import { t, html } from './util.js';

// Every published article, newest first. Each lives at /research/<slug>/.
export const ARTICLES = [
  {
    slug: 'landscape',
    date: '2026-12-17',
    title: ['The inference landscape: four camps, one bottleneck', 'Infer 众生相'],
    summary: ['As of late 2026, open source, Google, Anthropic and OpenAI face the same physical walls—decode bandwidth, minute-long reasoning traces, KV sprawl and power limits—yet built four sharply different answers. A factual map of what each camp has shipped, where they are headed, and where primary disclosures end.', '截至 2026 年底，开源社区、Google、Anthropic 与 OpenAI 面对同一组物理墙，却走出了四条截然不同的推理工程路线。按一手公开资料绘制的全景图：各家眼下在做什么、方向是什么，以及哪些地方仍是严格未公开的黑盒。'],
  },
  {
    slug: 'distill',
    date: '2026-12-13',
    title: ['Model distillation: what it is, how it works, and why it matters', '模型蒸馏：定义、原理与意义'],
    summary: ['Quantization shrinks how numbers are stored; distillation trains a smaller model by learning from a larger teacher. Why soft probabilities and reasoning traces carry far more signal than ground-truth labels alone, why distillation cuts inference bills by an order of magnitude, and where its hard limits lie.', '量化压的是数字的存储位数，蒸馏则是用大模型当老师，重新教出一个小得多的学生模型。为什么软概率和思维链轨迹比标准答案本身含金量高得多，蒸馏怎样把推理账单砍掉一个数量级，以及它的硬边界在哪里。'],
  },
  {
    slug: 'kernels',
    date: '2026-12-11',
    title: ['An introduction to kernel optimization', '算子优化导论'],
    summary: ['A GPU kernel has one job: keep arithmetic units fed from memory that is hundreds of times slower than they are. Five physical constraints set the speed of every operator in LLM inference—roofline, memory hierarchy, latency hiding, fusion, and hardware layout—worked through from first principles with numbers you can check by hand.', '一个 GPU 核只干一件事：从比计算单元慢上百倍的显存里，把数据稳稳送进算术单元。决定大模型推理里每一个算子快慢的五条物理约束——屋顶线、存储层次、延迟隐藏、算子融合与硬件排布——从第一性原理出发，算成手算就能核对的账。'],
  },
  {
    slug: 'replay',
    date: '2026-11-30',
    title: ['vLLM as a compiler: record its launches, then rewrite them', '把 vLLM 当编译器，再改它录下来的发射图'],
    summary: ['An inference engine compiles once and serves on every step. We let vLLM compile, record what it launches, replay it from a small C++ runtime, keep a book of every launch, and rewrite the recording itself: on Ascend, 864 rules per card. How each change works, and how far we can vouch the answers are unchanged.', '推理引擎编译一次，每一步都在使用。我们让 vLLM 去编译，录下它发射的东西，用一个很小的 C++ 运行时回放，给每次发射记账，再直接改这份录制：在昇腾上是每卡 864 条规则。每种改法怎么做，以及我们能在多大程度上保证答案没变。'],
  },
  {
    slug: 'engram',
    date: '2026-11-06',
    title: ['Can you bolt a memory table onto a model that was trained without one?', '给训练好的模型后装一张记忆表，行得通吗？'],
    summary: ['We added Engram-style n-gram tables to a frozen Qwen3-0.6B. Hashed tables drifted and ended worse than no table; a codebook of common phrases helped a little and added no knowledge we could detect. With early layers removed, a table simply counted from the model’s own activations, plus LoRA, repaired them better than LoRA alone.', '我们给冻结的 Qwen3-0.6B 后装了 Engram 式的 n-gram 查找表。哈希表越训越偏，最后比不装还差；只收常用短语的码表带来一点提升，没有测出新增的知识。拿掉浅层的几层后，直接从模型自身激活统计出来的表，加上 LoRA，修复得比单独用 LoRA 更好。'],
  },
  {
    slug: 'hetero',
    date: '2026-11-02',
    title: ['Heterogeneous inference: putting every tier of storage to work', '异构推理：把每一层存储都用起来'],
    summary: ['GPU memory, RAM and disk are all storage at different speeds. How to place a model across them, whether slow space can buy time, and why the passages between tiers are the real bottleneck.', '显存、内存、硬盘都是存储，只是快慢不同。模型怎么分住在各层，慢的空间能不能换来时间，以及为什么层与层之间的通道才是真正的瓶颈。'],
  },
];

export function renderIndex(list) {
  if (!ARTICLES.length) {
    const empty = html('li', 'article-empty', list);
    html('span', 'mono', empty).textContent = t('IN PREPARATION', '准备中');
    html('p', '', empty).textContent = t('Our first article is being written. It will appear here.', '第一篇文章正在撰写中，完成后会出现在这里。');
    return;
  }
  for (const { slug, date, title, summary } of ARTICLES) {
    const link = html('a', 'article-row', html('li', '', list));
    link.href = `/research/${slug}/`;
    html('span', 'article-date mono', link).textContent = date;
    html('h3', '', link).textContent = t(...title);
    html('p', '', link).textContent = t(...summary);
    html('span', 'article-go mono', link).textContent = t('Read →', '阅读 →');
  }
}
