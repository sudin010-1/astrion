# Astrion Space Observatory

Two views share one interactive 3D scene. **Overview** opens on Earth with its day and night textures, clouds, and camera controls. **Solar System** lets visitors select the Sun or a planet, inspect its facts, and control time.

## Features

- Drag to orbit Earth and see how sunlight changes across the globe.
- Select the Sun or any of the eight planets from the scene or the object menu. Each object has two short facts, everyday labels for its measurements, and NASA sources.
- Pause or speed up the simulation and toggle orbital paths and planet labels.
- Choose a rendering quality to suit your screen and device. Camera framing fits the chosen object, including Saturn’s rings.

## Technologies

HTML and CSS provide the page structure and responsive layout. JavaScript connects the controls to Three.js, which draws the 3D scene. Vite provides the development server and production build.

## Run the website

Install Node.js, then run these commands from this folder.

~~~powershell
npm ci
npm run dev
~~~

Open the local address Vite prints. To verify the production build, run **npm run build** and then **npm run preview**. The build is in **dist/** and is meant to be served over HTTP.

## Follow the code

| File | What to explain |
|---|---|
| index.html | Sets up the navigation, the canvas container, and the page where the selected panel appears. |
| src/main.js | Reads the URL hash, shows the chosen panel, and listens for controls such as planet selection or playback speed. |
| src/engine.js | Creates the Three.js renderer and camera, draws each frame, handles orbit controls, and turns a click on the canvas into a selected object. |
| src/earth.js | Places the day and night maps on a sphere. Transparent layers add clouds and the atmospheric glow. |
| src/solar.js | Builds planet meshes, orbital paths, Saturn’s rings, and Earth’s Moon. It uses simulated time to update their positions. |
| src/planets.js and src/math.js | Hold the astronomical data and the coordinate and time calculations. |
| src/ui.js and src/style.css | Supply shared buttons, number formatting, and the responsive layout. Colours and fonts live in src/theme.css. |

## Explain it in the viva

1. **Start with Earth.** A texture is an image wrapped around a sphere. The Earth shader compares each surface direction with the light direction to blend the day image into night lights.
2. **Select Saturn in Solar System.** The dropdown event updates the facts and frames the rings using their outer radius and the camera’s field of view. Clicking a rendered planet casts a ray from the camera to find the planet under the pointer. Rendering quality sets the pixel count of the drawing buffer.
3. **Change playback speed.** At 1×, a real second advances one simulated day. The fraction of the orbital period that has elapsed determines the angle. Sine and cosine turn the angle into a position.
4. **Explain the approximation.** The orbits are circular and share a plane. The starting positions are illustrative. The planets appear larger and closer together so you can see them in the same view.

The project uses local texture images and a fixed set of astronomy data. Texture credits and data sources are in **ATTRIBUTIONS.md**.
