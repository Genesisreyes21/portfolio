import {ROUTE} from './route-data.js';
export const wrap=(v,m)=>((v%m)+m)%m;
export function createCircuit(points=ROUTE){
 const distances=[0];for(let i=1;i<=points.length;i++){const a=points[i-1],b=points[i%points.length];distances.push(distances[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));}
 const length=distances.at(-1);
 function sample(distance,lane=0){const s=wrap(distance,length);let lo=0,hi=points.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(distances[mid]<=s)lo=mid;else hi=mid-1;}const a=points[lo],b=points[(lo+1)%points.length],t=(s-distances[lo])/(distances[lo+1]-distances[lo]);const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);const width=Math.min(a[3],b[3]);const offset=Math.max(-width,Math.min(width,lane));return {x:a[0]+dx*t+dz/d*offset,y:a[1]+(b[1]-a[1])*t,z:a[2]+dz*t-dx/d*offset,heading:Math.atan2(dx,dz),width,glide:!!(a[4]||b[4]),s,index:lo};}
 function nearest(x,z){let best=Infinity,index=0;points.forEach((p,i)=>{const d=(p[0]-x)**2+(p[2]-z)**2;if(d<best){best=d;index=i;}});return distances[index];}
 return {sample,nearest,length,points,distances};
}
