import {views} from './motion/pose.js';
import {renderer} from './motion/render.js';

const thumbnailSize=176;
const drawThumbnail=renderer(thumbnailSize);
const thumbnails=new Map();

export function thumbnail(item) {
  const img=document.createElement('img');
  img.alt='';
  img.draggable=false;
  const key=views[item.id]?item.id:'custom-'+item.weights;
  if (!thumbnails.has(key)) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=thumbnailSize;
    const pixels=drawThumbnail(item,views[item.id]?.[2]??0);
    canvas.getContext('2d').putImageData(new ImageData(pixels,thumbnailSize),0,0);
    thumbnails.set(key,canvas.toDataURL());
  }
  img.src=thumbnails.get(key);
  return img;
}

// The return phase retraces the same path. Cache half a repetition, then
// replay the frames in both directions without calculating geometry again.
const steps=54;
const frameMs=1000/30;
const phaseAt=i=>(1-Math.cos(Math.PI*i/steps))/2;

export function createPlayer(container,item) {
  if(!Object.hasOwn(views,item.id)){
    container.replaceChildren();
    return {available:false,play(){},pause(){},destroy(){}};
  }
  const canvas=document.createElement('canvas');
  const size=matchMedia('(max-width: 700px)').matches?384:576;
  canvas.width=canvas.height=size;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',item.name);
  const ctx=canvas.getContext('2d');
  const cache=[];
  const model={id:item.id,weights:item.weights};
  let worker,request,previousTime=0,index=0,direction=1;
  let playing=false,started=false;
  const still=views[item.id]?.[2]??0;
  container.replaceChildren(canvas);

  function paint(frame) {
    ctx.clearRect(0,0,size,size);
    ctx.putImageData(frame.image,frame.left,frame.top);
  }

  function tick(time) {
    if(!playing)return;
    if(time-previousTime>=frameMs-1){
      const frame=cache[index];
      if(frame){
        paint(frame);
        previousTime=time;
        if(index===steps)direction=-1;
        if(index===0)direction=1;
        index+=direction;
      }
    }
    request=requestAnimationFrame(tick);
  }

  function fetchFrame(i) {
    worker.postMessage({item:model,size,index:i,phase:i<0?still:phaseAt(i)});
  }

  function play() {
    if(playing || item.timed || !views[item.id])return;
    playing=true;
    if(!started && worker){
      started=true;
      fetchFrame(0);
    }
    request=requestAnimationFrame(tick);
  }

  function pause() {
    playing=false;
    cancelAnimationFrame(request);
  }

  function destroy() {
    pause();
    worker?.terminate();
    cache.length=0;
    canvas.remove();
  }

  worker=new Worker(new URL('./motion/worker.js',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{
    const {index:i,bytes,width,left,top}=data;
    const frame={left,top,image:new ImageData(bytes,width)};
    if(i===-1){
      if(!playing)paint(frame);
      if(item.timed){
        worker.terminate();
        worker=null;
      }
      return;
    }
    cache[i]=frame;
    if(!playing && i===0 && !previousTime)paint(frame);
    if(i<steps)fetchFrame(i+1);
    else {
      worker.terminate();
      worker=null;
    }
  };
  worker.onerror=()=>{
    pause();
    worker?.terminate();
    worker=null;
    const draw=renderer(size);
    paint({image:new ImageData(draw(model,still),size),left:0,top:0});
  };
  fetchFrame(-1);
  return {available:true,play,pause,destroy};
}
