import '/js/page.js';
import { t } from '/js/util.js';
import { scrolly, inline } from '/js/scrolly.js';
import {
  roofline, batchSweep,
  onChipTiers, coalescing, tiling,
  warpHide, pipeline,
  fuseChain, flashAttn,
  units, precision,
  solCheck,
} from './figs.js';

document.title = t('An introduction to kernel optimization — Infer', '算子优化导论 — Infer');
await document.fonts.ready;

const [ch1, ch2, ch3, ch4, ch5] = document.querySelectorAll('.scrolly-block');
scrolly(ch1, [roofline, batchSweep]);
scrolly(ch2, [onChipTiers, coalescing, tiling]);
scrolly(ch3, [warpHide, pipeline]);
scrolly(ch4, [fuseChain, flashAttn]);
scrolly(ch5, [units, precision]);

const soloStage = document.querySelector('.stage.inline');
if (soloStage) {
  soloStage.querySelector('.stage-fig').textContent = `${t('FIG', '图')} 6.1`;
  inline(soloStage, solCheck);
}
