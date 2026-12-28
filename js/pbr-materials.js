/**
 * Shared procedural PBR studio lighting & materials
 * Follows 3d-wood-material, 3d-metal-material, and 3d-wood-lighting-scorecard:
 * - Dark HDR studio PMREM with real bright window cards
 * - Procedural wood grain albedo + varied roughness + bump (zero flat plastic)
 * - True conductor brushed champagne brass (metalness 1, measured F0, explicit envMap)
 */

export function buildStudioPMREM(THREE, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color().setRGB(0.04, 0.044, 0.05, THREE.LinearSRGBColorSpace);

  const addCard = (w, h, pos, lookAt, rgb) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace),
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // 3x2 bright studio window panes (structured reflections for metal & oil wood)
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      addCard(
        1.15,
        1.25,
        [-5.2 + col * 0.42, 3.2 + row * 1.48, 4.4 - col * 0.72],
        [0, 0, 0],
        [3.8, 3.45, 2.85]
      );
    }
  }

  // Warm champagne rim card behind right
  addCard(2.8, 4.8, [4.6, 2.0, -4.8], [0, 0, 0], [1.9, 1.45, 0.95]);
  // Cool architectural fill card on right
  addCard(3.4, 5.2, [6.0, 1.4, 2.2], [0, 0, 0], [0.52, 0.62, 0.78]);
  // Subtle overhead soft strip
  addCard(7.0, 1.8, [0, 6.2, 0.6], [0, 0, 0], [0.58, 0.56, 0.52]);
  // Warm timber floor bounce
  addCard(9.0, 9.0, [0, -4.5, 0], [0, 0, 0], [0.22, 0.15, 0.09]);

  const rt = pmrem.fromScene(envScene, 0.008);
  pmrem.dispose();
  return rt.texture;
}

function hash2(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, seed) {
  return (
    valueNoise(x, y, seed) * 0.58 +
    valueNoise(x * 2.04, y * 2.04, seed + 13) * 0.28 +
    valueNoise(x * 4.1, y * 4.1, seed + 29) * 0.14
  );
}

function generateWoodTextures(THREE, { pale, dark, seed = 1, ringFreq = 18 }) {
  const size = 512;
  const colCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const colCtx = colCanvas.getContext("2d");
  const roughCtx = roughCanvas.getContext("2d");
  const bumpCtx = bumpCanvas.getContext("2d");

  const colImg = colCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const bumpImg = bumpCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const wobble = (fbm(u * 3.5, v * 1.4, seed) - 0.5) * 1.35;
      // Cathedral ring arc + vertical quarter-sawn variation
      const radial = Math.hypot((u - 0.42) * 1.25, (v - 0.5) * 0.22) * ringFreq + wobble;
      const phase = radial - Math.floor(radial);
      const late = Math.max(0, Math.min(1, (phase - 0.72) / 0.22));
      const pore = valueNoise(u * 96, v * 10, seed + 51) > 0.78 ? 1 : 0;
      const fibre = (valueNoise(u * 180, v * 6, seed + 87) - 0.5) * 0.14;
      const broad = (fbm(u * 2.2, v * 2.2, seed + 101) - 0.5) * 0.18;

      const t = Math.max(0, Math.min(1, 0.12 + late * 0.48 + pore * 0.22 - fibre + broad));
      const r = Math.round(pale[0] + (dark[0] - pale[0]) * t);
      const g = Math.round(pale[1] + (dark[1] - pale[1]) * t);
      const b = Math.round(pale[2] + (dark[2] - pale[2]) * t);

      // Roughness varies strictly with grain (pores & latewood rougher)
      const roughVal = Math.round(Math.max(95, Math.min(238, (0.48 + late * 0.14 + pore * 0.22 + broad * 0.16) * 255)));
      const bumpVal = Math.round(Math.max(0, Math.min(255, (0.5 + late * 0.18 - pore * 0.36 + fibre * 0.5) * 255)));

      const i = (y * size + x) * 4;
      colImg.data[i] = r;
      colImg.data[i + 1] = g;
      colImg.data[i + 2] = b;
      colImg.data[i + 3] = 255;

      roughImg.data[i] = roughImg.data[i + 1] = roughImg.data[i + 2] = roughVal;
      roughImg.data[i + 3] = 255;

      bumpImg.data[i] = bumpImg.data[i + 1] = bumpImg.data[i + 2] = bumpVal;
      bumpImg.data[i + 3] = 255;
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  const makeTex = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: makeTex(colCanvas, true),
    roughnessMap: makeTex(roughCanvas, false),
    bumpMap: makeTex(bumpCanvas, false),
  };
}

export function createWoodMaterial(THREE, envMap, species = "oak", seed = 1) {
  const presets = {
    oak: { pale: [224, 198, 162], dark: [164, 126, 86], ringFreq: 16, clearcoat: 0.14 },
    walnut: { pale: [132, 92, 62], dark: [64, 41, 26], ringFreq: 20, clearcoat: 0.18 },
    graphiteWood: { pale: [64, 67, 72], dark: [40, 42, 46], ringFreq: 14, clearcoat: 0.08 },
  };
  const p = presets[species] || presets.oak;
  const maps = generateWoodTextures(THREE, { ...p, seed });

  const mat = new THREE.MeshPhysicalMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    bumpMap: maps.bumpMap,
    bumpScale: 0.014,
    roughness: 0.82,
    metalness: 0.0,
    ior: 1.43,
    specularIntensity: 0.72,
    clearcoat: p.clearcoat,
    clearcoatRoughness: 0.46,
    envMap,
    envMapIntensity: 0.55,
  });
  return mat;
}

export function createChampagneMetalMaterial(THREE, envMap) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const streak = valueNoise(y * 1.4, 3.1, 19);
    for (let x = 0; x < size; x++) {
      const fine = valueNoise(x * 0.06, y * 1.9, 41);
      const smear = fbm(x * 0.02, y * 0.02, 77);
      const r = Math.round(Math.max(46, Math.min(148, (0.21 + streak * 0.12 + fine * 0.08 + smear * 0.09) * 255)));
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = r;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const roughMap = new THREE.CanvasTexture(canvas);
  roughMap.wrapS = roughMap.wrapT = THREE.RepeatWrapping;
  roughMap.colorSpace = THREE.NoColorSpace;

  const f0 = new THREE.Color().setRGB(0.86, 0.73, 0.46, THREE.LinearSRGBColorSpace);

  return new THREE.MeshPhysicalMaterial({
    color: f0,
    metalness: 1.0,
    roughness: 0.85,
    roughnessMap: roughMap,
    envMap,
    envMapIntensity: 0.92,
  });
}
