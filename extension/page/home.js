/* the applying site. it has no address on the internet: it opens from the extension, and its patches are kept in a private repository on GitHub.
   the page is the same one as on the websites. this file only says where things are kept, and how to log in */
const HOME = { repo: 'applying', name: 'applying', tone: ['#6d3000', '#ff90ff'] };
window.SITE = { owner: localStorage.getItem('home/owner') || 'you', repo: HOME.repo, branch: localStorage.getItem('home/branch') || 'main', tone: HOME.tone, play: false };
if (!localStorage.getItem('wb/' + SITE.owner + '/' + SITE.repo + '/key') && location.hash !== '#write') history.replaceState(null, '', '#write');   // not logged in yet: ask for the key right away
