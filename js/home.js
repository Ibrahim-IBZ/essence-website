// Phone menu, plus the active nav link as sections scroll past.
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.site-nav');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav.classList.toggle('open', open);
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
});
document.addEventListener('click', (e) => { if (!e.target.closest('.site-header')) setMenu(false); });

const links = [...nav.querySelectorAll('a')];
const sections = links
  .map((link) => ({ link, el: document.querySelector(link.getAttribute('href')) }))
  .sort((a, b) => a.el.offsetTop - b.el.offsetTop);

// The bar matches whichever section sits behind it.
const header = document.querySelector('.site-header');
const surfaces = [...document.querySelectorAll('main > section, .site-footer')];
function matchBar() {
  const line = header.getBoundingClientRect().bottom + 2; // the section touching the bar's lower edge
  const behind = surfaces.filter((s) => s.getBoundingClientRect().top <= line).pop();
  const has = (name) => behind && behind.classList.contains(name);
  header.dataset.tone = !behind || has('dark') ? 'dark' : has('fog') ? 'fog' : 'white';
}

function markActive() {
  matchBar();
  const line = window.innerHeight * 0.4;
  let current = sections[0];
  for (const s of sections) if (s.el.getBoundingClientRect().top <= line) current = s;
  for (const { link } of sections) {
    if (link === current.link) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}
let queued = false;
window.addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; markActive(); });
}, { passive: true });
markActive();

// Projects: the arrows move one card at a time and switch off at either end.
const scroller = document.querySelector('.projects-scroller');
const controls = [...document.querySelectorAll('.projects .control')];
function markEdges() {
  const start = scroller.scrollLeft <= 1;
  const end = scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth - 1;
  controls.forEach((b) => { b.disabled = b.dataset.move === '-1' ? start : end; });
}
controls.forEach((b) => b.addEventListener('click', () => {
  const step = scroller.querySelector('.project').getBoundingClientRect().width + 16;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scroller.scrollBy({ left: Number(b.dataset.move) * step, behavior: still ? 'instant' : 'smooth' });
}));
scroller.addEventListener('scroll', markEdges, { passive: true });
new ResizeObserver(markEdges).observe(scroller);

// Client logos: repeat each row once, then let the CSS slide it by exactly one copy.
const clients = document.querySelector('.clients');
clients.querySelectorAll('.marquee-track').forEach((track) => {
  const copy = track.firstElementChild.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.querySelectorAll('img').forEach((img) => { img.alt = ''; });
  track.append(copy);
});
clients.classList.add('moving');
// Load all logos just before the section arrives, so none pops in mid-slide.
new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  clients.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
  observer.disconnect();
}, { rootMargin: '800px' }).observe(clients);

// Flip clock: 00 to 20, quick at first and slowing into the final number.
const flips = [...clients.querySelectorAll('.flip')];
const setDigit = (flip, digit) => {
  flip.dataset.digit = digit;
  flip.querySelectorAll('.half:not(.flap) b').forEach((b) => { b.textContent = digit; });
};
function flipTo(flip, digit, ms) {
  const old = flip.dataset.digit;
  if (old === digit) return;
  const [top, bottom] = flip.querySelectorAll('.half:not(.flap)');
  const falling = top.cloneNode(true), landing = bottom.cloneNode(true);
  landing.firstElementChild.textContent = digit;
  falling.classList.add('flap');
  landing.classList.add('flap');
  flip.dataset.digit = digit;
  top.firstElementChild.textContent = digit; // the new top is revealed as the old one falls
  flip.append(falling, landing);
  falling.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: ms / 2, easing: 'ease-in', fill: 'forwards' });
  landing.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: ms / 2, delay: ms / 2, easing: 'ease-out', fill: 'both' })
    .onfinish = () => { bottom.firstElementChild.textContent = digit; falling.remove(); landing.remove(); };
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const END = 20;
  flips.forEach((flip) => setDigit(flip, '0'));
  const count = (n) => {
    if (n > END) return;
    const wait = 80 + 260 * (n / END) ** 3;
    const digits = String(n).padStart(2, '0');
    flips.forEach((flip, i) => flipTo(flip, digits[i], wait * 0.9));
    setTimeout(count, wait, n + 1);
  };
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    setTimeout(count, 300, 1);
  }, { threshold: 1 }).observe(clients.querySelector('.counter'));
}

// Contact form: no server yet, so hand the message to the visitor's own email app.
const form = document.querySelector('.contact-form');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const { name, email, message } = Object.fromEntries(new FormData(form));
  const address = form.getAttribute('action').split('?')[0];
  const body = `${message}\n\n${name}\n${email}`;
  window.location.href = `${address}?subject=${encodeURIComponent(`Website enquiry from ${name}`)}&body=${encodeURIComponent(body)}`;
  document.getElementById('form-note').textContent = `If your email app didn’t open, write to ${address.replace('mailto:', '')}.`;
});
