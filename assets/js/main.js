const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Loading screen: at least 2.3s, never longer than 4s
const started = performance.now();
const open = () => root.classList.add('ready');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finish = () => setTimeout(open, calm ? 0 : Math.max(0, 2300 - (performance.now() - started)));
// It plays once per visit; after that the page opens straight away
if (root.classList.contains('seen')) requestAnimationFrame(() => requestAnimationFrame(open));
else if (document.readyState === 'complete') finish();
else addEventListener('load', finish);
setTimeout(open, 4000);

// Headings rise word by word
$$('[data-words]').forEach((heading) => {
  let i = 0;
  const wrap = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) { wrap(child); return; }
      const parts = child.textContent.split(/(\s+)/).map((part) => {
        if (!part.trim()) return part ? ' ' : '';
        const outer = document.createElement('span');
        const inner = document.createElement('span');
        outer.className = 'w';
        inner.textContent = part;
        inner.style.setProperty('--i', i++);
        outer.append(inner);
        return outer;
      });
      child.replaceWith(...parts);
    });
  };
  wrap(heading);
});
$$('[data-stagger], .menu nav').forEach((group) => {
  [...group.children].forEach((el, i) => el.style.setProperty('--i', i));
});

// Sections animate once as they arrive
const arrive = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    arrive.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });
$$('[data-reveal], [data-stagger], [data-words], [data-wipe]').forEach((el) => arrive.observe(el));

// Menu
const menu = $('[data-menu]');
const menuBtn = $('[data-menu-btn]');
function setMenu(on) {
  root.classList.toggle('menu-open', on);
  menu.inert = !on;
  menuBtn.setAttribute('aria-expanded', on);
  menuBtn.setAttribute('aria-label', on ? 'Close menu' : 'Menu');
  root.style.overflow = on ? 'hidden' : '';
}
menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
$$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
matchMedia('(min-width: 1100px)').addEventListener('change', () => setMenu(false));

// Quick contact button
const fab = $('[data-fab]');
const fabBtn = $('button', fab);
const fabList = $('.fab__list', fab);
function setFab(on) {
  fab.classList.toggle('is-open', on);
  fabList.inert = !on;
  fabBtn.setAttribute('aria-expanded', on);
}
fabBtn.addEventListener('click', () => setFab(!fab.classList.contains('is-open')));
addEventListener('click', (e) => { if (!fab.contains(e.target)) setFab(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { setFab(false); setMenu(false); } });
// It steps aside while the hero or footer shows its own buttons
const near = new Set();
const watch = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target)));
  fab.classList.toggle('is-away', near.size > 0);
  if (near.size) setFab(false);
});
$$('.hero .btns, .foot__top .btns, .foot__base').forEach((el) => watch.observe(el));

// Mark the current section in the navigation
const links = $$('.nav__links a');
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const link = links.find((a) => a.hash === `#${entry.target.id}`);
    if (link) link.classList.toggle('is-here', entry.isIntersecting);
  });
}, { rootMargin: '-45% 0px -54% 0px' });
$$('main section[id]').forEach((s) => spy.observe(s));

// The navigation turns into a capsule once the page moves
const nav = $('[data-nav]');
const solid = () => nav.classList.toggle('is-solid', scrollY > 40);
addEventListener('scroll', solid, { passive: true });
solid();

// The fan rests while it is off screen
const wheel = $('.fan ul');
new IntersectionObserver(([entry]) => {
  wheel.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused';
}, { rootMargin: '80px' }).observe(wheel.parentElement);

// Service panels: the one you point at opens
const panels = $$('.panel');
panels.forEach((panel) => ['mouseenter', 'click', 'focus'].forEach((type) => {
  panel.addEventListener(type, () => panels.forEach((p) => p.classList.toggle('is-open', p === panel)));
}));

// Photo album
const album = $('[data-album]');
const reel = $('ul', album);
const current = () => Math.round(reel.scrollLeft / reel.clientWidth);
const total = reel.children.length;
const count = () => { $('[data-count]').textContent = `${current() + 1} / ${total}`; };
const show = (i, behavior) => reel.scrollTo({ left: ((i + total) % total) * reel.clientWidth, behavior });
$$('[data-photo]').forEach((btn) => btn.addEventListener('click', () => {
  album.showModal();
  root.style.overflow = 'hidden';
  show(Number(btn.dataset.photo), 'instant');
  count();
}));
$$('[data-step]').forEach((btn) => btn.addEventListener('click', () => show(current() + Number(btn.dataset.step), 'smooth')));
reel.addEventListener('scroll', count, { passive: true });
album.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { e.preventDefault(); show(current() + 1, 'smooth'); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); show(current() - 1, 'smooth'); }
});
$('[data-close]').addEventListener('click', () => album.close());
album.addEventListener('close', () => { root.style.overflow = ''; });

// Guest reviews: move on by themselves, rest while hovered or off screen
const reviews = $('[data-reviews]');
const quotes = $$('li', reviews);
const dots = $$('.dots i', reviews);
let quote = 0;
let seen = false;
let held = false;
let timer;
function turn(step) {
  quote = (quote + step + quotes.length) % quotes.length;
  [quotes, dots].forEach((set) => set.forEach((el, i) => el.classList.toggle('is-on', i === quote)));
  wait();
}
function wait() {
  clearTimeout(timer);
  if (seen && !held && !calm) timer = setTimeout(() => turn(1), 5000);
}
$$('[data-turn]', reviews).forEach((btn) => btn.addEventListener('click', () => turn(Number(btn.dataset.turn))));
[['mouseenter', true], ['mouseleave', false], ['focusin', true], ['focusout', false]].forEach(([type, on]) => {
  reviews.addEventListener(type, () => { held = on; wait(); });
});
new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wait(); }).observe(reviews);
let swipe = 0;
reviews.addEventListener('touchstart', (e) => { swipe = e.touches[0].clientX; }, { passive: true });
reviews.addEventListener('touchend', (e) => {
  const moved = e.changedTouches[0].clientX - swipe;
  if (Math.abs(moved) > 45) turn(moved < 0 ? 1 : -1);
}, { passive: true });
