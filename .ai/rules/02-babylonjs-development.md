# Please take the following Godot and Gamedev rules into account during analysis, planning, and development

## Project Structure & Code Organization (Modular + TypeScript First)
* Use TypeScript Best Practices everywhere
* Keep functionality in separate modules/classes (e.g., scene creation, camera setup, input, entities) instead of one large file
* Follow consistent folder and naming conventions
* Always strive for a clean, understandable, modular project structure (e.g. /core, /scenes, /entities, /render, /physics, /config, /tests, ...)

## Scene, State & Game Logic Separation
* Babylon.js Scene is the container for all 3D objects
* Separate game state logic from rendering logic (e.g., keep gameplay rules in independent classes, scene only renders)
* Consider using a dedicated state machine or state container to manage gameplay state progression
* Separate data from logic (data-driven design)
* Separate physics & game loop cleanly
* Create testable, independent modules

## Camera & Input Management
* Set up cameras in reusable classes (e.g., ArcRotate, Universal, FollowCamera) with clear controls/limits
* Centralize input handling to abstract differences between keyboard, mouse, touch, and gamepads
* Pattern: CameraController + InputManager separate from scene logic

## Meshes & Asset Organization
* Use Asset Containers to load and reuse static assets efficiently
* Prefer instancing or thin instances for repeated geometry to reduce draw calls and memory
* Merge static meshes where practical; remove unseen faces & freeze world matrices for static geometry
* Rule: Static assets should be batched/merged/instanced to minimize GPU overhead

## Animations
* Store animations separately from scene logic; use scene.beginAnimation() or animation groups
* Bake animation curves where possible for performance
* Use intermediary animation controllers for complex character state transitions

## Performance & Optimization
* Use built-in tools like SceneOptimizer, LOD, and Octrees to reduce performance cost
* Optimize textures (power-of-two, compressed formats like Basis/KTX)
* Reduce render calls: only scene.render() in the main loop; avoid unnecessary calculations per frame
* Rule: Measure & optimize early - performance patterns scale with complexity

## Physics Integration
* Use Babylon’s physics plugins (Havok, Ammo, Cannon, Oimo) depending on project needs
* Prefer simple colliders for physics calculations; separate visual mesh from collision mesh if needed
* Keep physics updates in sync with your game loop; avoid tying physics to render rate directly
* Pattern: Visual mesh + physics impostor separation for stable simulation

## Rendering Pipeline & Shaders
* Leverage built-in PBR materials, reflection probes, skies, and Lightmaps for high quality
* For advanced effects, use Node Material Editor or custom shaders (GLSL/WGSL especially with WebGPU)
* Profile your render pipeline (tools like Spector.js) to understand draw calls and bottlenecks

## WebGL2 / WebGPU Best Practices
* Attempt WebGPU first with fallback to WebGL2; use async engine creation (WebGPUEngine.initAsync)
* Use compute shaders where appropriate to offload CPU work
* Be mindful of resource lifecycles (buffers/textures) — release unused GPU resources
* Pattern: Async engine init + capability detection + fallback

## Testing & Maintainability
* Use TypeScript to allow unit tests for game logic (pure TS modules outside Babylon)
* Mock Babylon APIs for tests where full engine context isn’t needed
* Separate config constants (e.g., game settings) into external config files (similar to your Godot GameConfig)
* Rule: Game logic must be testable without rendering context