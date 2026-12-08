import * as THREE from '../vendor/three/three.module.js';
import {GLTFLoader} from '../vendor/three/GLTFLoader.js';
import {createCircuit,wrap} from './circuit.js';
import {setupAmbient} from './ambient.js';
import {PREVIEWS} from './previews.js?v=final5';
const circuit=createCircuit();

// ---------- Config (edit here) ----------
const ASSETS={world:'assets/world.glb?v=tajy17',van:'assets/coupe.glb',avatar:'assets/genesis.glb'};
const C={vanLen:2.6,daphneH:1.75,max:11,accel:7,brake:12};
const STATIONS=[
 {n:'01',t:'Projects',href:'projects/index.html',d:'Interactive installations, design experiments, AR/VR and creative coding.',col:'#ff5a8a',at:[-40,-35]},
 {n:'02',t:'Experience',href:'experience.html',d:'Research, community design, technical internships, journalism and leadership.',col:'#ffcc00',at:[64,-58]},
 {n:'03',t:'Articles',href:'articles.html',d:'Published stories, research writing, and blog posts.',col:'#b69ae0',at:[49,17]},
 {n:'04',t:'About / Contact',href:'about.html',d:'Meet Génesis, explore skills, download CV and get in touch.',col:'#b2d83c',at:[44,45]}];
const $=id=>document.getElementById(id);


// ---------- DOM state ----------
let W=null,loaded=false,wantStart=false,entered=false,enterFn=null,returnDirect=location.hash==='#world';
const hero=$('hero');
function toast(m,ms=3500){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toast.i);toast.i=setTimeout(()=>t.hidden=true,ms)}
function hasGL(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}}
if(!hasGL()){$('nogl').hidden=false;$('start').disabled=true}
else boot();
$('start').addEventListener('click',()=>{wantStart=true;if(loaded&&enterFn)enterFn();else $('loader').hidden=false});
if(returnDirect){wantStart=true;hero.classList.add('gone')}
document.addEventListener('return-to-world',()=>{returnDirect=true;wantStart=true;if(loaded&&enterFn)enterFn();else $('loader').hidden=false});

function boot(){
 const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=false;
 let pr=Math.min(devicePixelRatio,1.75);renderer.setPixelRatio(pr);
 const scene=new THREE.Scene();let world=null,ambient=null;
 const cam=new THREE.PerspectiveCamera(50,1,.4,2400);
 const ray=new THREE.Raycaster();const down=new THREE.Vector3(0,-1,0);
 let terr=[],obstacles=[];
 function ground(x,z,expected=15){ray.set(new THREE.Vector3(x,100,z),down);const hits=ray.intersectObjects(terr.filter(o=>ray.ray.intersectsBox(o.userData.box)),false).filter(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.4);if(!hits.length)return expected;hits.sort((a,b)=>Math.abs(a.point.y-expected)-Math.abs(b.point.y-expected));return hits[0].point.y;}
 const mgr=new THREE.LoadingManager();mgr.onProgress=(u,i,t)=>{$('lbar').style.width=(100*i/t)+'%'};
 const gl=new GLTFLoader(mgr);
 const load=u=>new Promise(r=>gl.load(u,g=>r(g),undefined,e=>{console.warn('Missing asset:',u);r(null)}));
 const SP=circuit.sample(0);
 const car={pos:new THREE.Vector2(SP.x,SP.z),h:SP.heading,v:0,y:SP.y,s:0,lane:0};
 try{const saved=returnDirect?JSON.parse(sessionStorage.getItem('gr_world_state')||'null'):null;if(saved&&Number.isFinite(saved.s)){car.s=wrap(saved.s,circuit.length);car.lane=Number.isFinite(saved.lane)?saved.lane:0;const p=circuit.sample(car.s,car.lane);car.pos.set(p.x,p.z);car.y=p.y;car.h=p.heading;}}catch{}
 const vanG=new THREE.Group();scene.add(vanG);const vanRoot=new THREE.Group();vanG.add(vanRoot);
 const daphneG=new THREE.Group();scene.add(daphneG);let daphne=null;
 let departureDone=true,departureRemaining=0,launchRemaining=0,boostRemaining=0;
 const keys={};let drive=false,near=null,idle=0,uYaw=0,uPitch=.5,dist=8.6,bStep=0;
 W={scene,cam,car,vanG,daphneG,ground,keys,circuit,setCam:(y,p,d)=>{uYaw=y;uPitch=p;dist=d;idle=-99}};window.__world=W;

 Promise.all([load(ASSETS.world),load(ASSETS.van),Promise.resolve(null),load(ASSETS.avatar)]).then(async ([wg,vg,sg,dg])=>{
  try{await Promise.all([document.fonts.load('96px Chango'),document.fonts.load('700 40px Fredoka')])}catch(e){}
  if(!wg){toast('assets/world.glb is missing. Run tools/bake.py');return}
  const wroot=wg.scene;scene.add(wroot);wroot.updateMatrixWorld(true);let terrain=null;
  const toLambert=m=>m.isMeshBasicMaterial?m:new THREE.MeshLambertMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,transparent:m.transparent,alphaTest:m.alphaTest,side:m.side,opacity:m.opacity,flatShading:m.flatShading});
  const LAYER={curbs:-2,dashes:-3,checker:-4,contact:-5},NOSHADOW=new Set(['terrain','mountains','road','curbs','dashes','checker','slab','skirt','flowers','lace']);
  wroot.traverse(o=>{if(!o.isMesh)return;o.material=Array.isArray(o.material)?o.material.map(toLambert):toLambert(o.material);
   if(o.name==='road'){const src=o.material;o.material=src;[].concat(src).forEach(m_=>{m_.polygonOffset=true;m_.polygonOffsetFactor=1;m_.polygonOffsetUnits=1});o.userData.box=new THREE.Box3().setFromObject(o).expandByScalar(1);terr.push(o)}
   if(LAYER[o.name])[].concat(o.material).forEach(m=>{m.polygonOffset=true;m.polygonOffsetFactor=LAYER[o.name];m.polygonOffsetUnits=LAYER[o.name]});
   o.castShadow=!NOSHADOW.has(o.name)&&!o.material.isMeshBasicMaterial;o.receiveShadow=['terrain','road','curbs'].includes(o.name)||o.material.isMeshLambertMaterial&&!NOSHADOW.has(o.name);
   if(o.name==='tajyBlossoms'||o.name==='tajyPetals')[].concat(o.material).forEach(m=>{m.emissive=new THREE.Color(0xff2f7d);m.emissiveIntensity=.42});if(o.name==='lace'||o.name==='contact')[].concat(o.material).forEach(m=>{m.depthWrite=false});if(o.name==='terrain')terrain=o});
  for(const surface of [terrain,...(()=>{const list=[];wroot.traverse(o=>{if(o.isMesh&&o.name==='mountains')list.push(o)});return list})()].filter(Boolean)){const a=surface.geometry.attributes.position;const samples=[];for(let d=0;d<circuit.length;d+=1)samples.push(circuit.sample(d));for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);let ceiling=Infinity;for(const p of samples)if(Math.hypot(x-p.x,z-p.z)<13)ceiling=Math.min(ceiling,p.y-2);if(ceiling<Infinity)a.setY(i,Math.min(a.getY(i),ceiling));}a.needsUpdate=true;surface.geometry.computeVertexNormals();surface.geometry.computeBoundingBox();surface.geometry.computeBoundingSphere();}
  const tray=new THREE.Raycaster(),tdown=new THREE.Vector3(0,-1,0);
  world={terrainAt:(x,z)=>{tray.set(new THREE.Vector3(x,300,z),tdown);const h=terrain?tray.intersectObject(terrain,false)[0]:null;return h?h.point.y:0}};W.world=world;
  ambient=setupAmbient(scene,wroot,renderer);
  if(vg){const s=vg.scene;const box=new THREE.Box3().setFromObject(s);const size=box.getSize(new THREE.Vector3()),ctr=box.getCenter(new THREE.Vector3());
   s.position.set(-ctr.x,-box.min.y,-ctr.z);const piv=new THREE.Group();piv.add(s);
   const L=Math.max(size.x,size.z);piv.scale.setScalar(C.vanLen/L);piv.rotation.y=0;vanRoot.add(piv);
   s.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{m.transparent=false;m.opacity=1;m.depthWrite=true;m.side=THREE.DoubleSide;m.needsUpdate=true;});});
   if(false&&sg){const q=sg.scene;const bb=new THREE.Box3().setFromObject(q);const k=.75/bb.getSize(new THREE.Vector3()).y;const sb=new THREE.Group();sb.add(q);q.scale.setScalar(k);q.position.set(-(bb.min.x+bb.max.x)/2*k,-bb.min.y*k,-(bb.min.z+bb.max.z)/2*k);sb.position.set(.29,.57,.6);sb.rotation.y=0;vanRoot.add(sb);W.scooby=sb}
   }
  else{const m=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.3,C.vanLen),new THREE.MeshLambertMaterial({color:0x22b8b0}));m.position.y=.65;vanRoot.add(m);toast('assets/van.glb not found')}
  const blob=new THREE.Mesh(new THREE.CircleGeometry(1.5,24),new THREE.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(15,5,25,.5)');g.addColorStop(.6,'rgba(15,5,25,.22)');g.addColorStop(1,'rgba(15,5,25,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));blob.rotation.x=-Math.PI/2;blob.position.y=.05;blob.scale.set(.62,1.05,1);vanG.add(blob);
  if(dg){const d=dg.scene;const bb=new THREE.Box3().setFromObject(d);const h=bb.getSize(new THREE.Vector3()).y;const k=C.daphneH/h;d.scale.setScalar(k);d.position.set(-(bb.min.x+bb.max.x)/2*k,-bb.min.y*k,-(bb.min.z+bb.max.z)/2*k);d.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{m.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 avatarLocalPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\navatarLocalPosition=position;');shader.fragmentShader='varying vec3 avatarLocalPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
if((avatarLocalPosition.y>0.60 && avatarLocalPosition.y<0.66 && avatarLocalPosition.x<-.10 && avatarLocalPosition.z>.06) && diffuseColor.b>diffuseColor.g*1.12 && diffuseColor.r>diffuseColor.g*1.05){float shade=clamp(dot(diffuseColor.rgb,vec3(.299,.587,.114))*2.1,.25,.8);diffuseColor.rgb=vec3(.62,.43,.21);}`);};m.customProgramCacheKey=()=> 'original-eyes-purple-band-v3';});});daphneG.add(d);daphne=daphneG}
  else console.warn('Avatar model missing: add assets/genesis.glb');
  buildStations();buildSnacks();spawn();[vanG,daphneG].forEach(g=>g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}}));W.loaded=true;loaded=true;$('start').textContent='START';
  if(wantStart)enter();
 }).catch(e=>{console.error('BOOT',e);$('loader').hidden=true;$('nogl').hidden=false;$('start').disabled=true;toast('The world could not load. You can still browse every section from the menu.',12000)});

 function stationSurface(x,z,expected){let m=-1e9;for(let i=0;i<9;i++){const a=i*Math.PI/4,r=i===8?0:1.25;m=Math.max(m,world.terrainAt(x+Math.cos(a)*r,z+Math.sin(a)*r))}return m+.18}
 function sign(n,t,col){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.lineWidth=14;x.strokeStyle='#44160a';x.fillStyle=col;
  x.beginPath();x.roundRect(10,10,492,236,48);x.fill();x.stroke();x.fillStyle='#44160a';x.font='900 120px Chango, Fredoka, sans-serif';x.textAlign='left';x.fillText(n,40,150);x.font='700 54px Fredoka, sans-serif';x.fillText(t,40,215);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true}));s.scale.set(3.0,1.5,1);return s}
 const M=(c)=>new THREE.MeshLambertMaterial({color:c});
 function prop(i,col){const g=new THREE.Group(),c=new THREE.Color(col);
  if(i===0){const b=new THREE.Mesh(new THREE.BoxGeometry(1.2,.9,.9),M(0xfff4dc));b.position.y=.9;const s=new THREE.Mesh(new THREE.BoxGeometry(.9,.6,.05),M(0x0a8a80));s.position.set(0,.95,.48);const k=new THREE.Mesh(new THREE.BoxGeometry(.5,.3,.5),M(c));k.position.y=.3;g.add(b,s,k)}
  if(i===1){const b=new THREE.Mesh(new THREE.BoxGeometry(1.3,.85,.5),M(c));b.position.y=.6;const h=new THREE.Mesh(new THREE.TorusGeometry(.25,.07,8,16,Math.PI),M(0x44160a));h.position.y=1.05;g.add(b,h)}
  if(i===2){[[1.3,.3,.9,0],[1.1,.28,.8,.3],[1.2,.3,.85,.58]].forEach(([w,h,d,y],j)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(j==1?0xff9a00:c));b.position.set(j*.05,.2+y,0);b.rotation.y=j*.25;g.add(b)})}
  if(i===3){const st=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,1.1,8),M(0x2f8a3a));st.position.y=.55;g.add(st);for(let p=0;p<6;p++){const a=p/6*Math.PI*2;const pe=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),M(0xff5a8a));pe.position.set(Math.cos(a)*.38,1.2+Math.sin(a)*.38,0);pe.scale.z=.4;g.add(pe)}const ce=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),M(0xffcc00));ce.position.y=1.2;g.add(ce)}
  return g}
 const marks=[];
 function buildStations(){STATIONS.forEach((s,i)=>{s.distance=circuit.nearest(...s.at);const p=circuit.sample(s.distance),side=i===1?-1:1;const offset=6.6;const x=p.x+Math.cos(p.heading)*offset*side,z=p.z-Math.sin(p.heading)*offset*side,y=stationSurface(x,z,p.y);
   const g=new THREE.Group();g.position.set(x,y,z);const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.2,.12,24),M(s.col));ring.position.y=.06;g.add(ring);const stand=new THREE.Mesh(new THREE.CylinderGeometry(.75,.9,.55,24),M(0xfff4dc));stand.position.y=.39;g.add(stand);const display=prop(i,s.col);display.position.y=.7;g.add(display);s.display=display;const sg=sign(s.n,s.t,s.col);sg.position.y=3.7;g.add(sg);scene.add(g);s.pos=new THREE.Vector2(p.x,p.z);s.g=g;s.ring=ring;s.sign=sg});W.stations=STATIONS;}
 const snacks=[];W.snacks=snacks;
 function snackGlow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,230,160,1)');g.addColorStop(1,'rgba(255,190,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
 function buildSnacks(){
  // Only three per visit, at least 30 road units from a portfolio stop. Billboards always face the camera.
  const bone=new THREE.TextureLoader().load('img/flowers.png');bone.colorSpace=THREE.SRGBColorSpace;
  const glow=new THREE.TextureLoader().load('img/flowers.png');
  [.06,.34,.92].forEach((fraction,i)=>{const distance=circuit.length*fraction;
   if(STATIONS.some(st=>Math.min(wrap(distance-st.distance,circuit.length),wrap(st.distance-distance,circuit.length))<30))return;
   const p=circuit.sample(distance),g=new THREE.Group();
   const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:snackGlow(),color:0xffe0a0,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));halo.scale.set(2.4,2.4,1);g.add(halo);
   const b=new THREE.Sprite(new THREE.SpriteMaterial({map:bone,transparent:true}));b.scale.set(1.8,1.19,1);g.add(b);
   const label=document.createElement('canvas');label.width=256;label.height=80;const c=label.getContext('2d');c.font='bold 42px Fredoka, sans-serif';c.textAlign='center';c.lineWidth=8;c.strokeStyle='#2a1208';c.fillStyle='#fff0d0';c.lineJoin='round';c.strokeText('Flower boost',128,52);c.fillText('Flower boost',128,52);
   const texture=new THREE.CanvasTexture(label);texture.colorSpace=THREE.SRGBColorSpace;const badge=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));badge.scale.set(1.7,.53,1);badge.position.y=1.05;g.add(badge);
   g.position.set(p.x,p.y+1.0,p.z);scene.add(g);snacks.push({g,s:distance,y:p.y+1.0,collected:false});
  });
 }
 function spawn(){placeVan();const p=circuit.sample(circuit.length-9),dx=p.x+Math.cos(p.heading)*5.6,dz=p.z-Math.sin(p.heading)*5.6;daphneG.position.set(dx,Math.max(world.terrainAt(dx,dz),p.y-.6),dz);daphneG.rotation.y=p.heading+Math.PI;
 const base=world.terrainAt(dx,dz),top=daphneG.position.y;const plinth=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.3,Math.max(.15,top-base),32),new THREE.MeshStandardMaterial({color:0xf9eacb}));plinth.position.set(dx,top-Math.max(.15,top-base)/2,dz);scene.add(plinth);
}
 // Four wheel contact probes follow the road's slope and bank, including lateral steering.
 let lastPlacement='';
 function placeVan(){const signature=car.s.toFixed(4)+','+car.lane.toFixed(4);if(signature===lastPlacement)return;lastPlacement=signature;
  const p=circuit.sample(car.s,car.lane),ahead=circuit.sample(car.s+.81,car.lane),behind=circuit.sample(car.s-.81,car.lane);
  car.pos.set(p.x,p.z);car.h=p.heading;
  const slope=(ahead.y-behind.y)/1.62;let pitch=-Math.atan(slope),roll=0,y=p.y;
  if(!p.glide){const probes=[];for(const z of [-.81,.81])for(const x of [-.52,.52]){
   const px=p.x+Math.cos(car.h)*x+Math.sin(car.h)*z,pz=p.z-Math.sin(car.h)*x+Math.cos(car.h)*z;
   const expected=p.y+slope*z,gy=ground(px,pz,expected);probes.push({x,z,y:Math.abs(gy-expected)<1?gy:expected});}
   const front=(probes[2].y+probes[3].y)/2,back=(probes[0].y+probes[1].y)/2;
   const left=(probes[1].y+probes[3].y)/2,right=(probes[0].y+probes[2].y)/2;
   pitch=-Math.atan2(front-back,1.62);roll=Math.atan2(left-right,1.04);
   const rotation=new THREE.Euler(pitch,car.h,roll,'YXZ');
   y=Math.max(...probes.map(q=>q.y-new THREE.Vector3(q.x,0,q.z).applyEuler(rotation).y));
  }
  car.y=y+.035;vanG.position.set(p.x,car.y,p.z);vanG.rotation.set(pitch,car.h,roll,'YXZ');
 }
 function save(){sessionStorage.setItem('gr_world_entered','1');sessionStorage.setItem('gr_world_state',JSON.stringify({s:car.s,lane:car.lane}));}
 addEventListener('pagehide',()=>{if(entered)save();});
 // ---------- Input ----------
 addEventListener('keydown',e=>{if(!drive||paused||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)&&drive)e.preventDefault();keys[k]=true;
  if(drive&&(k==='r'))resetVan();if(drive&&near&&(k==='e'||k==='enter')&&e.target.tagName!=='A'&&e.target.tagName!=='BUTTON')go(near)});
 addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});addEventListener('blur',clearInput);document.addEventListener('visibilitychange',clearInput);function clearInput(){launchRemaining=0;for(const k in keys)keys[k]=false;car.v=0;}
 const cv=$('gl');let drag=null;
 cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
 cv.addEventListener('pointermove',e=>{if(!drag)return;uYaw-=(e.clientX-drag.x)*.006;uPitch=THREE.MathUtils.clamp(uPitch+(e.clientY-drag.y)*.004,.15,1.25);drag={x:e.clientX,y:e.clientY};idle=0});
 const up=()=>{drag=null;cv.style.cursor='grab'};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();dist=THREE.MathUtils.clamp(dist+e.deltaY*.01,5,15)},{passive:false});
 document.querySelectorAll('#touch button').forEach(b=>{const k={left:'arrowleft',right:'arrowright',up:'arrowup',down:'arrowdown'}[b.dataset.k];
  const on=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true},off=()=>keys[k]=false;b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)});
 function resetVan(){departureRemaining=0;launchRemaining=0;boostRemaining=0;car.lane=0;car.v=0;placeVan();uYaw=0;for(const k in keys)keys[k]=false;toast('Back in the middle of the road.');$('gl').focus({preventScroll:true});}
 let paused=document.body.classList.contains('sheet-open');document.addEventListener('sheet',e=>{paused=e.detail.open;if(paused)for(const k in keys)keys[k]=false});
 function go(s){if(window.gr)window.gr.open(s.href);else location.href=s.href}
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function renderPreview(s){const items=PREVIEWS[s.href]||[],tiles=s.href==='projects/index.html';const el=$('stprev');el.classList.toggle('tiles',tiles);el.innerHTML=items.map(i=>`<a href="${esc(i.h)}">${i.i?`<img src="${esc(i.i)}" alt="" loading="lazy">`:(tiles?'<div class="noimg"></div>':'')}<strong>${esc(i.t)}</strong><small>${esc(i.s)}</small></a>`).join('')}
 $('stprev').addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();go({href:a.getAttribute('href')})}});
 $('stgo').addEventListener('click',e=>{e.preventDefault();if(near)go(near)});
 $('unstuck').onclick=resetVan;
 $('qual').onclick=function(){const hi=this.textContent.includes('High');pr=hi?1:Math.min(devicePixelRatio,1.75);renderer.setPixelRatio(pr);resize();this.textContent='Quality: '+(hi?'Low':'High')};
 const bgm=$('bgm');bgm.volume=.35;bgm.loop=true;
 function playMusic(){if(document.body.classList.contains('sheet-open'))return;if(localStorage.getItem('gr_music')==='off')return;bgm.play().then(()=>{ $('music').textContent='♫ Music: on';$('music').setAttribute('aria-pressed','true');}).catch(()=>{ $('music').textContent='♫ Play music';});}
 $('start').addEventListener('click',playMusic);document.addEventListener('pointerdown',function resume(){if(entered&&bgm.paused&&localStorage.getItem('gr_music')!=='off')playMusic();},{once:true});
 $('music').onclick=function(){if(bgm.paused){localStorage.setItem('gr_music','on');playMusic();}else{bgm.pause();localStorage.setItem('gr_music','off');this.textContent='♫ Music: off';this.setAttribute('aria-pressed','false');} $('gl').focus({preventScroll:true});};
 // ---------- Bubble ----------
 const MSG=["Hi, I’m Génesis! I’m a senior majoring in Interactive Media at NYU Abu Dhabi. I create interactive experiences connecting technology, people, and everyday life.","I love websites that feel alive! Scooby-Doo and kart games inspired the personality of this little world. The 60s cartoon style is on purpose: I wanted this world to reflect my childhood nostalgia. Take your time, explore a project, and enjoy the ride!"];
 function bubble(i){drive=false;clearInput();$('stage').classList.add('intro');$('touch').hidden=true;bStep=i;$('bubble').hidden=false;$('btext').textContent=MSG[i];$('intro-credits').hidden=i===0;$('bnext').hidden=i===1;$('bgo').hidden=i===0;$('bbrowse').hidden=i===0}
 $('bnext').onclick=()=>bubble(1);$('bgo').onclick=()=>{$('bubble').hidden=true;startDrive()};$('bskip').onclick=()=>{$('bubble').hidden=true;startDrive(true)};$('meet').onclick=()=>{drive=false;bubble(0)};
 function startDrive(quiet){playMusic();$('stage').classList.remove('intro');clearInput();drive=true;$('gl').focus({preventScroll:true});$('hint').hidden=false;if(matchMedia('(pointer:coarse), (max-width:700px)').matches)$('touch').hidden=false;if(!quiet)toast('Your ride is ready. Drive to a numbered stop!')}
 enterFn=enter;function enter(){entered=true;playMusic();hero.classList.add('gone');$('loader').hidden=true;$('stage').hidden=false;resize();
  if(returnDirect){$('bubble').hidden=true;startDrive(true)}else bubble(0);if(!loopStarted){loopStarted=true;requestAnimationFrame(frame)}}
 // ---------- Loop ----------
 function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?68:50;cam.updateProjectionMatrix()}
 addEventListener('resize',resize);
 const clock=new THREE.Clock();const tmp=new THREE.Vector3(),want=new THREE.Vector3(),look=new THREE.Vector3(),lk=new THREE.Vector3();let first=true,loopStarted=false;
 function frame(){requestAnimationFrame(frame);if(paused){clock.getDelta();return}const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  if(drive&&!document.hidden){const f=(keys.w||keys.arrowup)?1:0,bk=(keys.s||keys.arrowdown)?1:0,l=(keys.a||keys.arrowleft)?1:0,r=(keys.d||keys.arrowright)?1:0;
   if(f&&!departureDone){departureDone=true;departureRemaining=2;car.v=0;toast('Let’s take a spin!',2400);}
   if(departureRemaining>0){departureRemaining=Math.max(0,departureRemaining-dt);car.v=0;if(!departureRemaining)launchRemaining=.65;}
   const departing=departureRemaining>0;
   if(bk)launchRemaining=0;
   if(!departing&&(f||launchRemaining>0))car.v+=C.accel*dt;
   launchRemaining=Math.max(0,launchRemaining-dt);if(bk)car.v-=(car.v>0?C.brake:C.accel*.6)*dt;if(!f&&!bk)car.v*=Math.exp(-1.1*dt);car.v=THREE.MathUtils.clamp(car.v,-C.max*.4,C.max*(boostRemaining>0?1.35:1));
   if(departing)car.v=0;
   const previous=car.s;car.s=wrap(car.s+car.v*dt,circuit.length);const road=circuit.sample(car.s);car.lane=THREE.MathUtils.clamp(car.lane+(departing?0:(l-r))*3.8*dt,-Math.max(.5,road.width-.65),Math.max(.5,road.width-.65));if(keys[' '])car.v*=Math.exp(-10*dt);
   if(previous>circuit.length-5&&car.s<5&&car.v>0)toast('Full circuit complete! Keep exploring or revisit a stop.',5000);
   $('route-progress').textContent=(road.glide?'Gliding to the castle · ':'Portfolio circuit · ')+Math.floor(car.s/circuit.length*100)+'%';}

  placeVan();
  if(ambient)ambient.update(t,cam,vanG.position);
  boostRemaining=Math.max(0,boostRemaining-dt);
  const approachingStop=STATIONS.some(st=>wrap(st.distance-car.s,circuit.length)<18);
  if(approachingStop){boostRemaining=0;car.v=Math.min(car.v,C.max);}
  snacks.forEach(snack=>{if(snack.collected)return;snack.g.position.y=snack.y+Math.sin(t*2)*.1;
   if(drive&&!departureRemaining&&Math.min(wrap(car.s-snack.s,circuit.length),wrap(snack.s-car.s,circuit.length))<1.15&&Math.abs(car.lane)<.85){snack.collected=true;snack.g.visible=false;boostRemaining=2.4;car.v=Math.max(car.v,C.max*1.2);toast('Flower boost! A little speed boost ✦',2400);}});
  W.departureRemaining=departureRemaining;W.boostRemaining=boostRemaining;
  if(W.scooby)W.scooby.rotation.z=Math.sin(t*2.2)*.03;
  if(daphne){daphneG.scale.y=1+Math.sin(t*1.6)*.006;const dx=cam.position.x-daphneG.position.x,dz=cam.position.z-daphneG.position.z;daphneG.rotation.y=Math.atan2(dx,dz)}
  // stations
  near=null;STATIONS.forEach(s=>{if(!s.pos)return;const d=s.pos.distanceTo(car.pos);const n=d<6.5;if(n)near=s;const k=n?1.06:1;s.ring.scale.set(k,1,k);s.sign.position.y=3.7+Math.sin(t*2+Number(s.n))*.08;s.sign.visible=cam.position.distanceTo(s.g.position)>5;if(s.display)s.display.rotation.y=Math.atan2(cam.position.x-s.g.position.x,cam.position.z-s.g.position.z)});
  const sc=$('stcard');if(drive&&near){if(sc.hidden||$('sttitle').textContent!==near.t){$('stnum').textContent=near.n;$('sttitle').textContent=near.t;sc.style.setProperty('--stcol',near.col);renderPreview(near);sc.hidden=false}$('stgo').href=near.href}else if(!sc.hidden)sc.hidden=true;
  // camera
  idle+=dt;if(idle>2.2&&!drag){uYaw*=Math.exp(-2*dt)}
  if(departureRemaining>0){vanG.updateMatrixWorld(true);want.copy(vanG.localToWorld(new THREE.Vector3(.7,1.32,1.75)));lk.copy(vanG.localToWorld(new THREE.Vector3(.29,1.10,.6)));}
  else if(drive){const yaw=car.h+Math.PI+uYaw,cp=Math.cos(uPitch);look.set(car.pos.x,car.y+1,car.pos.y);want.set(look.x+Math.sin(yaw)*dist*cp,look.y+Math.sin(uPitch)*dist,look.z+Math.cos(yaw)*dist*cp);
   const ahead=circuit.sample(car.s+2.3);lk.set(ahead.x,car.y+1.15,ahead.z);
   // Shorten the chase camera before it passes through castle masonry.
   const direction=want.clone().sub(look),range=direction.length();ray.set(look,direction.normalize());ray.far=range;const hits=(car.pos.x>20&&car.pos.y<-15)?ray.intersectObjects(obstacles.filter(o=>ray.ray.intersectsBox(o.userData.box)),false).filter(h=>h.distance>1.1):[];if(hits.length){want.copy(look).addScaledVector(direction,Math.max(1.3,hits[0].distance-.35));}ray.far=Infinity}
  else{const d=daphneG.position,mobile=innerWidth<700;want.set(d.x+.25,d.y+1.35,d.z+(mobile?3.0:2.5));lk.set(d.x+(mobile?0:.7),d.y+(mobile?1.05:1.15),d.z);}
  const desiredFov=departureRemaining>0?48:drive?(innerWidth/innerHeight<1?68:50):(innerWidth<700?48:38);if(cam.fov!==desiredFov){cam.fov=desiredFov;cam.updateProjectionMatrix();}if(first){cam.position.copy(want);first=false}else cam.position.lerp(want,1-Math.exp(-(departureRemaining>0?18:drive?6:3)*dt));
  look.lerp(lk,1);cam.lookAt(lk);
  if(W.debugCam){cam.position.fromArray(W.debugCam.p);cam.lookAt(...W.debugCam.t)}
  // Intro text sits alongside the portrait instead of obscuring Daphne's face.
  if(!$('bubble').hidden){const b=$('bubble');if(innerWidth<700){b.style.left='12px';b.style.top='auto';b.style.bottom='18px';}else{b.style.left=Math.min(innerWidth-b.offsetWidth-30,innerWidth*.61)+'px';b.style.top=Math.max(110,innerHeight*.29)+'px';b.style.bottom='auto';}}
  renderer.render(scene,cam)}
}

document.addEventListener('sheet',e=>{if(e.detail.open){document.getElementById('bgm')?.pause();document.getElementById('music').textContent='♫ Music: paused';document.getElementById('music').setAttribute('aria-pressed','false');}});
