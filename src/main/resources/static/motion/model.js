import {X,Y,Z,add,sub,scale,unit,along,mix,cross,dot,length,sin,cos} from './geometry.js';
import {pose} from './pose.js';

const targets = {
  chest:['push','incline','fly','press','neutral','floor'],
  abs:['plank'], delts:['raise','overhead','seated','front','reverse'],
  biceps:['curl','seatedCurl','hammer'], triceps:['narrow','kick','triceps','push','incline'],
  traps:['shrug'], back:['single','row'], calves:['calf'],
  quads:['squat','goblet','sumo','lunge','split'], glutes:['bridge','dead','romanian'],
  hamstrings:['dead','romanian']
};

const oval = [[-1,.04],[-.92,.39],[-.72,.69],[-.45,.89],[0,1],[.45,.89],[.72,.69],[.92,.39],[1,.04]];
const solid = [[-1,.001],[-1,.91],[-.91,1],[.91,1],[1,.91],[1,.001]];

// Each profile is a stack of elliptical sections around a bone.
// The last two columns allow contours to shift independently of the skeleton.
export function buildModel(item,phase) {
  const id=item.id;
  const {hip,shoulder,up,front,legs,arms,bench}=pose(id,phase);
  const shapes=[];
  const color=(muscle,base='skin')=>targets[muscle]?.includes(id)?'active':base;

  function surface(origin,axis,width,sections,material,segments=16,rotation=0){
    const v=unit(axis);
    const u=unit(along(width,v,-dot(width,v)));
    const w=cross(u,v);
    shapes.push({origin,v,u,w,sections,material,segments,rotation});
  }
  function round(center,axis,width,size,material='skin',profile=oval,segments=12,rotation=0) {
    const [rx,ry,rz]=size;
    const sections=profile.map(([h,r])=>[h*ry,r*rx,r*rz]);
    surface(center,axis,width,sections,material,segments,rotation);
  }
  function beam(a,b,width,x,z,material) {
    round(mix(a,b,.5),sub(b,a),width,[x,length(sub(a,b))/2,z],material,solid,8,Math.PI/8);
  }
  function weight(center,axis) {
    const width=Math.abs(dot(axis,Y))>.93?X:Y;
    const ring=(d,r,h,m,n=12)=>round(along(center,axis,d),axis,width,[r,h,r],m,solid,n,Math.PI/n);
    ring(0,1.45,12,'chrome');
    for(const s of [-1,1]){
      ring(s*8,3,1.3,'chrome');
      ring(s*11,8.7,3.8,'iron',8);
      ring(s*13.8,8.3,.32,'edge',8);
      ring(s*15,6,.45,'rubber',8);
      ring(s*15.6,2.7,.3,'chrome');
      ring(s*16,1.3,.3,'iron');
    }
  }

  if(bench) {
    const {z,height,length:depth,width=30}=bench;
    const pad=[0,height-3.5,z];
    round(pad,Y,X,[width*.53,3.5,depth*.53],'iron',solid,8,Math.PI/8);
    round(along(pad,Y,-3.3),Y,X,[width*.49,.7,depth*.51],'edge',solid,8,Math.PI/8);
    for(const sign of [-1,1]){
      const foot=z+sign*depth*.34;
      beam([0,2,foot],[0,height-7,foot],X,4,4,'frame');
      beam([-24,2.5,foot],[24,2.5,foot],Z,3,2.7,'frame');
      for(const s of [-1,1]) beam([s*18,2.8,foot],[s*24,2.8,foot],Z,3.6,3,'rubber');
    }
    beam([0,35,z-depth*.47],[0,35,z+depth*.47],X,3.7,3,'frame');
  }

  // Rib cage, waist, neck and head use the same local axes for all postures.
  const torso=(x,y,z)=>along(along(along(hip,X,x),up,y),front,z);
  surface(hip,up,X,[
    [-7,9,7],[0,14,10],[9,13,9.5],[16,12,8.4],[24,13.2,9],
    [33,16,10.2],[42,18.6,11.3],[49,20,10.4],[54,18,8.5],[58,9,6],[59,5,4]
  ],'vest',24);
  round(torso(0,59,0),up,X,[5.7,10,5.6]);
  surface(torso(0,72,1.7),up,X,[
    [-11,2.7,4.2,0,2.4],[-9,5.2,6.6,0,2],[-5,7.2,8.5,0,.7],
    [0,8.1,9.1],[5,7.9,8.8],[8,6.9,7.4],[10,5.3,5.9],[11.3,3,3.6],[11.8,.2,.3]
  ],'skin',20);
  round(torso(0,70.3,10),up,X,[1.45,3.1,1.9]);
  for (const side of [-1,1]){
    round(torso(7.85*side,71,1),up,Z,[1.55,2.9,1.2]);
    round(torso(9*side,54,-2),X,front,[6.3,10,4.8],color('traps','vest'));
    if(targets.chest.includes(id)) round(torso(8.5*side,45.3,8.5),up,X,[9.3,7.8,4.2],'active');
    if(id==='plank') round(torso(11.5*side,24,3),up,X,[2.8,13.7,4.7],'active');
    round(torso(10*side,39,-6.8),up,X,[7.1,14,4.6],color('back','vest'));
    round(torso(12.1*side,32,-3),along(up,X,side*.26),X,[4.6,12,5.4],color('back','vest'));
    if(id==='plank') for(let i=0;i<4;i++){
      round(torso(side*4.05,34-i*6.4,7.3-i*.36),up,X,[4.3,4.05,2.65],color('abs','vest'));
    }
  }
  // Dark training shorts, waistband and hip panels.
  round(torso(0,0,-1),up,X,[16.2,13,11.3],'kit');
  round(torso(0,10,0),up,X,[14.4,2.7,10.6],'rubber',solid,20);
  round(torso(0,11.9,0),up,X,[14.25,.32,10.5],'edge',solid,20);

  for(const {socket,knee,ankle,side,heel,footAngle} of legs){
    const thigh=unit(sub(knee,socket));
    const shin=unit(sub(ankle,knee));
    const forward=unit(cross(thigh,X));
    const toeDirection=[side*sin(footAngle)*cos(heel),-sin(heel),cos(footAngle)*cos(heel)];
    const soleNormal=unit(cross(toeDirection,[cos(footAngle),0,-side*sin(footAngle)]));
    const shoeWidth=unit(cross(soleNormal,toeDirection));
    const shoe=(h,d)=>along(along(ankle,soleNormal,h),toeDirection,d);
    round(along(socket,front,-5),up,X,[8.6,10,7.1],color('glutes','kit'));
    surface(socket,thigh,X,[
      [0,7,8],[9,8.6,10.2],[17,8.5,9.5],[28,7.8,8.5],[37,5.8,6.2],[43,5.1,5.3],[46,3,3]
    ],'skin');
    round(along(along(socket,thigh,26),forward,4),thigh,X,[7.1,14,5.8],color('quads'));
    round(along(along(socket,thigh,24),forward,-4.5),thigh,X,[6.9,13,5],color('hamstrings'));
    surface(socket,thigh,X,[[-6,7,8],[0,8.4,10.2],[9,9.6,11],[17,9.4,10.7],[18,8.4,9]],'kit');
    round(along(socket,thigh,16.9),thigh,X,[9.55,.65,10.85],'edge',solid,16);
    round(knee,shin,X,[5.35,6.4,5.7]);
    surface(knee,shin,X,[
      [0,4.9,5.1],[6,5.4,6],[13,5.8,6.2],[21,5,5.3],[33,3.3,3.8],[42,3.1,3.5]
    ],'skin');
    round(along(along(knee,shin,14),unit(cross(X,shin)),3.3),shin,X,[5.6,11.5,4.8],color('calves'));
    round(along(ankle,shin,-5),shin,X,[3.95,6.8,4.6],'rubber',solid);
    round(shoe(-2,3),toeDirection,shoeWidth,[4.9,10,5.3],'iron');
    round(shoe(-4.2,10.5),toeDirection,shoeWidth,[5.05,9.8,3.2],'iron');
    round(shoe(-6.9,6.2),soleNormal,shoeWidth,[5.35,1.2,14.4],'edge',solid,16);
    for(const z of [6,8.1,10.2]) round(shoe(2-z*.27,z),toeDirection,shoeWidth,[3,.45,.6],'edge');
  }

  for(const {base,elbow,hand,grip,side} of arms){
    const upper=unit(sub(elbow,base));
    const lower=unit(sub(hand,elbow));
    const axis=Math.abs(dot(X,upper))>.95?Z:X;
    const wristAxis=Math.abs(dot(X,lower))>.95?Z:X;
    // Keep the biceps on the same side of the arm across elbow extension.
    const flex=['curl','hammer','seatedCurl','kick','single','row'].includes(id) ? Z : (id==='triceps' ? scale(Z,-1) : front);
    const bicep=unit(along(flex,upper,-dot(flex,upper)));
    round(along(base,upper,2),upper,axis,[7.3,9.2,7.7],color('delts'));
    round(mix(base,elbow,.51),upper,axis,[5.5,16.9,5.6]);
    round(along(mix(base,elbow,.53),bicep,3.35),upper,axis,[4.4,10,4.4],color('biceps'));
    round(along(mix(base,elbow,.48),bicep,-3.2),upper,axis,[4.6,12,4.5],color('triceps'));
    round(elbow,upper,axis,[4.6,5,4.8]);
    surface(elbow,lower,wristAxis,[
      [-2,3.1,3.4],[3,4.9,4.9],[8,5.25,5.3],[14,4.5,4.6],[25,2.8,3.2],[29,2.8,3.1]
    ],'skin');
    round(along(hand,lower,-6),lower,wristAxis,[3.45,2.6,3.7],'kit',solid);
    const palm=!item.weights || (id==='single' && side>0);
    if(palm){
      round(along(hand,lower,-2.5),lower,wristAxis,[3.1,5,3.1]);
      round(add(hand,[0,-1,3]),Z,X,[4.3,6,2.8]);
      for(let f=0;f<4;f++)round(add(hand,[f*1.77-2.65,-2.3,8.4]),Z,X,[.95,4.7-Math.abs(1-f)*.5,1.22]);
    } else {
      round(hand,lower,wristAxis,[4.2,5.9,4.5]);
      if(item.weights===2 || id==='single')weight(hand,grip);
    }
  }
  if(item.weights===1 && id!=='single'){
    weight(mix(arms[0].hand,arms[1].hand,.5),id==='goblet'?Y:X);
  }
  return shapes;
}
