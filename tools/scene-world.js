// Procedural Scooby-Doo-inspired dusk island: 60s cartoon palette, spooky castles, tiki decor.
// Everything is generated here in code (no external 3D assets) and follows the route in route-data.js.
import * as THREE from '../vendor/three/three.module.js';
import {mergeGeometries,mergeVertices} from '../vendor/three/BufferGeometryUtils.js';
const rngf=(s=>()=>(s=(s*1664525+1013904223)>>>0)/4294967296)(20260321);
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
const lam=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o}),bas=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});

export function buildWorld(scene,circuit,{avoid=[]}={}){
 const P=circuit.points.map(p=>p.slice()),N=P.length,WATER=10.6,HW=3.6,CX=8,CZ=-5;
 {const y0=P.map(p=>p[1]);for(let i=0;i<N;i++){if(P[i][4])continue;let a=0,c=0;for(let k=-8;k<=8;k++){const j=(i+k+N)%N;if(P[j][4])continue;a+=y0[j];c++}P[i][1]=a/c}}
 const root=new THREE.Group();scene.add(root);const out={root};
 const R=rngf;
 // ---------- terrain from the route ----------
 const cell=10,hash=new Map(),key=(a,b)=>a+','+b,gl=[];
 for(let i=0;i<N;i+=2){const p=P[i];if(p[4]){gl.push(p);continue}const k=key(Math.floor(p[0]/cell),Math.floor(p[2]/cell));if(!hash.has(k))hash.set(k,[]);hash.get(k).push(p)}
 function nearRoad(x,z){const cx=Math.floor(x/cell),cz=Math.floor(z/cell);let d=50,pts=[];
  for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){const ar=hash.get(key(cx+a,cz+b));if(!ar)continue;for(const p of ar){const dd=Math.hypot(p[0]-x,p[2]-z);pts.push([dd,p[1]]);if(dd<d)d=dd}}
  let y=WATER+3;if(pts.length){y=1e9;for(const q of pts)if(q[0]<d+1.6&&q[1]<y)y=q[1]}return {d,y}}
 const hashAll=new Map();P.forEach(p=>{const k=key(Math.floor(p[0]/cell),Math.floor(p[2]/cell));if(!hashAll.has(k))hashAll.set(k,[]);hashAll.get(k).push(p)});
 const roadDist=(x,z)=>{const cx=Math.floor(x/cell),cz=Math.floor(z/cell);let d=99;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const ar=hashAll.get(key(cx+a,cz+b));if(!ar)continue;for(const p of ar){const dd=Math.hypot(p[0]-x,p[2]-z);if(dd<d)d=dd}}return d};
 const near=(x,z)=>{let best=1e9,bi=0;for(let i=0;i<N;i+=3){const d=(P[i][0]-x)**2+(P[i][2]-z)**2;if(d<best){best=d;bi=i}}return bi};
 // building sites on raised hills beside the route
 const loop=(x,z)=>{const dx=x-CX,dz=z-CZ,l=Math.hypot(dx,dz)||1;return [dx/l,dz/l]};
 const siteAt=(atx,atz,out_,rad,lift,fp)=>{const i=near(atx,atz),p=P[i],[ux,uz]=loop(p[0],p[2]);let o=out_,x,z;for(let k=0;k<24;k++){x=p[0]+ux*o;z=p[2]+uz*o;if(roadDist(x,z)>=fp+11)break;o+=4}return {x,z,y:p[1]+lift,rad,ux,uz,i}};
 const sites={castle:siteAt(64,-58,30,24,3.2,17),mansion:siteAt(-40,-35,24,17,1.6,12),hut:siteAt(49,17,17,11,.4,8),hut2:siteAt(44,45,18,11,.4,8),totem:{x:CX,z:CZ,y:0,rad:0}};
 const natural=(x,z)=>{const r=Math.hypot((x-CX)/92,(z-CZ)/98);let h=WATER+4.2-17*sm(.92,1.32,r);h+=1.6*Math.sin(x*.06+1.3)*Math.cos(z*.05)+1.1*Math.sin(x*.13)*Math.sin(z*.11);
  h=lerp(h,WATER-1.6,1-sm(.22,.46,r));const di=Math.hypot(x-CX,z-CZ);h+=7*Math.exp(-di*di/70);return h};
 const nGrid=140,X0=-150,X1=170,Z0=-160,Z1=160,sx=(X1-X0)/nGrid,sz=(Z1-Z0)/nGrid,H=new Float32Array((nGrid+1)**2);
 for(let j=0;j<=nGrid;j++)for(let i=0;i<=nGrid;i++){const x=X0+i*sx,z=Z0+j*sz,nr=nearRoad(x,z),rb=nr.y-.4-.12*Math.max(0,nr.d-4.2);let h=lerp(rb,natural(x,z),sm(6,42,nr.d));
  for(const k of ['castle','mansion','hut','hut2']){const s=sites[k],d=Math.hypot(x-s.x,z-s.z);h=lerp(h,s.y,1-sm(s.rad*.55,s.rad,d))}
  if(nr.d>4.5&&gl.length){let dg=1e9;for(let g=0;g<gl.length;g+=3){const d=Math.hypot(gl[g][0]-x,gl[g][2]-z);if(d<dg)dg=d}h=lerp(h,WATER-3,1-sm(2,6.5,dg))}
  if(nr.d<4.5)h=Math.min(h,rb);H[j*(nGrid+1)+i]=h}
 const terrainAt=(x,z)=>{const fx=Math.min(nGrid-.001,Math.max(0,(x-X0)/sx)),fz=Math.min(nGrid-.001,Math.max(0,(z-Z0)/sz)),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,w=nGrid+1,Ha=H[j*w+i],Hb=H[j*w+i+1],Hc=H[(j+1)*w+i],Hd=H[(j+1)*w+i+1];
  return u+v<=1?Ha+u*(Hb-Ha)+v*(Hc-Ha):Hd+(1-u)*(Hc-Hd)+(1-v)*(Hb-Hd)};
 out.terrainAt=terrainAt;sites.castle.y=terrainAt(sites.castle.x,sites.castle.z);
 {const pos=[],idx=[];for(let j=0;j<=nGrid;j++)for(let i=0;i<=nGrid;i++)pos.push(X0+i*sx,H[j*(nGrid+1)+i],Z0+j*sz);
  for(let j=0;j<nGrid;j++)for(let i=0;i<nGrid;i++){const a=j*(nGrid+1)+i,b=a+1,c=a+nGrid+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const nrm=g.attributes.normal,col=[];for(let v=0;v<nrm.count;v++){const h=pos[v*3+1],x=pos[v*3],z=pos[v*3+2],ny=nrm.getY(v),n=.5+.5*Math.sin(x*.9)*Math.cos(z*.8);let c;
   if(h<WATER+.55)c=[.9,.76,.52];else if(h<WATER+2.4)c=[lerp(.9,.34,sm(.55,2.4,h-WATER)),lerp(.76,.58,sm(.55,2.4,h-WATER)),lerp(.52,.26,sm(.55,2.4,h-WATER))];else c=[.3+.05*n,.55-.07*n+(h>19?-.1:0),.26+.04*n];
   if(ny<.8)c=[lerp(.44,c[0],sm(.6,.8,ny)),lerp(.37,c[1],sm(.6,.8,ny)),lerp(.52,c[2],sm(.6,.8,ny))];col.push(c[0],c[1],c[2])}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const tm=new THREE.Mesh(g,lam(0xffffff,{vertexColors:true}));tm.name='terrain';root.add(tm)}


 // ---------- road ----------
 const left=i=>{const a=P[(i-1+N)%N],b=P[(i+1)%N];let fx=b[0]-a[0],fz=b[2]-a[2];const l=Math.hypot(fx,fz)||1;return [fz/l,-fx/l]};
 const ok=i=>!P[i%N][4]&&!P[(i+2)%N][4];
 function strip(o0,o1,dy,colFn,skip){const pos=[],col=[],idx=[];let v=0;
  for(let i=0;i<N;i+=2){const p=P[i],[lx,lz]=left(i),c=colFn(i);for(const o of [o0,o1]){pos.push(p[0]+lx*o,p[1]+dy,p[2]+lz*o);col.push(c[0],c[1],c[2])}}
  const n=Math.ceil(N/2);for(let k=0;k<n;k++){const i=k*2;if(!ok(i)||(skip&&skip(k)))continue;const k2=(k+1)%n,a=k*2,b=k2*2;if(Math.hypot(P[i][0]-P[b][0],P[i][2]-P[b][2])>2)continue;idx.push(k*2,k*2+1,k2*2,k*2+1,k2*2+1,k2*2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g}
 const dbl={vertexColors:true,side:THREE.DoubleSide};
 const asphalt=new THREE.Mesh(strip(-HW,HW,0,i=>{const n=.02*Math.sin(i*.37);return [.25+n,.19+n,.38+n]}),lam(0xffffff,dbl));root.add(asphalt);
 asphalt.geometry.computeBoundingBox();asphalt.name='road';
 const cA=i=>(Math.floor(i/10)%2?[.96,.92,1]:[.62,.45,.85]);
 for(const [a,b_] of [[HW,HW+.6],[-HW-.6,-HW]]){const m=new THREE.Mesh(strip(a,b_,.09,cA),lam(0xffffff,dbl));m.name='curbs';root.add(m)}
 {const m=new THREE.Mesh(strip(-.07,.07,.12,()=>[1,.95,.8],k=>k%4>1),bas(0xffffff,dbl));m.name='dashes';root.add(m)}
 {const m=new THREE.Mesh(strip(-HW-.6,HW+.6,-.95,()=>[.45,.36,.58]),lam(0xffffff,dbl));m.name='slab';root.add(m)}
 {const pos=[],idx=[];let v=0;for(let i=0;i<N-2;i+=2){if(!ok(i))continue;const a=P[i],b=P[i+2],[lx,lz]=left(i),[mx,mz]=left(i+2);for(const s of [1,-1]){const o=s*(HW+.6);pos.push(a[0]+lx*o,a[1]+.07,a[2]+lz*o,a[0]+lx*o,a[1]-.95,a[2]+lz*o,b[0]+mx*o,b[1]+.07,b[2]+mz*o,b[0]+mx*o,b[1]-.95,b[2]+mz*o);idx.push(v,v+1,v+2,v+1,v+3,v+2);v+=4}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();{const m=new THREE.Mesh(g,lam(0x7a6892,{side:THREE.DoubleSide}));m.name='skirt';root.add(m)}}
 // start/finish checkers
 {const t=cv(256,64,(x,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#2a1a3a':'#fff4e0';x.fillRect(i*16,j*16,16,16)}});const g=new THREE.Group(),p=circuit.sample(1.6);g.position.set(p.x,p.y+.14,p.z);g.rotation.y=p.heading;const m=new THREE.Mesh(new THREE.PlaneGeometry(HW*2,1.6),bas(0xffffff,{map:t}));m.name='checker';m.rotation.x=-Math.PI/2;g.add(m);root.add(g)}

 // ---------- ñandutí (Paraguayan spider-web lace) ----------
 const LACE=['#fff4e0','#e63946','#3a6fd8','#ffcc00','#ff5a8a','#22b8b0'];
 const drawLace=(x,R,hex,cx=0,cy=0)=>{x.save();x.translate(cx,cy);x.scale(R/256,R/256);x.strokeStyle=hex;x.fillStyle=hex;x.lineCap='round';x.lineJoin='round';
  x.globalAlpha=.3;x.beginPath();x.arc(0,0,246,0,6.2832);x.fill();x.globalAlpha=1;
  const ring=(r,w)=>{x.lineWidth=w;x.beginPath();x.arc(0,0,r,0,6.2832);x.stroke()};
  ring(246,8);for(let k=0;k<32;k++){const a=k/32*6.2832;x.lineWidth=5;x.beginPath();x.arc(Math.cos(a)*234,Math.sin(a)*234,12,0,6.2832);x.stroke()}
  for(const r of [196,150,104,60,26])ring(r,5);
  for(let k=0;k<24;k++){const a=k/24*6.2832;x.lineWidth=3.5;x.beginPath();x.moveTo(Math.cos(a)*26,Math.sin(a)*26);x.lineTo(Math.cos(a)*246,Math.sin(a)*246);x.stroke()}
  for(let k=0;k<12;k++){x.save();x.rotate(k/12*6.2832);x.beginPath();x.ellipse(127,0,24,9,0,0,6.2832);x.fill();x.lineWidth=4;x.beginPath();x.ellipse(173,0,16,6,0,0,6.2832);x.stroke();x.beginPath();x.ellipse(82,0,15,6,0,0,6.2832);x.fill();x.restore()}
  for(let k=0;k<24;k++){const a=(k+.5)/24*6.2832;x.beginPath();x.arc(Math.cos(a)*196,Math.sin(a)*196,9,0,6.2832);x.fill()}
  for(let k=0;k<8;k++){x.save();x.rotate(k/8*6.2832);x.beginPath();x.ellipse(36,0,22,10,0,0,6.2832);x.fill();x.restore()}
  x.beginPath();x.arc(0,0,10,0,6.2832);x.fill();x.restore()};
 const laceTex=LACE.map(c=>cv(512,512,x=>drawLace(x,256,c,256,256))),laceG=LACE.map(()=>[]);
 const laceAt=(ci,x,y,z,yaw,r,dish=.14)=>{const g=new THREE.CircleGeometry(r,40),p=g.attributes.position;for(let q=0;q<p.count;q++){const rr=Math.hypot(p.getX(q),p.getY(q))/r;p.setZ(q,rr*rr*dish*r)}g.computeVertexNormals();g.rotateY(yaw);g.translate(x,y,z);laceG[ci%6].push(g)};
 const flushLace=()=>{laceG.forEach((gs,ci)=>{if(!gs.length)return;const m=new THREE.Mesh(mergeGeometries(gs),lam(0xffffff,{map:laceTex[ci],transparent:true,side:THREE.DoubleSide}));m.name='lace';root.add(m)})};
 // ---------- baked soft contact shadows so plants, rocks and buildings sit on the ground ----------
 const contacts=[],treeSpots=[],contact=(x,z,r)=>contacts.push([x,z,r]);
 const buildContacts=()=>{const gs=[],up=new THREE.Vector3(0,1,0),q=new THREE.Quaternion(),nv=new THREE.Vector3();
  for(const [x,z,r] of contacts){const e=Math.max(.6,r*.5),hx=terrainAt(x+e,z)-terrainAt(x-e,z),hz=terrainAt(x,z+e)-terrainAt(x,z-e);nv.set(-hx/(2*e),1,-hz/(2*e)).normalize();q.setFromUnitVectors(up,nv);
   const g=new THREE.CircleGeometry(r,16);g.rotateX(-Math.PI/2);g.applyQuaternion(q);g.translate(x,terrainAt(x,z)+.07,z);gs.push(g)}
  const t=cv(128,128,x=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(20,8,30,.5)');g.addColorStop(.55,'rgba(20,8,30,.26)');g.addColorStop(1,'rgba(20,8,30,0)');x.fillStyle=g;x.fillRect(0,0,128,128)});
  if(gs.length){const m=new THREE.Mesh(mergeGeometries(gs),bas(0xffffff,{map:t,transparent:true,depthWrite:false}));m.name='contact';root.add(m)}};
 // pillars under raised road (castle viaduct) and the rope bridge across the gorge
 {const pl=[];for(let i=0;i<N;i+=18){if(P[i][4])continue;const gy=terrainAt(P[i][0],P[i][2]),drop=P[i][1]-.95-gy;if(drop>1.8){let ok2=true;for(let k=0;k<N;k+=3){const dk=Math.abs(k-i);if(dk>80&&dk<N-80&&Math.hypot(P[k][0]-P[i][0],P[k][2]-P[i][2])<5.6){ok2=false;break}}if(ok2)pl.push([P[i][0],gy,P[i][2],drop])}}
  const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(.7,.9,1,8),lam(0x6a5a80),pl.length),m=new THREE.Matrix4();pl.forEach((q,k)=>{m.compose(new THREE.Vector3(q[0],q[1]+q[3]/2,q[2]),new THREE.Quaternion(),new THREE.Vector3(1,q[3],1));im.setMatrixAt(k,m)});root.add(im)}
 {const gi=[];P.forEach((p,i)=>{if(p[4])gi.push(i)});if(gi.length){const a=gi[0]-6,b=gi[gi.length-1]+6,planks=[],pts1=[],pts2=[];
   for(let i=a;i<=b;i+=4){const p=P[i],[lx,lz]=left(i);planks.push([p[0],p[1]-.08,p[2],Math.atan2(-lz,lx)+Math.PI/2*0]);pts1.push(new THREE.Vector3(p[0]+lx*1.75,p[1]+1.05,p[2]+lz*1.75));pts2.push(new THREE.Vector3(p[0]-lx*1.75,p[1]+1.05,p[2]-lz*1.75))}
   for(let i=a+8,k=0;i<=b-8;i+=14,k++){const p=P[i],[lx,lz]=left(i),sd=k%2?-1:1;laceAt(k,p[0]+sd*lx*1.98,p[1]+.5,p[2]+sd*lz*1.98,Math.atan2(sd*lx,sd*lz),.4,.1)}
   const im=new THREE.InstancedMesh(new THREE.BoxGeometry(3.7,.12,.7),lam(0x8a5a32),planks.length),m=new THREE.Matrix4(),q=new THREE.Quaternion();
   planks.forEach((p,k)=>{const f=P[a+k*4],nx=P[Math.min(N-1,a+k*4+4)];q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(nx[0]-f[0],nx[2]-f[2]));m.compose(new THREE.Vector3(p[0],p[1],p[2]),q,new THREE.Vector3(1,1,1));im.setMatrixAt(k,m)});root.add(im);
   for(const pts of [pts1,pts2]){root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.07,6),lam(0xd8b878)));
    for(let k=0;k<pts.length;k+=2){const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,1.2,6),lam(0x5a3320));post.position.copy(pts[k]).y-=.55;root.add(post)}}}}

 // ---------- instanced scenery ----------
 const tmp=new THREE.Matrix4(),qq=new THREE.Quaternion(),ee=new THREE.Euler(),one=new THREE.Vector3(1,1,1);
 const free=(x,z,r=0)=>{if(roadDist(x,z)<8.8+r)return false;if(terrainAt(x,z)<WATER+.9)return false;for(const s of avoid)if(Math.hypot(s[0]-x,s[1]-z)<9)return false;
  for(const k of ['castle','mansion','hut','hut2']){const s=sites[k];if(Math.hypot(s.x-x,s.z-z)<s.rad*.85)return false}return true};
 // palms: bent, ringed trunks; fronds and coconuts attach exactly at the trunk top; base sunk into the ground
 {const palms=[];for(let i=0;i<N&&palms.length<170;i+=14){for(const side of [1,-1]){if(R()>.55)continue;const [lx,lz]=left(i),o=side*(7+R()*13),x=P[i][0]+lx*o,z=P[i][2]+lz*o;if(free(x,z))palms.push([x,z,3.8+R()*2.8,R()*6.28,.06+R()*.16])}}
  for(let k=0;k<45;k++){const a=R()*6.28,r=6+R()*13,x=CX+Math.cos(a)*r,z=CZ+Math.sin(a)*r;if(terrainAt(x,z)>WATER+1.2&&Math.hypot(x-CX,z-CZ)>3.5&&roadDist(x,z)>9)palms.push([x,z,4+R()*3,R()*6.28,.06+R()*.18])}
  palms.forEach(p_=>treeSpots.push([p_[0],p_[1]]));
  const colG=(g,fn)=>{const pa=g.attributes.position,a=new Float32Array(pa.count*3);for(let q=0;q<pa.count;q++){const c=fn(q,pa);a[q*3]=c[0];a[q*3+1]=c[1];a[q*3+2]=c[2]}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
  const tg=[],lgs=[],cg=[];
  for(const [x,z,h,ang,lean] of palms){const y0=terrainAt(x,z)-.5,H=h+.5,bx=Math.cos(ang)*lean*H,bz=Math.sin(ang)*lean*H;contact(x,z,1.7);
   const g=new THREE.CylinderGeometry(.13,.3,1,7,8,true),pa=g.attributes.position;
   for(let q=0;q<pa.count;q++){const t=pa.getY(q)+.5,rr=(1+.07*Math.sin(t*34))*(1+.5*Math.pow(1-t,3));pa.setXYZ(q,pa.getX(q)*rr+x+bx*t*t,t*H+y0,pa.getZ(q)*rr+z+bz*t*t)}
   tg.push(colG(g,(q,p_)=>{const t=Math.min(1,Math.max(0,(p_.getY(q)-y0)/H));return [lerp(.3,.5,t),lerp(.2,.34,t),lerp(.12,.2,t)]}));
   const top=new THREE.Vector3(x+bx,y0+H,z+bz);
   for(let f=0;f<9;f++){const L=.9+R()*.45,g2=new THREE.PlaneGeometry(3.4*L,1.0,7,1),lp=g2.attributes.position;
    for(let q=0;q<lp.count;q++){const t=(lp.getX(q)+1.7*L)/(3.4*L),w=lp.getY(q)*(1-.7*t)*(1+.35*Math.sin(t*14)*.0);lp.setXYZ(q,t*3.4*L,-t*t*(1.0+R()*0+.9)+.25*Math.sin(t*3.14)*.8,w)}
    g2.rotateZ(.25+R()*.3);g2.rotateY(ang+f*(6.2832/9)+R()*.25);g2.translate(top.x,top.y-.05,top.z);
    lgs.push(colG(g2,(q,p_)=>{const d=Math.hypot(p_.getX(q)-top.x,p_.getZ(q)-top.z)/(3.4*L),hh=.3+R()*0;return [lerp(.1,.32,d),lerp(.32,.6,d),lerp(.12,.2,d)]}))}
   for(let q=0;q<4;q++){const c=new THREE.SphereGeometry(.17,6,4);c.translate(top.x+Math.cos(q*1.6)*.28,top.y-.32,top.z+Math.sin(q*1.6)*.28);cg.push(colG(c,()=>[.28,.17,.08]))}}
  if(tg.length){for(const [gs,nm,dbl_] of [[tg,'palmTrunks',false],[lgs,'palmFronds',true],[cg,'coconuts',false]]){const m=new THREE.Mesh(mergeGeometries(gs),lam(0xffffff,{vertexColors:true,side:dbl_?THREE.DoubleSide:THREE.FrontSide}));m.name=nm;root.add(m)}}}
 // ---------- Tajy (pink lapacho), Paraguay's national tree ----------
 {const placed=[],pinks=[[1,.35,.64],[.98,.26,.58],[1,.52,.74],[.92,.2,.5],[1,.66,.82]],tg=[],bg=[],pg=[];
  const paint=(g,fn)=>{const pa=g.attributes.position,a=new Float32Array(pa.count*3);for(let q=0;q<pa.count;q++){const c=fn(q,pa);a[q*3]=c[0];a[q*3+1]=c[1];a[q*3+2]=c[2]}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
  const bark=()=>[.42,.34,.28],hs=(a,b,c)=>{const v=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return v-Math.floor(v)};
  for(let tries=0;tries<600&&placed.length<30;tries++){const i=Math.floor(R()*N);if(P[i][4])continue;const [lx,lz]=left(i),o=(R()>.5?1:-1)*(12+R()*16),x=P[i][0]+lx*o,z=P[i][2]+lz*o;
   if(!free(x,z,3)||placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<11)||treeSpots.some(q=>Math.hypot(q[0]-x,q[1]-z)<4))continue;placed.push([x,z]);
   const y0=terrainAt(x,z)-.5,H=5+R()*3,ang=R()*6.28,lean=.04+R()*.07,bx=Math.cos(ang)*lean*H,bz=Math.sin(ang)*lean*H;contact(x,z,1.2);contact(x,z,4.4);
   const trunk=new THREE.CylinderGeometry(.2,.38,H,7,6,true),pa=trunk.attributes.position;
   for(let q=0;q<pa.count;q++){const t=pa.getY(q)/H+.5,fl=1+.5*Math.pow(1-t,3);pa.setXYZ(q,pa.getX(q)*fl+x+bx*t*t,t*H+y0,pa.getZ(q)*fl+z+bz*t*t)}
   tg.push(paint(trunk,bark));const top=new THREE.Vector3(x+bx,y0+H,z+bz),ends=[new THREE.Vector3(top.x,top.y+1.5,top.z)];
   for(let b=0;b<5;b++){const a=ang+b*1.2566+R()*.4,len=1.9+R()*1.3,tl=.8+R()*.3,by=top.y-.7-R()*.5,lb=new THREE.CylinderGeometry(.06,.14,len,5);lb.translate(0,len/2,0);lb.rotateZ(tl);lb.rotateY(a);lb.translate(top.x,by,top.z);tg.push(paint(lb,bark));
    ends.push(new THREE.Vector3(top.x-Math.sin(tl)*len*Math.cos(a),by+Math.cos(tl)*len,top.z+Math.sin(tl)*len*Math.sin(a)))}
   ends.forEach((e,ei)=>{for(let k=0;k<5;k++){const r=.85+R()*.75;let g=new THREE.IcosahedronGeometry(1,1);g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g);g.scale(r,r*.78,r);const pp=g.attributes.position;
     for(let q=0;q<pp.count;q++){const j=1+.2*(hs(pp.getX(q),pp.getY(q),pp.getZ(q)+k)-.5);pp.setXYZ(q,pp.getX(q)*j,pp.getY(q)*j,pp.getZ(q)*j)}
     g.computeVertexNormals();g.translate(e.x+(R()-.5)*1.7,e.y+(R()-.3)*1.1,e.z+(R()-.5)*1.7);const base=pinks[Math.floor(R()*5)];
     bg.push(paint(g,(q,p_)=>{const s_=.86+.28*hs(p_.getX(q),p_.getY(q),p_.getZ(q)),up=Math.min(1,Math.max(0,(p_.getY(q)-top.y)/4))*.12;return [Math.min(1,base[0]*s_+up),Math.min(1,base[1]*s_+up),Math.min(1,base[2]*s_+up)]}))}});
   for(let q=0;q<22;q++){const a=R()*6.28,d=Math.sqrt(R())*4.6,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;if(terrainAt(px,pz)<WATER+.6||roadDist(px,pz)<5.2)continue;const dg=new THREE.CircleGeometry(.14,6);dg.rotateX(-Math.PI/2);dg.translate(px,terrainAt(px,pz)+.08,pz);const c=pinks[Math.floor(R()*5)];pg.push(paint(dg,()=>c))}}
  for(const [gs,nm,two] of [[tg,'tajyTrunks',false],[bg,'tajyBlossoms',false],[pg,'tajyPetals',true]])if(gs.length){const m=new THREE.Mesh(mergeGeometries(gs),lam(0xffffff,{vertexColors:true,side:two?THREE.DoubleSide:THREE.FrontSide}));m.name=nm;root.add(m)}
  out.tajy=placed.length}
 // ñandutí banner posts along the road
 {let k=0;for(let i=60;i<N-70;i+=105){if(P[i][4]||P[(i+30)%N][4]||P[(i-30+N)%N][4])continue;const [lx,lz]=left(i),sd=k%2?-1:1,x=P[i][0]+lx*sd*(HW+2.9),z=P[i][2]+lz*sd*(HW+2.9);k++;
   if(roadDist(x,z)<5.9||terrainAt(x,z)<WATER+.9||avoid.some(q=>Math.hypot(q[0]-x,q[1]-z)<10))continue;
   contact(x,z,1);const gy=terrainAt(x,z)-.5,cy=gy+5.4,pm=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,cy-gy,6),lam(0x4a2c1c));pm.position.set(x,(cy+gy)/2,z);root.add(pm);
   laceAt(k,x-lx*sd*.12,cy,z-lz*sd*.12,Math.atan2(-sd*lx,-sd*lz),1.45,.18)}}
 // rocks
 {const rk=[];for(let k=0;k<120;k++){const a=R()*6.28,r=R()*105,x=CX+Math.cos(a)*r*.95,z=CZ+Math.sin(a)*r;const h=terrainAt(x,z);if(h>WATER-1.2&&h<WATER+6&&roadDist(x,z)>9)rk.push([x,h,z,.7+R()*2,R()*6])}
  const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),lam(0xffffff,{flatShading:true}),rk.length),c=new THREE.Color();rk.forEach((r,k)=>{contact(r[0],r[2],r[3]*1.4);ee.set(R(),r[4],R());qq.setFromEuler(ee);tmp.compose(new THREE.Vector3(r[0],r[1]+r[3]*.2,r[2]),qq,new THREE.Vector3(r[3],r[3]*.7,r[3]));im.setMatrixAt(k,tmp);c.setHSL(.75,.15,.28+R()*.14);im.setColorAt(k,c)});root.add(im)}
 // torches + flowers
 {const tp=[];for(let i=30,k=0;i<N;i+=90,k++){if(P[i][4]||P[(i+60)%N][4])continue;const [lx,lz]=left(i),o=(k%2?-1:1)*(HW+1.5);tp.push([P[i][0]+lx*o,terrainAt(P[i][0]+lx*o,P[i][2]+lz*o)-.35,P[i][2]+lz*o])}
  const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.08,.11,2,6),lam(0x5a3320),tp.length),fl=new THREE.InstancedMesh(new THREE.ConeGeometry(.22,.6,8),bas(0xffa626),tp.length);
  tp.forEach((p,k)=>{contact(p[0],p[2],.9);tmp.makeTranslation(p[0],p[1]+1,p[2]);poles.setMatrixAt(k,tmp);tmp.makeTranslation(p[0],p[1]+2.25,p[2]);fl.setMatrixAt(k,tmp);const s=new THREE.Object3D();s.name='torch';s.userData.size=2.8;s.position.set(p[0],p[1]+2.3,p[2]);root.add(s)});root.add(poles,fl)}
 out.pending=Promise.resolve();
 const flowerGeo=(petalHex)=>{const parts=[],paint=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let q=0;q<n;q++){a[q*3]=c.r;a[q*3+1]=c.g;a[q*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');parts.push(g)};
  const st=new THREE.CylinderGeometry(.022,.032,.56,5);st.translate(0,.28,0);paint(st,0x2f8a3a);
  for(const [a,d] of [[0,.3],[3.3,.2]]){const lf=new THREE.SphereGeometry(.1,6,4);lf.scale(1.8,.22,.7);lf.rotateZ(.5);lf.rotateY(a);lf.translate(Math.cos(a)*.1,d,Math.sin(a)*-.1);paint(lf,0x3a9a44)}
  for(let k=0;k<5;k++){const p=new THREE.SphereGeometry(.13,6,4);p.scale(1,.32,1.7);p.translate(0,0,.17);p.rotateX(-.4);p.rotateY(k*1.2566);p.translate(0,.56,0);paint(p,petalHex)}
  const c=new THREE.SphereGeometry(.07,6,4);c.translate(0,.6,0);paint(c,0xffcc00);return mergeGeometries(parts)};
 {const gs=[],cols=[0xfb6a0a,0xff5a8a,0x22b8b0,0xffa000];
  for(let i=10;i<N;i+=22){if(P[i][4])continue;const [lx,lz]=left(i),side=R()>.5?1:-1,o=side*(HW+1.8+R()*3.2),cx=P[i][0]+lx*o,cz=P[i][2]+lz*o;if(terrainAt(cx,cz)<WATER+.8||roadDist(cx,cz)<5.6)continue;
   for(let q=0;q<2;q++){const x=cx+(R()-.5)*.9,z=cz+(R()-.5)*.9;if(roadDist(x,z)<5.5)continue;const g=flowerGeo(cols[Math.floor(R()*4)]),sc=1.1+R()*.9;g.scale(sc,sc,sc);g.rotateY(R()*6.28);g.translate(x,terrainAt(x,z)-.12,z);gs.push(g);contact(x,z,.55)}}
  if(gs.length){const m=new THREE.Mesh(mergeGeometries(gs),lam(0xffffff,{vertexColors:true}));m.name='flowers';root.add(m)}}

 // ---------- building blocks ----------
 const winPos=[],winDummy=new THREE.Object3D();
 const win=(bx,by,bz,rot,lx,ly,lz,fa)=>{const c=Math.cos(rot),s=Math.sin(rot);winDummy.position.set(bx+lx*c+lz*s,by+ly,bz-lx*s+lz*c);winDummy.rotation.set(0,rot+fa,0);winDummy.updateMatrix();winPos.push(winDummy.matrix.clone())};
 const wallWins=(bx,by,bz,rot,w,d,y0,rows,cx,cz,dy=1.9)=>{for(let r=0;r<rows;r++){for(let c=0;c<cx;c++){const lx=(c+.5)/cx*w-w/2;if(R()>.2){win(bx,by,bz,rot,lx,y0+r*dy,d/2+.04,0);win(bx,by,bz,rot,lx,y0+r*dy,-d/2-.04,Math.PI)}}
  for(let c=0;c<cz;c++){const lz=(c+.5)/cz*d-d/2;if(R()>.2){win(bx,by,bz,rot,w/2+.04,y0+r*dy,lz,Math.PI/2);win(bx,by,bz,rot,-w/2-.04,y0+r*dy,lz,-Math.PI/2)}}}};
 const place=(o,x,y,z,r=0)=>{o.position.set(x,y,z);o.rotation.y=r;root.add(o);return o};
 const stone=lam(0x7d6c9e),stone2=lam(0x62528a),roofM=lam(0x6a3aa0),woodM=lam(0x4a2c1c);
 const cyl=(g,r0,r1,h,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,12),m);o.position.set(x,y,z);g.add(o);return o};
 const box=(g,w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
 const cone=(g,r,h,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),m);o.position.set(x,y,z);g.add(o);return o};
 const lightAt=(x,y,z,i)=>{const l=new THREE.Object3D();l.name='light';l.userData.i=i;l.position.set(x,y,z);root.add(l)};
 const faceTex=cv(128,128,(x,w)=>{x.fillStyle='#7a4222';x.fillRect(0,0,w,w);x.fillStyle='#e2882b';x.fillRect(0,20,w,10);x.fillRect(0,98,w,10);x.fillStyle='#fff3d8';for(const e of [34,94]){x.beginPath();x.arc(e,52,15,0,6.3);x.fill();x.fillStyle='#2a1208';x.beginPath();x.arc(e,54,7,0,6.3);x.fill();x.fillStyle='#fff3d8'}
  x.fillStyle='#2a1208';x.fillRect(54,60,20,22);x.fillRect(26,92,76,18);x.fillStyle='#fff3d8';for(let i=0;i<6;i++)x.fillRect(30+i*12,92,8,9);x.strokeStyle='#2a1208';x.lineWidth=5;x.beginPath();x.moveTo(18,34);x.lineTo(50,28);x.moveTo(110,34);x.lineTo(78,28);x.stroke()});
 const totem=(x,y,z,s,r)=>{contact(x,z,1.6*s);const g=new THREE.Group(),fm2=lam(0xffffff,{map:faceTex}),colors=[0xffffff,0xffb060,0xff6a9a];for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,1.5),i===1?lam(0xb8e04a,{map:faceTex}):fm2);b.position.y=.75+i*1.5;g.add(b)}
  box(g,3.2,.45,.5,woodM,0,2.3,0);cone(g,.7,1.2,lam(0xff6a9a),0,5.1,0);cone(g,.45,.9,lam(0xffcc00),-.6,4.9,0).rotation.z=.4;cone(g,.45,.9,lam(0xffcc00),.6,4.9,0).rotation.z=-.4;g.scale.setScalar(s);return place(g,x,y,z,r)};
 const ghostTex=cv(128,160,(x,w,h)=>{x.fillStyle='rgba(255,255,255,.93)';x.beginPath();x.moveTo(14,150);x.lineTo(14,60);x.quadraticCurveTo(14,8,64,8);x.quadraticCurveTo(114,8,114,60);x.lineTo(114,150);for(let i=0;i<4;i++)x.quadraticCurveTo(114-i*25-12,125,114-(i+1)*25,150);x.fill();x.fillStyle='#2a1a3a';x.beginPath();x.ellipse(46,62,8,12,0,0,6.3);x.ellipse(82,62,8,12,0,0,6.3);x.fill();x.beginPath();x.ellipse(64,92,10,14,0,0,6.3);x.fill();x.fillStyle='rgba(255,150,170,.6)';x.beginPath();x.arc(30,84,7,0,6.3);x.arc(98,84,7,0,6.3);x.fill()});

 // castle (Experience side)
 {contact(sites.castle.x,sites.castle.z,15);const s=sites.castle,g=new THREE.Group();box(g,16,13,11,stone,0,6.5,0);box(g,18,1,13,stone2,0,.5,0);
  for(const [x,z] of [[-8,-5.5],[8,-5.5],[-8,5.5],[8,5.5]]){cyl(g,2.3,2.6,18,stone2,x,9,z);cone(g,3.3,6.5,roofM,x,21.2,z);const f=box(g,.1,1.6,1,lam(0xff5a8a),x,25.8,z);f.position.x+=.5}
  cyl(g,2.8,3,13,stone,0,19.5,0);cone(g,3.8,8.5,roofM,0,30.2,0);
  for(let i=0;i<22;i++){const a=i/22,x=a<.5?-8+a*2*16:8-(a-.5)*2*16;box(g,1,1.1,1,stone,x,13.5,i%2?5.8:-5.8)}
  box(g,3.4,5,.5,lam(0x1e1230),0,2.5,5.7);box(g,2.8,.4,.6,lam(0xffa03a),0,5.2,5.8);
  place(g,s.x,s.y,s.z,Math.atan2(-s.ux,-s.uz));
  const r=Math.atan2(-s.ux,-s.uz);wallWins(s.x,s.y,s.z,r,14.4,11.1,4.2,3,5,3);for(let k=0;k<5;k++)win(s.x,s.y,s.z,r,0,17+k*2.2,2.9,0),win(s.x,s.y,s.z,r,0,17+k*2.2,-2.9,Math.PI);
  lightAt(s.x+s.ux*-9,s.y+8,s.z+s.uz*-9,60)}
 // haunted mansion (Projects side)
 {contact(sites.mansion.x,sites.mansion.z,10.5);const s=sites.mansion,g=new THREE.Group(),wallM=lam(0x5d4a7e),sh=new THREE.Shape();sh.moveTo(-6,0);sh.lineTo(6,0);sh.lineTo(0,4.6);sh.lineTo(-6,0);
  box(g,14,7,9,wallM,0,3.5,0);const rg=new THREE.ExtrudeGeometry(sh,{depth:14.6,bevelEnabled:false});rg.translate(0,0,-7.3);rg.rotateY(Math.PI/2);const rf=new THREE.Mesh(rg,lam(0x2f2050));rf.position.y=7;g.add(rf);
  cyl(g,2.1,2.3,12,wallM,-6,6,3.2);cone(g,3,5,lam(0x2f2050),-6,14.5,3.2);box(g,1.2,3,1.2,stone2,4.2,9,-1);box(g,5.4,.3,3.2,woodM,0,.4,5.8);for(const x of [-2.4,2.4])box(g,.3,3.4,.3,woodM,x,2,7.2);box(g,1.6,3,.2,lam(0xffa03a),0,1.6,4.55);
  place(g,s.x,s.y,s.z,Math.atan2(-s.ux,-s.uz));const r=Math.atan2(-s.ux,-s.uz);wallWins(s.x,s.y,s.z,r,12,9,3.2,2,3,2,2.3);win(s.x,s.y,s.z,r,-6,8,5.4,0);win(s.x,s.y,s.z,r,-6,11,5.4,0);lightAt(s.x-s.ux*-6,s.y+4,s.z-s.uz*-6,35);
  // dead trees + gravestones + ghosts
  for(let k=0;k<4;k++){const a=R()*6.28,x=s.x+Math.cos(a)*(11+R()*4),z=s.z+Math.sin(a)*(11+R()*4);if(terrainAt(x,z)<WATER+1)continue;const t=new THREE.Group();cyl(t,.18,.35,4.5,woodM,0,2.2,0);for(let b=0;b<4;b++){const br=cyl(t,.05,.14,2,woodM,Math.cos(b*1.6)*.7,3.2+b*.35,Math.sin(b*1.6)*.7);br.rotation.z=Math.cos(b*1.6)*.9;br.rotation.x=-Math.sin(b*1.6)*.9}place(t,x,terrainAt(x,z),z,R()*6)}
  for(let k=0;k<8;k++){const x=s.x+s.ux*-3+(k%4)*1.8-3,z=s.z+s.uz*-3+Math.floor(k/4)*2.4+9;const gs=new THREE.Mesh(new THREE.BoxGeometry(.8,1.2,.25),lam(0x8a82a0));gs.position.set(x+(R()-.5),terrainAt(x,z)+.55,z);gs.rotation.set((R()-.5)*.2,R()*.6,(R()-.5)*.25);root.add(gs)}}
 // tiki huts (Articles + About sides)
 const hut=s=>{contact(s.x,s.z,5.8);const g=new THREE.Group();for(const [x,z] of [[-3,-3],[3,-3],[-3,3],[3,3]])cyl(g,.25,.3,2.8,woodM,x,1.4,z);box(g,7.4,.35,7.4,lam(0x8a5a32),0,2.8,0);box(g,5.4,2.6,5.4,lam(0x7a4a2a),0,4.3,0);box(g,1.4,2,.2,lam(0xffa03a),0,3.9,2.75);
  const r=cone(g,5.2,3.8,lam(0xd8aa5a),0,7.5,0);r.geometry=new THREE.ConeGeometry(5.2,3.8,10);for(let k=0;k<16;k++){const a=k/16*6.28,b=new THREE.Mesh(new THREE.SphereGeometry(.16,6,6),bas(0xffe08a));b.position.set(Math.cos(a)*4.7,5.9,Math.sin(a)*4.7);g.add(b)}
  for(const [x,c] of [[3.8,0xff6a9a],[4.6,0xffcc00]]){const sb=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),lam(c));sb.scale.set(.32,1.7,.08);sb.position.set(x,1.8,3.4);sb.rotation.z=-.14;g.add(sb)}
  {const rr=Math.atan2(-s.ux,-s.uz),cs=Math.cos(rr),sn=Math.sin(rr),y0=terrainAt(s.x,s.z);for(let k=0;k<10;k++){const th=k/10*6.2832,qx=Math.sin(th)*4.15,qz=Math.cos(th)*4.15;laceAt(k,s.x+qx*cs+qz*sn,y0+4.9,s.z-qx*sn+qz*cs,th+rr,.52,.1)}}
  place(g,s.x,terrainAt(s.x,s.z),s.z,Math.atan2(-s.ux,-s.uz));const r2=Math.atan2(-s.ux,-s.uz);lightAt(s.x,terrainAt(s.x,s.z)+4.6,s.z,18)};
 hut(sites.hut);hut(sites.hut2);
 totem(CX,terrainAt(CX,CZ)-.2,CZ,1.7,.6);{const tx=sites.hut.x+sites.hut.ux*-10+6,tz=sites.hut.z-6;if(roadDist(tx,tz)>9)totem(tx,terrainAt(tx,tz),tz,1,0)}
 {const gp=circuit.sample(7),hd=gp.heading,lx=Math.cos(hd),lz=-Math.sin(hd),g=new THREE.Group(),gy=gp.y,o=HW+1.9,PW=2*o-1.2,PH=PW/3.2,CL=4.1;
  const sign=cv(1024,320,(x,w,h)=>{x.fillStyle='#5a3320';x.fillRect(0,0,w,h);for(let q=0;q<46;q++){x.strokeStyle=q%2?'rgba(0,0,0,.10)':'rgba(255,200,140,.07)';x.lineWidth=2+R()*3;x.beginPath();const y=R()*h;x.moveTo(0,y);x.bezierCurveTo(w*.3,y+R()*8-4,w*.6,y+R()*8-4,w,y+R()*6-3);x.stroke()}
   x.fillStyle='#3a1f12';x.fillRect(0,0,w,14);x.fillRect(0,h-14,w,14);x.fillRect(0,0,14,h);x.fillRect(w-14,0,14,h);for(const [a,b] of [[40,40],[w-40,40],[40,h-40],[w-40,h-40]])drawLace(x,30,'#f2d38c',a,b);
   x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
   for(const [t,y,f,c] of [['Welcome to my',100,86,'#fff0d0'],['Portfolio',232,128,'#ffcf6a']]){x.font=f+'px Chango, Fredoka, sans-serif';x.lineWidth=14;x.strokeStyle='#2a1208';x.strokeText(t,512,y);x.fillStyle=c;x.fillText(t,512,y)}});
  for(const s of [1,-1]){const wx=gp.x+lx*s*o,wz=gp.z+lz*s*o,base=Math.min(gy,terrainAt(wx,wz))-.8,top=gy+CL+PH+1.2,hgt=top-base;cyl(g,.55,.72,hgt,woodM,s*o,base-gy+hgt/2,0);
   for(const y of [1.2,CL+PH/2]){const t=new THREE.Mesh(new THREE.TorusGeometry(.62,.1,6,14),lam(0xd8b878));t.rotation.x=Math.PI/2;t.position.set(s*o,y,0);g.add(t)}
   cone(g,.95,.9,lam(0x3a1f12),s*o,top+.4,0);
   box(g,.7,.9,.7,bas(0xffc060),s*(o-1.05),CL-.2,0);const gs=new THREE.Object3D();gs.name='torch';gs.userData.size=4;gs.position.set(s*(o-1.05),CL-.2,0);g.add(gs);
   for(const [dz,rot] of [[.34,0],[-.34,Math.PI]]){const fg=flowerGeo(0xff5a8a);fg.rotateX(rot?-Math.PI/2:Math.PI/2);fg.scale(2.2,2.2,2.2);const fm_=new THREE.Mesh(fg,lam(0xffffff,{vertexColors:true}));fm_.position.set(s*(PW/2-.5),CL+.5,dz);g.add(fm_)}}
  {const cH=Math.cos(hd),sH=Math.sin(hd),W=(qx,qy,qz)=>[gp.x+qx*cH+qz*sH,gy+qy,gp.z-qx*sH+qz*cH];
   for(const s of [1,-1]){const [wx,wy,wz]=W(s*(o-.66),2.3,0);laceAt(s>0?1:2,wx,wy,wz,Math.atan2(-s*lx,-s*lz),.95,.14)}
   for(let j=0;j<6;j++){const [wx,wy,wz]=W(-PW/2+PW/12*(1+2*j),CL-.42,0);laceAt(j,wx,wy,wz,hd,.36,.1)}}
  const pm=[woodM,woodM,woodM,woodM,bas(0xffffff,{map:sign}),bas(0xffffff,{map:sign})];const pl=new THREE.Mesh(new THREE.BoxGeometry(PW,PH,.5),pm);pl.position.y=CL+PH/2;g.add(pl);
  place(g,gp.x,gy,gp.z,hd)}
 buildContacts();flushLace();
 // windows
 {const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(.8,1.3),bas(0xffcf6a,{side:THREE.DoubleSide}),winPos.length);winPos.forEach((m,k)=>im.setMatrixAt(k,m));root.add(im)}
 
 // ---------- mountains: fluted volcanic peaks, lush green to dark basalt ----------
 {const defs=[],okSpot=(x,z,rr)=>roadDist(x,z)>rr*.6+22&&Object.values(sites).every(q=>!q.rad||Math.hypot(q.x-x,q.z-z)>rr*.6+q.rad+10);
  const place_=(n,d0,d1,r0,r1,h0,h1)=>{for(let k=0;k<n;k++){for(let t=0;t<40;t++){const a=R()*6.283,d=d0+R()*(d1-d0),rr=r0+R()*(r1-r0),x=CX+Math.cos(a)*d*1.05,z=CZ+Math.sin(a)*d;if(okSpot(x,z,rr)&&defs.every(q=>Math.hypot(q[0]-x,q[1]-z)>(q[2]+rr)*.55)){defs.push([x,z,rr,h0+R()*(h1-h0),7+Math.floor(R()*7),R()*100]);break}}}};
  place_(10,250,340,80,120,70,140);place_(9,190,235,48,75,36,70);place_(8,330,430,100,150,90,160);
  const pos=[],col=[],idx=[];let v=0;const nT=96,nR=28,nz=(a,b,k)=>Math.sin(a*k+b*1.7)+.5*Math.sin(a*k*2.3-b*3.1)+.25*Math.sin(a*k*4.7+b*5.3);
  for(const [mx,mz,Rr,Hh,fl,sd] of defs){const base=v;for(let j=0;j<=nR;j++){const rr=j/nR;for(let k=0;k<=nT;k++){const th=k/nT*6.2832;
    const prof=Math.pow(1-rr,1.75)+.06*Math.pow(1-rr,.6);const flute=1+.17*Math.sin(th*fl+1.3*Math.sin(th*2+sd))*Math.pow(rr,.55)+.07*Math.sin(th*(fl*2+1)+sd)*rr;
    const rid=.07*nz(th,rr*6+sd,3)*(1-rr)+.04*nz(th,rr*11,7)*(1-rr);let h=Hh*Math.max(0,prof)*(flute+rid)-1.5*rr;if(j===nR)h=-3;
    const x=mx+Math.cos(th)*rr*Rr*(1+.08*Math.sin(th*3+sd)),z=mz+Math.sin(th)*rr*Rr*(1+.08*Math.cos(th*2+sd));pos.push(x,h,z);
    const t=h/Hh,st=.5+.5*Math.sin(th*fl+1.3*Math.sin(th*2+sd)),shade=.82+.3*st;let c;
    if(h<2)c=[.82,.72,.5];else if(t<.2)c=[.2,.46,.24];else if(t<.5)c=[lerp(.2,.27,sm(.2,.5,t)),lerp(.46,.5,sm(.2,.5,t)),lerp(.24,.27,sm(.2,.5,t))];else if(t<.8)c=[lerp(.27,.36,sm(.5,.8,t)),lerp(.5,.4,sm(.5,.8,t)),lerp(.27,.36,sm(.5,.8,t))];else c=[lerp(.36,.46,sm(.8,1,t)),lerp(.4,.4,sm(.8,1,t)),lerp(.36,.5,sm(.8,1,t))];
    col.push(Math.min(1,c[0]*shade),Math.min(1,c[1]*shade),Math.min(1,c[2]*shade));v++}}
   for(let j=0;j<nR;j++)for(let k=0;k<nT;k++){const a=base+j*(nT+1)+k,b=a+1,c=a+nT+1,d=c+1;idx.push(a,b,c,b,d,c)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,lam(0xffffff,{vertexColors:true,flatShading:false}));m.name='mountains';root.add(m);out.mountains=defs.length}
 out.sites=sites;out.roadDist=roadDist;
 // bake instanced meshes into plain merged meshes so the exported glb needs no extension
 {const ims=[];root.traverse(o=>{if(o.isInstancedMesh)ims.push(o)});const mm=new THREE.Matrix4(),cc=new THREE.Color();
  for(const im of ims){if(!im.count){im.parent.remove(im);continue}const gs=[];for(let i=0;i<im.count;i++){im.getMatrixAt(i,mm);const g=im.geometry.clone().applyMatrix4(mm);const n=g.attributes.position.count,arr=new Float32Array(n*3);if(im.instanceColor)im.getColorAt(i,cc);else cc.set(1,1,1);for(let q=0;q<n;q++){arr[q*3]=cc.r;arr[q*3+1]=cc.g;arr[q*3+2]=cc.b}g.setAttribute('color',new THREE.BufferAttribute(arr,3));gs.push(g)}
   const mat=im.material.clone();mat.vertexColors=true;const mesh=new THREE.Mesh(mergeGeometries(gs),mat);mesh.name=im.name||'baked';im.parent.add(mesh);im.parent.remove(im)}}
return out;
}
