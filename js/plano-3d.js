/**
 * Emotional Peak — "Del Plano al Mueble" 3D Construction Sequence
 * Implements 3d-construction-sequence + 3d-wood-material + 3d-metal-material + threejs-labels:
 * - Rigid modular cabinetry panels travel from architectural wireframe into solid PBR timber
 * - Smooth orthographic-to-3/4 studio camera arc driven by scroll or mode pills
 * - Interactive pointer drag inspection with smooth damping
 * - Live 3D-to-2D projected architectural dimension callouts
 */
import { buildStudioPMREM, createWoodMaterial, createChampagneMetalMaterial } from "./pbr-materials.js";

export async function initPlano3D({ canvas, calloutContainer, reduceMotion }) {
  if (!canvas) return null;

  let THREE;
  try {
    THREE = await import("../vendor/three.module.js");
  } catch {
    canvas.hidden = true;
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    canvas.hidden = true;
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4efe8);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, -0.02, 5.55);

  const envMap = buildStudioPMREM(THREE, renderer);
  scene.environment = envMap;

  const key = new THREE.DirectionalLight(0xfff2e0, 2.3);
  key.position.set(-3.2, 4.4, 4.0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.015;

  const fill = new THREE.DirectionalLight(0xc8d4e0, 0.7);
  fill.position.set(3.5, 1.8, 3.0);

  const rim = new THREE.DirectionalLight(0xe3c9a6, 0.95);
  rim.position.set(1.2, 2.0, -4.0);

  const hemi = new THREE.HemisphereLight(0xfaf6f0, 0x3b3834, 0.55);
  scene.add(key, fill, rim, hemi);

  const oakMat = createWoodMaterial(THREE, envMap, "oak", 5);
  const walnutMat = createWoodMaterial(THREE, envMap, "walnut", 12);
  const plinthMat = createWoodMaterial(THREE, envMap, "graphiteWood", 2);
  const brassMat = createChampagneMetalMaterial(THREE, envMap);

  const cabinet = new THREE.Group();
  cabinet.position.y = 0.12;
  scene.add(cabinet);

  // Subtle floor shadow catcher
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.ShadowMaterial({ opacity: 0.18 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.24;
  floor.receiveShadow = true;
  cabinet.add(floor);

  // Construction sequence manifest: each panel has final transform, arrival travel vector, and start phase
  const T = 0.045; // 18mm board scale
  const W = 1.92;  // 1800mm wardrobe width
  const H = 2.4;   // 2400mm wardrobe height
  const D = 0.62;  // 600mm depth

  const partSpecs = [
    // Zoclo / plinth (arrives first)
    { size: [W - 0.04, 0.11, D - 0.06], pos: [0, -H / 2 + 0.055, -0.02], travel: [0, -0.65, 0], start: 0.02, mat: plinthMat },
    // Back panel
    { size: [W - 0.02, H - 0.14, 0.025], pos: [0, 0.05, -D / 2 + 0.015], travel: [0, 0, -0.9], start: 0.06, mat: walnutMat },
    // Bottom & Top decks
    { size: [W, T, D], pos: [0, -H / 2 + 0.13, 0], travel: [0, -0.45, 0.25], start: 0.1, mat: oakMat },
    { size: [W, T, D], pos: [0, H / 2 - T / 2, 0], travel: [0, 0.72, 0], start: 0.16, mat: oakMat },
    // Outer side gables
    { size: [T, H - 0.12, D], pos: [-W / 2 + T / 2, 0.06, 0], travel: [-0.88, 0, 0], start: 0.14, mat: oakMat },
    { size: [T, H - 0.12, D], pos: [W / 2 - T / 2, 0.06, 0], travel: [0.88, 0, 0], start: 0.18, mat: oakMat },
    // Inner structural dividers
    { size: [T, H - 0.18, D - 0.04], pos: [-W / 6, 0.06, -0.01], travel: [-0.35, 0.55, 0], start: 0.24, mat: walnutMat },
    { size: [T, H - 0.18, D - 0.04], pos: [W / 6, 0.06, -0.01], travel: [0.35, 0.55, 0], start: 0.28, mat: walnutMat },
    // Upper shelves
    { size: [W - T * 2, T * 0.9, D - 0.06], pos: [0, 0.72, -0.02], travel: [0, 0.5, 0.5], start: 0.34, mat: walnutMat },
    { size: [W / 3 - T, T * 0.9, D - 0.08], pos: [0, 0.32, -0.02], travel: [0, 0.35, 0.65], start: 0.38, mat: walnutMat },
    { size: [W / 3 - T, T * 0.9, D - 0.08], pos: [0, -0.06, -0.02], travel: [0, 0.2, 0.75], start: 0.42, mat: walnutMat },
    // Champagne hanging rails
    { size: [W / 3 - 0.08, 0.028, 0.028], pos: [-W / 3, 0.5, 0.0], travel: [-0.3, 0, 0.85], start: 0.46, mat: brassMat },
    { size: [W / 3 - 0.08, 0.028, 0.028], pos: [W / 3, 0.5, 0.0], travel: [0.3, 0, 0.85], start: 0.49, mat: brassMat },
    // Lower drawer bank (6 modular drawer fronts with 2mm shadow gaps)
    ...[-W / 3, 0, W / 3].flatMap((cx, ci) => [
      { size: [W / 3 - 0.032, 0.32, T], pos: [cx, -0.52, D / 2 + T / 2], travel: [0, 0, 0.95 + ci * 0.12], start: 0.54 + ci * 0.04, mat: walnutMat },
      { size: [W / 3 - 0.032, 0.32, T], pos: [cx, -0.87, D / 2 + T / 2], travel: [0, -0.15, 0.95 + ci * 0.12], start: 0.58 + ci * 0.04, mat: walnutMat },
      // Brushed champagne edge pulls
      { size: [0.22, 0.022, 0.024], pos: [cx, -0.41, D / 2 + T + 0.012], travel: [0, 0.12, 1.1], start: 0.68 + ci * 0.03, mat: brassMat },
      { size: [0.22, 0.022, 0.024], pos: [cx, -0.76, D / 2 + T + 0.012], travel: [0, 0.12, 1.1], start: 0.71 + ci * 0.03, mat: brassMat },
    ]),
    // Flanking upper handleless oak doors (left & right bays, open slightly on center niche)
    { size: [W / 3 - 0.024, 1.52, T], pos: [-W / 3, 0.42, D / 2 + T / 2], travel: [-0.55, 0, 0.95], start: 0.66, mat: oakMat },
    { size: [W / 3 - 0.024, 1.52, T], pos: [W / 3, 0.42, D / 2 + T / 2], travel: [0.55, 0, 0.95], start: 0.7, mat: oakMat },
  ];

  const parts = partSpecs.map((spec) => {
    const geom = new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]);
    const solid = new THREE.Mesh(geom, spec.mat);
    solid.castShadow = true;
    solid.receiveShadow = true;

    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(geom, 20),
      new THREE.LineBasicMaterial({ color: 0x8c6d46, transparent: true, opacity: 0.85 })
    );

    const group = new THREE.Group();
    group.add(solid);
    group.add(wire);
    group.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

    cabinet.add(group);
    return {
      group,
      solid,
      wireMat: wire.material,
      home: new THREE.Vector3(...spec.pos),
      travel: new THREE.Vector3(...spec.travel),
      start: spec.start,
    };
  });

  // 3D anchor points for architectural callout labels
  const anchors = [
    new THREE.Vector3(-W / 2, 0.95, D / 2),      // Tablero 18 mm
    new THREE.Vector3(W / 6, -0.35, D / 2 + T),  // Holgura 2 mm
    new THREE.Vector3(0, -0.76, D / 2 + T + 0.04), // Herraje champán
  ];
  const calloutEls = calloutContainer ? [...calloutContainer.querySelectorAll(".callout")] : [];

  const state = {
    targetPhase: reduceMotion ? 1 : 0,
    phase: reduceMotion ? 1 : 0,
    dragYaw: 0,
    targetYaw: 0,
    dragPitch: 0,
    targetPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  };

  // Interactive drag orbit on the 3D stage
  canvas.addEventListener("pointerdown", (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });

  window.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.targetYaw = Math.max(-0.95, Math.min(0.95, state.targetYaw + dx * 0.0065));
    state.targetPitch = Math.max(-0.28, Math.min(0.32, state.targetPitch + dy * 0.0045));
  });

  const endDrag = () => {
    state.dragging = false;
  };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.95 ? 44 : 34;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let visible = false;
  let tabHidden = document.hidden;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? false;
    },
    { rootMargin: "120px" }
  );
  io.observe(canvas);
  document.addEventListener("visibilitychange", () => {
    tabHidden = document.hidden;
  });

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const proj = new THREE.Vector3();

  function applyPhase(p) {
    // Camera arcs smoothly from dead-on elevation to 3/4 architectural perspective
    const orbit = smoothstep(0.08, 0.92, p);
    cabinet.rotation.y = -0.02 - orbit * 0.44 + state.dragYaw;
    cabinet.rotation.x = 0.02 + orbit * 0.14 + state.dragPitch;

    for (const part of parts) {
      const wireP = (p - part.start) / 0.16;
      const solidP = (p - part.start - 0.05) / 0.2;
      const rem = 1 - Math.max(0, Math.min(1, solidP));
      const easeRem = rem * rem;

      part.group.position.set(
        part.home.x + part.travel.x * easeRem,
        part.home.y + part.travel.y * easeRem,
        part.home.z + part.travel.z * easeRem
      );

      part.solid.visible = solidP > 0.01;
      part.solid.scale.setScalar(0.85 + 0.15 * Math.max(0, Math.min(1, solidP)));
      part.wireMat.opacity = smoothstep(0.0, 0.28, wireP) * (1 - smoothstep(0.55, 1.15, solidP));
    }

    // Project 3D callouts to screen space when assembled
    if (calloutContainer && calloutEls.length) {
      const show = p > 0.78;
      calloutContainer.classList.toggle("is-visible", show);
      if (show) {
        cabinet.updateMatrixWorld();
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        anchors.forEach((pt, idx) => {
          const el = calloutEls[idx];
          if (!el) return;
          proj.copy(pt).applyMatrix4(cabinet.matrixWorld).project(camera);
          const sx = (proj.x * 0.5 + 0.5) * w;
          const sy = (-proj.y * 0.5 + 0.5) * h;
          el.style.left = `${Math.max(54, Math.min(w - 54, sx))}px`;
          el.style.top = `${Math.max(28, Math.min(h - 46, sy))}px`;
        });
      }
    }
  }

  // Render initial composed frame immediately for reduced-motion
  applyPhase(state.phase);
  renderer.render(scene, camera);

  let lastTime = performance.now();
  renderer.setAnimationLoop((now) => {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    if (!visible || tabHidden) return;
    const dt = Math.min(rawDt, 1 / 30);

    const k = 1 - Math.pow(1 - 0.12, dt * 60);
    state.phase += (state.targetPhase - state.phase) * k;
    state.dragYaw += (state.targetYaw - state.dragYaw) * k;
    state.dragPitch += (state.targetPitch - state.dragPitch) * k;

    applyPhase(state.phase);
    renderer.render(scene, camera);
  });

  return {
    setProgress(p) {
      state.targetPhase = Math.max(0, Math.min(1, p));
      if (reduceMotion) {
        state.phase = state.targetPhase;
        applyPhase(state.phase);
        renderer.render(scene, camera);
      }
    },
    resetOrbit() {
      state.targetYaw = 0;
      state.targetPitch = 0;
    },
  };
}
