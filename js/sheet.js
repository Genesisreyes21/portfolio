// In-page sections: fetches the normal pages and shows their <main> in a sheet above the 3D world,
// so the world never reloads. Deep links use #s=<page>. The static pages still work on their own.
const sheet=document.getElementById('sheet'),body=document.getElementById('sheet-body'),title=document.getElementById('sheet-title');
const cache=new Map(),base=new URL('./',location.href);
const isHome=u=>u.pathname===base.pathname||u.pathname===base.pathname+'world.html'||u.pathname===base.pathname+'index.html';
const rel=u=>{const x=new URL(u,location.href);return x.pathname.replace(base.pathname,'')+x.hash};
const fixUrls=(el,from)=>{el.querySelectorAll('a[href]').forEach(a=>{const h=a.getAttribute('href');if(/^(mailto:|#)/.test(h))return;if(/^https?:/.test(h)){a.target='_blank';a.rel='noopener';return}a.setAttribute('href',new URL(h,from).href);if(/\.(pdf|zip)$/i.test(h)){a.target='_blank'}});el.querySelectorAll('[src]').forEach(e=>e.setAttribute('src',new URL(e.getAttribute('src'),from).href))};
async function load(url){const k=url.split('#')[0];if(cache.has(k))return cache.get(k);const r=await fetch(k);if(!r.ok)throw new Error(r.status);const d=new DOMParser().parseFromString(await r.text(),'text/html'),from=new URL(k,location.href),m=d.querySelector('main'),c=d.querySelector('#asset-credits');
 fixUrls(m,from);m.querySelectorAll('[poster]').forEach(e=>e.poster=new URL(e.getAttribute('poster'),from).href);if(c)fixUrls(c,from);m.querySelectorAll('a.btn.teal').forEach(a=>{if(/Back to the world/.test(a.textContent))a.closest('p')?.remove()});
 const out={title:d.title.replace(' | Génesis Reyes',''),html:m.outerHTML+(c?c.outerHTML:'')};cache.set(k,out);return out}
const hdrH=()=>{const h=document.querySelector('.hdr');document.documentElement.style.setProperty('--hdr-h',(h?h.offsetHeight:68)+'px')};
async function show(url){document.getElementById('nav').classList.remove('open');document.querySelector('.burger')?.setAttribute('aria-expanded','false');hdrH();sheet.hidden=false;document.body.classList.add('sheet-open');document.dispatchEvent(new CustomEvent('sheet',{detail:{open:true}}));
 body.querySelectorAll('video,audio').forEach(v=>v.pause());body.innerHTML='<div class="loading">Loading…</div>';title.textContent='';sheet.scrollTop=0;
 try{const p=await load(url);title.textContent=p.title;body.innerHTML=p.html;
  if(body.querySelector('#picker'))import('./articles.js').then(m=>m.initArticles());
  const h=url.split('#')[1],t=h&&body.querySelector('#'+CSS.escape(h));if(t)t.scrollIntoView();else sheet.scrollTop=0;
  document.getElementById('sheet-close').focus({preventScroll:true})}
 catch(e){body.innerHTML='<main><p class="draftnote">That section could not load. <a href="'+url+'">Open it as a page</a>.</p></main>'}}
function hide(){body.querySelectorAll("iframe").forEach(f=>f.remove());body.querySelectorAll("video,audio").forEach(v=>v.pause());sheet.hidden=true;document.body.classList.remove('sheet-open');document.dispatchEvent(new CustomEvent('sheet',{detail:{open:false}}));document.dispatchEvent(new Event('return-to-world'))}
export function openSection(url,push=true){const r=rel(url);if(push)history.pushState({s:r},'','#s='+encodeURIComponent(r));return show(r)}
function fromHash(){const m=location.hash.match(/^#s=(.+)$/);return m?decodeURIComponent(m[1]):null}
addEventListener('popstate',()=>{const r=fromHash();r?show(r):hide()});
document.getElementById('sheet-close').onclick=()=>{history.pushState({},'',location.pathname);hide()};
document.getElementById('sheet-back').onclick=()=>fromHash()?history.back():hide();
addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden){e.preventDefault();document.getElementById('sheet-close').click()}});
body.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.target==='_blank'||e.metaKey||e.ctrlKey)return;const anchor=a.getAttribute('href');if(anchor.startsWith('#')){const target=body.querySelector(anchor);if(target){e.preventDefault();target.scrollIntoView({behavior:'smooth',block:'start'});return}}const u=new URL(a.href,location.href);
 if(u.origin!==location.origin||!/\.html$/.test(u.pathname))return;e.preventDefault();isHome(u)?document.getElementById('sheet-close').click():openSection(u.href)});
document.querySelectorAll('.hdr .nav a, #bbrowse').forEach(a=>{a.addEventListener('click',e=>{const u=new URL(a.href,location.href);if(u.origin!==location.origin||e.metaKey||e.ctrlKey)return;e.preventDefault();isHome(u)?document.getElementById('sheet-close').click():openSection(u.href)})});
window.gr={open:openSection};
if(fromHash())show(fromHash());
const warm=()=>['projects/index.html','experience.html','articles.html','about.html'].forEach(u=>load(u).catch(()=>{}));
window.requestIdleCallback?requestIdleCallback(warm,{timeout:3500}):setTimeout(warm,3500);
