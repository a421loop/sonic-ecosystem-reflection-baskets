/* where the bees, the flowers and the comments are kept: playhtml (https://playhtml.fun), by Spencer Chang. playhtml.js is version 2.17.1, kept here unchanged.
   it is an open space: anyone who knows how can read and change what is in it, so nothing private goes in. your writing is not in there, only what visitors leave.
   to leave it out, set play: false in site.js */
window.BEES_STORE = !window.SITE || SITE.play !== false ? { connect: async () => {
  const { playhtml } = await import('./playhtml/playhtml.js'), room = '/' + (SITE.was || location.pathname.split('/').filter(Boolean)[0] || 'writing').replace(/\.html$/, '') + '/basket', late = t => new Promise((y, n) => setTimeout(() => n(new Error('playhtml did not answer')), t));
  playhtml.init({ room, cursors: { enabled: false }, ...(SITE.server ? { host: SITE.server } : {}) }); await Promise.race([playhtml.ready, late(15000)]);
  const data = playhtml.createPageData('left', {}), people = playhtml.people, all = () => new Map(Object.entries(data.getData() || {}));
  return { me: people.me.pid, put: (id, v) => { data.setData(d => { d[id] = v; }); }, turn: (id, r) => { data.setData(d => { if (d[id]) d[id].r = r; }); }, grow: (id, k, g) => { data.setData(d => { if (d[id]) d[id][k] = g; }); }, del: id => { data.setData(d => { delete d[id]; }); }, here: v => { people.setMyPresence('bee', v); },
    onThings: f => { data.onUpdate(() => f(all())); f(all()); }, onBees: f => { people.onChange('bee', l => f(l.filter(p => !p.isMe && p.presence.bee).map(p => ({ ...p.presence.bee, id: p.pid })))); } }; } } : null;
