import '/js/page.js';
import { t } from '/js/util.js';
import { scrolly, inline } from '/js/scrolly.js';
import {
  ossStack, ossEngines,
  tpuLadder, diffusionShift,
  anthropicPricing, stickyBug,
  openaiHardware, openaiSla,
  transparencyMatrix,
} from './figs.js';

document.title = t('The inference landscape: four camps, one bottleneck — Infer', 'Infer 众生相 — Infer');
await document.fonts.ready;

const [ch1, ch2, ch3, ch4] = document.querySelectorAll('.scrolly-block');
scrolly(ch1, [ossStack, ossEngines]);
scrolly(ch2, [tpuLadder, diffusionShift]);
scrolly(ch3, [anthropicPricing, stickyBug]);
scrolly(ch4, [openaiHardware, openaiSla]);

const soloStage = document.querySelector('.stage.inline');
if (soloStage) {
  soloStage.querySelector('.stage-fig').textContent = `${t('FIG', '图')} 5.1`;
  inline(soloStage, transparencyMatrix);
}
