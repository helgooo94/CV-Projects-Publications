/* ---------- Language: German by default, English on request ----------
   Texts exist in both languages (data-lang="de" / "en"); CSS hides the other one.
   Attributes are switched via data-de-<attr> / data-en-<attr>.
   The choice is stored in the browser only after a click on the flag (see datenschutz.html).
   With ?lang=en the language is passed on through the internal links instead. */
const I18N = (() => {
  const root = document.documentElement;
  const pages = /^((?:index|studio|impressum|datenschutz)\.html)(?:\?lang=(?:de|en))?(#.*)?$/;
  let viaLink = /^(de|en)$/.test(new URLSearchParams(location.search).get('lang'));
  function passOn(lang) {
    document.querySelectorAll('a[href]').forEach(a => {
      const m = a.getAttribute('href').match(pages);
      if (m) a.setAttribute('href', m[1] + (viaLink ? '?lang=' + lang : '') + (m[2] || ''));
    });
  }
  function choose(lang) {
    let stored = false;
    try { localStorage.setItem('lang', lang); stored = true; } catch (e) {}
    viaLink = !stored;
    try { history.replaceState(null, '', location.pathname + (stored ? '' : '?lang=' + lang) + location.hash); } catch (e) {}
    apply(lang);
  }
  function apply(lang) {
    root.lang = lang;
    const title = root.getAttribute('data-title-' + lang);
    if (title) document.title = title;
    const prefix = 'data-' + lang + '-';
    document.querySelectorAll('*').forEach(el => {
      for (const a of Array.from(el.attributes)) {
        if (a.name.startsWith(prefix)) el.setAttribute(a.name.slice(prefix.length), a.value);
      }
    });
    passOn(lang);
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  apply(root.lang === 'en' ? 'en' : 'de');
  document.querySelectorAll('[data-lang-switch]').forEach(btn =>
    btn.addEventListener('click', () => choose(root.lang === 'de' ? 'en' : 'de')));
  return { get lang() { return root.lang; } };
})();

/* ---------- Image placeholders: show the expected file path until the image exists ---------- */
document.querySelectorAll('.shot img, .cv-logo img').forEach(img => {
  const fail = () => { img.remove(); };
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener('error', fail);
});

/* ---------- Walkable WebGL viewport ----------
   Loads the scene only after a click, so the page stays fast and the
   keyboard is not captured while people scroll. data-src points to the
   WebGL build (the demo, or the index.html of a Unity WebGL export). */
document.querySelectorAll('.vr-embed').forEach(fig => {
  const frame = fig.querySelector('.vr-frame');
  const start = fig.querySelector('.vr-start');
  if (!start) return;
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) {
    fig.classList.add('is-touch');
    return;
  }
  start.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = fig.dataset.src;
    iframe.title = fig.dataset.title || 'WebGL';
    iframe.allow = 'fullscreen; autoplay; xr-spatial-tracking; gamepad';
    frame.querySelector('img')?.remove();
    start.remove();
    frame.appendChild(iframe);
    iframe.addEventListener('load', () => iframe.focus());

    const full = document.createElement('button');
    full.type = 'button'; full.className = 'vr-full';
    full.innerHTML = '<span data-lang="de">Vollbild</span><span data-lang="en">Full screen</span>';
    full.addEventListener('click', () => (frame.requestFullscreen ? frame.requestFullscreen() : iframe.requestFullscreen?.()));
    frame.appendChild(full);
  });
});

/* ---------- Hero video: pause button, respects reduced motion ---------- */
document.querySelectorAll('.vr-video').forEach(fig => {
  const video = fig.querySelector('video');
  const btn = fig.querySelector('[data-video-toggle]');
  if (!video || !btn) return;
  const sync = () => btn.classList.toggle('is-paused', video.paused);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { video.removeAttribute('autoplay'); video.pause(); }
  btn.addEventListener('click', () => { video.paused ? video.play() : video.pause(); });
  video.addEventListener('play', sync); video.addEventListener('pause', sync); sync();
});

/* ---------- Publications ---------- */
(function () {
  const list = document.getElementById('pub-list');
  if (!list || !window.PUBLICATIONS) return;
  const count = document.getElementById('pub-count');
  const chips = document.querySelectorAll('[data-filter]');
  let filter = 'all';

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  function render() {
    const items = window.PUBLICATIONS.filter(p =>
      filter === 'all' || (filter === 'award' ? p.award : p.tags.includes(filter)));
    const byYear = {};
    items.forEach(p => (byYear[p.year] ||= []).push(p));
    list.innerHTML = Object.keys(byYear).sort((a, b) => b - a).map(y => `
      <li class="year-group"><h3>${y}</h3><ol>
        ${byYear[y].map(p => `<li class="pub">${fmt(p.text)}${p.award ? (I18N.lang === 'de' ? '<span class="award">Auszeichnung</span>' : '<span class="award">Award</span>') : ''}${p.url ? ` <a class="doi" href="${esc(p.url)}" target="_blank" rel="noopener">Link</a>` : ''}</li>`).join('')}
      </ol></li>`).join('') || (I18N.lang === 'de' ? '<li class="pub">In dieser Kategorie gibt es noch keine Publikationen. Wählen Sie „Alle“, um alle zu sehen.</li>' : '<li class="pub">No publications in this category yet. Choose “All” to see every publication.</li>');
    count.textContent = I18N.lang === 'de'
      ? `${items.length} von ${window.PUBLICATIONS.length} Publikationen`
      : `${items.length} of ${window.PUBLICATIONS.length} publications`;
  }
  chips.forEach(c => c.addEventListener('click', () => {
    filter = c.dataset.filter;
    chips.forEach(x => x.setAttribute('aria-pressed', x === c));
    render();
  }));
  document.addEventListener('langchange', render);
  render();
})();