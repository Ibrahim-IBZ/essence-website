// Case study pages: phone menu, and a bar that matches the section behind it.
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');
const header = document.querySelector('.site-header');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav.classList.toggle('open', open);
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
});
document.addEventListener('click', (e) => { if (!e.target.closest('.site-header')) setMenu(false); });

const surfaces = [...document.querySelectorAll('main > section, .site-footer')];
function matchBar() {
  const line = header.getBoundingClientRect().bottom + 2;
  const behind = surfaces.filter((s) => s.getBoundingClientRect().top <= line).pop();
  const has = (name) => behind && behind.classList.contains(name);
  header.dataset.tone = !behind || has('dark') ? 'dark' : has('fog') ? 'fog' : 'white';
}
let queued = false;
window.addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; matchBar(); });
}, { passive: true });
matchBar();
