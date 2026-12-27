// Use the original character data, including spaces and uneven outline rows.
const marsitaSeeds = new Set(marsitaFrames.map(frame => frame.seed));
function showMarsita(items) {
  const strip = document.getElementById('marsita-strip');
  for (const [i, {seed, title, id}] of marsitaFrames.entries()) {
    const entry = items.find(item => item.seed === seed);
    if (!entry?.art || strip.children[i].hasChildNodes()) continue;
    const tile = strip.children[i];
    tile.id = 'selfie-' + seed;
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Toggle AI attempt for ' + title);
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    const grid = document.createElement('canvas');
    grid.width = grid.height = 800;
    const ctx = grid.getContext('2d');
    const rows = visibleRows(id, entry.art);
    if (rows.length === 30) {
      grid.height = 600;
      button.classList.add('wide');
    }
    ctx.fillStyle = '#030807';
    ctx.fillRect(0,0,800,800);
    ctx.fillStyle = '#c4ffdc';
    ctx.font = '16px monospace';
    ctx.textBaseline = 'middle';
    const dy = Math.min(20,800/rows.length);
    rows.forEach((line,y) => ctx.fillText(line,8,grid.height/2+(y+.5-rows.length/2)*dy,784));
    const attempt = document.createElement('span');
    attempt.style.backgroundImage = 'url(marsita/frames' + Math.floor(i/4) + '.png)';
    attempt.style.backgroundPosition = (i%2*100) + '% ' + (Math.floor(i/2)%2*100) + '%';
    if (rows.length === 30) {
      attempt.style.backgroundSize = '200% 266.6667%';
      attempt.style.backgroundPositionY = Math.floor(i/2)%2 ? '90%' : '10%';
    }
    button.append(grid,attempt);
    const link = document.createElement('a');
    link.href = 'marsita/#' + id;
    link.textContent = title + ' ↗';
    tile.append(button,link);
    if (location.hash === '#' + tile.id) tile.scrollIntoView({block:'center'});
  }
}
for (const frame of marsitaFrames) {
  document.getElementById('marsita-strip').append(document.createElement('div'));
}
