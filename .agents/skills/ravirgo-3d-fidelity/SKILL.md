---
name: ravirgo-3d-fidelity
description: Improve or review RAVIRGO's Astro, TypeScript and Three.js architectural showcase against its observatory reference, including PBR, architectural details, S-shaped metal ribbons and rendering cost while preserving orbital behavior and the service Registry. Use for RAVIRGO 3D fidelity work; preparation-only requests do not authorize scene edits.
---

# RAVIRGO 3D Fidelity

## Scope and source of truth

Work from the RAVIRGO repository root. Read applicable `AGENTS.md`, the user's current scope, `package.json`, the lockfile and affected modules before editing. Keep Astro + TypeScript + Three.js and the existing application architecture.

The visual target is `docs/references/참조용 전망대.png`. Confirm the actual file exists and open it with an image viewer before claiming reference analysis. If absent, report the exact missing path and request its location; do not substitute a generated background, an old screenshot or a remembered image. Single-view reconstruction leaves dimensions and hidden structure uncertain: distinguish observed features, inferred construction and proposed changes.

For preparation, discovery or review-only requests, inspect and document only. A skill invocation does not authorize runtime changes, external generation, uploads, installation, deployment or publishing. After a preparation-only delivery, wait for the user's confirmation before scene work.

## Preserve existing responsibilities

Confirm these locations against current source; do not rely on older documentation when behavior differs:

| Source | Responsibility and invariants |
| --- | --- |
| `src/scripts/workbench.ts` | Architectural set, scene materials, environment, station groups and connection ribbons; preserve returned interface, station identifiers and resource ownership sets. |
| `src/scripts/service-models.ts` | Service sculptures and compact geometry profile; preserve `buildServiceSculpture` inputs and service identity. |
| `src/scripts/orbital.ts` | Input-driven progress, rendering, picking, HTML label synchronization, filtering, resize, context recovery and disposal. Preserve repeated forward/reverse travel, reset and page-scroll escape. Do not introduce an independent animation clock. |
| `src/scripts/showcase-path.ts` and `showcase-config.ts` | Entry/orbit/exit paths, phases, camera and quality profiles. Preserve path sampling and progress across resize; visual work does not authorize orbit redesign. |
| `src/data/services.ts` | Service Registry: slugs, URLs, categories, search terms, featured/exhibit mapping and HTML catalogue coverage. Preserve the shared source of truth. |

Preserve reduced-motion/save-data/static fallbacks, keyboard-accessible HTML links, SEO, verification metadata and resource disposal. Keep existing scene-parent ownership: architecture and exhibits must retain their current movement rules. Resolve any intentional change to these contracts with the user before applying it. Production deploys on GitHub pushes: do not push for a local fidelity review.

## Analyze the reference before implementation

Create a concise table with `feature / visible evidence / current source / mismatch / proposed correction / uncertainty`. Separate:

- Structure: silhouette, pier and lintel proportions, platform layers, parapet openings, stair approach, attachment and clearance.
- Material: stone, metal and other surfaces; roughness scale, bevel highlights, joints, UV scale and surface direction. Do not identify an exact material or real-world dimension from appearance alone.
- Lighting and camera: horizon, perspective, light direction, sky contribution, warm fixtures, contact shadows, reflection shapes, exposure and contrast. Match the comparison camera and crop before judging geometry.

Prioritize silhouette and proportions, then joins and thickness, then material response, lighting and microdetail. A material change cannot repair missing geometry; bloom cannot establish architectural realism.

## Architectural geometry and PBR

Check columns/piers against lintels and floor levels in front, side and perspective views. Verify base and head connections, consistent section widths, plausible bevels and no unintended penetration or floating edges. For railings/parapets, check continuity, post/rim thickness, segment gaps, stair openings and alignment. For stairs, check consistent rise/run, tread depth, top landing, side cheeks and support. Use inferred dimensions as modeling assumptions, not certified building-code compliance.

Prefer explicit bevelled geometry for silhouette and grazing highlights; use normal/bump detail for smaller relief. Inspect normals, winding, degenerate faces, bounds, UV scale and seams. Reuse or instance repeated geometry when compatible with picking, per-station fading and materials; merging must not destroy ownership or stable identifiers.

Review `MeshStandardMaterial` versus `MeshPhysicalMaterial` by the needed response. Use metalness for metal and roughness to shape reflections; distinguish stone from metal. Enable anisotropy, clearcoat or transmission only where reference evidence and cost support them. Align brushed-metal texture/anisotropy with the modeled surface and inspect oblique highlights.

Confirm color-space handling in installed Three.js: color/emissive maps versus linear roughness/metalness/normal data. Avoid compensating for output/color-space errors by retinting materials. Keep a single intended output conversion and compare at fixed tone mapping and exposure.

## Environment, lighting and reflections

Inspect the existing RoomEnvironment/PMREM path before replacing it. A background image is not automatically a lighting environment. Metals need meaningful reflected shapes and roughness variation; more direct-light intensity alone is insufficient. Generate PMREM on initialization or necessary restoration, never every frame; preserve its disposal and WebGL context recovery.

Tune environment, direct light and emissive/bloom contributions separately at fixed exposure. Check neutral surfaces, gold highlight rolloff, contact shadows and dark architectural recesses. Keep emissive fixtures spatially consistent with their receivers; do not claim baked GI, ray-traced reflections or physical-phone performance without evidence. Preserve the selective bloom mask unless a scoped change is approved.

## S-shaped metal ribbons

Keep each ribbon's anchors in the same coordinate space as its core and moving station. Derive control points from current path state; preserve connection visibility during entry/exit and filtering. Inspect the S-curve at inflection, near docking, shortest/longest span and across wraparound and reverse motion.

Sweep a rectangular section with real width/thickness and closed end caps. Maintain continuous tangents and frame orientation; for nonplanar curves use a stable transported frame rather than allowing inflection-point flips. Check winding, edge normals, self-intersection, minimum bend clearance, core/podium attachments and UV direction. `DoubleSide` is not a repair for inverted or missing faces.

Reuse buffers; update attributes, normals and bounds only when affected state changes. Choose segment density by curvature and screen-space error, with a compact profile. Avoid rebuilding materials or allocating a full mesh on every input frame. Verify raycasting and culling after geometry updates.

## Rendering cost and optional glTF handoff

Measure a baseline before increasing quality: draw calls and triangles across all render passes, texture dimensions/estimated residency, render-target dimensions, frame-time distribution and idle frames. `renderer.info` must be aggregated deliberately across composer passes; CPU render-submission time is not GPU frame time. Record browser, device, viewport and DPR, and label software-renderer results separately.

Retain current limits unless explicitly changed: desktop/mobile DPR caps 2/1.5, low-memory cap 1.25; composer MSAA 4/2 when supported and FXAA only as fallback. Retain demand-driven rendering and current slow-window downgrade. Read current configuration rather than assuming these values remain unchanged.

Before editing, set numerical draw-call, triangle, texture and frame-time budgets from the measured baseline and intended low-end device. Until device evidence exists, prohibit unbounded increases: keep existing DPR, MSAA and shadow-map caps, default new textures to at most 1024px on compact and 2048px on desktop, and propose any exception with its estimated cost. Prefer shared materials, selective shadows, bounded lights, compact tessellation and existing reduced-resolution bloom. Do not remove defining architecture merely to meet an unmeasured budget. Report untested GPU memory/thermal behavior explicitly.

Blender is optional. Discover tools and verify live connection before using it; a skill mentioning an MCP tool does not make that tool available. If disconnected, report it and use the existing procedural route when appropriate; do not install or start services automatically. Keep authored sources separate from delivery assets.

For an authorized Blender→glTF route, preserve units, axes, pivots, stable part names and material ownership. Check evaluated bevels/normals, UVs and baked PBR data; arbitrary Blender nodes do not necessarily export. Verify installed loader/exporter and extension support before using Meshopt/Draco/KTX2, and confirm required decoder availability. Compare file size, decode cost and visible quality before retaining compression. Re-import the export independently and inspect it in the actual Three.js renderer; a Blender beauty render does not establish runtime parity.

## Staged local verification and user review

When implementation is authorized, first capture a fixed-camera baseline. Work in reviewable stages: structure and joins → ribbon geometry → material/environment/light → optimization. At each completed stage, run `npm run build` from the repository root and inspect the actual local output. Build success alone does not establish visual quality.

Use the existing local server and relevant scripts after inspecting their prerequisites: `npm test` (`qa-loop-showcase.mjs`), `node qa-model-quality.mjs`, and `node qa-home.mjs` when input/fallback or page integration is affected. Do not assume older docs' QA script names still exist. Verify forward/reverse/wrap/reset, filtering, picking/HTML links, resize/progress preservation and context recovery as affected.

Capture matched before/after views: overview, pier/lintel joints, parapet/stair approach, ribbon inflection and endpoints, and representative desktop/mobile viewports. Compare default and representative quarter-cycle states plus attachment-critical phases. Report visual findings separately from metrics and automated checks.

Present the completed stage with changed files, evidence paths, build/check results, measured costs and remaining uncertainties. Obtain the user's visual review before advancing to the next fidelity stage unless they already authorized continuous iteration. Do not convert a scoped local review into a deployment.
