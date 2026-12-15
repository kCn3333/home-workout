import {el} from './store.js';
import {illustration} from './figure.js';
import {label} from './icons.js';
import {catalog} from './catalog.js';

export function preview(item) {
  const dialog = el('preview');
  const figure = el('previewFigure');
  const toggle = el('previewToggle');
  const builtIn = catalog.some(x => x.id === item.id);
  el('previewName').textContent = item.name;
  el('previewMuscle').textContent = item.muscle;
  el('previewTip').textContent = item.tip;
  figure.hidden = !builtIn;
  toggle.hidden = !builtIn || item.timed;

  let timer;
  let elapsed = 0;
  function pause() {
    clearInterval(timer);
    timer = null;
    label(toggle, 'play', 'Odtwórz');
  }
  function play() {
    const start = performance.now() - elapsed;
    label(toggle, 'pause', 'Pauza');
    timer = setInterval(()=>{
      if (!document.hidden) {
        elapsed = performance.now() - start;
        figure.innerHTML = illustration(item, (1-Math.cos(elapsed/620))/2);
      }
    },50);
  }
  if (builtIn) figure.innerHTML = illustration(item);
  if (!toggle.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  else pause();
  toggle.onclick = () => timer ? pause() : play();
  dialog.onclose = () => {
    pause();
    figure.replaceChildren();
  };
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  dialog.showModal();
}
