// Day / night toggle
document.getElementById('theme-toggle').addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) {}
});

// Copy BibTeX
document.querySelectorAll('.bibtex .copy').forEach((button) => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
      button.textContent = 'Copied';
    } catch (e) {
      button.textContent = 'Copy failed';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 1500);
  });
});

// Abstract / BibTeX buttons
document.querySelectorAll('.actions button').forEach((button) => {
  button.addEventListener('click', () => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });
});

// Project videos: play on hover; on touch screens, play while on screen
const canHover = matchMedia('(hover: hover)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.paper').forEach((paper) => {
  const video = paper.querySelector('video');
  if (!video) return;
  const play = () => video.play().catch(() => {});
  video.addEventListener('playing', () => video.parentElement.classList.add('playing'));
  video.addEventListener('pause', () => video.parentElement.classList.remove('playing'));
  if (canHover) {
    paper.addEventListener('mouseenter', play);
    paper.addEventListener('mouseleave', () => video.pause());
    paper.addEventListener('focusin', play);
    paper.addEventListener('focusout', () => video.pause());
  } else if (!reduceMotion) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? play() : video.pause()), { threshold: 0.6 }).observe(video);
  }
});

// Visitor counting (GoatCounter). Nothing is sent until a site code is filled in.
const GOATCOUNTER_CODE = 'joycelyn-chen';
if (GOATCOUNTER_CODE && location.hostname.endsWith('github.io')) {
  const counter = document.createElement('script');
  counter.async = true;
  counter.src = 'https://gc.zgo.at/count.js';
  counter.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
  document.body.appendChild(counter);
}

// Songs (YouTube embeds) stay hidden until the visitor opens the Misc tab
const songs = document.getElementById('songs');
const showSongs = () => { songs.hidden = false; };
document.querySelectorAll('a[href="#misc"]').forEach((link) => link.addEventListener('click', showSongs));
window.addEventListener('hashchange', () => { if (location.hash === '#misc') showSongs(); });
if (location.hash === '#misc') showSongs();
