/**
 * Hero 3D Sculptural Modula M Monogram
 * - True beveled extruded geometry matching the interlocked planes of the Modula M logo
 * - Studio PMREM + Procedural pale oak / walnut timber + Brushed champagne brass conductor
 * - Signature Move: planes separate cleanly along miter & Z axes as the visitor scrolls
 */
import { buildStudioPMREM, createWoodMaterial, createChampagneMetalMaterial } from "./pbr-materials.js";

function extrudePolygon(THREE, points, depth = 0.24, bevel = 0.028) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geom.center();
  return geom;
}

export async function initHero3D({ canvas, stage, reduceMotion }) {
  if (!canvas || reduceMotion) return null;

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
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.05, 6.6);

  const envMap = buildStudioPMREM(THREE, renderer);
  scene.environment = envMap;

  // Raking studio key + soft fill + champagne rim
  const key = new THREE.DirectionalLight(0xfff1dc, 2.4);
  key.position.set(-3.6, 4.2, 4.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;

  const fill = new THREE.DirectionalLight(0xb2c3d8, 0.55);
  fill.position.set(4.0, 0.8, 3.2);

  const rim = new THREE.DirectionalLight(0xe3c9a6, 1.15);
  rim.position.set(2.4, -1.6, -3.5);

  const hemi = new THREE.HemisphereLight(0xf4efe8, 0x1e2023, 0.25);
  scene.add(key, fill, rim, hemi);

  const oakLight = createWoodMaterial(THREE, envMap, "oak", 3);
  const oakWarm = createWoodMaterial(THREE, envMap, "oak", 11);
  const walnut = createWoodMaterial(THREE, envMap, "walnut", 7);
  const brass = createChampagneMetalMaterial(THREE, envMap);

  // Subtle architectural backplate shadow catcher
  const backplate = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  backplate.position.z = -0.65;
  backplate.receiveShadow = true;
  scene.add(backplate);

  const root = new THREE.Group();
  scene.add(root);

  // Sculptural interlocked planes echoing the real Modula M monogram
  const specs = [
    // 1. Top V-chevron (pale oak, primary silhouette)
    {
      pts: [
        [-1.25, 1.38], [-0.95, 1.38], [0, 0.72], [0.95, 1.38], [1.25, 1.38],
        [1.25, 1.02], [0, 0.24], [-1.25, 1.02],
      ],
      pos: [0, 0.84, 0.14],
      explode: [0, 0.85, 0.65],
      rotExplode: [-0.22, 0, 0],
      mat: oakLight,
      depth: 0.22,
    },
    // 2. Left mitered shoulder wedge
    {
      pts: [
        [-1.25, 0.72], [-0.52, 0.28], [-1.25, -0.18],
      ],
      pos: [-0.92, 0.26, 0.04],
      explode: [-0.95, 0.18, 0.35],
      rotExplode: [0, -0.35, 0.18],
      mat: oakWarm,
      depth: 0.2,
    },
    // 3. Right mitered shoulder wedge
    {
      pts: [
        [1.25, 0.72], [1.25, -0.18], [0.52, 0.28],
      ],
      pos: [0.92, 0.26, 0.04],
      explode: [0.95, 0.18, 0.35],
      rotExplode: [0, 0.35, -0.18],
      mat: oakWarm,
      depth: 0.2,
    },
    // 4. Center structural brushed-champagne brass chevron bridge
    {
      pts: [
        [-1.25, -0.38], [0, 0.36], [1.25, -0.38],
        [1.25, -0.66], [0, 0.06], [-1.25, -0.66],
      ],
      pos: [0, -0.14, 0.24],
      explode: [0, -0.05, 1.05],
      rotExplode: [0.16, 0.12, 0],
      mat: brass,
      depth: 0.24,
    },
    // 5. Lower solid walnut mitered base chevron
    {
      pts: [
        [-1.25, -0.78], [0, -0.08], [1.25, -0.78],
        [1.25, -1.35], [0, -0.65], [-1.25, -1.35],
      ],
      pos: [0, -0.92, 0.08],
      explode: [0, -0.9, 0.45],
      rotExplode: [0.24, 0, 0],
      mat: oakLight,
      depth: 0.24,
    },
    // 6. Precision dark walnut core plinth frame behind
    {
      pts: [
        [-1.12, 1.12], [1.12, 1.12], [1.12, -1.12], [-1.12, -1.12],
      ],
      pos: [0, -0.02, -0.22],
      explode: [0, 0, -0.55],
      rotExplode: [0, 0, 0.08],
      mat: walnut,
      depth: 0.12,
    },
  ];

  const parts = specs.map((s) => {
    const geom = extrudePolygon(THREE, s.pts, s.depth, 0.026);
    const mesh = new THREE.Mesh(geom, s.mat);
    mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Subtle architectural wireframe contour that appears slightly as planes explode
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(geom, 28),
      new THREE.LineBasicMaterial({ color: 0xe3c9a6, transparent: true, opacity: 0.0 })
    );
    mesh.add(wire);

    mesh.userData = {
      home: new THREE.Vector3(...s.pos),
      explode: new THREE.Vector3(...s.explode),
      rotExplode: new THREE.Vector3(...s.rotExplode),
      wireMat: wire.material,
    };
    root.add(mesh);
    return mesh;
  });

  // Subtle floating architectural miter guidelines
  const frameGeom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.75, 1.75, -0.35),
    new THREE.Vector3(1.75, 1.75, -0.35),
    new THREE.Vector3(1.75, -1.75, -0.35),
    new THREE.Vector3(-1.75, -1.75, -0.35),
    new THREE.Vector3(-1.75, 1.75, -0.35),
  ]);
  const guideFrame = new THREE.Line(
    frameGeom,
    new THREE.LineBasicMaterial({ color: 0xc8a87c, transparent: true, opacity: 0.22 })
  );
  root.add(guideFrame);

  // Pointer & scroll state (all lerped framerate-independently)
  const target = { rx: 0.06, ry: -0.18, explode: 0 };
  const current = { rx: 0.06, ry: -0.18, explode: 0 };

  const onPointerMove = (e) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    target.ry = -0.16 + nx * 0.52;
    target.rx = 0.05 + ny * 0.34;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let visible = true;
  let tabHidden = document.hidden;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  io.observe(canvas);

  document.addEventListener("visibilitychange", () => {
    tabHidden = document.hidden;
  });

  let lastTime = performance.now();
  let elapsed = 0;

  renderer.setAnimationLoop((now) => {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    if (!visible || tabHidden) return;
    const dt = Math.min(rawDt, 1 / 30);
    elapsed += dt;

    const k = 1 - Math.pow(1 - 0.08, dt * 60);
    current.rx += (target.rx - current.rx) * k;
    current.ry += (target.ry - current.ry) * k;
    current.explode += (target.explode - current.explode) * k;

    root.rotation.y = current.ry + Math.sin(elapsed * 0.45) * 0.06;
    root.rotation.x = current.rx + Math.cos(elapsed * 0.35) * 0.025;

    const ex = current.explode;
    guideFrame.material.opacity = 0.16 + ex * 0.35;

    for (let i = 0; i < parts.length; i++) {
      const m = parts[i];
      const { home, explode, rotExplode, wireMat } = m.userData;
      const breath = Math.sin(elapsed * 0.8 + i * 0.7) * 0.015 * (1 - ex * 0.5);
      m.position.set(
        home.x + explode.x * ex,
        home.y + explode.y * ex,
        home.z + explode.z * ex + breath
      );
      m.rotation.set(rotExplode.x * ex, rotExplode.y * ex, rotExplode.z * ex);
      wireMat.opacity = Math.min(0.45, ex * 0.65);
    }

    renderer.render(scene, camera);
  });

  if (stage) stage.classList.add("is-3d-ready");

  return {
    setExplode(p) {
      target.explode = Math.max(0, Math.min(1, p));
    },
  };
}
