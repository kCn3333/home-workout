import {renderer} from './render.js';

let render;
self.onmessage = ({data:{item,size,phase,index}}) => {
  render ??= renderer(size);
  const pixels=render(item,phase);
  // Trim transparent margins before transferring each frame to the player.
  let left=size, top=size, right=0, bottom=0;
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      if(!pixels[4*(y*size+x)+3])continue;
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
  }
  const width=right-left+1;
  const bytes=new Uint8ClampedArray(width*(bottom-top+1)*4);
  for(let y=top;y<=bottom;y++){
    const offset=4*(y*size+left);
    bytes.set(pixels.subarray(offset,offset+4*width),4*width*(y-top));
  }
  self.postMessage({index,left,top,width,bytes},[bytes.buffer]);
};
