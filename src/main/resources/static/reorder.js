import {button} from './store.js';

export function moveItem(items, from, to) {
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
}

// Keep both timers attached to their exercises, even if a different card moves.
export function reorderSession(session, from, to) {
  const current = session.items[session.index];
  const last = session.items[session.last];
  moveItem(session.items, from, to);
  session.index = session.items.indexOf(current);
  if (last) session.last = session.items.indexOf(last);
}

let dragging = false;

export function dragHandle(row, name, onMove) {
  const handle = button('', null);
  handle.className = 'drag-handle';
  handle.title = 'Przeciągnij, aby zmienić kolejność';
  handle.setAttribute('aria-label', 'Przenieś: ' + name);
  handle.innerHTML = '<span aria-hidden="true"></span>';
  handle.onkeydown = event => {
    const delta = {ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1}[event.key];
    if (!delta || dragging) return;
    event.preventDefault();
    const list = row.parentElement;
    const to = [...list.children].indexOf(row) + delta;
    if (list.children[to]) {
      Promise.resolve(onMove(to)).then(()=>list.children[to]?.querySelector('.drag-handle')?.focus());
    }
  };

  handle.onpointerdown = event => {
    if (dragging || !event.isPrimary || event.button !== 0) return;
    dragging = true;
    const list = row.parentElement;
    const rows = [...list.children];
    const id = event.pointerId;
    let x = event.clientX, y = event.clientY, target, frame;
    const ghost = document.createElement('div');
    ghost.className = 'drag-label';
    ghost.textContent = name;
    document.body.append(ghost);
    row.classList.add('drag-source');
    handle.setPointerCapture(id);

    function locate() {
      const bounds = list.getBoundingClientRect();
      let next;
      if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom) {
        next = rows.find(candidate => {
          const box = candidate.getBoundingClientRect();
          return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
        });
      }
      if (target !== next) {
        target?.classList.remove('drag-target');
        target = next;
        if (target !== row) target?.classList.add('drag-target');
      }
    }

    function follow() {
      ghost.style.left = Math.max(4, Math.min(x+12, innerWidth-ghost.offsetWidth-4))+'px';
      ghost.style.top = Math.max(4, y-50)+'px';
      const speed = y < 52 ? -10 : y > innerHeight-52 ? 10 : 0;
      if (speed) window.scrollBy(0,speed);
      locate();
      frame = requestAnimationFrame(follow);
    }

    function end(drop) {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', escape);
      handle.onpointermove = handle.onpointerup = handle.onlostpointercapture = handle.onpointercancel = null;
      if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      ghost.remove();
      row.classList.remove('drag-source');
      target?.classList.remove('drag-target');
      dragging = false;
      if (drop && target && target !== row && row.isConnected) onMove(rows.indexOf(target));
    }
    function escape(e) {
      if (e.key === 'Escape') end(false);
    }
    document.addEventListener('keydown', escape);
    handle.onpointermove = e => {
      if (e.pointerId === id) { x = e.clientX; y = e.clientY; }
    };
    handle.onpointerup = e => {
      if (e.pointerId !== id) return;
      x = e.clientX;
      y = e.clientY;
      locate();
      end(true);
    };
    handle.onlostpointercapture = handle.onpointercancel = () => end(false);
    follow();
  };
  return handle;
}
