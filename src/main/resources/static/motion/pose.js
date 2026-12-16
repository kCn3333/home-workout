import {X,Y,Z,add,scale,unit,along,sin,cos,sagittal,down,bend} from './geometry.js';

export const views = {
  // Camera yaw, elevation, representative phase for the thumbnail.
  push:[61,10,.62], plank:[76,7,0], narrow:[49,24,.75], incline:[65,17,.7],
  squat:[42,10,.83], sumo:[22,10,.82], goblet:[39,10,.8],
  dead:[116,10,.84], romanian:[110,12,.81], split:[55,11,.83], lunge:[60,11,.85],
  row:[122,16,.65], single:[73,24,.72], kick:[102,12,.73], reverse:[151,26,.84],
  curl:[39,10,.62], hammer:[37,10,.66], seatedCurl:[44,14,.62],
  raise:[15,9,.88], front:[54,11,.87], shrug:[-27,9,.85], calf:[139,9,.87],
  overhead:[26,10,.48], seated:[25,12,.54], press:[43,22,.35],
  neutral:[48,25,.37], fly:[25,36,.2], triceps:[60,21,.75],
  floor:[51,23,.44], bridge:[74,11,.86]
};

const sides = [-1,1];
const hinge = ['dead','romanian'];
const inclined = ['row','single','kick','reverse'];
const squat = ['squat','goblet','sumo'];
const seated = ['seated','seatedCurl'];
const supine = ['press','neutral','triceps','floor','bridge','fly'];
const push = ['push','incline','narrow','plank'];

function stance(id,p,side) {
  const wide = id==='sumo';
  const width = wide?36:squat.includes(id)?20:15;
  let ankle = [side*width,8,0];
  let heel = 0;
  let footAngle = wide?38:10;
  if (id==='calf') {
    heel=32*p;
    ankle=[side*width,8*cos(heel)+17*sin(heel),17-17*cos(heel)+8*sin(heel)];
  }
  if (seated.includes(id)) ankle=[side*22,8,46];
  if (supine.includes(id)) ankle=[side*29,8,44];
  if (id==='floor'||id==='bridge') ankle=[side*17,8,59];
  if (id==='single') ankle=[side*15,8,side<0?-22:11];
  if (id==='split'||id==='lunge') {
    const step = id==='split'?1:Math.min(p*2,1);
    footAngle=4;
    ankle=[side*13,8,24];
    if (side>0) {
      heel=step*(24+28*p);
      ankle=[side*13,8*cos(heel)+17*sin(heel),24-87*step+17*(1-cos(heel))+8*sin(heel)];
      if (id==='lunge') ankle[1]+=7*sin(180*step);
    }
  }
  return {ankle,heel,footAngle};
}

function standing(id,p) {
  let hip=[0,92,0], tilt=0;
  if (squat.includes(id)) {
    hip=[0,(id==='sumo'?88:92)-41*p,-25*p];
    tilt=(id==='goblet'?19:28)*p;
  }
  if (hinge.includes(id)) {
    const deep=id==='dead';
    hip=[0,92-(deep?32:12)*p,-(deep?28:32)*p];
    tilt=(deep?55:65)*p;
  }
  if (inclined.includes(id)) {
    hip=[0,82,-23];
    tilt=id==='single'?77:id==='reverse'?65:56;
  }
  if (id==='calf') hip=[0,92+7.5*p,8*p];
  if (seated.includes(id)) hip=[0,54,0];
  if (id==='split'||id==='lunge') {
    const step=id==='split'?1:Math.min(1,2*p);
    hip=[0,92-15*step-32*(id==='split'?p:Math.max(0,2*p-1)),24-30*step];
    tilt=10*p;
  }
  const up=sagittal(tilt);
  const shoulder=along(hip,up,54);
  const legs=sides.map(side=>{
    const foot=stance(id,p,side);
    const socket=along(hip,X,side*9);
    const direction=[side*(id==='sumo'?1.1:squat.includes(id) ? .4 : .12),0,1];
    const knee=bend(socket,foot.ankle,43,42,direction);
    return {...foot,side,socket,knee};
  });
  const bench=seated.includes(id)?{z:-17,height:45,length:69}:id==='single'?{z:60,height:45,length:65}:null;
  return {hip,shoulder,up,legs,bench};
}

function lying(id,p) {
  const floor=id==='floor'||id==='bridge';
  const height=floor?0:45;
  const shoulder=[0,height+10,-54];
  const up=sagittal(-90-(id==='bridge'?29*p:0));
  const hip=along(shoulder,up,-54);
  const legs=sides.map(side=>{
    const foot=stance(id,p,side);
    const socket=along(hip,X,side*9);
    const knee=bend(socket,foot.ankle,43,42,[side*.22,1,.6]);
    return {...foot,side,socket,knee};
  });
  return {hip,shoulder,up,legs,bench:floor?null:{z:-37,height,length:113}};
}

function prone(id,p) {
  const inclined=id==='incline', plank=id==='plank';
  const level=inclined?45:0;
  const high=level+(plank?35:66-47*p);
  const ankle=[0,17,-68];
  const tilt=90-Math.asin((high-ankle[1])/139)*180/Math.PI;
  const up=sagittal(tilt);
  const hip=along(ankle,up,85);
  const shoulder=along(hip,up,54);
  const legs=sides.map(side=>({
    side,ankle:along(ankle,X,side*9),heel:87,footAngle:0,
    socket:along(hip,X,side*9),knee:along(along(hip,X,side*9),up,-43)
  }));
  return {hip,shoulder,up,legs,bench:inclined?{z:54,height:level,length:35,width:83}:null};
}

function arm(id,p,body,side) {
  const {hip,shoulder,up}=body;
  const base=add(shoulder,[side*20,id==='shrug'?6*p:0,0]);
  let upper=unit([side*.15,-1,0]), lower=upper, grip=Z;
  let hand,elbow;
  if (['squat','lunge','split'].includes(id)) upper=lower=unit([side*.175,-1,.02]);
  if (['curl','hammer','seatedCurl'].includes(id)) {
    upper=unit([side*.12,-1,.05+.08*p]);
    lower=down(6+133*p);
    grip=id==='hammer'?sagittal(84-133*p):X;
  }
  if (['row','single','kick'].includes(id)) {
    upper=down(id==='kick'?-64:-80*p);
    lower=down(id==='kick'?8-72*p:-6*p);
    if(id==='single' && side>0) hand=[7,49,52];
  }
  if (['raise','reverse','front'].includes(id)) {
    const a=8+80*p;
    if(id==='front') {
      upper=down(a); lower=down(a+7); grip=X;
    } else {
      const start=id==='reverse'?scale([0,1,-.15],-1):[0,-1,0];
      upper=add(scale(X,side*sin(a)),scale(start,cos(a)));
      lower=unit(add(upper,[0,-.12,.28]));
      grip=id==='reverse'?unit([0,1,.25]):Z;
    }
  }
  if (['overhead','seated'].includes(id)) {
    const a=69+94*p;
    upper=[side*sin(a),-cos(a),.28*(1-p)];
    lower=[-side*sin(4+15*p),cos(4+15*p),0];
    grip=X;
  }
  if (['press','neutral','floor','fly'].includes(id)) {
    const fly=id==='fly', angle=(fly?5:id==='floor'?13:-5)+(fly?83:id==='floor'?77:95)*p;
    const spread=id==='neutral'?28:fly?82:55;
    upper=[side*sin(spread)*cos(angle),sin(angle),cos(spread)*cos(angle)];
    lower=fly?[side*cos(angle+17),sin(angle+17),.04]:[-side*(id==='neutral' ? .27 : .08)*p,1,-.06];
    grip=fly||id==='neutral'?Z:X;
  }
  if(id==='triceps') {
    upper=sagittal(-9); lower=sagittal(-9-101*p);
    grip=sagittal(81-101*p);
  }
  if(id==='goblet') hand=add(along(hip,up,43),[side*6,0,19]);
  if(id==='sumo') hand=add(shoulder,[side*4,-59,18]);
  if(id==='bridge') hand=add(hip,[side*10,10,0]);
  if(id==='dead'||id==='romanian') {
    upper=lower=unit([side*(id==='dead' ? .22 : .05),-1,.21-.18*p]);
    grip=id==='romanian'?X:Z;
  }
  if(push.includes(id)){
    const narrow=id==='narrow', plank=id==='plank', elevated=id==='incline';
    hand=[side*(narrow?14:plank?20:30),elevated?49:4,plank?shoulder[2]+33:elevated?44:62];
    if(plank) elbow=[side*20,4,shoulder[2]];
    else elbow=bend(base,hand,31,33,[side*(narrow ? .18 : .85),0,-1]);
  }
  if(hand&&!elbow) {
    const hint=id==='bridge'?[side*.7,-1,0]:[side*.35,-1,-.6];
    elbow=bend(base,hand,31,33,hint);
  }
  elbow??=along(base,unit(upper),31);
  hand??=along(elbow,unit(lower),33);
  return {base,elbow,hand,side,grip};
}

export function pose(id,p) {
  const body=push.includes(id)?prone(id,p):supine.includes(id)?lying(id,p):standing(id,p);
  body.arms=sides.map(side=>arm(id,p,body,side));
  body.front=[0,-body.up[2],body.up[1]];
  return body;
}
