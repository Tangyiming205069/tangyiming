'use strict';
const $ = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const root = document.documentElement;
const pages = all('section');
const last = pages.length - 1;
const menu = $('#menu');
const dialog = $('dialog');
const rail = $('#rail');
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
let step = 0, trigger, settled, frame, motion;
const scenes = [], stops = [];
const photos = {voyage:71,coast:84,city:77,campus:80,ranking:79,sky:78,research:77,reviews:76,lab:82,beacon:86};
history.scrollRestoration = 'manual';
pages.forEach((page,i) => {
  const scene = document.createElement('div');
  scene.className = 'scene';
  const image = new Image();
  image.alt = '';
  if (i !== current) image.fetchPriority = 'low';
  image.src = 'asset/' + page.dataset.art + '.webp';
  scene.style.setProperty('--mobile', photos[page.dataset.art] + '%');
  scene.append(image);
  page.prepend(scene);
  scenes.push(scene);
  const a = document.createElement('a');
  a.className = 'stop';
  a.href = anchor(i);
  a.innerHTML = '<b></b><span></span>';
  rail.append(a);
  stops.push(a);
});
all('a[href^="https:"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
dialog.append($('.social').cloneNode(true));
dialog.lastElementChild.style.justifyContent = 'center';
all('[data-menu]').forEach(button => {
  button.setAttribute('aria-controls','menu');
  button.setAttribute('aria-expanded','false');
});
function translate() {
  $('#toggle').ariaLabel = text('时间线目录|Timeline menu');
  $('.close').ariaLabel = text('关闭|Close');
  $('nav').ariaLabel = text('主导航|Main navigation');
  $('.tools .contact').ariaLabel = text('联系我|Contact');
  document.title = text('唐一茗 Yiming Tang|Yiming Tang 唐一茗') + ' · AgentVoya';
  stops.forEach((a,i) => {
    a.lastElementChild.textContent = dateOf(i);
    a.title = a.ariaLabel = dateOf(i) + ' · ' + nameOf(i);
  });
  update();
}
function update() {
  pages.forEach((page,i) => {
    const on = i === current;
    page.classList.toggle('active',on);
    page.inert = !on;
    stops[i].classList.toggle('current',on);
    stops[i].classList.toggle('past',i < current);
    if (on) stops[i].setAttribute('aria-current','step');
    else stops[i].removeAttribute('aria-current');
  });
  all('nav>*').forEach(el => el.classList.toggle('current',
    el.hash === anchor(current) || (el.dataset.menu === pages[current].dataset.group && current !== last && !!el.dataset.menu)));
  $('#number').textContent = String(current+1).padStart(2,'0');
  $('#advance').ariaLabel = $('#hint').textContent = current === last ? text('回到首页|Back to top') : text('向下滚动|Scroll down');
  $('.ring').style.transform = current === last ? 'rotate(180deg)' : '';
  $('#advance').title = nameOf((current+1)%pages.length);
}
function setURL() {
  const url = new URL(location.href);
  url.hash = current ? anchor(current) : '';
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
  menu.style.left = box.x + box.width/2 - $('header').getBoundingClientRect().x + 'px';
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
$('.close').onclick = () => dialog.close();
dialog.onclick = e => {
  const r = dialog.getBoundingClientRect();
  if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
};
$('#language').onclick = () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en';
  const url = new URL(location.href);
  url.searchParams.set('lang',root.lang.slice(0,2));
  history.replaceState(null,'',url);
  translate();
  $('.active .copy').scrollTop = 0;
};
$('#advance').onclick = () => go((current+1)%pages.length);

// Keep a native scroll surface for touch, scrollbars and assistive technology.
// Only two photographs and their text layers participate in each dissolve.
const visible = new Set();
function paint(from,to,t) {
  const direction = Math.sign(to-from);
  for (const i of visible) {
    if (i !== from && i !== to) {
      scenes[i].style.visibility = pages[i].lastElementChild.style.visibility = 'hidden';
      visible.delete(i);
    }
  }
  for(const i of new Set([from,to])) {
    const entering = i === to;
    const scene = scenes[i];
    const copy = pages[i].lastElementChild;
    const d = direction * (entering ? 1-t : -t);
    const alpha = entering ? t : 1-t;
    visible.add(i);
    scene.style.visibility = 'visible';
    scene.style.zIndex = entering ? '2' : '1';
    scene.style.opacity = entering ? t : 1;
    scene.firstChild.style.transform = 'translate3d(0,' + (2.6*d) + '%,0) scale(' + (1.002+Math.abs(d)*.084) + ')';
    copy.style.visibility = alpha > .18 ? 'visible' : 'hidden';
    copy.style.opacity = Math.max(0,(alpha-.30)/.70);
    copy.style.transform = 'translate3d(0,calc(-50% + ' + d*11 + 'vh),0)';
    copy.style.filter = alpha > .98 ? '' : 'blur(' + 5*(1-alpha) + 'px)';
  }
  rail.style.setProperty('--progress',((from+(to-from)*t)/last*100)+'%');
}
function rest() {paint(current,current,1)}
function finish() {
  cancelAnimationFrame(frame);
  motion = null;
  rest();
}
function go(index,instant=false) {
  hideMenu();
  clearTimeout(settled);
  const from = current;
  current = clamp(index);
  if(from !== current) pages[current].lastElementChild.scrollTop = 0;
  update();
  setURL();
  cancelAnimationFrame(frame);
  window.scrollTo(0,step*current);
  if(instant || from === current || reduced.matches) return finish();
  const start = performance.now();
  motion = {from};
  function tick(now) {
    const u = Math.max(0,Math.min(1,(now-start)/920));
    const t = u*u*u*(10+u*(-15+6*u));
    if(u < 1) {
      paint(from,current,t);
      frame = requestAnimationFrame(tick);
    } else finish();
  }
  tick(start);
}
function resize() {
  step = pages[0].getBoundingClientRect().height;
  go(current,true);
}
window.addEventListener('resize',resize);
window.addEventListener('hashchange',() => go(toIndex(location.hash)));
window.addEventListener('scroll',() => {
  const position = clamp(scrollY / step);
  if (Math.abs(position-current)*step < 1.1 && motion) return;
  if(motion) finish();
  const next = Math.round(position);
  if(next !== current) {current=next;update();hideMenu()}
  if(reduced.matches || Math.abs(position-current)*step < 1.1) rest();
  else paint(Math.floor(position),Math.ceil(position),position%1);
  clearTimeout(settled);
  settled = setTimeout(setURL,160);
},{passive:true});
function canScroll(el,direction) {
  return el.scrollHeight > el.clientHeight + 2 && (direction > 0 ?
    el.scrollTop+el.clientHeight < el.scrollHeight-2 : el.scrollTop > 2);
}
let accumulated=0,lastWheel=0,cooldown=0;
window.addEventListener('wheel',e => {
  if(dialog.open || e.ctrlKey || e.metaKey || !menu.hidden || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
  if(e.target.closest('.copy') && canScroll($('.active .copy'),e.deltaY)) return;
  e.preventDefault();
  const now = performance.now();
  const gap = now-lastWheel;
  lastWheel=now;
  if(now<cooldown || (gap<95 && Math.abs(e.deltaY)<12 && now-cooldown<350)) return;
  if(gap>150 || Math.sign(accumulated)!==Math.sign(e.deltaY)) accumulated=0;
  accumulated+=e.deltaY*(e.deltaMode ? 32 : 1);
  if(Math.abs(accumulated)>=30) {
    const next = clamp(current+Math.sign(accumulated));
    accumulated=0;
    if(next!==current){go(next);cooldown=now+830}
  }
},{passive:false});
window.addEventListener('keydown',e => {
  if(dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.key==='Escape') return hideMenu(true);
  if(!menu.hidden) return;
  if(e.key===' ' && e.target.closest('a,button')) return;
  const target = {ArrowDown:current+1,ArrowRight:current+1,PageDown:current+1,' ':current+(e.shiftKey?-1:1),
    ArrowUp:current-1,ArrowLeft:current-1,PageUp:current-1,Home:0,End:last}[e.key];
  if(target === undefined) return;
  const copy = $('.active .copy');
  if(!['Home','End','ArrowRight','ArrowLeft'].includes(e.key) && canScroll(copy,target-current)){
    e.preventDefault();copy.scrollBy(0,(target-current)*copy.clientHeight*.65);return;
  }
  e.preventDefault();
  if(!e.repeat) go(target);
});
root.classList.add('ready');
$('footer').hidden=false;
translate();
resize();
