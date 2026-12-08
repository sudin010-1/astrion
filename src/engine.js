import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {planets, SATURN_INDEX} from './planets.js';
import {createEarth, EARTH_RADIUS} from './earth.js';
import {createSolarSystem, SATURN_RING_RADIUS} from './solar.js';
import {globeVector, SECONDS_PER_DAY} from './math.js';
import {reducedMotion} from './ui.js';

const origin = new THREE.Vector3();
const earthHome = new THREE.Vector3(...globeVector(13, 24, 4.65));
const solarHome = new THREE.Vector3(4, 56, 64);
const defaultNear = .05;
const up = new THREE.Vector3(0,1,0);
const qualityLimits = {Automatic:1.3, Low:.75, Medium:1, High:1.75};
const textureUrl = file => new URL(import.meta.env.BASE_URL + 'textures/' + file, document.baseURI).href;
export function createEngine(root, labelRoot, onObject, onFallback) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({antialias:true, alpha:false, powerPreference:'low-power'}); }
  catch { onFallback(); return null; }
  renderer.setClearColor(0x030608);
  root.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Draggable celestial view');
  renderer.domElement.addEventListener('webglcontextlost', event => {event.preventDefault(); onFallback();});
  renderer.domElement.addEventListener('webglcontextrestored', () => onFallback(false));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, defaultNear, 850);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !reducedMotion.matches;
  controls.dampingFactor = .075;
  controls.zoomSpeed = .85;
  const loader = new THREE.TextureLoader();
  const geometry = new THREE.SphereGeometry(1, 64, 40);
  const light = new THREE.PointLight(0xffe2bb, 2.7, 0, 0);
  const fill = new THREE.AmbientLight(0xa3c9ff, .26);
  scene.add(light, fill);
  const starfield = createStars();
  scene.add(starfield);
  const orbitSettings = {
    paths: true,
    labels: true,
    speed: reducedMotion.matches ? 0 : 1
  };
  let route = '';
  let quality = 'Automatic';
  let solar;
  let focus = -1;
  let simulatedSeconds = 0;
  let previous = 0;
  const followPosition = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const projected = new THREE.Vector3();

  function asset(file, ready, color=true) {
    loader.load(textureUrl(file), texture => {
      texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),4);
      ready(texture);
    }, undefined, () => {});
  }

  const earth = createEarth(geometry, asset);
  scene.add(earth.group);

  function setupLabels() {
    labelRoot.replaceChildren();
    if (route !== 'solar') return;
    planets.forEach((entry,index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = entry.name;
      button.className = 'object-label';
      button.tabIndex = -1;
      button.addEventListener('click', () => onObject(index));
      labelRoot.append(button);
    });
  }

  function resizeDrawingBuffer() {
    const width = root.clientWidth;
    const height = root.clientHeight;
    if (!width || !height) return;
    renderer.setDrawingBufferSize(width, height, Math.min(devicePixelRatio,qualityLimits[quality]));
  }

  function resize() {
    const width = root.clientWidth;
    const height = root.clientHeight;
    if (!width || !height) return;
    const mobile = innerWidth <= 840;
    camera.fov = mobile ? (route==='overview' ? 58 : 52) : 39;
    const offsetX = route === 'overview' && !mobile ? -width*.186 : 0;
    const offsetY = mobile ? height*(route==='overview' ? .16 : .055) : 0;
    camera.setViewOffset(width,height,offsetX,offsetY,width,height);
    resizeDrawingBuffer();
    if (focus >= 0) selectPlanet(focus);
  }
  new ResizeObserver(resize).observe(root);

  function moveTo(target, position) {
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damping;
    controls.target.copy(target);
    camera.position.copy(position);
    controls.update();
  }
  function systemHome() {
    const aspect = root.clientWidth / Math.max(root.clientHeight,1);
    return solarHome.clone().multiplyScalar(Math.max(1.07, Math.min(2.05, .99/aspect)));
  }
  // Both panels reuse the same renderer and camera.
  function switchRoute(next) {
    if (next === route) return;
    route = next;
    const showEarth = route === 'overview';
    earth.group.visible = showEarth;
    controls.enablePan = !showEarth;
    controls.minDistance = showEarth ? EARTH_RADIUS * 1.14 : 3.35;
    controls.maxDistance = showEarth ? 18 : 225;
    camera.near = defaultNear;
    if (!showEarth && !solar) {
      solar = createSolarSystem(geometry, asset, starfield.material.map);
      scene.add(solar.group);
    }
    if (solar) solar.group.visible = !showEarth;
    focus = -1;
    previous = 0;
    moveTo(origin, showEarth ? earthHome : systemHome());
    setupLabels();
    resize();
    renderer.setAnimationLoop(renderFrame);
  }
  function selectPlanet(index) {
    focus = index;
    if (index < 0) {
      controls.minDistance = 3.35;
      camera.near = defaultNear;
      camera.updateProjectionMatrix();
      moveTo(origin,systemHome());
      return;
    }
    solar.update(simulatedSeconds, orbitSettings);
    const {pivot,mesh} = solar.bodies[index];
    followPosition.copy(pivot.position);
    const radius = mesh.scale.x;
    const visibleRadius = radius * (index === SATURN_INDEX ? SATURN_RING_RADIUS : 1);
    const halfHeightAngle = THREE.MathUtils.degToRad(camera.fov/2);
    const halfWidthAngle = Math.atan(Math.tan(halfHeightAngle)*camera.aspect);
    const fitDistance = visibleRadius * 1.55 / Math.sin(Math.min(halfHeightAngle,halfWidthAngle));
    controls.minDistance = visibleRadius * 1.2;
    camera.near = Math.min(defaultNear,radius*.2);
    camera.updateProjectionMatrix();
    // View the illuminated hemisphere from an angle that keeps a visible terminator.
    offset.copy(pivot.position).negate();
    if (offset.lengthSq() < .01) offset.set(1,.3,1);
    offset.normalize().applyAxisAngle(up,.52);
    offset.y = .33;
    offset.normalize().multiplyScalar(fitDistance);
    moveTo(pivot.position,offset.add(pivot.position));
  }
  function resetOrbit() {
    simulatedSeconds = 0;
    if (solar) selectPlanet(-1);
  }
  function cameraAction(action) {
    if (action==='reset') {
      if (route==='solar') selectPlanet(focus);
      else {
        earth.resetRotation();
        moveTo(origin, earthHome);
      }
      return;
    }
    offset.copy(camera.position).sub(controls.target);
    if (action==='plus' || action==='minus') {
      offset.setLength(THREE.MathUtils.clamp(offset.length() * (action==='plus' ? .8 : 1.25),controls.minDistance,controls.maxDistance));
    } else {
      const angles = new THREE.Spherical().setFromVector3(offset);
      if (action==='left') angles.theta -= .2;
      if (action==='right') angles.theta += .2;
      if (action==='up') angles.phi -= .15;
      if (action==='down') angles.phi += .15;
      offset.setFromSpherical(angles.makeSafe());
    }
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const down = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', event => down.set(event.clientX,event.clientY));
  renderer.domElement.addEventListener('pointerup', event => {
    if (route !== 'solar' || event.button!==0 || Math.hypot(down.x-event.clientX,down.y-event.clientY)>5) return;
    const rect = root.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit = raycaster.intersectObjects(solar.bodies.map(body => body.mesh),false)[0];
    if (hit) onObject(hit.object.userData.index);
  });

  function showLabels() {
    Array.from(labelRoot.children).forEach((label, index) => {
      if (!orbitSettings.labels || focus >= 0) {
        label.hidden = true;
        return;
      }
      const mesh = solar.bodies[index].mesh;
      mesh.getWorldPosition(projected);
      projected.y += mesh.scale.x + .35;
      projected.project(camera);
      label.hidden = Math.abs(projected.x) > .98 || Math.abs(projected.y) > .95 || Math.abs(projected.z) > 1;
      if (!label.hidden) {
        label.style.left = (projected.x * .5 + .5) * 100 + '%';
        label.style.top = (.5 - projected.y * .5) * 100 + '%';
      }
    });
  }
  function renderFrame(now) {
    const raw = previous ? (now-previous)/1000 : 0;
    previous = now;
    if (document.hidden || renderer.getContext().isContextLost()) return;
    const dt = Math.min(raw,.06);
    if (route === 'overview' && !reducedMotion.matches) earth.rotate(dt);
    if (route==='solar') {
      simulatedSeconds += dt*orbitSettings.speed*SECONDS_PER_DAY;
      solar.update(simulatedSeconds, orbitSettings);
      if (focus>=0) {
        const position = solar.bodies[focus].pivot.position;
        offset.copy(position).sub(followPosition);
        followPosition.copy(position);
        camera.position.add(offset);
        controls.target.add(offset);
      }
    }
    controls.update();
    camera.updateMatrixWorld();
    showLabels();
    renderer.render(scene,camera);
  }
  return {switchRoute,selectPlanet,resetOrbit,cameraAction,
    solarSettings:orbitSettings,
    setQuality(value){quality=value; resizeDrawingBuffer();}};
}

function createStars() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext('2d');
  const gradient = ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(255,255,255,1)');
  gradient.addColorStop(.19,'rgba(255,255,255,.91)');
  gradient.addColorStop(.45,'rgba(255,255,255,.19)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,64,64);
  const positions = [];
  const colors = [];
  let seed = 1867;
  const random = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for (let i=0;i<7300;i++) {
    const y = random()*2-1;
    const azimuth = random()*Math.PI*2;
    const latitude = Math.sqrt(1-y*y);
    positions.push(350*latitude*Math.cos(azimuth),350*y,350*latitude*Math.sin(azimuth));
    const shade = .065+Math.pow(random(),5)*.8;
    colors.push(shade*.78,shade*.9,shade);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return new THREE.Points(geometry,new THREE.PointsMaterial({
    map:new THREE.CanvasTexture(sprite),size:2.2, transparent:true, vertexColors:true, depthWrite:false, opacity:.87, blending:THREE.AdditiveBlending
  }));
}
