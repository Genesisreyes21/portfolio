// Runtime atmosphere for the baked island (assets/world.glb): sky, moon, reflective water, glows, lights, shadows.
import * as THREE from '../vendor/three/three.module.js';
const lerp=(a,b,t)=>a+(b-a)*t;
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
// tileable ripple normal map, generated from summed sine waves (no image file needed)
function rippleNormals(n=256){const rnd=(s=>()=>(s=(s*1664525+1013904223)>>>0)/4294967296)(5),waves=[];for(let i=0;i<9;i++)waves.push([1+Math.floor(rnd()*6),1+Math.floor(rnd()*6),.4+rnd()*.6,rnd()*6.28,rnd()>.5?1:-1]);
 const h=(x,y)=>{let v=0;for(const [fx,fy,a,ph,sg] of waves)v+=a*Math.sin((fx*x+sg*fy*y)*6.2832/n+ph);return v};
 const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),img=x.createImageData(n,n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const dx=(h(i+1,j)-h(i-1,j))*.9,dy=(h(i,j+1)-h(i,j-1))*.9,l=Math.hypot(dx,dy,1),k=(j*n+i)*4;img.data[k]=(-dx/l*.5+.5)*255;img.data[k+1]=(-dy/l*.5+.5)*255;img.data[k+2]=(1/l*.5+.5)*255;img.data[k+3]=255}
 x.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
export function setupAmbient(scene,world,renderer){
 const WATER=10.6,rnd=(s=>()=>(s=(s*1664525+1013904223)>>>0)/4294967296)(77);
 scene.background=new THREE.Color(0x7a4a9a);scene.fog=new THREE.Fog(0x7a4a9a,150,640);
 scene.add(new THREE.HemisphereLight(0xf0d8ff,0x6c7a48,1.7));
 const sun=new THREE.DirectionalLight(0xffcc9a,2.2),SUN=new THREE.Vector3(90,60,-140);sun.position.copy(SUN);
 sun.castShadow=false;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-46;sc.right=46;sc.top=46;sc.bottom=-46;sc.near=20;sc.far=380;sun.shadow.bias=-.0004;sun.shadow.normalBias=.5;sun.shadow.radius=3;
 scene.add(sun,sun.target);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,18),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));
 {const g=sky.geometry,pa=g.attributes.position,col=[],st=[[-1,[.22,.1,.36]],[-.02,[.35,.17,.5]],[0,[1,.62,.5]],[.1,[.92,.42,.6]],[.35,[.5,.24,.68]],[1,[.12,.06,.3]]];
  for(let i=0;i<pa.count;i++){const e=pa.getY(i)/900;let a=st[0],b=st[1];for(let k=1;k<st.length;k++){a=st[k-1];b=st[k];if(e<=st[k][0])break}const t=Math.min(1,Math.max(0,(e-a[0])/(b[0]-a[0]||1)));col.push(lerp(a[1][0],b[1][0],t),lerp(a[1][1],b[1][1],t),lerp(a[1][2],b[1][2],t))}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3))}
 sky.renderOrder=-10;scene.add(sky);
 const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(256,256,(x,w)=>{const g=x.createRadialGradient(128,128,10,128,128,128);g.addColorStop(0,'#fff4e0');g.addColorStop(.42,'#ffd9b8');g.addColorStop(.46,'rgba(255,170,190,.35)');g.addColorStop(1,'rgba(255,150,190,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}),fog:false,depthWrite:false,toneMapped:false}));moon.scale.set(260,260,1);scene.add(moon);
 const sp=[];for(let i=0;i<500;i++){const a=rnd()*6.28,e=.18+rnd()*.8,r=860;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xfff2d8,size:2,sizeAttenuation:false,fog:false,transparent:true,opacity:.8,toneMapped:false}));scene.add(stars);
 // water: the original flat teal plane with drifting ripples (no reflections)
 const wt=tex(256,256,(x,w)=>{x.fillStyle='#2bb3c4';x.fillRect(0,0,w,w);x.strokeStyle='rgba(255,230,250,.45)';x.lineWidth=3;for(let i=0;i<26;i++){const px=rnd()*w,py=rnd()*w;x.beginPath();x.ellipse(px,py,18+rnd()*18,3+rnd()*3,0,0,6.3);x.stroke()}});wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.repeat.set(60,60);wt.anisotropy=8;
 const water=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),new THREE.MeshPhongMaterial({map:wt,color:0xaee8ff,transparent:true,opacity:.86,shininess:90,specular:0xffd0f0}));water.rotation.x=-Math.PI/2;water.position.y=WATER;water.renderOrder=-1;scene.add(water);
 const glow=tex(64,64,(x,w)=>{const g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,220,140,1)');g.addColorStop(.4,'rgba(255,150,40,.5)');g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
 const torches=[],marks=[];world.updateMatrixWorld(true);world.traverse(o=>{if(['torch','light'].includes(o.name))marks.push(o)});
 const v=new THREE.Vector3();
 for(const o of marks){o.getWorldPosition(v);
  if(o.name==='torch'){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));s.userData.s0=o.userData.size||2.8;s.scale.set(s.userData.s0,s.userData.s0,1);s.position.copy(v);scene.add(s);torches.push(s)}
  else{const l=new THREE.PointLight(0xffa860,o.userData.i||20,60,1.6);l.position.copy(v);scene.add(l)}}
 return {
  setQuality(hi){},
  update(t,cam,focus){sky.position.copy(cam.position);stars.position.copy(cam.position);moon.position.set(cam.position.x+430,250,cam.position.z-640);
   wt.offset.set(t*.01,t*.006);
   
   torches.forEach((s,k)=>{const f=1+Math.sin(t*9+k*2.1)*.08+Math.sin(t*15+k)*.04;s.scale.set(s.userData.s0*f,s.userData.s0*f,1)})}};
}
