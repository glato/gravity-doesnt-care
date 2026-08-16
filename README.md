# Pluto Got Demoted, But Gravity Doesn’t Care.

An astronomically accurate, high-performance 3D solar system visualization built with Babylon.js, TypeScript, and WebGPU/WebGL2.

<p align="center">
  <img src="https://raw.githubusercontent.com/glato/assets/gravity-doesnt-care/gravity-doesnt-care-01.png" width="49%" alt="Solar system overview with a body's detail panel open" />
  <img src="https://raw.githubusercontent.com/glato/assets/gravity-doesnt-care/gravity-doesnt-care-02.png" width="49%" alt="Close flyby of the Sun during the Cinematic Tour" />
</p>

Fly free through an accurate, real-time solar system with WASD + mouse, or let the **Cinematic Tour** take over — an endless, unattended fly-by past every planet, moon, and dwarf planet with cinematic camera easing and banking. Along the way, **Science Facts** pop up a "Did you know?" card with curated trivia — name origins, discovery history, records — for whatever body the camera is currently passing.

## Features

- **Astronomically Accurate**: All planetary sizes, distances, orbital periods, and speeds based on real astronomical data
- **High Performance**: WebGPU-first rendering with WebGL2 fallback, LOD systems, and optimized draw calls
- **Complete Solar System**: All 8 planets, their major moons, and the Sun with realistic orbital mechanics
- **Free-Fly Camera**: WASD + mouse controls for intuitive 3D navigation
- **Guided Travel**: "Travel to…" dropdown flies the camera to any body with an eased arrival arc
- **Cinematic Tour**: Infinite, unattended fly-by "screensaver" mode through the whole solar system — continuous C1-smooth flight path, proximity-based speed easing, and automatic detail-panel walkthrough of each body passed
- **Science Facts**: Toggleable "Did you know?" card that surfaces a random, curated trivia fact for each body approached during the Cinematic Tour — name origins, discovery history, records, and mission highlights, drawn from a pool of ~270 researched facts
- **Advanced Rendering**: Custom shaders for sun glow, atmospheric scattering, and planetary rings
- **Modular Architecture**: Clean separation of concerns following SOLID principles
- **Comprehensive Testing**: Unit tests for all business logic with >80% coverage goal
- **Structured Logging**: Multi-level logging system for debugging and monitoring

## Quick Start

### Prerequisites

- Node.js 18+ and npm/yarn
- Modern browser with WebGL2 support (WebGPU optional but recommended)

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Opens at `http://localhost:3000`

### Build

```bash
npm run build
```

### Testing

```bash
npm test              # Run tests
npm run test:ui       # Run tests with UI
npm run test:coverage # Generate coverage report
```

## Project Structure

```
src/
├── core/           # Engine initialization, scene management, logging
├── entities/       # Celestial body entities (Sun, Planet, Moon)
├── systems/        # Independent game systems (Orbit, Animation, Render, Camera)
├── render/         # Materials, shaders, lighting, post-processing
├── config/         # Type-safe interfaces for all config shapes (AppConfig.ts)
├── utils/          # Scaling strategies and astronomical calculations
└── tests/          # Unit tests

public/             # Static files served as-is at the site root (dev and prod)
├── config/         # The actual JSON configuration files
└── assets/         # 2K texture maps (JPG)
```

## Architecture

The project follows a modular, layered architecture:

- **Presentation Layer**: Main app orchestration and UI
- **Core Layer**: Engine management, scene lifecycle, logging
- **Systems Layer**: Independent, testable systems for orbits, rendering, camera, etc.
- **Entity Layer**: Celestial body data models and factory
- **Data Layer**: JSON configurations for astronomical data and settings

## Configuration

All system behavior can be customized via JSON files in `public/config/` (served as static files, so changes take effect on a browser reload without a rebuild — see `src/config/AppConfig.ts` for their TypeScript shapes):

- `astronomical-data.json`: Planet, dwarf planet, and moon properties (size, distance, rotation, etc.) — moons are nested under each planet's/dwarf planet's `moons[]` array
- `scaling-config.json`: Visual scaling factors for distances and sizes
- `render-config.json`: Graphics settings and performance options (including the `enableScienceFacts` default)
- `cinematic-tour-config.json`: Flyby distances, per-leg-kind speed/duration/runout ranges, proximity slowdown, heading damping, banking, and Sun-gaze settings for the Cinematic Tour mode
- `science-facts.json`: Pool of "Did you know?" trivia facts per celestial body, keyed by exact body name, shown one at a time during the Cinematic Tour

## Controls

- **C**: Toggle camera mode on/off (locks the pointer and enables free-fly control)
- **WASD**: Move camera forward/left/backward/right
- **Space / Shift**: Move camera up/down
- **Mouse**: Rotate camera view (while camera mode is on)
- **E / Q**: Increase/decrease camera speed
- **1 / 2 / 3**: Toggle orbit lines / outlines / labels
- **T**: Toggle the Cinematic Tour (infinite fly-by screensaver mode); same as the "🎬 Cinematic Tour" HUD button
- **F**: Toggle the Science Facts card on/off; same as the "🔬 Science Facts" HUD button
- **"Travel to…" dropdown**: Fly the camera directly to any body
- **Escape**: Exit camera mode, stop an active Travel/Cinematic Tour flight, or close the detail panel

## Performance

Target: 60 FPS on mid-range GPUs (GTX 1060 / M1 equivalent)

Optimizations:
- LOD system with 3 detail levels
- Instancing for repeated geometries
- Frozen matrices for static objects
- SceneOptimizer for dynamic quality adjustment
- Minimal draw calls via batching

## Technology Stack

- **Babylon.js 7.x**: 3D engine with WebGPU support
- **TypeScript 5.x**: Type-safe development
- **Vite 6.x**: Fast bundling and HMR
- **Vitest 2.x**: Unit testing framework

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.

## Credits

Astronomical data sourced from NASA and IAU databases.



