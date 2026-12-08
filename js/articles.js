export async function initArticles(){
const articles=await fetch(new URL('./articles-data.json',import.meta.url)).then(r=>r.json());
const btn=document.querySelector('#pick-btn'),list=document.querySelector('#pick-list'),picker=document.querySelector('#picker');let current=0;
articles.forEach((a,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.style.setProperty('--i',i);
 const b=document.createElement('button');b.type='button';b.innerHTML='<small>'+a.category+'</small><span>'+a.title+'</span>';
 b.addEventListener('click',()=>{current=i;show();setOpen(false);document.querySelector('.article-reader').scrollIntoView({behavior:'smooth',block:'start'})});li.append(b);list.append(li)});
function setOpen(o){picker.classList.toggle('open',o);btn.setAttribute('aria-expanded',o)}
btn.addEventListener('click',()=>setOpen(!picker.classList.contains('open')));
function show(){const a=articles[current];document.querySelector('#article-title').textContent=a.title;document.querySelector('#article-original').href=a.url;
 const f=document.querySelector('#article-frame');f.title=a.title+' (The Asunción Times)';f.src=a.url;
 document.querySelector('#pick-label').textContent=(current+1)+' of '+articles.length+': '+a.title;
 [...list.children].forEach((li,i)=>li.setAttribute('aria-selected',i===current))}
show();setOpen(true);
}
