// Centimetres. Y is vertical, Z points forward, X runs across the shoulders.
export const X = [1,0,0], Y = [0,1,0], Z = [0,0,1];
export const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
export const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
export const scale = (v,k) => [v[0]*k,v[1]*k,v[2]*k];
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
export const length = v => Math.sqrt(dot(v,v));
export const unit = v => scale(v,1/(length(v)||1));
export const along = (p,v,d) => add(p,scale(v,d));
export const mix = (a,b,t) => along(a,sub(b,a),t);
export const rad = angle => angle*Math.PI/180;
export const sin = a => Math.sin(rad(a));
export const cos = a => Math.cos(rad(a));
export const sagittal = a => [0,cos(a),sin(a)];
export const down = a => [0,-cos(a),sin(a)];

// The middle joint lies on a circle around the line joining the two anchors.
// A bend direction picks a point on that circle without changing bone lengths.
export function bend(start,end,upper,lower,direction) {
  const displacement = sub(end,start);
  const axis = unit(displacement);
  const distance = length(displacement);
  const offset = (distance*distance+upper*upper-lower*lower)/(2*distance);
  const outward = unit(along(direction,axis,-dot(direction,axis)));
  return along(along(start,axis,offset),outward,Math.sqrt(Math.max(0,upper*upper-offset*offset)));
}
