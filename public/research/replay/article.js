import '/js/page.js';
import { t } from '/js/util.js';
import { scrolly, inline } from '/js/scrolly.js';
import { twoJobs, sameSpeed, stepBook, sameKernel, dirtySweep, gdnSlots, deferResult, rewrite, ruleCounts, draftHead } from './figs.js';

document.title = t('vLLM as a compiler: record its launches, then rewrite them — Infer', '把 vLLM 当编译器，再改它录下来的发射图 — Infer');
await document.fonts.ready;

const [split, book, kernel, graph] = document.querySelectorAll('.scrolly-block');
scrolly(split, [twoJobs, sameSpeed]);
scrolly(book, [stepBook, sameKernel, dirtySweep]);
scrolly(kernel, [gdnSlots, deferResult]);
scrolly(graph, [rewrite('copy'), rewrite('dead'), rewrite('fuse'), rewrite('comm')]);

const solo = [[ruleCounts, '4.5'], [draftHead, '4.7']];
document.querySelectorAll('.stage.inline').forEach((stage, i) => {
  const [factory, no] = solo[i];
  stage.querySelector('.stage-fig').textContent = `${t('FIG', '图')} ${no}`;
  inline(stage, factory);
});
