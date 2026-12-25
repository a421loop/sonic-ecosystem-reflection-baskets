/* what a bee leaves behind: the six flowers of the Sonic Archive Ecosystem, in their own colors, and a lily and an orchid drawn to match. art/flowers */
const FLOWERS = (() => {
  const LIST = { daisy: 'a daisy', puff: 'a puff', bell: 'a bellflower', tulip: 'a tulip', aster: 'an aster', poppy: 'a poppy', lily: 'a lily', orchid: 'an orchid' }, src = k => 'art/flowers/' + k + '.png';
  Object.keys(LIST).forEach(k => { new Image().src = src(k); });
  const HEAD = { daisy: '#a778ff', puff: '#ff249e', bell: '#b1ef02', tulip: '#e7deb6', aster: '#68bcff', poppy: '#ec6b07', lily: '#ffffff', orchid: '#da74cf' }, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const shows = bg => Object.keys(LIST).filter(k => Math.hypot(...rgb(HEAD[k]).map((v, i) => v - rgb(bg)[i])) > 100);   // the ones that can be seen on this color of cloth
  return { shows, names: Object.keys(LIST), label: k => LIST[k], src };
})();
