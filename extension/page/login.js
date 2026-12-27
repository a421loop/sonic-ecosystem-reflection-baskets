/* logging in to the applying site: the key says whose it is. a repository that others can read is refused, and an empty one gets its first file */
{
const site = WEB.site, out = site.signOut; site.only = true;
const ask = async (key, where, method = 'GET', data) => { const r = await fetch('https://api.github.com' + where, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + key, 'X-GitHub-Api-Version': '2022-11-28' }, body: data && JSON.stringify(data) }).catch(() => { throw { status: 0 }; }); if (!r.ok) throw { status: r.status }; return r.json(); };
site.signIn = async key => {
  const owner = (await ask(key, '/user')).login, at = '/repos/' + encodeURIComponent(owner) + '/' + HOME.repo, r = await ask(key, at).catch(e => { throw e.status === 404 || e.status === 403 ? { say: 'this key cannot see a repository called applying' } : e; });
  if (!r.private) throw { say: 'the repository applying is public. make it private first' };
  if (r.permissions && !r.permissions.push) throw { status: 403 };
  try { await ask(key, at + '/git/blobs', 'POST', { content: 'x', encoding: 'utf-8' }); }
  catch (e) { if (e.status !== 409) throw e; await ask(key, at + '/contents/writing/list.json', 'PUT', { message: 'Start', content: btoa('{"writings": []}') }); }
  const branch = (await ask(key, at)).default_branch || 'main', did = await chrome.runtime.sendMessage({ do: 'connect', list: [{ owner, repo: HOME.repo, key, name: HOME.name, home: true }] });
  if (!did || did.bad) throw (did && did.bad) || { status: 0 };
  localStorage.setItem('home/owner', owner); localStorage.setItem('home/branch', branch); localStorage.setItem('wb/' + owner + '/' + HOME.repo + '/key', key); };
site.signOut = () => { out(); chrome.storage.local.get('sites').then(({ sites = [] }) => chrome.storage.local.set({ sites: sites.filter(s => !s.home) })); };
// YouTube and Vimeo do not play inside an extension: they open beside it
document.addEventListener('click', e => { const f = e.target.closest('.film'), b = f && e.target.closest('.go') && f._b; if (!b || !b.u) return; e.stopPropagation(); e.preventDefault(); window.open(b.u, '_blank', 'noopener'); }, true);
}
