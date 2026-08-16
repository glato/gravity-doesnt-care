# Quick Start Guide

## Prerequisites

- Node.js 18+ and npm
- Modern browser with WebGL2 support (WebGPU optional but recommended)

## Installation

```bash
npm install
```

## Development

Start the development server:

```bash
npm run dev
```

The application will open at `http://localhost:3000`

## Usage

1. **Press C** to enable camera mode (locks the pointer and enables free-fly control)
2. **Use WASD keys** to move the camera
3. **Move the mouse** to look around
4. **Press Space** to move up
5. **Press Shift** to move down
6. **Press E / Q** to increase/decrease camera speed
7. **Press 1 / 2 / 3** to toggle orbit lines / outlines / labels
8. **Press F** to toggle the Science Facts card on/off
9. **Press ESC** to exit camera mode, stop an active Travel/Cinematic Tour flight, or close the detail panel

Outside of camera mode, hover over a body and click it to open its detail panel.

### Guided travel & Cinematic Tour

- Pick a body from the **"Travel to…"** dropdown in the HUD to fly straight to it.
- Press **T** or click **"🎬 Cinematic Tour"** in the HUD to start an infinite, unattended fly-by tour of the whole solar system — it keeps flying past bodies (opening each one's detail panel along the way) until you press T again, click the button again, or press ESC.

### Science Facts

While the Cinematic Tour is running, a **"💡 Did you know?"** card appears bottom-right for each body that has at least one fact, showing a random trivia fact (name origin, discovery history, records, mission highlights) drawn from `public/config/science-facts.json`. It stays up for nearly the whole time the camera spends on that body's fly-by leg, fading out about 2 seconds before the camera moves on to the next one, and won't repeat a fact for the same body until every other fact for that body has been shown once.

- Press **F** or click **"🔬 Science Facts"** in the HUD to turn the card on/off at any time; turning it off hides an on-screen fact immediately.
- Enabled by default (`enableScienceFacts` in `render-config.json`); the feature only applies during the Cinematic Tour, not the "Travel to…" flight.

## Testing

Run all unit tests:

```bash
npm test
```

Run tests with UI:

```bash
npm run test:ui
```

Generate coverage report:

```bash
npm run test:coverage
```

## Building

Create a production build:

```bash
npm run build
```

The build output will be in the `dist/` directory.

Preview the production build:

```bash
npm run preview
```

## Configuration

All system behavior can be customized via JSON files in `public/config/`:

- **astronomical-data.json**: Sun, planet, and dwarf planet properties — moons are nested under each body's `moons[]` array
- **scaling-config.json**: Visual scaling factors
- **render-config.json**: Graphics and performance settings
- **cinematic-tour-config.json**: Cinematic Tour flight tuning (see below)
- **science-facts.json**: "Did you know?" trivia facts per body, shown during the Cinematic Tour (see below)

### Adjusting Scaling

Edit `public/config/scaling-config.json`:

```json
{
  "distanceScale": 0.000002,     // km -> scene units for orbital radii
  "sizeScale": 0.0001,           // km -> scene units for body diameters
  "timeScale": 3600,             // 1 real second = 1 simulated hour
  "minPlanetDiameter": 0.5,      // Minimum planet mesh size (scene units)
  "minMoonDiameter": 0.01,       // Minimum moon mesh size (scene units)
  "maxViewDistance": 20000       // Camera far clip / max sensible view distance
}
```

### Graphics Settings

Edit `public/config/render-config.json`:

```json
{
  "targetFPS": 60,
  "enableShadows": false,
  "enableBloom": true,
  "enableAtmosphere": true,
  "enableRings": true,
  "enableStarField": true,
  "lodDistances": [50, 200, 1000],
  "maxMoonsPerPlanet": 10,
  "starFieldCount": 5000,
  "antialias": true,
  "hdr": true
}
```

### Cinematic Tour Settings

Edit `public/config/cinematic-tour-config.json` to tune the infinite fly-by mode (see [ARCHITECTURE.md](docs/ARCHITECTURE.md) for what each field controls in detail):

```json
{
  "flyby": { "minDistance": 18, "maxDistance": 300, "radiusMultiplier": 4.0 },
  "grand": { "durationMinSeconds": 14, "durationMaxSeconds": 27, "speedMin": 30, "speedMax": 650, "runoutMin": 300, "runoutMax": 900 },
  "cluster": { "durationMinSeconds": 8, "durationMaxSeconds": 14, "speedMin": 6, "speedMax": 30, "runoutMin": 40, "runoutMax": 150 },
  "sunFlyby": { "durationMinSeconds": 16, "durationMaxSeconds": 27, "speedMin": 20, "speedMax": 650, "runoutMin": 500, "runoutMax": 1200 },
  "speedSmoothingSeconds": 3.0,
  "heading": { "smoothingPerSecond": 0.85 },
  "proximitySlowdown": { "enabled": true, "radiusMultiplier": 6, "minSpeedFactor": 0.20, "maxRadiusFractionOfLeg": 0.35, "edgeMarginFraction": 0.12 },
  "sunGaze": { "enabled": false, "intervalMinSeconds": 15, "intervalMaxSeconds": 30, "blendSeconds": 1.2, "holdMinSeconds": 1.5, "holdMaxSeconds": 2.5 },
  "banking": { "maxRollDegrees": 15, "sensitivity": 0.5, "smoothingPerSecond": 6 }
}
```

Changes take effect on the next browser reload — no rebuild needed.

### Science Facts Content

Edit `public/config/science-facts.json` to add, edit, or remove trivia facts. It's a flat map of body name → array of fact strings:

```json
{
  "Uranus": [
    "William Herschel discovered Uranus in 1781, making it the first planet ever found with a telescope; he initially mistook it for a comet or a star.",
    "A year on Uranus lasts about 84 Earth years, so it still hasn't completed three full orbits of the Sun since William Herschel discovered it in 1781."
  ]
}
```

Keys must match a body's exact `name` in `astronomical-data.json` (planets, dwarf planets, and moons are all valid keys). A body with no key, or an empty array, simply never shows a fact card. To disable the feature entirely by default, set `enableScienceFacts: false` in `render-config.json`.

## Troubleshooting

### Low FPS

1. The performance optimizer will automatically adjust quality
2. Reduce `starFieldCount` in render-config.json
3. Disable bloom by setting `enableBloom: false`

### Controls Not Working

1. Make sure you've clicked the canvas to lock the pointer
2. Check browser console for errors
3. Try refreshing the page

### Build Fails

1. Make sure all dependencies are installed: `npm install`
2. Clear node_modules and reinstall: `rm -rf node_modules && npm install`
3. Check Node.js version: `node --version` (should be 18+)

## Project Structure

```
src/
├── core/          # Engine, logging, config loading
├── entities/      # Sun, planets, moons
├── systems/       # Orbit, animation, rendering
├── render/        # Materials, shaders, effects
├── config/        # Type-safe interfaces for all config shapes (AppConfig.ts)
├── utils/         # Helper functions
└── tests/         # Unit tests

public/            # Static files served as-is at the site root (dev and prod)
├── config/        # The actual JSON configuration files
└── assets/        # 2K texture maps (JPG)
```

## Performance

- **Target**: 60 FPS on GTX 1060 / M1 equivalent
- **Bundle Size**: ~1.1MB gzipped
- **Optimization**: Automatic LOD and quality adjustment

## Logging

Adjust log level in `src/main.ts`:

```typescript
import { LogLevel } from './core/Logger';

Logger.configure({
  minLevel: LogLevel.INFO,  // DEBUG, INFO, WARN, ERROR
  outputToConsole: true
});
```

## Deployment

`npm run build` produces a static `dist/` folder that can be served by any static host (Vercel, Netlify, GitHub Pages, AWS S3/CloudFront, etc.) — no dedicated deployment guide exists in this repo yet.

## Support

For issues or questions:
1. Review the [README.md](./README.md)
2. Check browser console for errors
3. Verify all dependencies are installed

## License

MIT