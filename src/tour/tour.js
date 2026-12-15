import './tour.css';

// First-visit walkthrough. Shown once per browser (localStorage), never again on the 2nd/3rd visit.
// Replay it any time with ?tour=1 on the URL. Skipped in ?static (the pixel-diff test mode).
const KEY = 'veerTour.v1';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function shouldRun() {
  const q = new URLSearchParams(location.search);
  if (q.has('static')) return false;
  if (q.get('tour') === '1') return true;
  try { return !localStorage.getItem(KEY); } catch (_) { return false; }       // storage blocked (private mode): don't nag on every load
}
const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch (_) { /* private mode */ } };

// go(id): navigate to a page id; openProject(name): open the project pop-up
export async function startTour({ go, openProject, currentId }) {
  markSeen();
  const card = document.createElement('div'); card.className = 'tr-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Website tour');
  const ring = document.createElement('div'); ring.className = 'tr-ring';
  document.body.append(ring, card);
  let alive = true, raf = 0, target = null, popObs = null;

  const follow = () => {
    if (!alive) return;
    if (target && target.isConnected) {
      const r = target.getBoundingClientRect(), pad = 6;
      Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    }
    raf = requestAnimationFrame(follow);
  };
  const spot = (el, dim = true) => { target = el; ring.classList.toggle('soft', !dim); ring.classList.toggle('on', !!el); };
  const finish = () => {
    alive = false; cancelAnimationFrame(raf); popObs && popObs.disconnect(); removeEventListener('keydown', onKey, true);
    card.classList.remove('on'); ring.classList.remove('on');
    setTimeout(() => { card.remove(); ring.remove(); }, 400);
  };
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.pd-scrim')) { e.preventDefault(); finish(); } };
  addEventListener('keydown', onKey, true);

  const TOTAL = 4;
  const show = ({ n, title, html, mid, buttons }) => {
    const dots = Array.from({ length: TOTAL }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    card.className = 'tr-card' + (mid ? ' mid' : '');
    card.innerHTML = `<p class="tr-step">Quick tour · ${n} of ${TOTAL}</p><h2>${title}</h2><p>${html}</p>
      <div class="tr-row"><div class="tr-dots" aria-hidden="true">${dots}</div><div class="tr-btns">${buttons.map((b, i) => `<button class="tr-btn${b.ghost ? ' ghost' : ''}" data-i="${i}">${b.label}</button>`).join('')}</div></div>`;
    card.querySelectorAll('.tr-btn').forEach((el) => el.addEventListener('click', () => buttons[+el.dataset.i].run()));
    requestAnimationFrame(() => card.classList.add('on'));
    const first = card.querySelector('.tr-btn:not(.ghost)'); first && first.focus({ preventScroll: true });
  };
  const skip = { label: 'Skip tour', ghost: true, run: finish };

  // find the Rebase row in the Finder list (a .hit element wrapping the visible name)
  const findRow = (name) => { for (const t of document.querySelectorAll('.t')) if (t.textContent.trim().toLowerCase() === name) return t.closest('.hit') || t.parentElement; return null; };
  const waitFor = async (fn, ms = 6000) => { const t0 = performance.now(); while (alive && performance.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(150); } return null; };
  raf = requestAnimationFrame(follow);

  // ---- step 4: inside the Rebase pop-up -------------------------------------------------------------
  const stepCharacters = async () => {
    spot(null);
    const grid = await waitFor(() => document.querySelector('.pd-ch'));
    if (!alive) return;
    if (grid) {
      const body = document.querySelector('.pd-body');
      body && body.scrollTo({ top: Math.max(0, grid.closest('section').offsetTop - 12), behavior: reduce() ? 'auto' : 'smooth' });
      await sleep(reduce() ? 50 : 650);
      spot(grid.querySelector('li'), false);
    }
    show({ n: 4, title: 'Meet the 14 characters', html: 'Scroll inside this window to see <b>The 14 characters</b>. <b>Tap any card</b> to open that character\'s Instagram channel and watch their videos.', buttons: [{ label: 'Got it', run: finish }] });
    // closing the pop-up ends the tour
    const watch = new MutationObserver(() => { if (!document.querySelector('.pd-scrim')) { watch.disconnect(); finish(); } });
    watch.observe(document.body, { childList: true });
  };

  // ---- step 3: the Projects page ---------------------------------------------------------------------
  const stepRebase = async () => {
    const row = await waitFor(() => findRow('rebase'));
    if (!alive) return;
    if (row) { row.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' }); await sleep(reduce() ? 50 : 700); spot(row); }
    show({ n: 3, title: 'Open the Rebase project', html: 'This Finder window lists my projects. <b>Click “Rebase”</b>: it holds my motion work, 14 animated characters with their own Instagram channels.',
      buttons: [skip, { label: 'Open it for me', run: () => openProject('rebase') }] });
    // the visitor (or the button) opened the pop-up: move on
    popObs = new MutationObserver(() => { if (document.querySelector('.pd-scrim')) { popObs.disconnect(); stepCharacters(); } });
    popObs.observe(document.body, { childList: true });
  };

  // ---- step 2: head to the Projects page --------------------------------------------------------------
  const stepProjects = async () => {
    spot(null);
    show({ n: 2, title: 'My projects live in a folder', html: 'On the home page, the <b>“my projects”</b> box opens them. I\'ll take you there now.',
      buttons: [skip, { label: 'Take me there', run: async () => { card.classList.remove('on'); await go('1:7'); if (alive) stepRebase(); } }] });
  };

  // ---- step 1: welcome ---------------------------------------------------------------------------------
  show({ n: 1, mid: true, title: 'Welcome. Want a 20-second tour?', html: 'This site works like a desktop: everything is clickable. I\'ll show you where to find my projects and my <b>14 animated characters</b>.',
    buttons: [{ label: 'No thanks', ghost: true, run: finish }, { label: 'Start tour', run: stepProjects }] });
}
