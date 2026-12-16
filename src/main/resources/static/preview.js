import {el} from './store.js';
import {createPlayer} from './figure.js';
import {label} from './icons.js';
import {catalog} from './catalog.js';

export function preview(item) {
  const dialog=el('preview');
  const figure=el('previewFigure');
  const toggle=el('previewToggle');
  const builtIn=catalog.some(x=>x.id===item.id);
  el('previewName').textContent=item.name;
  el('previewMuscle').textContent=item.muscle;
  el('previewTip').textContent=item.tip;
  figure.hidden=!builtIn;
  toggle.hidden=!builtIn || item.timed;
  dialog.showModal();
  const player=builtIn?createPlayer(figure,item):null;
  let playing=false;

  function playback(enabled) {
    playing=enabled;
    if(playing)player.play();
    else player?.pause();
    label(toggle,playing?'pause':'play',playing?'Pauza':'Odtwórz');
  }
  playback(!toggle.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  toggle.onclick=()=>playback(!playing);
  dialog.onclose=()=>player?.destroy();
  dialog.onclick=event=>{
    if(event.target===dialog)dialog.close();
  };
}
