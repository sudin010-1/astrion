import * as THREE from 'three';
import {EARTH_INDEX, planets, SATURN_INDEX} from './planets.js';
import {SECONDS_PER_DAY} from './math.js';

const radians = THREE.MathUtils.degToRad;
const startingAngles = [0, 1.2, 4.0, 2.5, 5.42, .4, 2.18, 5.25, 4.65];
export const SATURN_RING_RADIUS = 2.31;

function material(color, file, asset, luminous=false) {
  const result = luminous ? new THREE.MeshBasicMaterial({color}) : new THREE.MeshStandardMaterial({color,roughness:1});
  asset(file, t => {result.map=t; result.color.set(0xffffff); result.needsUpdate=true;});
  return result;
}

// Each planet uses a pivot for its orbit and a tilted axis for its own spin.
export function createSolarSystem(geometry, asset, starTexture) {
  const group = new THREE.Group();
  const ringGeometry = new THREE.RingGeometry(1.34,SATURN_RING_RADIUS,96,1);
  // Saturn's ring image is a radial strip. Every angle samples the same strip.
  const ringUv = ringGeometry.attributes.uv;
  const ringPosition = ringGeometry.attributes.position;
  for (let i=0; i<ringUv.count; i++) {
    ringUv.setXY(i, (Math.hypot(ringPosition.getX(i),ringPosition.getY(i))-1.34)/.97, .5);
  }
  const ringMaterial = new THREE.MeshBasicMaterial({color:0xc3ad88,side:THREE.DoubleSide,transparent:true,opacity:.70});
  asset('saturn_ring_alpha.png', texture => {
    ringMaterial.map = texture;
    ringMaterial.color.set(0xffffff);
    ringMaterial.opacity = 1;
    ringMaterial.alphaTest = .04;
    ringMaterial.needsUpdate = true;
  });
  const orbitGeometry = new THREE.BufferGeometry().setFromPoints(Array.from({length:192},(_,i) => {
    const angle = i / 192 * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  }));
  const orbitMaterial = new THREE.LineBasicMaterial({color:0x35505b,transparent:true,opacity:.7});
  const bodies = planets.map((data,index) => {
    const pivot = new THREE.Group();
    const axis = new THREE.Group();
    axis.rotation.z = radians(data.tilt);
    pivot.add(axis);
    const mesh = new THREE.Mesh(geometry,material(data.color,data.texture+'.jpg',asset,index===0));
    mesh.scale.setScalar(data.radius);
    mesh.userData.index = index;
    axis.add(mesh);
    group.add(pivot);
    const orbit = new THREE.LineLoop(orbitGeometry,orbitMaterial);
    orbit.scale.setScalar(data.orbit);
    if (index) group.add(orbit);
    if (index===SATURN_INDEX) {
      const ring = new THREE.Mesh(ringGeometry,ringMaterial);
      ring.rotation.x = Math.PI/2;
      mesh.add(ring);
    }
    return {pivot,mesh,orbit,data,index};
  });
  const moon = new THREE.Mesh(geometry,material(0xb7b5ab,'moon.jpg',asset));
  const earthSize = planets[EARTH_INDEX].radius;
  moon.scale.setScalar(earthSize*.273);
  bodies[EARTH_INDEX].pivot.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map:starTexture,color:0xff832a,transparent:true,opacity:.23,depthWrite:false,blending:THREE.AdditiveBlending}));
  halo.scale.setScalar(14);
  group.add(halo);

  function update(simulatedSeconds, orbitSettings) {
    for (const {pivot,mesh,orbit,data,index} of bodies) {
      // Angle = starting angle + the fraction of an orbit elapsed × one turn.
      const angle = index ? startingAngles[index] + simulatedSeconds / (data.period*SECONDS_PER_DAY)*Math.PI*2 : 0;
      pivot.position.set(Math.cos(angle)*data.orbit,0,Math.sin(angle)*data.orbit);
      // The retrograde tilt is already encoded on the parent axis.
      mesh.rotation.y = index===4 ? -simulatedSeconds / (Math.abs(data.rotation)*3600)*Math.PI*2 : simulatedSeconds / (Math.abs(data.rotation)*3600)*Math.PI*2;
      orbit.visible = index>0 && orbitSettings.paths;
    }
    const moonAngle = simulatedSeconds/(27.322*SECONDS_PER_DAY)*Math.PI*2;
    moon.position.set(Math.cos(moonAngle)*earthSize*2.25,earthSize*.15,Math.sin(moonAngle)*earthSize*2.25);
  }

  return {group, bodies, update};
}
