# ARCHITECTURE.md

> Machine/AI-readable comprehensive architecture reference.
> Keep this file in sync with any structural, technology, or pattern changes.
> See `.ai/rules/RULES.md` — always read this file first before planning, reviewing, or generating code.

---

## 1. Project Identity

| Key | Value |
|-----|-------|
| Name | `Pluto Got Demoted, But Gravity Doesn't Care.` |
| Package Name | `pluto-got-demoted-but-gravity-doesnt-care` |
| Current Scope | Astronomically accurate interactive 3D solar system visualization (Star System View — Scene 2 from the game vision) |
| Long-term Vision | Cozy procedural space exploration & trading game (browser, desktop + mobile) |
| Vision Document | `.ai/plans/vision.md` (not yet present in this repo) |

---

## 2. Technology Stack

### Runtime & Language
| Technology | Version | Role |
|-----------|---------|------|
| TypeScript | `^5.7` | Primary language, strict mode, ES2022 target |
| Browser (ESM) | — | Runtime environment (desktop + mobile) |

### 3D Engine
| Package | Version | Role |
|---------|---------|------|
| `@babylonjs/core` | `^7.31` | Engine, Scene, Camera, Meshes, Materials, Lighting, Post-processing |
| `@babylonjs/gui` | `^7.31` | 2D fullscreen GUI overlay (used for `LabelSystem`) |
| `@babylonjs/loaders` | `^7.31` | Asset/mesh loaders |

### Build & Tooling
| Tool | Version | Role |
|------|---------|------|
| Vite | `^6.0` | Dev server (port 3000), bundler, HMR |
| Terser | `^5.37` | Production minification |
| TypeScript compiler | `^5.7` | Type checking (`tsc`, `noEmit: true`) |

### Testing
| Tool | Version | Role |
|------|---------|------|
| Vitest | `^2.1` | Test runner (jsdom environment) |
| `@vitest/coverage-v8` | `^2.1` | V8 coverage |
| `@vitest/ui` | `^2.1` | Visual test UI |
| jsdom | `^25` | DOM simulation for unit tests |

### Path Aliases
| Alias | Resolves To |
|-------|------------|
| `@/*` | `./src/*` |

### Build Output
- `dist/` — production bundle with manual chunks:
  - `babylon-*.js` (Babylon.js core, tree-shaken)
  - `babylon-loaders-*.js` (loaders)
  - `index-*.js` (application code)

---

## 3. Repository Structure

```
/
├── .ai/
│   ├── plans/
│   │   └── vision.md                   # Game vision & scene descriptions
│   └── rules/
│       ├── RULES.md                    # Rule index (read first) — points to this file (docs/ARCHITECTURE.md)
│       ├── 01-general-software-architecture.md
│       └── 02-babylonjs-development.md
│
├── public/                             # Vite public dir - copied verbatim to dist/ root, served at the
│   │                                    # site root in both dev and prod (unlike src/, which vite build
│   │                                    # does NOT copy - anything fetched by runtime path at runtime, as
│   │                                    # opposed to imported as a module, must live here)
│   ├── assets/                         # Static 2K texture maps (JPG), fetched by Babylon's Texture loader
│   │   ├── 2k_sun.jpg
│   │   ├── 2k_earth.jpg
│   │   ├── 2k_mercury.jpg  ... (one per body)
│   │   └── README.md
│   │
│   └── config/                         # Runtime config JSON, fetched via ConfigLoader (fetch + cache)
│       ├── astronomical-data.json      # Body data: sizes, distances, orbits, textures
│       ├── scaling-config.json         # Scale factors (distance, size, time, min diameters)
│       ├── render-config.json          # Render flags (bloom, LOD, FPS target, starfield, Science Facts default, etc.)
│       ├── cinematic-tour-config.json  # Cinematic Tour tuning (speed/duration/runout per leg kind, proximity slowdown, heading damping, banking, Sun-gaze)
│       └── science-facts.json          # "Did you know?" trivia fact pool per body, shown during the Cinematic Tour
│
├── docs/
│   └── ARCHITECTURE.md                 # ← This file
│
├── src/
│   ├── main.ts                         # Browser entry point
│   ├── app.ts                          # App orchestrator (composition root)
│   │
│   ├── config/                         # Configuration layer (types only - see public/config/ for the actual JSON)
│   │   └── AppConfig.ts                # TypeScript interfaces for all config shapes
│   │
│   ├── core/                           # Infrastructure / engine lifecycle
│   │   ├── EngineManager.ts            # WebGPU → WebGL2 fallback engine init
│   │   ├── SceneManager.ts             # Scene lifecycle & render call
│   │   ├── ConfigLoader.ts             # Async JSON fetch with in-memory cache
│   │   └── Logger.ts                   # Structured logger (DEBUG/INFO/WARN/ERROR, module tags)
│   │
│   ├── entities/                       # Domain model (data/state, no Babylon imports except Mesh/Vector3)
│   │   ├── CelestialBody.ts            # Abstract base: OrbitalData, RotationData, position, mesh ref
│   │   ├── Sun.ts                      # Star (emissive, no orbit, luminosity)
│   │   ├── Planet.ts                   # Planet (atmosphere, rings, moons list)
│   │   ├── DwarfPlanet.ts              # Dwarf planet (atmosphere, moons list)
│   │   ├── Moon.ts                     # Moon (minimal, inherits orbital mechanics)
│   │   ├── CelestialBodyFactory.ts     # Factory: builds full solar system from AstronomicalData
│   │   ├── TravelTargetIndex.ts        # Sorted, name-indexed lookup of all bodies (built once, for the "Travel to" dropdown)
│   │   ├── CelestialBody.test.ts
│   │   ├── CelestialBodyFactory.test.ts
│   │   └── CelestialBodyFactory.dwarfPlanets.test.ts
│   │
│   ├── systems/                        # Update-loop systems (ECS-style)
│   │   ├── TimeManager.ts              # Wall-clock → scaled delta time, pause/resume
│   │   ├── OrbitSystem.ts              # Per-frame orbital position update (angle += ω·dt)
│   │   ├── AnimationSystem.ts          # Per-frame rotation update
│   │   ├── RenderSystem.ts             # Mesh creation, material assignment, position sync
│   │   ├── CameraController.ts         # Free-fly WASD + mouse-look (pointer lock)
│   │   ├── CameraTravelSystem.ts       # Eased "fly to" single-target camera transition ("Travel to" dropdown)
│   │   ├── CinematicTourSystem.ts      # Infinite fly-by "screensaver" tour: continuous C1 curve, proximity/heading easing
│   │   ├── TourRouteGenerator.ts       # Pure route-selection logic for the tour (weighted picks, clusters, Sun flybys)
│   │   ├── ScienceFactSystem.ts        # Per-body "did you know?" fact pool + shuffle-bag random selection (no repeats until exhausted)
│   │   ├── InputManager.ts             # Raw keyboard/mouse state abstraction
│   │   ├── PerformanceOptimizer.ts     # SceneOptimizer + distance-based LOD
│   │   ├── OrbitSystem.test.ts
│   │   ├── AnimationSystem.test.ts
│   │   ├── TourRouteGenerator.test.ts
│   │   └── ScienceFactSystem.test.ts
│   │
│   ├── render/                         # Visual subsystems (Babylon-heavy, no game logic)
│   │   ├── StarField.ts                # Point-cloud star field (frozen world matrix)
│   │   ├── OrbitLineSystem.ts          # 128-segment line circles for orbit paths
│   │   ├── OutlineEffect.ts            # HighlightLayer outlines (toggle '2')
│   │   ├── LabelSystem.ts              # Babylon GUI 2D labels (world→screen projection)
│   │   ├── HTMLUI.ts                   # Native HTML HUD + detail panel (replaces GUI for UI)
│   │   ├── TextureLoader.ts            # Async texture fetch with dedup cache + fallback
│   │   ├── HUDSystem.ts                # (reserved/placeholder)
│   │   ├── DetailPanel.ts              # (reserved/placeholder)
│   │   ├── lighting/
│   │   │   └── SunLightSystem.ts       # PointLight (1/r² falloff) + HemisphericLight (ambient)
│   │   ├── materials/
│   │   │   ├── MaterialFactory.ts      # PBR material creation (sun, terrestrial, gas giant, ice giant)
│   │   │   └── ShaderLibrary.ts        # (reserved/placeholder)
│   │   ├── postprocessing/
│   │   │   └── BloomEffect.ts          # DefaultRenderingPipeline (bloom + tone mapping)
│   │   ├── shaders/
│   │   │   ├── atmosphere.vertex.glsl
│   │   │   ├── atmosphere.fragment.glsl
│   │   │   ├── sunGlow.vertex.glsl
│   │   │   └── sunGlow.fragment.glsl
│   │   └── LabelSystem.*.test.ts
│   │
│   ├── utils/                          # Pure utility functions (no Babylon, no state)
│   │   ├── AstronomicalCalc.ts         # Orbital mechanics math (ω, position, mass, gravity)
│   │   ├── ScalingStrategy.ts          # km → scene-unit conversions (distance, size, time)
│   │   ├── MathUtils.ts                # Generic math helpers (random sphere point, etc.)
│   │   ├── CameraSpeedSteps.ts         # Discrete speed step helper
│   │   └── FlightPathMath.ts           # Shared Bezier curve math (quadratic + cubic) for camera flight systems
│   │
│   └── tests/                          # Integration / cross-cutting tests
│       ├── core/Logger.test.ts
│       ├── render/HTMLUI.test.ts
│       ├── systems/InputManager.test.ts
│       ├── systems/TimeManager.test.ts
│       └── utils/
│           ├── AstronomicalCalc.test.ts
│           ├── CameraSpeedSteps.test.ts
│           ├── ScalingStrategy.test.ts
│           └── FlightPathMath.test.ts
│
├── index.html                          # Shell: canvas, loading overlay, HUD DOM, detail panel DOM
├── package.json
├── tsconfig.json                       # strict, ES2022, ESNext modules, paths alias
├── vite.config.ts                      # Alias, manual chunks, port 3000
├── vitest.config.ts                    # jsdom, v8 coverage, alias
├── CLAUDE.md                           # Claude Code project instructions
├── README.md
└── QUICKSTART.md
```

---

## 4. Layered Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  ENTRY POINT  main.ts → App (app.ts) — Composition Root         │
└──────────────────────────┬──────────────────────────────────────┘
                           │ orchestrates
         ┌─────────────────┼───────────────────┐
         ▼                 ▼                   ▼
┌──────────────┐  ┌──────────────────┐  ┌────────────────┐
│  CORE LAYER  │  │   CONFIG LAYER   │  │  ENTITY LAYER  │
│ EngineManager│  │ AppConfig.ts     │  │ CelestialBody  │
│ SceneManager │  │ *.json (3 files) │  │ Sun, Planet    │
│ ConfigLoader │  │ ConfigLoader     │  │ DwarfPlanet    │
│ Logger       │  │ (fetch + cache)  │  │ Moon           │
└──────────────┘  └──────────────────┘  └───────┬────────┘
                                                │ created by
                                        ┌───────▼────────┐
                                        │   FACTORY      │
                                        │ CelestialBody  │
                                        │ Factory        │
                                        └───────┬────────┘
                                                │ bodies[]
              ┌─────────────────────────────────┼──────────────────────┐
              ▼                                 ▼                      ▼
┌─────────────────────┐          ┌──────────────────────┐  ┌──────────────────┐
│   SYSTEMS LAYER     │          │   RENDER LAYER       │  │    UI LAYER      │
│ TimeManager         │          │ RenderSystem          │  │ HTMLUI           │
│ OrbitSystem         │──bodies─▶│ MaterialFactory       │  │ (HUD + detail    │
│ AnimationSystem     │          │ TextureLoader         │  │  panel, native   │
│ CameraController    │          │ SunLightSystem        │  │  HTML/CSS)       │
│ CameraTravelSystem  │          │ BloomEffect           │  │ LabelSystem      │
│ CinematicTourSystem │          │ StarField             │  │ (Babylon GUI     │
│ ScienceFactSystem   │          │ OrbitLineSystem       │  │  tooltips)       │
│ InputManager        │          │ OutlineEffect         │  └──────────────────┘
│ PerformanceOptimizer│          └──────────────────────┘
└─────────────────────┘
              ▼
┌─────────────────────┐
│   UTILS LAYER       │
│ ScalingStrategy     │
│ AstronomicalCalc    │
│ MathUtils           │
│ CameraSpeedSteps    │
└─────────────────────┘
```

**Dependency rules (enforced by convention):**
- `utils` → no dependencies on other local layers
- `entities` → may use `utils`, `config`; must NOT use `systems` or `render`
- `systems` → may use `entities`, `utils`, `core`, `config`; must NOT use `render` UI
- `render` → may use `entities`, `utils`, `core`, `config`; must NOT use `systems`
- `core` → no local dependencies (Logger, ConfigLoader, EngineManager, SceneManager are pure infrastructure)
- `app.ts` → orchestrator; may import from all layers

---

## 5. Architecture Patterns

### 5.1 ECS-Inspired System Architecture
The project does not use a strict ECS framework but follows the same separation:

| ECS Concept | Implementation |
|-------------|----------------|
| Entity | `CelestialBody` subclasses (data: position, orbital/rotation state, mesh ref) |
| Component | `OrbitalData`, `RotationData` (plain interfaces attached to entities) |
| System | `OrbitSystem`, `AnimationSystem`, `RenderSystem` (stateless iteration over entities) |
| World | `App` (holds all systems + entity array, drives the render loop) |

### 5.2 Factory Pattern
`CelestialBodyFactory` is the single creation point for all `CelestialBody` instances. It reads from `AstronomicalData` JSON, applies `ScalingStrategy` transformations, and wires parent/child relationships.

### 5.3 Strategy Pattern
`ScalingStrategy` encapsulates all km → scene-unit conversions behind a single interface, driven by `ScalingConfig` (JSON). Swapping the config changes all scale behaviors consistently.

### 5.4 Module Separation (Babylon.js Rule 14)
- **Engine lifecycle**: `EngineManager` + `SceneManager` — never mixed into game logic
- **Rendering**: all under `src/render/` — purely visual, no simulation state
- **Simulation**: `OrbitSystem`, `AnimationSystem`, `TimeManager` — no Babylon mesh API
- **UI**: `HTMLUI` (native DOM), `LabelSystem` (Babylon GUI) — no simulation logic

### 5.5 Config-Driven Behavior
Five JSON files (all under `public/config/` - see §3) drive all tunable runtime behavior, loaded async at startup via `ConfigLoader` (fetch + Map cache):
- `astronomical-data.json` — body definitions (sizes, distances, orbital params, texture paths, moons)
- `scaling-config.json` — `distanceScale`, `sizeScale`, `timeScale`, min diameters
- `render-config.json` — feature flags, LOD distances, star count, HDR, FPS target, `enableScienceFacts` default
- `cinematic-tour-config.json` — Cinematic Tour flight tuning (flyby distances, per-leg-kind speed/duration/runout, proximity slowdown, heading damping, banking, Sun-gaze) — see §11
- `science-facts.json` — flat map of body name → trivia-fact strings, consumed by `ScienceFactSystem` — see §11

### 5.6 Structured Logging
`Logger` is a static class with `DEBUG / INFO / WARN / ERROR` levels and module-tag filtering. Every class calls `Logger.*('ModuleName', ...)`. Configure globally via `Logger.configure({ minLevel })`. History buffer capped at 1000 entries.

---

## 6. Render Pipeline

```
Engine.runRenderLoop() — called every frame by Babylon.js
  │
  ├─ TimeManager.update()         → scaledDeltaTime
  ├─ OrbitSystem.update(dt)       → updates body.position (CelestialBody model)
  ├─ AnimationSystem.update(dt)   → updates body.mesh.rotation.y (self-rotation)
  ├─ RenderSystem.updateMeshPositions() → copies body.position → mesh.position + picker
  ├─ CameraTravelSystem.update()  → advances an in-progress "Travel to" flight, if any
  ├─ CinematicTourSystem.update() → advances the infinite fly-by tour, if active
  ├─ CameraController.update(dt)  → WASD + mouse-look (pointer lock) - skipped while Travel/Tour owns the camera
  ├─ InputManager toggles         → orbit/shape/label/camera/tour on/off, ESC handling
  ├─ LabelSystem.update()         → 3D→2D projection, show/hide label containers
  ├─ SunLightSystem.update()      → syncs PointLight to Sun position
  ├─ PerformanceOptimizer.applyLOD() → distance-based mesh LOD
  └─ SceneManager.render()        → scene.render() (Babylon draws frame)
```

### Rendering Stack (Babylon.js pipeline)
| Layer | Technology | Notes |
|-------|-----------|-------|
| Engine | `WebGPUEngine` (preferred) → `WebGL2Engine` (fallback) | Auto-detected at startup |
| Scene | Single `Scene`, right-handed coordinate system, black clear color | |
| Meshes | `MeshBuilder.CreateSphere` with LOD-scaled segments (16–64) | |
| Materials | `PBRMaterial` for all bodies | Sub-types: sun (emissive), terrestrial, gas giant, ice giant |
| Textures | 2K JPG sphere maps, trilinear filtering, anisotropic ×4 | Async load with fallback to albedo color |
| Lighting | `PointLight` (1/r² falloff, range 50000) + `HemisphericLight` (ambient 0.2) | |
| Post-processing | `DefaultRenderingPipeline` (bloom threshold 0.999, tone mapping, exposure 0.5) | Bloom targets only Sun emissive |
| Outlines | `HighlightLayer` (toggle '2', stroke mode) | Excludes Sun |
| Orbit lines | `LinesMesh` 128-segment circles | Parent-linked for moons |
| Star field | Custom `VertexData` point cloud (5000 pts), `StandardMaterial`, frozen world matrix | |
| Labels | `AdvancedDynamicTexture` fullscreen + `Rectangle`/`TextBlock` controls | World→screen via `Vector3.Project` |
| HUD / Detail Panel | Native HTML `<div>` elements manipulated by `HTMLUI` | Not Babylon GUI |
| Picking | Invisible `_picker` spheres (3× body diameter) + `scene.pick()` | Separate from visual meshes |

---

## 7. Entity Hierarchy

```
CelestialBody (abstract)
├── Sun (STAR type, emissive, no orbit, position = origin)
├── Planet (PLANET type, hasAtmosphere, hasRings, moons[])
│   └── Moon[] (MOON type, orbits around planet)
└── DwarfPlanet (PLANET type internally, hasAtmosphere, moons[])
    └── Moon[] (MOON type, orbits around dwarf planet)
```

**Key entity fields:**
| Field | Type | Description |
|-------|------|-------------|
| `name` | `string` | Unique identifier, also Babylon mesh name |
| `type` | `CelestialBodyType` | `STAR \| PLANET \| MOON` |
| `diameter` | `number` | Scaled scene units |
| `color` | `Color {r,g,b}` | Fallback when no texture |
| `parent` | `CelestialBody \| null` | Hierarchical orbit parent |
| `position` | `Vector3` | Local position (relative to parent) |
| `orbitalData` | `OrbitalData \| null` | `{orbitRadius, angularVelocity, currentAngle}` |
| `rotationData` | `RotationData` | `{period, currentAngle}` |
| `mesh` | `Mesh \| null` | Babylon mesh reference (set by RenderSystem) |

---

## 8. Coordinate System & Scaling

- **Coordinate system**: Right-handed (Babylon `useRightHandedSystem = true`)
- **Orbital plane**: XZ plane (Y = 0 for all orbits, no inclination yet)
- **Origin**: Sun at `(0, 0, 0)`

### Scale Factors (from `scaling-config.json`)
| Config Key | Value | Effect |
|-----------|-------|--------|
| `distanceScale` | `0.000002` | km → scene units for planet orbital radii |
| `sizeScale` | `0.0001` | km → scene units for body diameters |
| `timeScale` | `3600` | 1 real second = 1 simulated hour (orbits visible) |
| `minPlanetDiameter` | `0.5` | Clamp floor for planet mesh (scene units) |
| `minMoonDiameter` | `0.01` | Clamp floor for moon mesh (scene units) |
| `maxViewDistance` | `20000` | Camera far clip / max sensible view distance (scene units) |

**Moon orbit distance** uses `sizeScale` (not `distanceScale`) to maintain correct visual moon orbit / planet radius ratios. Minimum orbit radius clamped to 2.0 units.

**Angular velocity**: derived from `orbitalSpeedKmS / orbitRadiusKm` × `timeScale`. Moons use `(2π / orbitalPeriodSeconds)` × `timeScale`.

---

## 9. Input & Camera

### Input State (`InputManager`)
| Input | Key Code | Action |
|-------|----------|--------|
| Move forward | W | Camera forward |
| Move backward | S | Camera backward |
| Move left | A | Camera left |
| Move right | D | Camera right |
| Move up | Space | Camera up |
| Move down | Shift | Camera down |
| Toggle orbits | 1 | OrbitLineSystem on/off |
| Toggle outlines | 2 | OutlineEffect on/off |
| Toggle labels | 3 | LabelSystem on/off |
| Toggle camera | C | CameraController + pointer lock on/off |
| Toggle Cinematic Tour | T | Starts/stops the infinite fly-by tour (`CinematicTourSystem`) |
| Toggle Science Facts | F | Enables/disables the Cinematic Tour "did you know?" fact card (`ScienceFactSystem`) |
| Speed up | E | Camera speed × next step |
| Speed down | Q | Camera speed × prev step |
| Exit camera | Escape | Stop an active Travel/Tour flight, disable camera, or close detail panel (checked in that priority order) |

Camera speed steps: `[0.01, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 20]` (multipliers of base 250).

### Camera Mode vs Hover Mode (mutual exclusion)
| Camera | Hover Mode | Labels | Clicks |
|--------|-----------|--------|--------|
| OFF | ON | Hovered body only (if toggle 3 OFF), all (if toggle 3 ON) | Shows detail panel |
| ON | OFF | All (if toggle 3 ON), none (if toggle 3 OFF) | Ignored |

`CameraController` uses `UniversalCamera` with manually cleared default inputs. Pointer lock is requested on `C` press.

### Guided Travel & Cinematic Tour (`CameraTravelSystem` / `CinematicTourSystem`)
Both systems drive the same `UniversalCamera` directly (position + `rotationQuaternion`) and take priority over `CameraController.update()` while active — the render loop skips free-fly input for that frame. Either system yields control back immediately the instant the user provides WASD/mouse input (`InputManager.isSteeringInput()`), or when stopped explicitly (button/key/ESC).

- **`TravelTargetIndex`** — alphabetically sorted, name-indexed lookup of every body, built once at startup for the "Travel to" dropdown (`O(1)` lookup by name).
- **`CameraTravelSystem`** — single eased "fly to" transition to one target: quadratic-Bezier arc (random perpendicular control-point offset so it doesn't hug the ecliptic plane), cubic ease-in/out over a duration derived from distance, live target-position tracking every frame (handles orbiting targets), duration/ease/arc constants are local to the file (not config-driven).
- **`CinematicTourSystem`** — infinite, unattended fly-by tour; see §11 and the file's own doc comment for the full design (continuous C1-smooth flight via `TourRouteGenerator` + cubic Bezier legs, arc-length-normalized speed marching, decoupled proximity/heading easing). Fully config-driven via `cinematic-tour-config.json`.
- **`FlightPathMath`** (`utils/`) — shared, pure Bezier curve math (quadratic + cubic point/tangent/acceleration, perpendicular offset helper) used by both systems; no Babylon Scene/Camera dependency, independently unit-tested.
- **`TourRouteGenerator`** (`systems/`) — pure next-waypoint decision logic for the tour (weighted random pick favoring visually distinctive bodies, recency exclusion, moon "cluster" streaks, periodic Sun flyby); no Babylon dependency, independently unit-tested.
- **`ScienceFactSystem`** (`systems/`) — pure fact-pool/selection logic feeding the Cinematic Tour's "did you know?" card (see §9.1); no Babylon dependency, independently unit-tested.

### 9.1 Science Facts (`ScienceFactSystem`)
A toggleable overlay scoped specifically to the Cinematic Tour (not the "Travel to" flight): `App.handleTourLegStart` — the same callback that already shows the tour caption and detail panel per leg (§9) — additionally asks `ScienceFactSystem.getRandomFact(target.name)` for a trivia fact and, if one exists, calls `HTMLUI.showScienceFact()`. `ScienceFactSystem` holds a `Map<bodyName, string[]>` loaded once from `science-facts.json` and draws from a per-body shuffle bag (Fisher-Yates shuffle, `pop()`'d one at a time, reshuffled once exhausted) so a fact never repeats for that body until every other fact for it has been shown once. On/off state lives in `App.uiState.scienceFacts` (default from `renderConfig.enableScienceFacts`), toggled via the `F` hotkey or the matching HUD button; turning it off calls `HTMLUI.hideScienceFact()` immediately, independent of the tour's own leg timing.

**Dismissal is tied to the leg's own remaining flight time, not a fixed display duration.** `CinematicTourSystem` fires a second callback, `onLegEnding(target)`, once per leg roughly `LEG_ENDING_LEAD_SECONDS` (2s) before it completes — a cheap per-frame estimate (`(1 - leg.t) * leg.chordLength / effectiveSpeed`, guarded against a near-zero speed) computed alongside the arc-length marching already happening in `advanceLeg()`, gated by a one-shot `endingNotified` flag on the leg so it fires exactly once. `App.handleTourLegEnding` reacts by calling `HTMLUI.hideScienceFact()`, so the card stays up for nearly the whole leg (verified in practice at roughly 14-23s per leg, matching `cinematic-tour-config.json`'s duration ranges) and fades a couple of seconds before the next leg's `onLegStart` swaps in a new one — no abrupt overlap at the leg boundary. `HTMLUI.showScienceFact()`'s own internal timer is now just a generous fallback (40s, well beyond any configured leg's max duration) in case `onLegEnding` doesn't fire for some reason; `App.handleTourStopped` also explicitly hides the card so a stale fact can't linger for that whole fallback window after the tour is manually stopped.

---

## 10. Performance Strategy

| Strategy | Implementation |
|----------|---------------|
| WebGPU-first | `EngineManager` tries WebGPU, falls back to WebGL2 |
| Manual chunk splitting | Vite: `babylon` + `babylon-loaders` separate from app bundle |
| Frozen star field | `mesh.freezeWorldMatrix()` on static star field mesh |
| LOD (distance-based) | `PerformanceOptimizer.applyLOD()` at 3 distance thresholds (50/200/1000 units) |
| Auto scene optimizer | `SceneOptimizer` targeting 60 FPS with `HardwareScalingOptimization` + `TextureOptimization` |
| Mesh segment LOD | `calculateSegments(diameter)`: 16–64 segments based on body size |
| Shared materials | `MaterialFactory` caches by name (`Map<string, PBRMaterial>`) |
| Texture dedup | `TextureLoader` caches by path, avoids duplicate loads |
| Invisible picking helpers | Separate invisible spheres for hit-testing — avoids per-frame raycasting all meshes |
| No per-frame allocation | Orbital/rotation math increments in-place, `Vector3.copyFrom` instead of `new Vector3` |
| Bloom threshold 0.999 | Bloom only fires on Sun's emissive material, not planets |
| Star field point cloud | Single mesh draw call for 5000 stars |
| Shadow disabled | `light.shadowEnabled = false` — spatial scale makes shadows impractical |

---

## 11. Configuration Reference

### `astronomical-data.json` shape
```typescript
{
  sun: CelestialBodyData;          // Single sun definition
  planets: CelestialBodyData[];    // 8 planets, each with optional moons[]
  dwarf_planets?: CelestialBodyData[]; // Pluto etc., each with optional moons[]
}
```
`CelestialBodyData` key fields: `name`, `type`, `diameter_km`, `distance_from_sun_km`, `rotation_period_hours`, `orbital_speed_km_s`, `orbital_period_days`, `color`, `texture` (path), `hasAtmosphere`, `hasRings`, `ringInnerRadius_km`, `ringOuterRadius_km`, `moons[]`.

### `scaling-config.json`
```typescript
{ distanceScale, sizeScale, timeScale, minPlanetDiameter, minMoonDiameter, maxViewDistance }
```

### `render-config.json`
```typescript
{ targetFPS, enableShadows, enableBloom, enableAtmosphere, enableRings,
  enableStarField, lodDistances, maxMoonsPerPlanet, starFieldCount, antialias, hdr,
  enableScienceFacts }  // default on/off state of the Science Facts card at startup
```

### `cinematic-tour-config.json`
Drives `CinematicTourSystem` (§9). Shape (see `CinematicTourConfig` in `AppConfig.ts`):
```typescript
{
  flyby: { minDistance, maxDistance, radiusMultiplier };        // closest-approach distance = clamp(bodyRadius * radiusMultiplier, minDistance, maxDistance)
  grand: LegRangeConfig;      // long jumps between distant bodies - fast, wide-open transits
  cluster: LegRangeConfig;    // short hops between moons of the same planet - slow, lingering
  sunFlyby: LegRangeConfig;   // periodic dramatic pass close to the Sun
  // LegRangeConfig = { durationMinSeconds, durationMaxSeconds, speedMin, speedMax, runoutMin, runoutMax }
  // targetSpeed per leg = clamp(estimatedPathLength / randomDuration, speedMin, speedMax)

  speedSmoothingSeconds: number;   // inter-leg cruise-speed ramp (exponential smoothing time constant)
  heading: { smoothingPerSecond: number };  // damps visual camera facing toward the path's raw direction (turn softness)

  proximitySlowdown: {
    enabled: boolean;
    radiusMultiplier: number;        // slowdown zone = flybyDistance * this
    minSpeedFactor: number;          // speed fraction at closest approach
    maxRadiusFractionOfLeg: number;  // caps the zone to a fraction of the leg's own chord length (short legs can't be swallowed whole)
    edgeMarginFraction: number;      // maps the full zone onto a narrower slice of easeInOutCubic's domain, skipping its flat outer margins
  };

  sunGaze: { enabled, intervalMinSeconds, intervalMaxSeconds, blendSeconds, holdMinSeconds, holdMaxSeconds };
  // periodic orientation-only blend toward the Sun, independent of the flight path; disabled by default

  banking: { maxRollDegrees, sensitivity, smoothingPerSecond };
  // camera roll in curves, derived from the flight curve's local acceleration
}
```

Internal numerical-stability constants (tangent-magnitude epsilon, max per-frame parameter step, continuity-handle length) are intentionally **not** config-driven — they're safety guards for the arc-length marching / curve construction, not meaningful tuning knobs.

### `science-facts.json`
Drives `ScienceFactSystem` (§9.1). Flat map, no nesting:
```typescript
type ScienceFactsData = Record<string, string[]>; // body name (exact match to astronomical-data.json) -> trivia fact strings
```
Each fact is a short (1-2 sentence), pre-authored English string — no title, category, or source metadata. A body with no key, or an empty array, simply never shows a card. Content mix: roughly 220 facts researched from external sources (name origins, discovery history, records, mission highlights), plus ~20 facts derived directly from `astronomical-data.json`'s own `*_factor_compared_to_earth` and orbital fields (framed as relatable comparisons, e.g. "you'd weigh X% of your Earth weight here") — chosen to complement, not repeat, the raw stats already shown in the detail panel.

---

## 12. Testing Architecture

| Location | Scope | Framework |
|----------|-------|-----------|
| `src/entities/*.test.ts` | Entity creation, factory logic | Vitest + jsdom |
| `src/systems/*.test.ts` | System update logic | Vitest + jsdom |
| `src/render/LabelSystem.*.test.ts` | Label positioning, hover | Vitest + jsdom |
| `src/tests/core/` | Logger behavior | Vitest |
| `src/tests/render/` | HTMLUI DOM manipulation | Vitest + jsdom |
| `src/tests/systems/` | InputManager, TimeManager | Vitest + jsdom |
| `src/tests/utils/` | AstronomicalCalc, ScalingStrategy, CameraSpeedSteps | Vitest (pure) |

Tests excluded from `tsconfig.json` (`"exclude": ["src/tests"]`) but run by Vitest. Coverage via V8.

---

## 13. Initialization Sequence

```
main.ts
  └─ App.initialize()
       ├─ Logger.configure()
       ├─ ConfigLoader.load() × 5 (parallel: astronomical, scaling, render, cinematicTour, scienceFacts)
       ├─ EngineManager.createEngine() → WebGPU or WebGL2
       ├─ SceneManager.createScene()
       ├─ TimeManager, OrbitSystem, AnimationSystem, RenderSystem, InputManager, CameraController (new)
       ├─ CameraTravelSystem (new) — wraps CameraController's camera
       ├─ ScienceFactSystem (new) — loads scienceFactsData into its per-body fact pool
       ├─ CelestialBodyFactory.createSolarSystem(astronomicalData)
       ├─ TravelTargetIndex (new, from bodies) — sorted lookup for the "Travel to" dropdown
       ├─ CinematicTourSystem (new) — wraps the camera + bodies + cinematicTourConfig
       ├─ Build bodyDataMap (name → CelestialBodyData, includes moons)
       ├─ RenderSystem.createMeshes(bodies) — async (texture loads)
       ├─ OrbitSystem.initialize(bodies)
       ├─ AnimationSystem.initialize(bodies)
       ├─ SunLightSystem (if sun exists)
       ├─ BloomEffect (if renderConfig.enableBloom)
       ├─ StarField (if renderConfig.enableStarField)
       ├─ OrbitLineSystem.createOrbitLines(bodies)
       ├─ LabelSystem.addBodies(bodies) + hover callback
       ├─ HTMLUI init + setBodyDataMap + updateHUD (initial state)
       ├─ HTMLUI.populateTravelTargets() + setTravelSelectCallback() + setTourToggleCallback()
       ├─ HTMLUI.setFactsToggleCallback() + updateFactsButtonState(renderConfig.enableScienceFacts)
       ├─ OutlineEffect.addBodies(bodies)
       ├─ PerformanceOptimizer (SceneOptimizer + LOD)
       ├─ Hide loading overlay
       └─ App.startRenderLoop()
```

---

## 14. Key Design Decisions & Constraints

| Decision | Rationale |
|----------|-----------|
| Mesh position NOT set via Babylon parent transform | Avoids ray-picking issues with parent-child transforms; `RenderSystem.updateMeshPositions()` copies entity position to mesh every frame |
| Separate `_picker` invisible sphere (3× size) | Small bodies (moons, dwarf planets) are nearly impossible to click at scale; picker spheres provide usable hit area |
| Moon orbits use `sizeScale` not `distanceScale` | Maintains correct visual moon orbit / planet radius ratio in the rendered scene |
| `HTMLUI` replaces Babylon GUI for HUD/panels | Native HTML is simpler, more performant, and easier to style for complex detail panels |
| `LabelSystem` keeps Babylon GUI | Screen-space label positioning uses `Vector3.Project` tied to the Babylon render pipeline |
| Hover mode and camera mode are mutually exclusive | Prevents conflict: in camera mode the mouse drives look rotation, not hover picking |
| `DwarfPlanet` uses `CelestialBodyType.PLANET` internally | Maintains material pipeline compatibility; factory creates separate `DwarfPlanet` class |
| `ScalingStrategy` encapsulates all conversion math | Single place to change scale; prevents ad-hoc scale multiplication scattered in code |
| `Logger` is static | Used across all layers without DI; can be replaced by a non-static logger if DI is added |
| GLSL shaders exist (`atmosphere`, `sunGlow`) | Prepared but not yet wired into the material pipeline; `ShaderLibrary.ts` is a placeholder |
| Cinematic Tour legs are cubic Beziers with a "continuity handle" control point | The handle is placed along the *previous* leg's exit tangent, guaranteeing C1 (tangent-)continuity at every leg boundary - no snap-turns between consecutive fly-by legs |
| Tour cruise speed uses arc-length-normalized parameter marching, not fixed per-leg duration | `dt_param = cruiseSpeed·dt / |tangent(t)|` keeps real-world speed consistent regardless of how a Bezier curve's parametrization is locally "stretched"; speed only ever approaches a target via exponential smoothing, never resets to 0 at a leg boundary |
| Proximity slowdown remaps its input domain instead of swapping `easeInOutCubic` for a different curve | `easeInOutCubic` is flat at both domain ends by design; mapping the full zone onto a narrower slice of its domain (`edgeMarginFraction`) pulls the curve's responsive middle out toward the true zone boundaries while keeping the exact same easing function |
| Tour leg control points are captured once at leg-build time (`target.getWorldPosition()`), not re-derived every frame | Unlike `CameraTravelSystem` (which re-derives its target every frame), a fast-orbiting moon can drift noticeably from its aimed swoop point over a long leg - a known, not-yet-fixed limitation (see `CinematicTourSystem` git history for the diagnosis) |
| Science Facts appearance is triggered from `onLegStart` (not a dedicated proximity-zone-entry event), but dismissal is triggered from a separate `onLegEnding` remaining-time estimate | Showing reuses the already-correct "a new body is being approached" signal instead of adding a second threshold check for appearance; the tradeoff is that on long `grand` legs the fact can appear before the camera is visually close to the body. Dismissal needed its own signal regardless, since a fixed display duration has no relationship to how long a leg (8-27s depending on kind) actually takes |
| Remaining-leg-time estimate uses the straight-line P0-P3 chord and the current `effectiveSpeed`, not the true Bezier arc length | Deliberately approximate - a few scalar ops reusing values already computed each frame in `advanceLeg()`, versus a much costlier true arc-length integral for a purely cosmetic ~2s UI lead time where being off by a second either way is imperceptible |
| Runtime-fetched assets (textures, config JSON) live under `public/`, not `src/` | Vite's dev server transparently serves the whole project root, so `fetch('/src/config/...')`/`Texture('/assets/...')` worked in `npm run dev` but silently 404'd in `vite build` output, since only `publicDir` (default `public/`) is copied into `dist/` - this broke both config loading and texture loading in any production build/preview until fixed. `src/config/AppConfig.ts` (TypeScript interfaces, not runtime-fetched data) correctly stays under `src/` |
| `ScienceFactSystem` draws facts from a per-body shuffle bag (Fisher-Yates, `pop()`'d one at a time) instead of plain `Math.random()` picks | Guarantees no fact repeats for a body until every other fact for it has been shown once - plain random picks would let the same fact reappear on back-to-back passes of a frequently-visited body during a long tour session |
| Science Facts is scoped to the Cinematic Tour only, not `CameraTravelSystem`'s "Travel to" flight | Keeps the feature tied to the "screensaver" walkthrough experience it was designed for; "Travel to" is a deliberate, user-picked single-target jump where the existing detail panel already serves that purpose |

---

## 15. Future Architecture Considerations (from vision)

The current implementation is **Scene 2 (Star System View)**. Planned scenes require these additions:

| Scene | Required Architecture |
|-------|----------------------|
| Scene 1 — Galaxy Map | Procedural galaxy generation system, sector/star-system data model, instanced rendering (Thin Instances) |
| Scene 3 — Planet Detail | Planet surface renderer, action system (scan/land/trade/probe) |
| Scene 4 — Local Travel | Ship entity, travel state machine, scale-transition camera |
| Scene 5 — Interstellar Travel | Encounter system, event bus, crew interaction system |
| Scene 6 — Station/Landing | Economy system, inventory/trade data model, docking state |
| Scene 7 — Crew Management | Crew entity model, skill/morale system, relationship graph |
| All | Scene management/transition system, persistent save state, backend (Node.js REST/WebSocket) |

**Procedural generation** (deterministic seed-based) is a core future requirement for all universe content.
