import * as THREE from 'three';

export const EARTH_RADIUS = 1.42;
const sunlight = new THREE.Vector3(0.61, 0.54, 0.58).normalize();

const surfaceVertex = `
  varying vec2 texUV;
  varying vec3 normalWorld;
  varying vec3 positionWorld;
  void main() {
    texUV = uv;
    normalWorld = mat3(modelMatrix) * normal;
    positionWorld = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const colorOutput = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// Three spheres form the globe: surface, drifting clouds, and an atmospheric rim.
export function createEarth(geometry, asset) {
  const earth = new THREE.Group();
  const surface = new THREE.Group();
  earth.add(surface);
  const earthUniforms = {
    dayMap:{value:null}, nightMap:{value:null}, hasDay:{value:false}, hasNight:{value:false},
    sun:{value:sunlight}
  };
  const earthMaterial = new THREE.ShaderMaterial({
    uniforms:earthUniforms, vertexShader:surfaceVertex,
    fragmentShader:`
      varying vec2 texUV;
      varying vec3 normalWorld,positionWorld;
      uniform sampler2D dayMap,nightMap;
      uniform bool hasDay,hasNight;
      uniform vec3 sun;
      void main() {
        vec3 n = normalize(normalWorld);
        vec3 v = normalize(cameraPosition-positionWorld);
        float incidence = dot(n,sun);
        float day = smoothstep(-.19,.36,incidence);
        float direct = max(0.,incidence);
        vec3 land = hasDay ? texture2D(dayMap,texUV).rgb : vec3(.025,.12,.24);
        vec3 city = hasNight ? texture2D(nightMap,texUV).rgb : vec3(0.);
        float spec = pow(max(0.,dot(reflect(-sun,n),v)),31.) * max(0.,incidence);
        float water = smoothstep(.01,.13,land.b-land.r) * (1.-smoothstep(.09,.28,land.r));
        float edge = pow(1.-max(0.,dot(n,v)),4.);
        vec3 color = land * (.045 + .95*day + .51*direct);
        color += city * (1.-day) * 1.38 + spec * water * vec3(.20,.31,.42);
        color += edge * (.07 + day*.56) * vec3(.042,.20,.39);
        gl_FragColor = vec4(color,1.);
        ${colorOutput}
      }`
  });
  const globe = new THREE.Mesh(geometry, earthMaterial);
  globe.scale.setScalar(EARTH_RADIUS);
  surface.add(globe);
  asset('earth_daymap.jpg', t => {earthUniforms.dayMap.value=t; earthUniforms.hasDay.value=true;});
  asset('earth_nightmap.jpg', t => {earthUniforms.nightMap.value=t; earthUniforms.hasNight.value=true;});
  const cloudUniforms = {cloudMap:{value:null}, hasMap:{value:false}, sun:{value:sunlight}};
  const clouds = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms:cloudUniforms, transparent:true, depthWrite:false, vertexShader:surfaceVertex,
    fragmentShader:`
      varying vec2 texUV;
      varying vec3 normalWorld;
      uniform sampler2D cloudMap;
      uniform bool hasMap;
      uniform vec3 sun;
      void main() {
        float density = hasMap ? texture2D(cloudMap,texUV).r : 0.;
        float day = smoothstep(-.22,.75,dot(normalize(normalWorld),sun));
        vec3 color = mix(vec3(.014,.025,.054),vec3(.82,.90,1.),day);
        gl_FragColor = vec4(color,pow(density,1.1)*.82);
        ${colorOutput}
      }`
  }));
  clouds.scale.setScalar(EARTH_RADIUS * 1.009);
  clouds.renderOrder = 2;
  surface.add(clouds);
  asset('earth_clouds.jpg', texture => {
    cloudUniforms.cloudMap.value = texture;
    cloudUniforms.hasMap.value = true;
  },false);

  const atmosphere = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms:{sun:{value:sunlight}},
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:surfaceVertex,
    fragmentShader:`
      varying vec3 normalWorld,positionWorld;
      uniform vec3 sun;
      void main() {
        vec3 n = normalize(normalWorld);
        float angle = max(0.,dot(normalize(cameraPosition-positionWorld),n));
        float day = smoothstep(-.4,.65,dot(n,sun));
        float rim = pow(1.-angle,6.) * smoothstep(0.,.27,angle);
        gl_FragColor = vec4(.12,.49,.96,rim*(.16+.76*day));
        ${colorOutput}
      }`
  }));
  atmosphere.scale.setScalar(EARTH_RADIUS * 1.025);
  atmosphere.renderOrder = 3;
  earth.add(atmosphere);

  return {
    group: earth,
    rotate(seconds) {
      surface.rotation.y += seconds * .026;
      clouds.rotation.y += seconds * .007;
    },
    resetRotation() {
      surface.rotation.y = 0;
      clouds.rotation.y = 0;
    }
  };
}
