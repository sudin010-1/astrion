export const SECONDS_PER_DAY = 86400;

export function globeVector(lat, lon, radius = 1) {
  // Three.js SphereGeometry puts u=.5 at +X and increasing east longitude toward -Z.
  const phi = lat * Math.PI / 180;
  const theta = lon * Math.PI / 180;
  return [radius * Math.cos(phi) * Math.cos(theta), radius * Math.sin(phi), -radius * Math.cos(phi) * Math.sin(theta)];
}
