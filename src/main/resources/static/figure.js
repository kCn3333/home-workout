// Orthographic movement diagrams. Angles start at the downward vertical.
function joint([x,y],length,angle) {
  const rad=angle*Math.PI/180;
  return [x+length*Math.sin(rad),y+length*Math.cos(rad)];
}
function line(a,b,width,color) {
  return `<path d="M${a} L${b}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
}
const green='#6bf19e', light='#d0d6da', grey='#78818a', dark='#485058';

function dumbbell(p,angle=0) {
  return `<g transform="translate(${p}) rotate(${angle})" stroke-linecap="round">
    <path d="M-19 0H19" stroke="#afb8bf" stroke-width="6"/>
    <path d="M-14 -9V9 M14 -9V9" stroke="#656e78" stroke-width="11"/>
    <path d="M-14 -9V9 M14 -9V9" stroke="#b3bdc6" stroke-width="5"/></g>`;
}

export function illustration(item,p=0.65) {
  const id=item.id;
  const is=(...ids)=>ids.includes(id);
  const prone=is('push','plank','incline','narrow');
  const lying=is('press','neutral','triceps','floor','bridge');
  const bent=is('row','single','kick','reverse');
  const bench=is('press','neutral','triceps','fly','single','incline','seated','seatedCurl');
  const seated=is('seated','seatedCurl');
  const legs=is('goblet','squat','sumo','dead','romanian','lunge','split','calf','bridge');
  const front=is('raise','overhead','seated','reverse','shrug','sumo','fly','goblet');
  let hip=[175,232], tilt=0, drop=0;
  
  let picture=line([24,400],[416,400],3,dark);
  if(front) hip[0]=220;
  if(is('squat','goblet','sumo','dead','romanian')){
    drop=p*(is('romanian')?14:65);
    tilt=p*(is('dead','romanian')?56:24);
    hip=[front?220:180-48*p,232+drop];
  }
  if(is('lunge','split')) hip=[207,232+57*p];
  if(id==='calf') hip[1]-=18*p;
  if(bent) {hip=[130,232];tilt=63}
  if(id==='reverse'){hip=[220,232];tilt=60}
  if(seated) hip[1]=293;
  if(prone) {
    hip=[177,id==='incline'?305:id==='plank'?357:320+43*p];
    tilt=id==='incline'?57+14*p:id==='plank'?80:66+19*p;
  }
  if(lying) {hip=[225,id==='floor'?367:id==='bridge'?366-63*p:270];tilt=id==='bridge'?-90-30*p:-90}
  if(bench && id!=='fly'){
    const y=id==='single'?314:id==='incline'?290:311;
    const left=id==='single'?278:id==='incline'?243:40,right=id==='incline'||id==='single'?400:284;
    for(const x of [left+20,right-20]) picture+=line([x,y],[x,397],13,dark);
    picture+=line([left,y],[right,y],20,grey)
  }
  const shoulder=joint(hip,prone?119:121,180-tilt);
  if(front) shoulder[0]=220;
  if(id==='reverse') shoulder[1]=176;
  if(id==='shrug') shoulder[1]-=15*p;
  if(id==='fly'){
    hip=[220,318];shoulder[1]=218;
    picture+=line([220,156],[220,365],82,dark);
  }
  const head=joint(shoulder,40,180-tilt);
  if(id==='reverse')head[0]=220;
  const foot=(side)=>{
    let ankle=[hip[0]+side*14,386],knee=[ankle[0]+6,308];
    if(front){ankle=[220+side*(id==='sumo'?83:46),386];knee=[ankle[0],307+drop*.6]}
    if(legs&&!front){ankle=[180+side*9,386];knee=[ankle[0]+24*p,308+drop*.5]}
    if(is('lunge','split')){
      const step=id==='split'?1:p;
      ankle=[207+side*93*step,386];knee=[side===1?207+90*step:207-12*step,310+(side===1?-20:60)*p]
    }
    if(id==='calf'){ankle[1]-=18*p;knee=[ankle[0],308-18*p]}
    if(seated||lying){knee=[hip[0]+88+side*12,hip[1]-12];ankle=[knee[0]+14,386]}
    if(id==='floor'){knee=[302+side*9,301];ankle=[359+side*9,386]}
    if(id==='bridge'){knee=[300+side*9,289];ankle=[334+side*9,386]}
    if(prone){ankle=[36,383];knee=[106,(hip[1]+383)/2]}
    const toe=[ankle[0]+(front?side:1)*24,392];
    return line(hip,knee,35,side<0?dark:legs?green:grey)+line(knee,ankle,24,side<0?dark:id==='calf'?green:light)+line(ankle,toe,14,grey)
  };
  function arm(side){
    const base=[shoulder[0]+(front?side*32:side*5),shoulder[1]];
    let a=front?side*8:0,b=a;
    if(is('curl','hammer','seatedCurl')) {a=8;b=12+127*p}
    if(is('row','single')) {a=-82*p;b=-4*p}
    if(id==='kick'){a=-65;b=-65*p}
    if(is('raise','reverse')) a=b=side*(8+78*p);
    if(id==='front')a=b=90*p;
    if(is('overhead','seated')){a=side*(78+86*p);b=-side*172}
    if(is('press','neutral','floor')){a=100+76*p;b=180}
    if(id==='triceps'){a=183;b=180+91*p}
    if(id==='fly'){a=side*(98+42*p);b=side*(118+117*p)}
    if(is('goblet','sumo')){a=side*17;b=-side*(id==='goblet'?119:60)}
    let elbow=joint(base,60,a),hand=joint(elbow,59,b);
    if(id==='goblet') hand=[220,base[1]+30];
    if(id==='sumo') hand=[220,base[1]+106];
    if(id==='single'&&side<0){elbow=[282,229];hand=[314,300]}
    if(id==='reverse'){elbow=joint(base,55,side*(3+85*p));hand=joint(elbow,50,side*(8+68*p))}
    if(id==='bridge') {elbow=[159,365];hand=hip}
    if(prone){
      const floor=id==='incline'?273:389;
      hand=[302,floor];
      elbow=[294-56*p,(base[1]+floor)/2];
      if(id==='plank'){elbow=[292,389];hand=[352,389]}
    }
    if(side<0&&!front&&item.weights===2) {
      elbow[0]+=14;hand[0]+=18;
    }
    const back=side<0&&!front;
    const target=!legs&&!prone&&!is('press','floor','neutral','fly','bridge');
    const grip=id==='hammer'||id==='neutral'?90:0;
    return line(base,elbow,23,back?dark:target?green:light)+line(elbow,hand,17,back?grey:light)
      +(item.weights&&(side>0||item.weights===2)?dumbbell(hand,grip):'')
  }
  picture+=foot(-1)+foot(1);
  if(!front) picture+=arm(-1);
  picture+=line(hip,shoulder,front?65:46,grey)+line(hip,joint(hip,24,180-tilt),38,dark);
  picture+=line(shoulder,head,20,grey)+line(head,joint(head,10,180-tilt),42,light);
  if(!front)picture+=line(head,joint(head,21,90-tilt),10,light);
  if(is('push','incline','narrow','press','neutral','floor','fly','plank','row','single'))
    picture+=line(shoulder,joint(shoulder,35,-tilt),32,green);
  if(front)picture+=arm(-1);
  picture+=arm(1);
  return `<svg viewBox="0 -36 440 450" role="img" aria-label="Schemat ruchu">${picture}</svg>`;
}
