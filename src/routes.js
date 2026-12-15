// Clean, readable URLs. Page ids come from the Figma file (1:7 ...); visitors only ever see the names below.
//   /                      about me (home)        /projects              projects
//   /projects/rebase       a project pop-up       /ideologies  /books-movies-films  /hustle  /mac
// Old links such as /#1_7 still work and are rewritten to the clean form.
export const HOME = '1:26';
export const ROUTES = { '1:26': '/', '1:7': '/projects', '1:426': '/ideologies', '1:430': '/books-movies-films', '1:432': '/hustle', '1:86': '/mac' };
const TITLES = { '1:26': 'Yaswanth Veer K — Designer, Illustrator & Product Designer', '1:7': 'Projects', '1:426': 'Ideologies', '1:430': 'Books, Movies & Films', '1:432': 'Hustle', '1:86': 'Mac' };
const BY_PATH = Object.fromEntries(Object.entries(ROUTES).map(([id, p]) => [p, id]));
const SLUG = { btc: 'breaking-the-code', portfolio: 'portfolio-website', rythu: 'the-rythu' };   // project id -> url slug (others use their id)
const SITE = 'Yaswanth Veer K';

export const projectSlug = (p) => SLUG[p.id] || p.id;
export const pathForId = (id) => ROUTES[id] || '/';
export const titleFor = (id, project) => (project ? `${project} · ${SITE}` : id === HOME ? TITLES[HOME] : `${TITLES[id] || 'Page'} · ${SITE}`);

// { id, project, legacy, unknown } for the current address (the old #1_7 hash wins so that existing links keep working)
export function parseLocation(loc = location) {
  const h = /^#(\d+)[_:](\d+)$/.exec(loc.hash);
  if (h) return { id: `${h[1]}:${h[2]}`, project: '', legacy: true };
  const path = loc.pathname.replace(/\/+$/, '') || '/';
  const pm = /^\/projects\/([^/]+)$/.exec(path);
  if (pm) return { id: '1:7', project: decodeURIComponent(pm[1]), legacy: false };
  if (BY_PATH[path]) return { id: BY_PATH[path], project: '', legacy: false };
  return { id: HOME, project: '', legacy: false, unknown: true };
}
