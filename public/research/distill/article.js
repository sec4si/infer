import '/js/page.js';
import { t } from '/js/util.js';
import { scrolly, inline } from '/js/scrolly.js';
import {
  threeWays, supervision,
  temperature, klDirection,
  onPolicy, r1Distill,
  econFloor, specDecode,
  limitsCheck,
} from './figs.js';

document.title = t('Model distillation: what it is, how it works, and why it matters — Infer', '模型蒸馏：定义、原理与意义 — Infer');
await document.fonts.ready;

const [ch1, ch2, ch3, ch4] = document.querySelectorAll('.scrolly-block');
scrolly(ch1, [threeWays, supervision]);
scrolly(ch2, [temperature, klDirection]);
scrolly(ch3, [onPolicy, r1Distill]);
scrolly(ch4, [econFloor, specDecode]);

const soloStage = document.querySelector('.stage.inline');
if (soloStage) {
  soloStage.querySelector('.stage-fig').textContent = `${t('FIG', '图')} 5.1`;
  inline(soloStage, limitsCheck);
}
