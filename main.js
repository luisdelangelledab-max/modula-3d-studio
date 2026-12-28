const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduceMotion) document.documentElement.classList.add("reduce");

const loader = document.getElementById("loader");
const skipLoader = document.getElementById("skip-loader");
const navToggle = document.getElementById("nav-toggle");
const nav = document.getElementById("nav");

function closeLoader() {
  if (!loader || loader.classList.contains("is-done")) return;
  loader.classList.add("is-done");
  window.setTimeout(() => {
    loader.hidden = true;
  }, reduceMotion ? 0 : 480);
}

if (reduceMotion) {
  closeLoader();
} else if (window.gsap) {
  const boards = loader.querySelectorAll(".board");
  const logo = loader.querySelector(".loader-logo");
  gsap.set(boards, { opacity: 0, y: 24 });
  gsap
    .timeline({ onComplete: closeLoader })
    .to(boards, { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: "power2.out" })
    .to(boards, { opacity: 0, duration: 0.25 }, "+=0.12")
    .to(logo, { opacity: 1, duration: 0.35 }, "-=0.1")
    .to({}, { duration: 0.35 });
} else {
  closeLoader();
}

skipLoader?.addEventListener("click", closeLoader);

navToggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-expanded", String(open));
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle?.setAttribute("aria-expanded", "false");
  });
});

function initMotion() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  if (reduceMotion) {
    document.querySelectorAll(".draw-lines rect, .draw-lines line").forEach((el) => {
      el.style.strokeDashoffset = "0";
    });
    document.querySelector(".volume")?.style.setProperty("opacity", "1");
    document.querySelectorAll(".etapas li").forEach((item) => item.classList.add("is-on"));
    return;
  }

  gsap.to(".plane-back", {
    yPercent: 18,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
  gsap.to(".plane-mid", {
    yPercent: -12,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });
  gsap.to(".hero-logo", {
    yPercent: 10,
    rotate: -2,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });

  const manifesto = document.querySelector(".manifesto-line");
  if (manifesto) {
    gsap.from(manifesto, {
      y: 40,
      opacity: 0.15,
      ease: "none",
      scrollTrigger: { trigger: manifesto, start: "top 80%", end: "top 35%", scrub: true },
    });
  }

  const lines = document.querySelectorAll(".draw-lines rect, .draw-lines line");
  const volume = document.querySelector(".volume");
  if (lines.length) {
    const draw = gsap.timeline({
      scrollTrigger: {
        trigger: ".plano",
        start: "top top",
        end: "+=140%",
        pin: ".plano-pin",
        scrub: 0.6,
      },
    });
    draw.to(lines, { strokeDashoffset: 0, stagger: 0.08, ease: "none" });
    if (volume) {
      draw.to(".elevation svg", { opacity: 0.18, duration: 0.4 }, ">-0.1");
      draw.to(volume, { opacity: 1, y: 0, duration: 0.5 }, "<");
    }
  }

  const stages = [...document.querySelectorAll(".etapas li")];
  if (stages.length) {
    ScrollTrigger.create({
      trigger: ".cadena",
      start: "top top",
      end: "+=180%",
      pin: ".cadena-pin",
      scrub: true,
      onUpdate: (self) => {
        const index = Math.min(stages.length - 1, Math.floor(self.progress * stages.length));
        stages.forEach((item, i) => item.classList.toggle("is-on", i <= index));
      },
    });
  }

  const track = document.getElementById("cnc-track");
  if (track && window.innerWidth > 900) {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth + 80);
    if (distance() > 40) {
      gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: ".cnc",
          start: "top top",
          end: () => `+=${distance() + window.innerHeight * 0.4}`,
          pin: ".cnc-pin",
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });
    }
  }
}

async function initHero3D() {
  const canvas = document.getElementById("hero-canvas");
  const poster = document.getElementById("hero-logo");
  if (!canvas || reduceMotion) return;

  let THREE;
  try {
    THREE = await import("./vendor/three.module.js");
  } catch (error) {
    canvas.hidden = true;
    return;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.set(0, 0.2, 6.2);

  const hemi = new THREE.HemisphereLight(0xf4efe8, 0x2b2d30, 1.1);
  const key = new THREE.DirectionalLight(0xe3c9a6, 2.2);
  key.position.set(-3.2, 4.2, 3.4);
  const fill = new THREE.DirectionalLight(0xc8a87c, 0.55);
  fill.position.set(3, 1.2, 2);
  scene.add(hemi, key, fill);

  const wood = new THREE.MeshStandardMaterial({
    color: 0xc8a87c,
    roughness: 0.42,
    metalness: 0.28,
  });
  const walnut = new THREE.MeshStandardMaterial({
    color: 0x6b4a35,
    roughness: 0.62,
    metalness: 0.08,
  });

  const group = new THREE.Group();
  const boards = [
    { w: 1.7, h: 0.18, d: 0.22, x: -0.72, y: 0.92, z: 0.1, r: -0.48, mat: wood },
    { w: 1.7, h: 0.18, d: 0.22, x: 0.72, y: 0.92, z: 0.1, r: 0.48, mat: wood },
    { w: 0.7, h: 0.7, d: 0.18, x: -1.15, y: 0.05, z: 0, r: 0, mat: walnut },
    { w: 0.7, h: 0.7, d: 0.18, x: 1.15, y: 0.05, z: 0, r: 0, mat: walnut },
    { w: 1.9, h: 0.2, d: 0.22, x: 0, y: -0.15, z: 0.16, r: 0, mat: wood },
    { w: 2.2, h: 0.22, d: 0.24, x: 0, y: -0.95, z: 0.08, r: 0, mat: wood },
  ];

  const meshes = boards.map((board) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(board.w, board.h, board.d), board.mat);
    mesh.position.set(board.x, board.y, board.z);
    mesh.rotation.z = board.r;
    mesh.userData.home = { x: board.x, y: board.y, z: board.z, r: board.r };
    group.add(mesh);
    return mesh;
  });
  scene.add(group);

  const pointer = { x: 0, y: 0 };
  window.addEventListener("pointermove", (event) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 0.35;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 0.2;
  });

  function resize() {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  resize();
  window.addEventListener("resize", resize);

  let visible = true;
  const observer = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
  });
  observer.observe(canvas);

  const timer = new THREE.Timer();
  timer.connect(document);

  renderer.setAnimationLoop(() => {
    if (!visible) return;
    timer.update();
    const t = timer.getElapsed();
    group.rotation.y = pointer.x + Math.sin(t * 0.25) * 0.08;
    group.rotation.x = -pointer.y;
    meshes.forEach((mesh, index) => {
      const home = mesh.userData.home;
      const wave = Math.sin(t * 0.7 + index) * 0.03;
      mesh.position.z = home.z + wave;
    });
    renderer.render(scene, camera);
  });

  if (poster) poster.style.opacity = "0.92";
}

initMotion();
initHero3D();
