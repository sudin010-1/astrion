import {createEngine} from './engine.js';
import {EARTH_INDEX, planets, planetSource} from './planets.js';
import {cameraButtons,element,format,getSaved,icon,pageHeader,save,source} from './ui.js';
import './style.css';

const links = [
  ['overview', 'Overview'],
  ['solar', 'Solar System']
];
const page = element('#page');
const viewport = element('#viewport');
const fallbackMessage = element('#fallback');
const quality = element('#quality');
let activeRoute = '';
let activePlanet = -1;
const orbitSettings = {paths:true,labels:true,speed:1};
const engine = createEngine(element('#scene'),element('#labels'),index => {
  if (activeRoute==='solar') setPlanet(index);
}, (unavailable=true) => {fallbackMessage.hidden=!unavailable; viewport.classList.toggle('fallback',unavailable);});

const solarOptions = engine?.solarSettings ?? orbitSettings;
quality.value = ['Automatic','Low','Medium','High'].find(value => value===getSaved('astrion-quality','Automatic')) ?? 'Automatic';
engine?.setQuality(quality.value);
quality.addEventListener('change',() => {
  engine?.setQuality(quality.value);
  save('astrion-quality',quality.value);
});

element('#navigation').innerHTML = `<div class="rail-links">${links.map(([key,label]) => `<a href="#${key}" data-route="${key}">${icon(key)}<span>${label}</span></a>`).join('')}</div>
  <div class="rail-credit"><span></span> Observing station<small>ASTRION / 01</small></div>`;

function toggles(items, settings) {
  return `<div class="toggles">${items.map(([value,label]) => `<label><input type="checkbox" data-setting="${value}" ${settings[value]?'checked':''}><span>${label}</span></label>`).join('')}</div>`;
}
function bindOptions(settings) {
  page.querySelectorAll('[data-setting]').forEach(input => input.addEventListener('change',() => {settings[input.dataset.setting]=input.checked;}));
}

function showOverview() {
  page.innerHTML = `
    <section class="overview-copy" aria-labelledby="hero-title">
      <div class="observation-tag"><i></i> EARTH OBSERVATION</div>
      <h1 id="hero-title">Planet <br>Earth<span>.</span></h1>
      <p>Orbit our home world, trace the line between day and night, and set a course through the Solar System.</p>
      <a class="primary" href="#solar/earth">${icon('earth')} Explore Earth <span aria-hidden="true">→</span></a>
      <a class="quiet" href="#solar">Browse the Solar System <span aria-hidden="true">↗</span></a>
    </section>
    <div class="view-coordinate" aria-hidden="true"><span></span><span>EARTH<br><small>03 / SOL SYSTEM</small></span></div>
    <div class="overview-camera">${cameraButtons(true)}</div>
    <footer class="observation-footer">
      <dl><div><dt>Width across the middle</dt><dd>12,756 <span>km</span></dd></div><div><dt>Gravity at the surface</dt><dd>9.8 <span>m/s²</span></dd></div><div><dt>Average distance from the Sun</dt><dd>149.6 <span>million km</span></dd></div></dl>
      <div class="view-hint"><span>Drag to orbit · Scroll to zoom</span><small>Mapped imagery / simulated lighting</small></div>
    </footer>`;
}

function planetDetails(planet) {
  return `<h3>Did you know?</h3>
  <ul class="planet-facts">${planet.facts.map(fact => `<li>${fact}</li>`).join('')}</ul>
  <div class="readout">
    <div><span>Width across the middle</span><strong>${format(planet.diameter)} km</strong></div>
    ${planet.orbit ? `<div><span>Average distance from the Sun</span><strong>${format(planet.distance)} million km</strong></div>
    <div><span>Time to go around the Sun</span><strong>${format(planet.period)} Earth days</strong></div>` : ''}
    <div><span>Time to spin once</span><strong>${format(Math.abs(planet.rotation))} hours${planet.rotation < 0 ? ' (backward)' : ''}</strong></div>
  </div>
  <p>Width is measured across the equator.${planet.orbit ? ' The distance is roughly how far away the planet is during a typical year.' : ' Different parts of the Sun spin at different speeds.'}</p>
  <details class="planet-extra"><summary>More details</summary>
    <div class="readout">
      <div><span>Mass</span><strong>${format(planet.mass)} × 10²⁴ kg</strong></div>
      <div><span>Gravity${planet.type.includes('giant') ? ' at cloud level' : ' at the surface'}</span><strong>${format(planet.gravity)} m/s²</strong></div>
      <div><span>${planet.name==='Sun' ? 'Visible surface temperature' : planet.type.includes('giant') ? 'Temperature at cloud level' : 'Average surface temperature'}</span><strong>${format(planet.temp)} °C</strong></div>
    </div>
    <p><strong>Atmosphere</strong><br>${planet.air}</p><p><strong>Moons</strong><br>${planet.moons}</p>
  </details>
  ${source(planet.factsUrl,'NASA overview')} ${planet.orbit ? source(planetSource,'Measurement data') : ''}`;
}
function showSolarSystem(initialPlanet) {
  page.innerHTML = `<article class="explorer solar">
    ${pageHeader('Solar System','Orbit the Sun and inspect its eight planets.')}
    <div class="explorer-options"><div class="split-input"><label>Object <select id="planet" aria-label="Object"><option value="-1">System overview</option>${planets.map((item,i)=>`<option value="${i}">${item.name}</option>`).join('')}</select></label>
    <label>Playback <select id="speed" aria-label="Playback">${[0,1,10,100,1000].map(value=>`<option value="${value}" ${value===solarOptions.speed?'selected':''}>${value?format(value)+'×':'Paused'}</option>`).join('')}</select></label></div>
    ${toggles([['paths','Orbital paths'],['labels','Planet labels']],solarOptions)}
    <button id="reset-orbit" class="secondary" type="button">Reset simulation</button></div>
    <div class="scene-toolbar">${cameraButtons(true)}<small>Drag to orbit · Right-drag to pan · Scroll or pinch to zoom</small></div>
    <section class="instrument solar-instrument" aria-label="Planet data"><div id="planet-detail" aria-live="polite"></div><div id="planet-navigation"></div></section>
    </article>`;
  bindOptions(solarOptions);
  element('#planet').addEventListener('change',event => setPlanet(Number(event.target.value)));
  element('#speed').addEventListener('change',event => {solarOptions.speed=Number(event.target.value);});
  element('#reset-orbit').addEventListener('click',() => {
    solarOptions.speed=1;
    element('#speed').value=1;
    engine?.resetOrbit();
    setPlanet(-1,false);
  });
  setPlanet(initialPlanet, initialPlanet >= 0);
}

// Selection updates the inspector and, if requested, brings the object into view.
function setPlanet(index, move=true) {
  activePlanet = index;
  const item = planets[index];
  element('#planet').value = index;
  element('#planet-detail').innerHTML = item
    ? `<h2>${item.name}</h2><p class="mono">${item.type}</p>${planetDetails(item)}`
    : `<h2>System overview</h2><p>Planets appear larger and closer together so they’re easier to see.</p><p>One second at 1× advances one simulated day. Orbits are circular with illustrative starting positions.</p>${source(planetSource,'NASA fact sheets')}`;
  element('#planet-navigation').innerHTML = item ? '<div class="planet-nav"><button type="button" data-planet="prev" aria-label="Previous object">←</button><button type="button" data-planet="all">System overview</button><button type="button" data-planet="next" aria-label="Next object">→</button></div>' : '';
  if (move) engine?.selectPlanet(index);
}

page.addEventListener('click',event => {
  const camera = event.target.closest('[data-camera]');
  const planet = event.target.closest('[data-planet]');
  if (camera) {
    engine?.cameraAction(camera.dataset.camera);
  }
  if (planet) {
    const step = planet.dataset.planet;
    setPlanet(step==='all' ? -1 : (activePlanet + (step==='next'?1:-1) + planets.length)%planets.length);
    if (step==='all') element('#planet').focus();
    else element(`[data-planet="${step}"]`).focus();
  }
});

// The URL hash keeps navigation compatible with browser back and forward.
function navigate() {
  const fragment = location.hash.slice(1);
  if (fragment === 'content') return;

  const focusEarth = fragment === 'solar/earth';
  const route = focusEarth || fragment === 'solar' ? 'solar' : 'overview';
  const initialPlanet = focusEarth ? EARTH_INDEX : -1;
  if (route === activeRoute) {
    if (route === 'solar') setPlanet(initialPlanet);
    return;
  }

  const initial = activeRoute === '';
  activeRoute = route;
  document.body.dataset.route = route;
  engine?.switchRoute(route);
  document.title = route === 'overview' ? 'ASTRION — Overview' : 'ASTRION — Solar System';
  for (const link of document.querySelectorAll('#navigation [data-route]')) {
    if (link.dataset.route === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  window.scrollTo(0, 0);
  if (route === 'overview') showOverview();
  else showSolarSystem(initialPlanet);
  if (!initial) element('#content').focus({preventScroll: true});
}

window.addEventListener('hashchange',navigate);
element('.skip').addEventListener('click',event => {
  event.preventDefault();
  element('#content').focus();
});
navigate();
