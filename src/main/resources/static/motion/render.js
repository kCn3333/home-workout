import {sin,cos,dot,cross,sub,unit} from './geometry.js';
import {views} from './pose.js';
import {buildModel} from './model.js';

const materials = {
  skin:[197,208,218], vest:[91,105,118], active:[67,238,140], kit:[55,64,76], rubber:[34,39,46],
  iron:[64,72,83], chrome:[190,202,214], frame:[89,98,109], edge:[132,145,159]
};

function camera(item) {
  const [yaw,pitch] = views[item.id] || [30,10];
  const right=[cos(yaw),0,sin(yaw)];
  const toward=[-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
  const top=cross(toward,right);
  return v=>[dot(v,right),-dot(v,top),dot(v,toward)];
}

function project(shape, transform) {
  const {origin,u,v,w,sections,segments,rotation}=shape;
  const [x,y,z]=transform(origin);
  const a=transform(u), b=transform(v), c=transform(w);
  const points=[];
  for(const [h,rx,rz,dx=0,dz=0] of sections) {
    for(let i=0;i<segments;i++){
      const angle=2*Math.PI*i/segments+rotation;
      const r=rx*Math.cos(angle)+dx, s=rz*Math.sin(angle)+dz;
      points.push([x+r*a[0]+h*b[0]+s*c[0],y+r*a[1]+h*b[1]+s*c[1],z+r*a[2]+h*b[2]+s*c[2]]);
    }
  }
  return points;
}

// Fit one camera to the complete motion so the athlete never changes scale mid-rep.
const frames=new Map();
export function framing(item) {
  const key=views[item.id]?item.id:"custom"+item.weights;
  if(frames.has(key)) return frames.get(key);
  const transform=camera(item);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const phase of [0,.25,.5,.75,1]){
    for(const shape of buildModel(item,phase)){
      for(const [x,y] of project(shape,transform)){
        left=Math.min(left,x); right=Math.max(right,x);
        top=Math.min(top,y); bottom=Math.max(bottom,y);
      }
    }
  }
  const framing={x:(left+right)/2,y:(top+bottom)/2,size:Math.max(right-left,bottom-top)*1.12};
  frames.set(key,framing);
  return framing;
}

function illuminate(points,segments) {
  for(let i=0;i<points.length;i++){
    const prev=i%segments===0?i+segments-1:i-1;
    const next=(i+1)%segments===0?i-segments+1:i+1;
    const tangent=sub(points[next],points[prev]);
    const vertical=sub(points[i+segments]||points[i],points[i-segments]||points[i]);
    const [x,y,z]=unit(cross(tangent,vertical));
    const key=Math.max(0,-.52*x-.72*y+.45*z);
    const rim=Math.max(0,.84*x-.47*y-.27*z);
    const shine=Math.max(0,-.31*x-.43*y+.847*z);
    points[i].push(.32+.68*key+.56*rim**3, 43*shine**18+24*(1-Math.abs(z))**4);
  }
}

// A small depth buffer keeps far arms and props behind the body in every view.
function triangle(a,b,c,material,depth,pixels,size) {
  const bx=b[0]-a[0], by=b[1]-a[1], cx=c[0]-a[0], cy=c[1]-a[1];
  const area=bx*cy-cx*by;
  if(area<=.00001)return;
  const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));
  const x1=Math.min(size-1,Math.floor(Math.max(a[0],b[0],c[0])));
  const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));
  const y1=Math.min(size-1,Math.floor(Math.max(a[1],b[1],c[1])));
  for(let y=y0;y<=y1;y++){
    let u=((x0-a[0])*cy-(y-a[1])*cx)/area;
    let v=((y-a[1])*bx-(x0-a[0])*by)/area;
    for(let x=x0;x<=x1;x++,u+=cy/area,v-=by/area){
      const w=1-u-v;
      if(u<-.00001||v<-.00001||w<-.00001) continue;
      const i=y*size+x;
      const z=w*a[2]+u*b[2]+v*c[2];
      if(z<=depth[i])continue;
      depth[i]=z;
      const light=w*a[3]+u*b[3]+v*c[3];
      const spec=w*a[4]+u*b[4]+v*c[4];
      pixels[4*i]=material[0]*light+spec;
      pixels[4*i+1]=material[1]*light+spec;
      pixels[4*i+2]=material[2]*light+spec;
      pixels[4*i+3]=255;
    }
  }
}

function contactShadows(depth,pixels,size){
  const step=Math.max(1,Math.round(size/95));
  const offsets=[step,-step,size*step,-size*step,step*(size+1),step*(size-1),-step*(size+1),-step*(size-1)];
  for(let i=step*(size+1);i<depth.length-step*(size+1);i++){
    if(depth[i]===-Infinity)continue;
    let shade=1;
    for(const offset of offsets){
      const delta=depth[i+offset]-depth[i];
      if(delta>step && delta<step*15) shade-=.065;
    }
    for(let j=4*i;j<4*i+3;j++)pixels[j]*=shade;
  }
}

export function renderer(size) {
  const depth=new Float32Array(size*size);
  const pixels=new Uint8ClampedArray(size*size*4);
  return function render(item,phase) {
    const transform=camera(item);
    const frame=framing(item);
    const zoom=size/frame.size;
    pixels.fill(0);
    depth.fill(-Infinity);
    for(const shape of buildModel(item,phase)){
      const n=shape.segments;
      const points=project(shape,transform);
      illuminate(points,n);
      for(const point of points){
        point[0]=(point[0]-frame.x)*zoom+size/2;
        point[1]=(point[1]-frame.y)*zoom+size/2;
        point[2]*=zoom;
      }
      const material=materials[shape.material];
      for(let i=n;i<points.length;i++){
        const j=i%n===0?i+n-1:i-1;
        triangle(points[j-n],points[i-n],points[i],material,depth,pixels,size);
        triangle(points[j-n],points[i],points[j],material,depth,pixels,size);
      }
    }
    contactShadows(depth,pixels,size);
    return pixels;
  };
}
