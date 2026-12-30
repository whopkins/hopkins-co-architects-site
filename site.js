{
const {homes:H,styles:ST,pages:PG,firm:FIRM}=window.SITE,C=8,$=(s,r=document)=>r.querySelector(s),main=$('#main');
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),slug=s=>s.toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
const NAMES=Object.keys(ST),by=Object.fromEntries(H.map(h=>[h.id,h]));
// Every photo as a flat list: home, position in home, view, room, elements
const P=H.flatMap(h=>h.p.map((p,j)=>({h,j,k:p[0],v:p[1],r:p[2],e:p[3]})));
const VIEW={Facade:'Facades','Other exterior':'Other exterior views',Aerial:'From the air','Outdoor living':'Outdoor living',Detail:'Close details',Drawing:'Drawings','Magazine page':'In magazines'};
const SET={'On the water':'Homes on lakes, rivers, bayous and the coast.','In town':'Homes in city neighborhoods and established communities.','In the country':'Homes among trees, fields and open land.'};
// Names used when a photo links to every other photo like it
const ALL={Facade:'facades',Kitchen:'kitchens','Great room':'great rooms','Dining room':'dining rooms','Entry and hall':'entry halls','Library or study':'libraries',Bedroom:'bedrooms',Bathroom:'bathrooms',Bar:'bars','Wine cellar':'wine cellars','Home theater':'home theaters',Gym:'gyms','Porches and verandas':'porches','Fireplaces and chimneys':'fireplaces','Pavilions, gazebos and cabanas':'pavilions and cabanas','Walls, fences and gates':'walls and gates'};
const COUNT={};P.forEach(p=>new Set([p.v==='Facade'?p.v:'',p.r,...p.e]).forEach(x=>COUNT[x]=(COUNT[x]||0)+1));
// Grand indoor staircases come first, other indoor ones next, outdoor steps last
const LEAD=[399,339,141,277,142,495,377,38,278,292,226,71,96,460];
const stair=p=>{const i=LEAD.indexOf(p.k);return i>=0?i:p.v==='Interior'?50:90};
const ordered=ps=>F.e.size===1&&F.e.has('Staircases')&&!F.r.size?[...ps].sort((a,b)=>stair(a)-stair(b)):ps;
// The design file: photo numbers a visitor saved, kept in this browser
const PK=new Map(P.map(p=>[p.k,p])),store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const saved=new Set((store('hopkins-file')||'').split('.').map(Number).filter(k=>PK.has(k)));let note=store('hopkins-note')||'';
const saveBtn=(k,cls='')=>`<button class="save ${cls}" data-save="${k}"></button>`;
const marks=()=>{document.querySelectorAll('[data-save]').forEach(b=>{const on=saved.has(+b.dataset.save),m=b.classList.contains('mini');b.setAttribute('aria-pressed',on);b.textContent=m?(on?'✓':'+'):on?'✓ Saved':'+ Save photo';const t=on?'Remove from my design file':'Save to my design file';b.title=t;if(m)b.setAttribute('aria-label',t)});const f=$('.filelink');f.classList.toggle('has',saved.size>0);$('b',f).textContent=saved.size||''};
const toggle=k=>{saved.has(k)?saved.delete(k):saved.add(k);store('hopkins-file',[...saved].join('.'));marks()};
// Drawing and photo of the same house, with a line to drag between them
const compare=h=>`<div class="cmp" style="--ar:${h.d[0]/h.d[1]}"><img src="d/${h.i}p.webp" alt="Photo of ${esc(h.t)}" width="${h.d[0]}" height="${h.d[1]}" loading="lazy"><img class="dr" src="d/${h.i}d.webp" alt="Drawing of ${esc(h.t)}" width="${h.d[0]}" height="${h.d[1]}" loading="lazy"><span>The drawing</span><span>The finished home</span><i></i><input type="range" min="0" max="100" step="0.2" value="50" aria-label="Slide between the drawing and the finished home"></div>`;
document.addEventListener('input',e=>{if(e.target.matches('.cmp input'))e.target.parentNode.style.setProperty('--x',e.target.value+'%')});
const F={s:new Set,w:new Set,r:new Set,e:new Set,v:new Set};let mode='homes',list=H,open={s:1,w:1,r:1},scroll=0,cur='',from='',shown=0,stop=()=>{};
const GROUPS=[['s','Style',NAMES,p=>[p.h.s]],['w','Setting',Object.keys(SET),p=>p.h.w],['r','Room',['Kitchen','Great room','Dining room','Entry and hall','Library or study','Bedroom','Bathroom','Bar','Wine cellar','Home theater','Gym'],p=>[p.r]],['e','Design element',Object.keys(PG).filter(k=>P.some(p=>p.e.includes(k))),p=>p.e],['v','View',Object.keys(VIEW),p=>[p.v]]];
const GET=Object.fromEntries(GROUPS.map(g=>[g[0],g[3]]));
const hit=(p,skip)=>GROUPS.every(([k])=>k===skip||!F[k].size||GET[k](p).some(x=>F[k].has(x)));
const bg=(h,j)=>{const n=h.p.length,c=Math.min(C,n),r=Math.ceil(n/C);return `background-image:url(t/${h.i}.webp?v=4);background-size:${c*100}% ${r*100}%;background-position:${c>1?j%C/(c-1)*100:0}% ${r>1?Math.floor(j/C)/(r-1)*100:0}%`};
const lab=p=>p.r||({Facade:'Facade','Other exterior':'Exterior',Aerial:'From the air','Outdoor living':'Outdoors',Detail:'Detail',Drawing:'Drawing','Magazine page':'Magazine page'})[p.v];
const src=k=>`p/${k}.webp?v=4`,large=k=>`h/${k}.webp`,best=p=>p[5]?large(p[0]):src(p[0]),sub=h=>h.s?h.sub:'Style to be confirmed',plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const cardHTML=h=>`<a class="card" href="#home-${h.id}" data-id="${h.id}"><span class="shot"><img src="c/${h.i}.webp?v=4" alt="${esc(h.t)}" loading="lazy" width="560" height="420"><i hidden></i></span><b>${esc(h.t)}</b><small>${esc(sub(h))}</small></a>`;

function start(){
 const S=[['french-manor-house',0],['neoclassical-plantation',2],['contemporary-french-style-home',0],['southern-lakefront-home',2],['riverfront-italian-villa',0]].map(([i,j])=>[by[i],best(by[i].p[j])]);
 const T=[['French','french-chateau'],['Louisiana','louisiana-cottage'],['West Indies','coastal-marsh-house'],['Neoclassical','neoclassical-plantation'],['Colonial & English','new-england-colonial'],['Italian','riverfront-italian-villa'],['Mediterranean','mediterranean-residence'],['Contemporary','contemporary-country-home']];
 const R=[['Staircases','french-regency-residence','Staircases'],['Kitchen','party-barn-at-a-country-estate','Kitchens'],['Porches and verandas','louisiana-cottage','Porches'],['Library or study','historic-beaux-arts-mansion','Libraries'],['Swimming pools','riverfront-italian-villa','Swimming pools']];
 const find=(h,x)=>by[h].p.filter(p=>p[2]===x||p[3].includes(x)).sort((a,b)=>(b[1]===(x==='Porches and verandas'?'Outdoor living':'Interior'))-(a[1]===(x==='Porches and verandas'?'Outdoor living':'Interior')))[0];
 main.innerHTML=`<h1 class="skip">The Hopkins Company Architects</h1><div class="hero">${S.map(([h,u],n)=>`<a href="#home-${h.id}" class="${n?'':'on'}" ${n?'tabindex="-1"':''}><img src="${u}" alt="${esc(h.t)}" ${n?'loading="lazy"':'fetchpriority="high"'}><span>${esc(h.t)}<small>${esc(sub(h))}</small></span></a>`).join('')}<div class="dots">${S.map(([h],n)=>`<button data-dot="${n}" aria-pressed="${!n}" aria-label="Show ${esc(h.t)}"><i></i></button>`).join('')}</div></div>
<section class="say wrap"><p>“Every home that we create will be an individual architectural expression of our Clients’ aesthetic preferences.”</p><cite>George Hopkins, Jr.</cite></section>
<section class="sec wrap wide draw"><h2>From drawing to finished home</h2><p>Drag the line across the picture. On the left is the drawing, and on the right is the ${by['neoclassical-plantation'].t} as it was built.</p>${compare(by['neoclassical-plantation'])}<p class="others">See the drawing for ${H.filter(h=>h.d&&h.id!=='neoclassical-plantation').map(h=>`<a href="#drawing-${h.id}">${esc(h.t)}</a>`).join('')}</p></section>
<section class="sec wrap wide"><h2>Browse by style</h2><div class="styles">${T.map(([s,i])=>`<a href="#style-${slug(s)}"><span class="shot"><img src="c/${by[i].i}.webp?v=4" alt="" loading="lazy"></span><b>${esc(s)}</b><small>${plural(H.filter(h=>h.s===s).length,'home')}</small></a>`).join('')}</div></section>
<section class="sec wrap wide"><h2>Browse by setting</h2><div class="styles three">${[['On the water','southern-lakefront-home'],['In town','historic-beaux-arts-mansion'],['In the country','southern-country-estate']].map(([s,i])=>`<a href="#setting-${slug(s)}"><span class="shot"><img src="c/${by[i].i}.webp?v=4" alt="" loading="lazy"></span><b>${s}</b><small>${plural(H.filter(h=>h.w.includes(s)).length,'home')}</small></a>`).join('')}</div></section>
<section class="sec wrap wide"><h2>Look closer</h2><div class="rooms">${R.map(([x,h,n])=>`<a href="#photos-${slug(x)}"><img src="${best(find(h,x))}" alt="" loading="lazy"><span>${n}</span></a>`).join('')}</div></section>
<section class="band"><div class="wrap wide"><img src="i/cover.webp" alt="Cover of Creating Your Architectural Style" width="424" height="424" loading="lazy"><div><h2>Creating Your Architectural Style</h2><p>George Hopkins’ book explains how to plan a fine home, how to recognize each architectural style, and how rooms and details come together.</p><a class="btn" href="#book">Look inside the book</a></div></div></section>`;
 const A=[...main.querySelectorAll('.hero a')],D=[...main.querySelectorAll('.dots button')];let n=0,t;
 const go=x=>{n=x;A.forEach((a,i)=>{a.classList.toggle('on',i===n);a.tabIndex=i===n?0:-1});D.forEach((d,i)=>d.setAttribute('aria-pressed',i===n))};
 const play=()=>{clearInterval(t);if(!matchMedia('(prefers-reduced-motion:reduce)').matches)t=setInterval(()=>go((n+1)%A.length),6000)};play();
 D.forEach((d,i)=>d.onclick=()=>{go(i);clearInterval(t)});const box=$('.hero');box.onmouseenter=()=>clearInterval(t);box.onmouseleave=play;stop=()=>clearInterval(t);
}

const tile=p=>`<div class="ph"><a href="#home-${p.h.id}--${p.j+1}"><span class="shot"><i style="${bg(p.h,p.j)}"></i></span><small>${esc(p.h.t)}</small></a>${saveBtn(p.k,'mini')}</div>`;
function portfolio(){
 main.innerHTML=`<div class="wrap wide port"><aside class="side" aria-label="Filters"></aside><section><div class="res" aria-live="polite"></div><div class="about" hidden></div><div class="cards">${H.map(cardHTML).join('')}</div><div class="photos" hidden></div><p class="none" hidden>Nothing matches all of those filters. Remove one to see more.</p></section></div>`;
 $('.side').innerHTML=`<div class="seg"><button data-mode="homes">Homes</button><button data-mode="photos">Photos</button></div><button id="fbtn" aria-expanded="false">Filters</button><div class="opts">${GROUPS.map(([k,t,o])=>`<details data-g="${k}" ${open[k]||F[k].size?'open':''}><summary>${t}</summary>${o.map(x=>`<button class="f" data-k="${k}" data-x="${esc(x)}">${esc(VIEW[x]||x)}<span></span></button>`).join('')}</details>`).join('')}</div>`;
 $('.side').ontoggle=0;main.querySelectorAll('.side details').forEach(d=>d.ontoggle=()=>open[d.dataset.g]=d.open);
 $('#fbtn').onclick=e=>e.target.setAttribute('aria-expanded',$('.side').classList.toggle('open'));
 paint();
}
function paint(){
 const ps=ordered(P.filter(p=>hit(p))),first=new Map;ps.forEach(p=>first.has(p.h)||first.set(p.h,p));
 const deep=F.r.size||F.e.size||F.v.size;list=ps.length&&ordered(ps)!==ps?[...first.keys()]:H.filter(h=>first.has(h));shown=ps.length;
 main.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 for(const [k,,,get] of GROUPS){const m=new Map;for(const p of P)if(hit(p,k))for(const x of get(p)){if(!m.has(x))m.set(x,new Set);m.get(x).add(mode==='homes'?p.h:p)}
  main.querySelectorAll(`.f[data-k=${k}]`).forEach(b=>{const n=m.get(b.dataset.x)?.size||0,on=F[k].has(b.dataset.x);b.lastChild.textContent=n;b.setAttribute('aria-pressed',on);b.disabled=!n&&!on})}
 const on=GROUPS.flatMap(([k])=>[...F[k]].map(x=>[k,x]));
 $('.res').innerHTML=`<h1>${mode==='homes'?plural(list.length,'home'):plural(ps.length,'photo')}</h1>${on.map(([k,x])=>`<button class="chip" data-k="${k}" data-x="${esc(x)}" aria-label="Remove ${esc(VIEW[x]||x)}">${esc(VIEW[x]||x)}</button>`).join('')}${on.length?'<button class="chip all" data-clear>Clear all</button>':''}`;
 const s=F.s.size===1&&[...F.s][0],x=!s&&F.r.size+F.e.size===1&&[...F.r,...F.e][0],ab=$('.about');w=!s&&!x&&F.w.size===1&&[...F.w][0];ab.hidden=!(s||w||x&&PG[x]);
 if(s){const [t,q,n]=ST[s];ab.innerHTML=`<p>${q?`<q>${esc(q)}</q>`:esc(t)}</p>${n?`<small><a href="#book-${n}">Read about this style on page ${n} of George Hopkins’ book</a></small>`:''}`}
 else if(w)ab.innerHTML=`<p>${SET[w]}</p>`;
 else if(x&&PG[x])ab.innerHTML=`<p><a href="#book-${PG[x]}">Read George Hopkins on ${esc(x.toLowerCase())}, page ${PG[x]} of the book</a></p>`;
 const cards=$('.cards'),ph=$('.photos');cards.hidden=mode!=='homes';ph.hidden=mode!=='photos';$('.none').hidden=ps.length>0;
 if(mode==='homes')cards.append(...[...cards.children].sort((a,b)=>(list.indexOf(by[a.dataset.id])+1||99)-(list.indexOf(by[b.dataset.id])+1||99)));
 if(mode==='homes')for(const a of cards.children){const p=first.get(by[a.dataset.id]);a.hidden=!p;if(!p)continue;const i=$('i',a);i.hidden=!deep;if(deep){i.style.cssText=bg(p.h,p.j);a.href=`#home-${p.h.id}--${p.j+1}`}else a.href=`#home-${p.h.id}`}
 else ph.innerHTML=ps.map(tile).join('');marks();
 cards.style.display=cards.hidden?'none':'';ph.style.display=ph.hidden?'none':'';
}

function home(id,at){
 const h=by[id];if(!h)return location.replace('#portfolio');
 if(!list.includes(h))list=H;const n=list.indexOf(h),L=list.length,pv=list[(n-1+L)%L],nx=list[(n+1)%L],N=h.p.length;
 const tags=new Map;h.p.forEach((p,j)=>[p[1]==='Facade'?'Facade':'',p[2],...p[3]].filter(Boolean).forEach(x=>tags.has(x)||tags.set(x,j)));
 const more=H.filter(x=>x.s===h.s&&x!==h),near=h.s?[...more,...more].slice(H.filter(x=>x.s===h.s).indexOf(h)%Math.max(1,more.length)).filter((x,i,a)=>a.indexOf(x)===i).slice(0,5):[];
 main.innerHTML=`<div class="wrap wide"><a class="back" href="#${from||'portfolio'}"><span aria-hidden="true">←</span> ${from?'My design file':mode==='photos'&&list!==H&&shown<P.length?`Back to ${plural(shown,'photo')}`:L<H.length?`Back to ${plural(L,'home')}`:'Portfolio'}</a>
<div class="ttl top-ttl"><div><div class="tags">${h.s?`<a class="sty" href="#style-${slug(h.s)}" title="See every home in this style">${esc(h.sub)}</a>`:'<span class="sty">Style to be confirmed</span>'}${h.w.map(x=>`<a class="sty" href="#setting-${slug(x)}" title="See every home ${x.toLowerCase()}">${x}</a>`).join('')}</div><h1>${esc(h.t)}</h1></div>${L>1?`<nav class="flip" aria-label="Browse homes"><a href="#home-${pv.id}" data-id="${pv.id}" aria-label="Previous home, ${esc(pv.t)}" title="${esc(pv.t)}">←</a><span>${n+1} of ${L}</span><a href="#home-${nx.id}" data-id="${nx.id}" aria-label="Next home, ${esc(nx.t)}" title="${esc(nx.t)}">→</a></nav>`:''}</div>
<div class="view${N>1?'':' one'}"><div class="stage"><img alt="" id="big" draggable="false">${N>1?'<button class="arr" id="prev" aria-label="Previous photo">‹</button><button class="arr" id="next" aria-label="Next photo">›</button>':''}</div>
<div class="tiles">${N>1?h.p.map((p,j)=>`<button data-j="${j}" style="${bg(h,j)}" aria-label="Photo ${j+1}, ${esc(lab({v:p[1],r:p[2]}))}" title="${esc(lab({v:p[1],r:p[2]}))}"></button>`).join(''):''}</div><div class="under"><p class="cap" aria-live="polite"></p><p class="see"></p><span class="acts">${saveBtn(0)}<button id="full">Full screen</button></span></div></div>
${h.d?`<section class="sec draw" id="drawing"><h2>From drawing to finished home</h2><p>Drag the line across the picture to turn the drawing into the house as it was built.${h.d[2]?` The drawing is from <a href="#book-${h.d[2]}">page ${h.d[2]} of George Hopkins’ book</a>.`:''}</p>${compare(h)}</section>`:''}
<div class="info${h.note?'':' solo'}">${h.note?`<section class="note"><h2>From the architect</h2><p>${esc(h.note)}</p><img src="i/sign.png" alt="Signed, George Hopkins" width="200"></section>`:''}<section><h2>Find in this home</h2><div class="jump">${[...tags].map(([x,j])=>`<button data-j="${j}">${esc(x)}</button>`).join('')}</div></section></div>
${near.length?`<section class="sec"><h2>${h.s==='Other'?'Also in Other':`More ${esc(h.s)} homes`}</h2><div class="cards near">${near.map(cardHTML).join('')}</div></section>`:''}
${L>1?`<nav class="nb" aria-label="Previous and next home">${[[pv,'Previous'],[nx,'Next']].map(([x,w])=>`<a href="#home-${x.id}" data-id="${x.id}"><img src="c/${x.i}.webp?v=4" alt="" loading="lazy" width="600" height="450"><span><small>${w}</small><b>${esc(x.t)}</b></span></a>`).join('')}</nav>`:''}</div>`;
 const big=$('#big'),T=[...main.querySelectorAll('.tiles button')];let j=Math.min(N-1,Math.max(0,at-1)),fs=null;const keep=[];
 const got=new Set,need=()=>big.clientHeight*Math.min(devicePixelRatio||1,2)>640;
 const paint=p=>{const H=p[5]||600,W=Math.round(p[4]*H/600);big.width=W;big.height=H;big.style.setProperty('--ar',p[4]/600);big.style.setProperty('--w',W+'px');
  if(got.has(p[0])){big.src=large(p[0]);return}big.src=src(p[0]);if(p[5]&&need())fetchLarge(p)};
 const fetchLarge=p=>{if(!p[5]||got.has(p[0]))return;const m=new Image;m.onload=()=>{got.add(p[0]);if(h.p[j]===p&&big.isConnected)big.src=large(p[0])};m.src=large(p[0]);keep.push(m)};
 const show=x=>{j=(x+N)%N;const p=h.p[j];paint(p);if(fs)fs.show(p);big.alt=`${h.t}, ${lab({v:p[1],r:p[2]})}`;$('.cap').textContent=`${j+1} of ${N}: ${lab({v:p[1],r:p[2]})}`;
  $('.see').innerHTML=[...new Set([p[1]==='Facade'?'Facade':'',p[2],...p[3]])].filter(x=>x&&COUNT[x]>1).slice(0,3).map(x=>`<a href="#photos-${slug(x)}">All ${ALL[x]||x.toLowerCase()} <small>${COUNT[x]}</small></a>`).join('')+(h.d?'<button data-draw>See the drawing</button>':'');$('.acts .save').dataset.save=p[0];marks();
  T.forEach((t,i)=>i===j?t.setAttribute('aria-current','true'):t.removeAttribute('aria-current'));const b=$('.tiles'),t=T[j];if(t&&b.scrollHeight>b.clientHeight)b.scrollTop=t.offsetTop-b.offsetTop-b.clientHeight/2;[j+1,j-1,j+2].forEach(q=>{const m=new Image;m.src=src(h.p[(q+2*N)%N][0]);keep.push(m)});if(need())setTimeout(()=>[1,-1].forEach(q=>fetchLarge(h.p[(j+q+N)%N])),350)};
 // Choose the number of columns that lets every tile fit beside the photo
 const box=$('.tiles'),fit=()=>{if(N<2)return;if(innerWidth<=900){box.style.removeProperty('--fit');return}const w=box.clientWidth-8,y=box.clientHeight-8;let n=2;for(;n<14;n++){const r=Math.ceil(N/n);if(r*(w-5*(n-1))/n*.75+5*(r-1)<=y)break}box.style.setProperty('--fit',n)};
 const ro=new ResizeObserver(fit);ro.observe(box);fit();
 // Full screen: only the photo, with arrow keys, swipes and Escape
 const openFull=()=>{if(fs)return;const d=document.createElement('div'),rest=[...document.body.children];d.className='full';d.tabIndex=-1;for(const [k,v] of [['role','dialog'],['aria-modal','true'],['aria-label',`${h.t}, full screen`]])d.setAttribute(k,v);
  d.innerHTML=`<img alt="" draggable="false">${N>1?'<button class="arr l" aria-label="Previous photo">‹</button><button class="arr r" aria-label="Next photo">›</button>':''}<button class="x" aria-label="Close full screen" title="Close">×</button><div class="bar"><span></span>${saveBtn(0)}</div>`;
  document.body.append(d);const im=$('img',d);
  fs={show:p=>{const H=p[5]||600,W=p[4]*H/600;im.style.setProperty('--ar',p[4]/600);im.style.setProperty('--w',Math.round(W*(p[5]?1.35:1.6))+'px');im.alt=`${h.t}, ${lab({v:p[1],r:p[2]})}`;im.src=got.has(p[0])?large(p[0]):src(p[0]);if(p[5]&&!got.has(p[0])){const m=new Image;m.onload=()=>{got.add(p[0]);if(fs&&h.p[j]===p)im.src=large(p[0])};m.src=large(p[0])}
   $('.bar span',d).textContent=`${h.t}, ${j+1} of ${N}`;$('.save',d).dataset.save=p[0];marks()}};
  let done=0;const end=()=>{if(done)return;done=1;fs=null;removeEventListener('popstate',end);document.removeEventListener('fullscreenchange',fc);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});d.remove();rest.forEach(x=>x.inert=false);removeEventListener('keydown',esc);if(history.state?.full)history.back();$('#full')?.focus({preventScroll:true})};
  const fc=()=>{if(!document.fullscreenElement)end()};endFull=end;const esc=e=>{if(e.key==='Escape')end()};addEventListener('keydown',esc);
  $('.x',d).onclick=end;d.onclick=e=>{if(e.target===d)end()};if(N>1){$('.l',d).onclick=()=>show(j-1);$('.r',d).onclick=()=>show(j+1)}swipe(d);
  rest.forEach(x=>x.inert=true);d.focus();fs.show(h.p[j]);history.pushState({full:1},'');addEventListener('popstate',end);if(d.requestFullscreen)d.requestFullscreen().then(()=>done?document.exitFullscreen():document.addEventListener('fullscreenchange',fc)).catch(()=>{})};
 let endFull=()=>{};$('#full').onclick=openFull;big.onclick=()=>{if(!moved)openFull()};
 let x0=null,moved=0;const swipe=el=>{el.onpointerdown=e=>{x0=e.clientX;moved=0};el.onpointerup=e=>{if(x0!==null&&Math.abs(e.clientX-x0)>45){moved=1;show(j+(e.clientX<x0?1:-1))}x0=null}};
 show(j);$('.see').onclick=e=>{if('draw' in e.target.dataset)$('#drawing').scrollIntoView({behavior:'smooth'})};const top=()=>{const y=$('.view').getBoundingClientRect().top;if(y<0)scrollBy({top:y-12,behavior:'smooth'})};
 main.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{show(+b.dataset.j);top()});if(N>1){$('#prev').onclick=()=>show(j-1);$('#next').onclick=()=>show(j+1)}
 const key=e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('input,textarea'))return;if(e.key==='ArrowRight'){show(j+1);e.preventDefault()}if(e.key==='ArrowLeft'){show(j-1);e.preventDefault()}};addEventListener('keydown',key);
 swipe($('.stage'));
 const all=setTimeout(()=>h.p.forEach(p=>{const m=new Image;m.src=src(p[0]);keep.push(m)}),900);stop=()=>{removeEventListener('keydown',key);clearTimeout(all);ro.disconnect();endFull()};
}

function firm(){
 const st=Object.fromEntries(FIRM.find(f=>f.t==='Statistics').li.map(x=>x.split(': ')));
 main.innerHTML=`<section class="say wrap"><p>“The mission of The Hopkins Company is to address each Client’s residential needs with the thoughtful insight of a trusted friend and the design capabilities of an accomplished expert. Every home that we create will be an individual architectural expression of our Clients’ aesthetic preferences. Client satisfaction will be the most important measure of our success as we strive to fulfill this mission.”</p><cite>George Hopkins, Jr.</cite></section>
<div class="stats"><div><b>1972</b>Founded</div><div><b>${st['Architectural Projects']}</b>Architectural projects</div><div><b>${st['Feature Articles Published']}</b>Feature articles published</div><div><b>${st['States where homes were built']}</b>States where homes were built</div></div>
<div class="wrap" style="padding-block:20px 60px">${FIRM.map(f=>`<section class="row"><img src="i/firm${f.i}.webp" alt="" loading="lazy" width="500" height="370"><div><h2>${esc(f.t)}</h2>${f.p.map(p=>`<p>${esc(p)}</p>`).join('')}${f.li.length?`<ul>${f.li.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:''}</div></section>`).join('')}</div>`;
}
function contact(){
 main.innerHTML=`<div class="wrap"><h1 style="text-align:center;padding-top:20px">Contact</h1><div class="con"><section><h2>Covington, main office</h2><p>106 Park Place, Suite 302<br>Covington, LA 70433</p><a class="big" href="tel:+19858925000">985.892.5000</a></section><a href="#book"><img src="i/cover.webp" alt="Look inside Creating Your Architectural Style" width="424" height="424"></a><section><h2>Metairie office</h2><p>300 Carrollton Avenue<br>Metairie, LA 70005</p><a class="big" href="tel:+15048388700">504.838.8700</a></section></div><p style="text-align:center;margin:-40px 0 60px"><a class="big" href="mailto:office@hopkinsco.com">office@hopkinsco.com</a><br>Member, American Institute of Architects</p></div>`;
}
// The book: spread n holds pages 2n-2 and 2n-1. Unfinished pages in the scan are left out.
const TOC=[['Planning your style',[['Deciding to build a new home',19],['Making design decisions',25],['The design process',33],['Your lifestyle and home layout',37]]],['Creating your architectural style',[['The conceptual design',43],['Selecting your architectural style',49],['Relating the style and floor plan',57]]],['Architectural styles',[['Overview',67],['Colonial architecture',73],['French Colonial',75],['English Colonial',76],['Dutch Colonial',77],['Spanish Colonial',78],['Colonial Revival',81],['Georgian architecture',83],['Regional Georgian styles',85],['West Indies style',86],['Federal style',89],['Greek Revival',90],['Southern plantations',93],['Italian architecture',97],['Italian Renaissance Revival',98],['Italian Villa style',101],['Italianate architecture',102],['The Victorian period',105],['French architecture',109],['Second Empire',110],['French Normandy',113],['French Provincial',114],['Beaux Arts',117],['Neoclassical architecture',119],['Mediterranean style',123],['Contemporary style',125]]],['Creating rooms',[['The kitchen',133],['The dining room',147],['The great room',157],['The master bedroom suite',165],['The library, study and home office',177],['Pavilions, gazebos and cabanas',183],['The wine cellar',191]]],['Design elements',[['Porches and verandas',199],['Windows',203],['Doors',207],['Staircases',211],['Cabinetry and millwork',217],['Fireplaces and chimneys',221],['Porticos',225],['Ironwork',229],['Ceilings',233],['Roofs',235],['Dormer windows',239],['Swimming pools',243],['Fountains',249],['Walls, fences and gates',251]]],['The design team',[['The architect',259],['The structural engineer',267],['The interior designer',271],['The landscape architect',283],['The general contractor',289]]]];
const SP=Array.from({length:153},(_,i)=>i+1).filter(n=>![3,7,150].includes(n));
function book(pg){
 main.innerHTML=`<div class="wrap book"><div class="ttl" style="padding-top:12px"><h1>Creating Your Architectural Style</h1><span>George D. Hopkins, Jr., Ph.D., Architect</span></div><div class="spread"><img id="sp" alt="" width="1600" height="796"><button class="arr" id="prev" aria-label="Previous pages">‹</button><button class="arr" id="next" aria-label="Next pages">›</button></div><p class="cap" style="padding-top:8px" aria-live="polite"></p><div class="toc">${TOC.map(([t,a])=>`<section><h3>${t}</h3>${a.map(([x,n])=>`<button data-pg="${n}">${x}</button>`).join('')}</section>`).join('')}</div></div>`;
 let i;const to=x=>{i=Math.max(0,Math.min(SP.length-1,x));const n=SP[i];$('#sp').src=`b/${n}.webp`;$('#sp').alt=n===1?'Opening page':`Pages ${2*n-2} and ${2*n-1}`;$('.cap').textContent=n===1?'Opening page':n===153?'Acknowledgements':`Pages ${2*n-2} and ${2*n-1}`;[1,-1,2].forEach(d=>{if(SP[i+d])new Image().src=`b/${SP[i+d]}.webp`})};
 const page=n=>to(SP.indexOf(Math.floor(n/2)+1));pg?page(pg):to(0);
 $('#prev').onclick=()=>to(i-1);$('#next').onclick=()=>to(i+1);main.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{page(+b.dataset.pg);$('.spread').scrollIntoView({block:'nearest'})});
 const key=e=>{if(e.key==='ArrowRight')to(i+1);if(e.key==='ArrowLeft')to(i-1)};addEventListener('keydown',key);stop=()=>removeEventListener('keydown',key);
}

const what=p=>p.e.includes('Staircases')?'Staircase':p.r||(p.v==='Detail'||p.v==='Other exterior')&&p.e[0]||lab(p);
function file(shared){
 const ids=shared?[...new Set(shared.split('.').map(Number))].filter(k=>PK.has(k)):[...saved],n=ids.length,link=location.href.split('#')[0]+'#file-'+ids.join('.');
 const quote='<p class="lead">“It is never too soon to start a design file, even if you are just beginning to think about building a new home.” <a href="#book-33">George Hopkins, page 33 of the book</a></p>';
 if(!n){main.innerHTML=`<div class="wrap filepage"><h1>My design file</h1>${quote}<p>Save the photos you love as you look around, then send them to the firm in one step. Every photo has a Save button.</p><p class="links"><a class="btn" href="#photos-staircases">Staircases</a><a class="btn" href="#photos-kitchen">Kitchens</a><a class="btn" href="#photos-porches-and-verandas">Porches</a><a class="btn" href="#portfolio">All homes</a></p></div>`;return}
 main.innerHTML=`<div class="wrap wide filepage"><h1>${shared?'A design file':'My design file'}</h1>${shared?`<p class="lead">${plural(n,'photo')} someone saved from this site.</p><p><button class="btn" id="take">Add these to my design file</button></p>`:quote}<div class="${shared?'':'filecols'}"><div class="photos">${ids.map(k=>tile(PK.get(k))).join('')}</div>${shared?'':`<aside><h2>Send it to the firm</h2><label for="note">What do you love about these?</label><textarea id="note" rows="5" placeholder="The curve of this staircase, the light in this kitchen">${esc(note)}</textarea><a class="btn" id="send">Email my design file</a><button class="btn line" id="copy">Copy a link to it</button><p class="fine" aria-live="polite">This opens an email to the firm in your own mail program. Nothing goes out until you press send there.</p></aside>`}</div></div>`;marks();
 if(shared){$('#take').onclick=()=>{ids.forEach(k=>saved.add(k));store('hopkins-file',[...saved].join('.'));location.hash='file'};return}
 const mail=()=>{const L=ids.map(k=>PK.get(k)).slice(0,20).map(p=>`- ${what(p)}, ${p.h.t}`);if(n>20)L.push(`- and ${n-20} more`);$('#send').href='mailto:office@hopkinsco.com?subject='+encodeURIComponent('My design file')+'&body='+encodeURIComponent(`Hello,\n\nThese are the photos I saved from your website:\n\n${L.join('\n')}\n${note.trim()?`\nWhat I love about them:\n${note.trim()}\n`:''}\nSee them all together:\n${link}\n`)};mail();
 $('#note').oninput=e=>{note=e.target.value.slice(0,1000);store('hopkins-note',note);mail()};
 $('#copy').onclick=async()=>{let ok=1;try{await navigator.clipboard.writeText(link)}catch{ok=0}$('.fine').textContent=ok?'Copied. Anyone who opens the link sees these photos.':`Copy this link: ${link}`};
}

const clear=()=>Object.values(F).forEach(s=>s.clear());
const nav=()=>{document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===(cur==='home'?'portfolio':cur)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));marks()};
function route(){
 let r;try{r=decodeURIComponent(location.hash.slice(1))}catch{r=''}if(r==='main')return;r=r||'start';
 if(cur==='portfolio')scroll=scrollY;stop();stop=()=>{};let back=0,m;if(cur==='file')from='file';else if(cur!=='home')from='';
 if(m=r.match(/^drawing-(.+)$/)){home(m[1],1);cur='home';scrollTo({top:0,behavior:'instant'});const go=()=>$('#drawing')?.scrollIntoView();go();setTimeout(go,60);nav();return}
 if(m=r.match(/^home-(.+?)(?:--(\d+))?$/)){home(m[1],+m[2]||1);cur='home'}
 else if(m=r.match(/^style-(.+)$/)){clear();const k={'colonial-and-english':'colonial-english','other-buildings':'other'}[m[1]]||m[1],s=NAMES.find(x=>slug(x)===k);if(s)F.s.add(s);mode='homes';portfolio();cur='portfolio'}
 else if(m=r.match(/^setting-(.+)$/)){clear();const s=Object.keys(SET).find(x=>slug(x)===m[1]);if(s)F.w.add(s);open.w=1;mode='homes';portfolio();cur='portfolio'}
 else if(m=r.match(/^file(?:-([\d.]+))?$/)){file(m[1]);cur='file'}
 else if(m=r.match(/^photos-(.+)$/)){clear();mode='photos';for(const [k,,o] of GROUPS.slice(1)){const x=o.find(y=>slug(y)===m[1]);if(x){F[k].add(x);open[k]=1}}portfolio();cur='portfolio'}
 else if(r==='portfolio'){back=cur==='home';if(cur==='start'){clear();mode='homes'}portfolio();cur='portfolio'}
 else if(m=r.match(/^book(?:-(\d+))?$/)){book(+m[1]);cur='book'}
 else if(r==='firm'){firm();cur='firm'}else if(r==='contact'){contact();cur='contact'}else{start();cur='start'}
 nav();
 scrollTo({top:back?scroll:0,behavior:'instant'});
}
document.addEventListener('click',e=>{const b=e.target.closest('button,a[data-skip]');if(!b)return;const d=b.dataset;
 if('skip' in d){e.preventDefault();main.focus();return}
 if(d.save){toggle(+d.save);if(cur==='file'&&location.hash==='#file')file();return}
 if(d.mode)mode=d.mode;else if('clear' in d)clear();else if(d.k){F[d.k].has(d.x)?F[d.k].delete(d.x):F[d.k].add(d.x)}else return;
 paint();const y=$('.port').getBoundingClientRect().top;if(y<0&&!$('.side').classList.contains('open'))scrollBy({top:y,behavior:'instant'})});
// Fetch a home's thumbnails as soon as the pointer reaches its card, and the rest when idle
const warm=i=>{new Image().src=`t/${i}.webp?v=4`};document.addEventListener('pointerover',e=>{const a=e.target.closest?.('a[data-id]');if(a){const h=by[a.dataset.id];warm(h.i);new Image().src=src(h.p[0][0])}});
addEventListener('load',()=>{let i=0;const next=()=>{if(i++>=H.length)return;const m=new Image;m.onload=m.onerror=next;m.src=`t/${i}.webp?v=4`};setTimeout(()=>{next();next();next()},1200)});
addEventListener('hashchange',route);route();
}
