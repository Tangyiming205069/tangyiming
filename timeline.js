'use strict';
const $ = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const root = document.documentElement;
const pages = all('section');
const last = pages.length - 1;
const menu = $('#menu');
const dialog = $('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const text = value => {
  const [zh, en] = value.split('|');
  return root.lang === 'en' && en ? en : zh;
};
const toIndex = hash => Math.max(0,pages.findIndex(p => '#' + p.id === hash));
const clamp = value => Math.min(last, Math.max(0,value));
const anchor = i => '#' + pages[i].id;
const nameOf = i => text(pages[i].dataset.name);
const dateOf = i => text(pages[i].dataset.date);
let current = toIndex(location.hash);
let trigger, settle, nodes=[], positions=[], points=[], lengths=[], target, animation, redraw;
const ns = 'http://www.w3.org/2000/svg';
const line = $('#line'), past = $('.past'), marker = $('#traveller');
const artwork = $('#silk svg');
const narrow = matchMedia('(max-width:760px)');
const el = (tag,props,parent) => {
  const item=document.createElementNS(ns,tag);
  for (const [key,value] of Object.entries(props)) item.setAttribute(key,value);
  parent.appendChild(item);
  return item;
};

// Each strand follows the same knots, narrowing into the one path that runs
// through the real positions of all the events in the document.
const bundle = el('g',{fill:'none','stroke-linecap':'round'},artwork);
const strands=[];
for(let k=0;k<=105;k++){
  const u=k/105;
  const path=el('path',{stroke:'hsl('+(232-12*u)+' 90% '+(44+23*u)+'%)',
    'stroke-width':1.15,opacity:.85-.25*u},bundle);
  strands.push(path);
}
function drawSilk(a=0){
  strands.forEach((strand,k) => {
    const t=k/(strands.length-1), w=Math.sin(t*Math.PI), s=Math.sin(2*t*Math.PI);
    strand.setAttribute('d',[
      'M',895,43+256*t,
      'C',633-104*t,32+74*t,560-38*t,175+360*t,350+65*t,284+260*t+32*s,
      'C',140+103*t,393+160*t+64*s,22+92*t,288-180*t,197+68*t,156+10*t+50*w,
      'C',372+44*t,24+200*t+100*w,635-96*t,100+50*t,617-23*t,362+48*t,
      'C',599+50*t,624+158*t,274+46*t,645-134*t+35*s+38*a,109-5*t,694-24*t,
      'C',26+9*t,718+31*t-17*s-19*a,0,754,0,800
    ].map(n=>typeof n==='number'?n.toFixed(2):n).join(' '));
  });
}
drawSilk();
pages.slice(1).forEach((p,i)=>{
  const art=p.querySelector('.engraving');
  art.style.setProperty('--col',i%3*50+'%');
  art.style.setProperty('--row',Math.floor(i/3)*50+'%');
  nodes.push(el('circle',{class:'node',r:5},line));
});
line.append(marker);
history.scrollRestoration='manual';
all('a[href^="https:"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
dialog.append($('.social').cloneNode(true));
dialog.lastElementChild.style.justifyContent = 'center';
all('[data-menu]').forEach(button => {
  button.setAttribute('aria-controls','menu');
  button.setAttribute('aria-expanded','false');
});
function translate(){
  $('#toggle').ariaLabel = text('时间线目录|Timeline menu');
  all('dialog .close').forEach(b => b.ariaLabel = text('关闭|Close'));
  $('nav').ariaLabel = text('主导航|Main navigation');
  $('.tools .contact').ariaLabel = text('联系我|Contact');
  document.title = text('唐一茗 Yiming Tang|Yiming Tang 唐一茗')+' · AgentVoya';
  update();
}
function update(){
  all('nav>*').forEach(a=>a.classList.toggle('current',a.hash===anchor(current) ||
    (!!a.dataset.menu && a.dataset.menu===pages[current].dataset.group && current!==last)));
  $('aside').hidden=current===0;
  $('aside').classList.toggle('end',current===last);
  $('#prev').title=$('#prev').ariaLabel=nameOf(Math.max(0,current-1));
  $('#next').title=$('#next').ariaLabel=nameOf((current+1)%pages.length);
  if(current===last)$('#next').title=$('#next').ariaLabel=text('回到总览|Back to overview');
  $('output').textContent=current+' / '+last;
}
function setURL(){
  const url=new URL(location.href);
  url.hash=current?anchor(current):'';
  history.replaceState(null,'',url);
}
function hideMenu(focus=false) {
  menu.hidden = true;
  if(trigger) {
    trigger.setAttribute('aria-expanded','false');
    if(focus) trigger.focus({preventScroll:true});
  }
  trigger = null;
}
function showMenu(button) {
  if(trigger === button) return hideMenu();
  hideMenu();
  trigger = button;
  button.setAttribute('aria-expanded','true');
  menu.replaceChildren();
  pages.forEach((page,i) => {
    if (button.dataset.menu && button.dataset.menu !== page.dataset.group) return;
    const link = document.createElement('a');
    link.href = anchor(i);
    link.classList.toggle('current',current === i);
    const date = document.createElement('small');
    date.textContent = dateOf(i);
    link.append(nameOf(i),date);
    menu.append(link);
  });
  menu.hidden = false;
  const box = button.getBoundingClientRect();
  menu.style.left = box.x + box.width/2 + 'px';
  menu.querySelector('a').focus({preventScroll:true});
}
all('[data-menu],#toggle').forEach(b => b.onclick = () => showMenu(b));
document.addEventListener('click',e => {
  const a = e.target.closest('a[href^="#"]');
  if(a) {
    e.preventDefault();
    go(toIndex(a.hash));
  } else if(!e.target.closest('#menu,[data-menu],#toggle')) hideMenu();
});
document.addEventListener('focusin',e => {
  if(trigger && !menu.contains(e.target) && e.target !== trigger) hideMenu();
});
all('.contact').forEach(b => b.onclick = () => {hideMenu();dialog.showModal()});
all('dialog').forEach(panel => {
  panel.querySelector('.close').onclick = () => panel.close();
  panel.addEventListener('click', e => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
  });
});
$('#language').onclick = () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  const url = new URL(location.href);
  url.searchParams.set('lang',root.lang.slice(0,2));
  history.replaceState(null,'',url);
  translate();
  measure();go(current,true);
};
$('#prev').onclick=()=>go(current-1);
$('#next').onclick=()=>go((current+1)%pages.length);

// A single measured Bézier path. The tip moves forward or backward by arc
// length, so it stays attached even where the line curves between stops.
function measure(){
  const origin=$('#silk').getBoundingClientRect();
  const start=origin.bottom+scrollY;
  const x=origin.left;
  positions=pages.map((p,i)=>i ? Math.min(document.documentElement.scrollHeight-innerHeight,
    p.offsetTop+Math.max(0,(p.offsetHeight-innerHeight)/2)):0);
  points=pages.map((p,i)=>i ? p.offsetTop+p.offsetHeight*.5 : start);
  let d='M '+x+' '+start;
  lengths=[0];
  for(let i=1;i<=last;i++){
    const top=points[i-1],height=points[i]-top;
    const wave=(narrow.matches?Math.min(14,innerWidth*.034):Math.min(innerWidth*.044,80))*(i%2===0?-1:1);
    d+=' C '+x+' '+(top+height*.38)+', '+(x+wave)+' '+(top+height*.3)+', '+(x+wave*.5)+' '+(top+height*.5)
      +' S '+x+' '+(top+height*.82)+', '+x+' '+points[i];
    past.setAttribute('d',d);
    lengths.push(past.getTotalLength());
    nodes[i-1].setAttribute('cx',x);
    nodes[i-1].setAttribute('cy',points[i]);
  }
  $('.future').setAttribute('d',d);
  past.style.strokeDasharray=lengths[last]+' '+lengths[last];
}
let prevSilk=0;
function render(){
  redraw=0;
  const y=Math.max(0,scrollY);
  let i=1;
  while(i<last && positions[i]<y)i++;
  const t=Math.min(1,Math.max(0,(y-positions[i-1])/Math.max(1,positions[i]-positions[i-1])));
  const distance=lengths[i-1]+(lengths[i]-lengths[i-1])*t;
  past.style.strokeDashoffset=lengths[last]-distance;
  const pt=past.getPointAtLength(distance);
  marker.setAttribute('transform','translate('+pt.x+' '+pt.y+')');
  const active=t<.5?i-1:i;
  if(active!==current){current=active;update()}
  nodes.forEach((dot,j)=>dot.classList.toggle('done',distance>=lengths[j+1]-1));
  if(!reduced.matches){
    const phase=Math.min(1,y/innerHeight);
    if(Math.abs(phase-prevSilk)>.008 || phase===0 && prevSilk!==0){
      drawSilk(phase);prevSilk=phase;
    }
    pages.slice(1).forEach((p,n)=>{
      const offset=(positions[n+1]-y)/innerHeight;
      const raw=Math.max(-1,Math.min(1,offset));
      const strength=Math.max(0,Math.abs(raw)-.08);
      const drift=raw*strength;
      const copy=p.querySelector('.copy'), art=p.querySelector('.engraving');
      const opacity=1-(narrow.matches ? .35 : .76)*strength;
      copy.style.opacity=art.style.opacity=opacity;
      copy.style.transform='translate3d(0,'+drift*42+'px,0)';
      art.style.transform='translate3d(0,'+(-drift*60)+'px,0) scale('+(1-.105*strength)+')';
    });
  }
}
function cancel(){
  cancelAnimationFrame(animation);animation=0;target=undefined;
}
function go(index,instant=false){
  hideMenu();cancel();
  target=clamp(index);
  const page=pages[target];
  const start=scrollY, end=page.offsetHeight>innerHeight+5 ? page.offsetTop : positions[target], gap=end-start;
  if(instant || reduced.matches || Math.abs(gap)<2){
    window.scrollTo(0,end);render();setURL();cancel();return;
  }
  const duration=Math.min(1650,320+Math.min(1,Math.abs(gap)/innerHeight)*365+Math.abs(gap)/innerHeight*155);
  const time=performance.now();
  function move(now){
    const u=Math.min(1,Math.max(0,(now-time)/duration));
    const ease=u*u*u*(10+u*(-15+6*u));
    window.scrollTo(0,start+gap*ease);
    if(u<1) animation=requestAnimationFrame(move);
    else{cancel();render();setURL()}
  }
  animation=requestAnimationFrame(move);
}
function resize(){
  measure();render();
}
window.addEventListener('resize',resize);
window.addEventListener('hashchange',()=>go(toIndex(location.hash)));
window.addEventListener('scroll',()=>{
  if(!redraw)redraw=requestAnimationFrame(render);
  clearTimeout(settle);settle=setTimeout(setURL,125);
},{passive:true});
// Tiny swipes can stop between sections. Settle near a node on touch devices,
// leaving the middle of any long entry available for normal reading.
let touching=false, snapTimer;
window.addEventListener('touchstart',()=>{touching=true;clearTimeout(snapTimer);cancel()},{passive:true});
function settleTouch(){
  clearTimeout(snapTimer);
  if(!touching&&!animation&&narrow.matches&&!reduced.matches){
    snapTimer=setTimeout(()=>{
      if(touching||animation||!menu.hidden||document.querySelector("dialog[open]"))return;
      const page=pages[current];
      const gap=Math.abs(scrollY-page.offsetTop);
      if(gap>3&&gap<innerHeight*.34&&page.offsetHeight<=innerHeight+3)go(current);
    },140);
  }
}
window.addEventListener('scroll',settleTouch,{passive:true});
window.addEventListener('touchend',()=>{touching=false;settleTouch()},{passive:true});
window.addEventListener('touchcancel',()=>{touching=false},{passive:true});
let prevWheel=0,delta=0,lock=0;
window.addEventListener('wheel',e=>{
  if(document.querySelector("dialog[open]")||!menu.hidden||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  if(narrow.matches||reduced.matches||pages[current].offsetHeight>innerHeight+5){
    cancel();return;
  }
  e.preventDefault();
  const now=performance.now(), pause=now-prevWheel;
  prevWheel=now;
  if(now<lock || (pause<100 && now-lock<330 && Math.abs(e.deltaY)<15))return;
  if(pause>130||Math.sign(delta)!==Math.sign(e.deltaY))delta=0;
  delta+=e.deltaY*(e.deltaMode?35:1);
  if(Math.abs(delta)>=28){
    const dest=clamp(current+Math.sign(delta));
    delta=0;
    if(dest!==current){go(dest);lock=now+810}
  }
},{passive:false});
window.addEventListener('keydown',e=>{
  if(document.querySelector("dialog[open]")||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape')return hideMenu(true);
  if(!menu.hidden||e.key===' '&&e.target.closest('a,button'))return;
  const index=target??current;
  const dest={ArrowDown:index+1,ArrowRight:index+1,PageDown:index+1,' ':index+(e.shiftKey?-1:1),
    ArrowUp:index-1,ArrowLeft:index-1,PageUp:index-1,Home:0,End:last}[e.key];
  if(dest===undefined)return;
  if(['ArrowDown','ArrowUp','PageUp','PageDown',' '].includes(e.key)&&pages[current].offsetHeight>innerHeight+4){cancel();return}
  e.preventDefault();if(!e.repeat)go(dest);
});
translate();measure();go(current,true);
document.fonts.ready.then(resize);

// The Existi selection is entirely static. Opening a Charm never contacts the app.
$('#open-charms').onclick = () => {
  cancel();
  $('#charm-wall').showModal();
};
$('#charm-wall').addEventListener('close', () => {
  const index = toIndex('#existi');
  if (pages[index].offsetHeight <= innerHeight + 5) go(index, true);
});
const showcase = $('#charm-detail');
const charms = all('.charms button');
let selectedCharm = 0;
function translateWall() {
  for (const charm of charms) {
    const label = text(charm.dataset.label);
    charm.ariaLabel = label;
    charm.title = label;
    charm.querySelector('img').alt = label;
  }
  $('#charm-prev').ariaLabel = text('上一枚成就|Previous Charm');
  $('#charm-next').ariaLabel = text('下一枚成就|Next Charm');
}
function showCharm(index) {
  selectedCharm = (index + charms.length) % charms.length;
  const button = charms[selectedCharm];
  const {label, note, rule, tone} = button.dataset;
  const image = $('#charm-stage img');
  image.src = button.querySelector('img').getAttribute('src');
  showcase.style.setProperty('--charm-color', tone);
  $('#charm-name').textContent = text(label);
  $('#charm-note').textContent = text(note);
  $('#charm-rule').textContent = text(rule);
  $('#charm-position').textContent = (selectedCharm+1) + ' / ' + charms.length;
  if (!showcase.open) {
    cancel();
    showcase.showModal();
  }
  if (!reduced.matches) image.animate(
    [{opacity:.3, transform:'scale(.92) rotate(-3deg)'},{opacity:1,transform:'none'}],
    {duration:300, easing:'cubic-bezier(.2,.7,.3,1)'});
}
translateWall();
$('#language').addEventListener('click',translateWall);
charms.forEach((button,index)=>button.onclick=()=>showCharm(index));
$('#charm-prev').onclick=()=>showCharm(selectedCharm-1);
$('#charm-next').onclick=()=>showCharm(selectedCharm+1);
showcase.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    showCharm(selectedCharm+(e.key==='ArrowLeft'?-1:1));
  }
});
let swipeOrigin;
const stage = $('#charm-stage');
stage.addEventListener('touchstart',e=>{
  swipeOrigin=e.touches.length===1 ? e.touches[0] : null;
},{passive:true});
stage.addEventListener('touchend',e=>{
  if(!swipeOrigin)return;
  const dx=e.changedTouches[0].clientX-swipeOrigin.clientX;
  const dy=e.changedTouches[0].clientY-swipeOrigin.clientY;
  swipeOrigin=null;
  if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.5)showCharm(selectedCharm+(dx<0?1:-1));
},{passive:true});
