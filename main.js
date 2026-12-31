import { initPlano3D } from "./js/plano-3d.js";
import { initShavingsSeam, initContourSeam } from "./js/seams.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
if (reduceMotion) document.documentElement.classList.add("reduce");

/* ============================================================
   1. MITRE-JOINT MONOGRAM LOADER
   ============================================================ */
const loader = document.getElementById("loader");
const skipLoader = document.getElementById("skip-loader");

function closeLoader(instant = false) {
  if (!loader || loader.classList.contains("is-done")) return;
  loader.classList.add("is-done");

  if (instant || reduceMotion || !window.gsap) {
    loader.hidden = true;
    loader.style.display = "none";
    return;
  }

  gsap.to(loader, {
    clipPath: "polygon(0 0, 100% 0, 100% 0%, 50% 0%, 0 0%)",
    duration: 0.65,
    ease: "power4.inOut",
    onComplete: () => {
      loader.hidden = true;
      loader.style.display = "none";
    },
  });
}

if (reduceMotion || !window.gsap) {
  closeLoader(true);
} else {
  const boards = loader.querySelectorAll(".board");
  const logo = loader.querySelector(".loader-logo");
  const barFill = document.getElementById("loader-bar-fill");

  gsap.set(boards, { opacity: 0, y: 20, scale: 0.94 });
  gsap
    .timeline({ onComplete: () => closeLoader(false) })
    .to(barFill, { scaleX: 1, duration: 0.95, ease: "power2.inOut" }, 0)
    .to(boards, { opacity: 1, y: 0, scale: 1, duration: 0.32, stagger: 0.06, ease: "power3.out" }, 0.05)
    .to(boards, { opacity: 0, scale: 0.98, duration: 0.22, ease: "power2.in" }, 0.56)
    .to(logo, { opacity: 1, duration: 0.3, ease: "power3.out" }, 0.62)
    .to({}, { duration: 0.18 });
}

skipLoader?.addEventListener("click", () => closeLoader(true));

/* ============================================================
   2. MOBILE NAV DRAWER
   ============================================================ */
const navToggle = document.getElementById("nav-toggle");
const nav = document.getElementById("nav");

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

/* ============================================================
   3. ARCHITECTURAL PRECISION CURSOR & MAGNETIC CTAs
   ============================================================ */
function initCursorAndMagnetic() {
  if (reduceMotion || isCoarsePointer || !window.gsap) return;

  const reticle = document.getElementById("cursor-reticle");
  const tag = document.getElementById("cursor-tag");
  if (reticle && tag) {
    const xTo = gsap.quickTo(reticle, "x", { duration: 0.24, ease: "power3.out" });
    const yTo = gsap.quickTo(reticle, "y", { duration: 0.24, ease: "power3.out" });

    window.addEventListener(
      "pointermove",
      (e) => {
        reticle.classList.add("is-visible");
        xTo(e.clientX);
        yTo(e.clientY);
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", () => {
      reticle.classList.remove("is-visible");
    });

    document.querySelectorAll("[data-cursor]").forEach((el) => {
      el.addEventListener("pointerenter", () => {
        const label = el.dataset.cursor || "";
        tag.textContent = label;
        reticle.classList.toggle("has-label", Boolean(label));
      });
      el.addEventListener("pointerleave", () => {
        tag.textContent = "";
        reticle.classList.remove("has-label");
      });
    });
  }

  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    const strength = Number(el.dataset.magnetic || 0.18);
    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });

    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * strength);
      yTo((e.clientY - r.top - r.height / 2) * strength);
    });
    el.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  });

  // Subtle hero mouse parallax
  document.querySelectorAll("[data-mouse-parallax]").forEach((section) => {
    const layers = [...section.querySelectorAll("[data-mouse-depth]")].map((layer) => ({
      depth: Number(layer.dataset.mouseDepth || 0.02),
      xTo: gsap.quickTo(layer, "x", { duration: 0.9, ease: "power3.out" }),
      yTo: gsap.quickTo(layer, "y", { duration: 0.9, ease: "power3.out" }),
    }));
    section.addEventListener(
      "pointermove",
      (e) => {
        const r = section.getBoundingClientRect();
        const dx = e.clientX - r.left - r.width / 2;
        const dy = e.clientY - r.top - r.height / 2;
        layers.forEach(({ depth, xTo, yTo }) => {
          xTo(dx * depth);
          yTo(dy * depth);
        });
      },
      { passive: true }
    );
    section.addEventListener("pointerleave", () => {
      layers.forEach(({ xTo, yTo }) => {
        xTo(0);
        yTo(0);
      });
    });
  });
}

/* ============================================================
   4. SEMANTIC WORD-SCRUB PREPARATION (scroll-scrubbed-word-reveal)
   ============================================================ */
function prepareWordScrub(container) {
  if (!container || reduceMotion) return [];
  const raw = container.textContent.trim();
  container.setAttribute("aria-label", raw);

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.trim()) textNodes.push(node);
  }

  const words = [];
  textNodes.forEach((tn) => {
    const frag = document.createDocumentFragment();
    tn.nodeValue.split(/(\s+)/).forEach((part) => {
      if (!part.trim()) {
        frag.appendChild(document.createTextNode(part));
        return;
      }
      const span = document.createElement("span");
      span.className = "scrub-word";
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty("--word-progress", "0");
      span.textContent = part;
      frag.appendChild(span);
      words.push(span);
    });
    tn.parentNode.replaceChild(frag, tn);
  });

  return words;
}

/* ============================================================
   5. INTERACTIVE 1:1 CAD <-> RENDER COMPARISON SLIDER
   ============================================================ */
function initCompareSlider() {
  const viewport = document.getElementById("compare-viewport");
  const handle = document.getElementById("compare-handle");
  if (!viewport || !handle) return null;

  let pct = 50;
  let userDragged = false;

  const setSplit = (value) => {
    pct = Math.max(5, Math.min(95, value));
    viewport.style.setProperty("--split", `${pct}%`);
    handle.setAttribute("aria-valuenow", String(Math.round(pct)));
  };
  setSplit(50);

  let dragging = false;
  const updateFromClientX = (clientX) => {
    const rect = viewport.getBoundingClientRect();
    const ratio = ((clientX - rect.left) / rect.width) * 100;
    setSplit(ratio);
  };

  const start = (e) => {
    dragging = true;
    userDragged = true;
    updateFromClientX(e.clientX);
    viewport.setPointerCapture?.(e.pointerId);
  };

  viewport.addEventListener("pointerdown", start);
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
  });

  handle.addEventListener("keydown", (e) => {
    userDragged = true;
    if (e.key === "ArrowLeft") setSplit(pct - 5);
    if (e.key === "ArrowRight") setSplit(pct + 5);
    if (e.key === "Home") setSplit(5);
    if (e.key === "End") setSplit(95);
  });

  return {
    setAutoSplit(v) {
      if (!userDragged) setSplit(v);
    },
  };
}

/* ============================================================
   6. INTERACTIVE WHATSAPP BRIEF COMPOSER
   ============================================================ */
function initBriefComposer() {
  const tipoGroup = document.getElementById("brief-tipo");
  const zonaGroup = document.getElementById("brief-zona");
  const waLink = document.getElementById("brief-wa-link");
  if (!tipoGroup || !zonaGroup || !waLink) return;

  let tipo = "Cocina a medida";
  let zona = "CDMX";

  const updateHref = () => {
    const msg = `Hola Modula 3D Studio, me interesa cotizar: ${tipo} en ${zona}. Les comparto medidas o fotos del espacio.`;
    waLink.href = `https://wa.me/525525081651?text=${encodeURIComponent(msg)}`;
  };

  const bindGroup = (group, setter) => {
    group.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        group.querySelectorAll(".chip").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        setter(btn.dataset.value || btn.textContent.trim());
        updateHref();
      });
    });
  };

  bindGroup(tipoGroup, (v) => (tipo = v));
  bindGroup(zonaGroup, (v) => (zona = v));
  updateHref();
}

/* ============================================================
   7. MASTER GSAP + SCROLLSMOOTHER + 3D + SEAM CHOREOGRAPHY
   ============================================================ */
function initFilm() {
  // Keep secondary hardware-macro clip playing cleanly when scrolled into view
  const video = document.getElementById("film-corredera");
  if (!video) return;
  video.muted = true;
  if (reduceMotion) {
    video.removeAttribute("autoplay");
    video.pause();
    return;
  }
  const play = () => {
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
  };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) play();
          else video.pause();
        });
      },
      { threshold: 0.45 }
    );
    observer.observe(video);
  } else {
    play();
  }
}

async function boot() {
  initCursorAndMagnetic();
  initBriefComposer();
  initFilm();
  const compareApi = initCompareSlider();

  const plano3D = await initPlano3D({
    canvas: document.getElementById("plano-canvas"),
    calloutContainer: document.getElementById("plano-callouts"),
    reduceMotion,
  });

  // Wire interactive phase pills on Del Plano al Mueble (work even in reduced-motion or mobile)
  const phasePills = [...document.querySelectorAll("[data-plano-mode]")];
  const phaseLabel = document.getElementById("plano-phase-label");
  const svgWrap = document.getElementById("elevation-svg-wrap");
  const phaseTexts = [
    "Dibujo de frente, con las medidas del espacio",
    "Piezas en 3D, con grosores, espacios y bisagras",
    "Mueble armado, listo para aprobar y fabricar",
  ];

  const applyPlanoVisualState = (modeIndex) => {
    phasePills.forEach((btn, i) => {
      const active = i === modeIndex;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    if (phaseLabel) phaseLabel.textContent = phaseTexts[modeIndex] || phaseTexts[0];
  };

  let manualPlanoLock = false;
  let lockScrollY = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (manualPlanoLock && Math.abs(window.scrollY - lockScrollY) > 48) {
        manualPlanoLock = false;
      }
    },
    { passive: true }
  );

  phasePills.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = Number(btn.dataset.planoMode || 0);
      manualPlanoLock = true;
      lockScrollY = window.scrollY;
      applyPlanoVisualState(mode);
      if (mode === 0) {
        if (svgWrap) svgWrap.style.opacity = "1";
        plano3D?.setProgress(0.05);
      } else if (mode === 1) {
        if (svgWrap) svgWrap.style.opacity = "0";
        plano3D?.setProgress(0.56);
      } else {
        if (svgWrap) svgWrap.style.opacity = "0";
        plano3D?.setProgress(1.0);
      }
      plano3D?.resetOrbit();
    });
  });

  // Clickable Residencial tabs, arrows & mobile touch swipe (work even in reduced-motion)
  const resSection = document.getElementById("oferta-residencial");
  const resStage = document.getElementById("res-stage");
  const resTabsList = document.getElementById("res-tabs");
  const resSlides = [...document.querySelectorAll("#res-stage .res-slide")];
  const resBtns = [...document.querySelectorAll("#res-tabs .tipo-btn")];
  const resPrev = document.getElementById("res-prev");
  const resNext = document.getElementById("res-next");
  const resCounterNum = document.getElementById("res-counter-num");
  const resCounterFill = document.getElementById("res-counter-fill");
  const resCounterName = document.getElementById("res-counter-name");
  const resCapSeal = document.getElementById("res-cap-seal");
  const resCapText = document.getElementById("res-cap-text");
  const resFurnitureDesc = document.getElementById("res-furniture-desc");
  const resBeam = document.getElementById("res-wipe-beam");
  let resDescTween = null;

  const applyScrubProgress = (words, p) => {
    const count = words.length;
    words.forEach((word, idx) => {
      const start = count <= 1 ? 0 : (idx / (count - 1)) * 0.72;
      const local = Math.max(0, Math.min(1, (p - start) / 0.28));
      word.style.setProperty("--word-progress", local.toFixed(3));
    });
  };

  const revealResFurnitureDesc = (text) => {
    if (!resFurnitureDesc) return;
    resDescTween?.kill();
    resFurnitureDesc.textContent = text;
    if (reduceMotion || !window.gsap) return;
    const words = prepareWordScrub(resFurnitureDesc);
    if (!words.length) return;
    const state = { p: 0 };
    applyScrubProgress(words, 0);
    resDescTween = gsap.to(state, {
      p: 1,
      duration: 1.35,
      ease: "power2.out",
      onUpdate: () => applyScrubProgress(words, state.p),
    });
  };

  const updateResOverlay = (idx, slide) => {
    const first = idx === 0;
    resSection?.classList.toggle("is-first-room", first);
    if (!first) revealResFurnitureDesc(slide.dataset.cap || "");
  };

  let activeRes = 0;
  let resAnim = null;

  const centerActiveTabHorizontally = (btn) => {
    if (!resTabsList || !btn || window.innerWidth > 960) return;
    const targetLeft = btn.offsetLeft - (resTabsList.clientWidth - btn.offsetWidth) / 2;
    resTabsList.scrollTo({ left: Math.max(0, targetLeft), behavior: reduceMotion ? "auto" : "smooth" });
  };

  const showResSlide = (nextIdx, direction = 1, instant = false) => {
    if (!resSlides.length) return;
    const targetIdx = ((nextIdx % resSlides.length) + resSlides.length) % resSlides.length;
    if (targetIdx === activeRes && !instant) return;

    const prevSlide = resSlides[activeRes];
    const nextSlide = resSlides[targetIdx];
    activeRes = targetIdx;

    resBtns.forEach((b, i) => {
      const on = i === targetIdx;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
      if (on) centerActiveTabHorizontally(b);
    });
    if (resCounterNum) resCounterNum.textContent = `${String(targetIdx + 1).padStart(2, "0")} / ${String(resSlides.length).padStart(2, "0")}`;
    if (resCounterFill) resCounterFill.style.transform = `scaleX(${((targetIdx + 1) / resSlides.length).toFixed(3)})`;
    if (resCounterName) resCounterName.textContent = nextSlide.dataset.label || "";
    if (resCapSeal) resCapSeal.textContent = nextSlide.dataset.seal || "IMAGEN";
    if (resCapText) resCapText.textContent = nextSlide.dataset.cap || "";
    updateResOverlay(targetIdx, nextSlide);

    resAnim?.kill();

    if (instant || reduceMotion || !window.gsap) {
      resSlides.forEach((s, i) => {
        s.classList.toggle("is-active", i === targetIdx);
        s.classList.remove("is-leaving");
        if (window.gsap) gsap.set(s, { clearProps: "all" });
      });
      return;
    }

    resSlides.forEach((s) => {
      if (s !== prevSlide && s !== nextSlide) {
        s.classList.remove("is-active", "is-leaving");
        gsap.set(s, { opacity: 0, visibility: "hidden" });
      }
    });

    const fromRight = direction >= 0;
    const startClip = fromRight ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)";
    const prevImg = prevSlide.querySelector("img");
    const nextImg = nextSlide.querySelector("img");

    prevSlide.classList.remove("is-active");
    prevSlide.classList.add("is-leaving");
    nextSlide.classList.add("is-active");

    const tl = gsap.timeline({
      onComplete: () => {
        prevSlide.classList.remove("is-leaving");
        gsap.set(prevSlide, { opacity: 0, visibility: "hidden", clearProps: "filter" });
        if (prevImg) gsap.set(prevImg, { clearProps: "transform,filter" });
        if (resBeam) gsap.set(resBeam, { opacity: 0 });
      },
    });

    tl.set(nextSlide, { opacity: 1, visibility: "visible", clipPath: startClip }, 0);
    if (nextImg) tl.fromTo(nextImg, { scale: 1.08, filter: "none" }, { scale: 1, filter: "none", duration: 0.72, ease: "power3.out" }, 0);

    tl.to(prevSlide, { opacity: 0.22, duration: 0.6, ease: "power2.out" }, 0);
    if (prevImg) tl.to(prevImg, { scale: 1.05, filter: "blur(4px)", duration: 0.6, ease: "power2.out" }, 0);

    tl.to(nextSlide, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.68, ease: "power3.inOut" }, 0);

    if (resBeam) {
      tl.fromTo(
        resBeam,
        { left: fromRight ? "100%" : "0%", opacity: 0.95 },
        { left: fromRight ? "0%" : "100%", opacity: 0, duration: 0.68, ease: "power3.inOut" },
        0
      );
    }

    resAnim = tl;
  };

  let resManualLock = false;
  let resLockY = 0;
  const triggerManualRes = (idx, dir) => {
    resManualLock = true;
    resLockY = window.scrollY;
    showResSlide(idx, dir, false);
  };

  window.addEventListener(
    "scroll",
    () => {
      if (resManualLock && Math.abs(window.scrollY - resLockY) > 72) {
        resManualLock = false;
      }
    },
    { passive: true }
  );

  resBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      triggerManualRes(idx, idx >= activeRes ? 1 : -1);
    });
  });

  resPrev?.addEventListener("click", () => triggerManualRes(activeRes - 1, -1));
  resNext?.addEventListener("click", () => triggerManualRes(activeRes + 1, 1));

  // Touch & pointer horizontal swipe directly on the image frame
  if (resStage) {
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swiping = false;
    resStage.addEventListener(
      "pointerdown",
      (e) => {
        swiping = true;
        swipeStartX = e.clientX;
        swipeStartY = e.clientY;
      },
      { passive: true }
    );
    resStage.addEventListener(
      "pointerup",
      (e) => {
        if (!swiping) return;
        swiping = false;
        const dx = e.clientX - swipeStartX;
        const dy = e.clientY - swipeStartY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) triggerManualRes(activeRes + 1, 1);
          else triggerManualRes(activeRes - 1, -1);
        }
      },
      { passive: true }
    );
    resStage.addEventListener("pointercancel", () => {
      swiping = false;
    });
  }

  const resPin = document.getElementById("res-pin");
  const resZoneActive = () => {
    const zone = resPin || resSection;
    if (!zone) return false;
    const rect = zone.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.42 && rect.bottom > window.innerHeight * 0.58;
  };
  const isEditableTarget = (el) => {
    if (!el || el === document.body) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  };

  let resNavUntil = 0;
  const stepResBy = (dir) => {
    const now = performance.now();
    if (now < resNavUntil) return false;
    resNavUntil = now + (reduceMotion ? 180 : 680);
    triggerManualRes(activeRes + dir, dir);
    return true;
  };

  window.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (isEditableTarget(e.target)) return;
    if (e.target?.closest?.("[role='slider'], #compare-stage")) return;
    if (!resZoneActive()) return;
    e.preventDefault();
    stepResBy(e.key === "ArrowRight" ? 1 : -1);
  });

  let resWheelX = 0;
  let resWheelTimer = 0;
  window.addEventListener(
    "wheel",
    (e) => {
      if (!resZoneActive()) return;
      const dx = e.deltaX;
      const dy = e.deltaY;
      if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      e.preventDefault();
      resWheelX += dx;
      window.clearTimeout(resWheelTimer);
      resWheelTimer = window.setTimeout(() => {
        resWheelX = 0;
      }, 160);
      if (Math.abs(resWheelX) < 36) return;
      const dir = resWheelX > 0 ? 1 : -1;
      resWheelX = 0;
      stepResBy(dir);
    },
    { passive: false }
  );

  // Reduced-motion static state for GPU Hero (shows completed real kitchen plate + full copy immediately)
  const heroGpuStage = document.getElementById("hero-gpu-stage");
  if (reduceMotion && heroGpuStage) {
    const s5 = document.getElementById("hero-s5");
    if (s5) {
      s5.style.opacity = "1";
      s5.style.clipPath = "none";
    }
    const realImg = document.getElementById("hero-img-real");
    if (realImg && window.matchMedia("(max-width: 960px)").matches) {
      realImg.style.transform = "translateX(-54%)";
    }
    const stageTxt = document.getElementById("hero-stage-text");
    const pctTxt = document.getElementById("hero-pct");
    if (stageTxt) stageTxt.textContent = "EN EL ESPACIO";
    if (pctTxt) pctTxt.textContent = "100%";
  }

  // Fallback & reduced-motion completion state
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
    const cinemaFrame = document.getElementById("film-cinema-frame");
    if (cinemaFrame) {
      cinemaFrame.innerHTML = `<video class="film-scrub-video" controls playsinline muted loop preload="metadata" poster="assets/modula-proceso-cocina-poster.jpg" width="1920" height="1080"><source src="assets/modula-proceso-cocina-16x9.mp4" type="video/mp4"></video>`;
    }
    if (svgWrap) svgWrap.style.opacity = "0";
    applyPlanoVisualState(2);
    plano3D?.setProgress(1);
    document.querySelectorAll(".etapas li").forEach((li) => li.classList.add("is-on"));
    return;
  }

  // Register vendored GSAP plugins
  const plugins = [ScrollTrigger];
  if (window.ScrollSmoother) plugins.push(ScrollSmoother);
  if (window.SplitText) plugins.push(SplitText);
  if (window.DrawSVGPlugin) plugins.push(DrawSVGPlugin);
  if (window.ScrollToPlugin) plugins.push(ScrollToPlugin);
  gsap.registerPlugin(...plugins);

  // Smooth scrolling via GSAP ScrollSmoother (desktop >960px + fine pointer only; native scroll on mobile so CSS sticky works at 60fps)
  const isDesktop = window.innerWidth > 960;
  let smoother = null;
  if (window.ScrollSmoother && isDesktop && !isCoarsePointer) {
    smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 1.25,
      effects: false,
      normalizeScroll: false,
    });
  }

  // Smooth anchor scrolling synced with ScrollSmoother
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const cadenaDesktop = id === "#cadena" && window.innerWidth > 960;
      const anchorPos = cadenaDesktop ? "top top" : "top 76px";
      const anchorOffset = cadenaDesktop ? 0 : 76;
      if (smoother) {
        smoother.scrollTo(target, true, anchorPos);
      } else if (window.ScrollToPlugin) {
        gsap.to(window, { scrollTo: { y: target, offsetY: anchorOffset }, duration: 0.9, ease: "power3.out" });
      } else {
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  // Header scroll-progress hairline + active nav link spy
  const ruleFill = document.getElementById("scroll-rule-fill");
  if (ruleFill) {
    gsap.to(ruleFill, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {
        trigger: "#contenido",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
      },
    });
  }

  const navLinks = [...document.querySelectorAll(".nav a[data-nav]")];
  navLinks.forEach((link) => {
    const target = document.getElementById(link.dataset.nav);
    if (!target) return;
    ScrollTrigger.create({
      trigger: target,
      start: "top 45%",
      end: "bottom 45%",
      onToggle: (self) => {
        if (self.isActive) {
          navLinks.forEach((l) => l.classList.toggle("is-active", l === link));
        }
      },
    });
  });

  /* ------------------------------------------------------------
     ACT 1: NATIVE 60-120FPS GPU SCROLL-DRIVEN HERO (DESKTOP 16:9 + MOBILE 9:16)
     - 7 pre-graded Retina WebP plates (308 KB total, 0 runtime CSS filters)
     - Frame-rate-independent inertial smoothing (1 - exp(-lambda * dt))
     - Synchronized 1:1 with 5-step progressive Hero choreography + chapter nav
     ------------------------------------------------------------ */
  const heroSection = document.getElementById("hero");
  const heroStage = document.getElementById("hero-gpu-stage");
  if (heroSection && heroStage) {
    const heroPin = document.getElementById("hero-pin");
    const heroStageText = document.getElementById("hero-stage-text");
    const heroPctEl = document.getElementById("hero-pct");
    const heroScrollCue = document.getElementById("hero-scroll-cue");
    const heroStepBadge = document.getElementById("hero-step-badge");
    const heroScrubFill = document.getElementById("hero-scrub-fill");
    const heroDots = [0, 1, 2, 3].map((i) => document.getElementById(`hero-dot-${i}`));
    const heroChapterBtns = [...document.querySelectorAll("#hero-chapters .hero-chapter-btn")];

    let heroST = null;
    let activeChapter = -1;
    let lastStageLabel = "";
    let lastStepLabel = "";

    const buildHeroMasterTimeline = (isMobileMode) => {
      const tl = gsap.timeline({ paused: true });

      tl.set("#hero-s1", { opacity: 1 }, 0);
      tl.set(["#hero-s2", "#hero-s3", "#hero-s4", "#hero-s5"], { opacity: 0 }, 0);
      tl.set(["#hero-wipe-h", "#hero-wipe-v"], { opacity: 0 }, 0);
      tl.set(
        [
          "#hero-q1-rule-wrap",
          "#hero-sec-0",
          "#hero-sec-1",
          "#hero-sec-2",
          "#hero-sec-3",
          "#hero-mid-wrap",
          "#hero-rotator-block",
          "#hero-dyn-0",
          "#hero-dyn-1",
          "#hero-dyn-2",
          "#hero-dyn-3",
          "#hero-cta-shell",
          "#hero-brand-close",
        ],
        { opacity: 0 },
        0
      );
      tl.set("#hero-q1-rule-fill", { scaleX: 0 }, 0);
      tl.set("#hero-mid-rule", { scaleY: 0 }, 0);
      tl.set(["#hero-prog-0", "#hero-prog-1", "#hero-prog-2", "#hero-prog-3"], { scaleX: 0 }, 0);

      // ---- GPU SCENE 1 (0.00 -> 0.23): CA 1 PLANTA + Laser Scan ----
      tl.fromTo(
        "#hero-img-planta",
        { scale: 1.15, xPercent: 2.2, yPercent: 1.8 },
        { scale: 1.04, xPercent: -1.6, yPercent: -1.6, duration: 0.23, ease: "power1.inOut" },
        0
      );
      tl.fromTo(
        "#hero-laser-s1",
        { y: () => (heroPin ? heroPin.clientHeight * 0.06 : 50), opacity: 0.92 },
        { y: () => (heroPin ? heroPin.clientHeight * 0.94 : 760), opacity: 0.14, duration: 0.19, ease: "power2.inOut" },
        0.015
      );

      // ---- GPU SCENE 2 (0.18 -> 0.40): ELEVACIONES CA 7 + CA 3 ----
      tl.fromTo(
        "#hero-s2",
        { opacity: 1, clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.065, ease: "power3.inOut" },
        0.18
      );
      if (isMobileMode) {
        tl.fromTo("#hero-img-torre", { scale: 1.16, xPercent: -2.2 }, { scale: 1.07, xPercent: 2.0, duration: 0.22, ease: "none" }, 0.18);
        tl.fromTo("#hero-img-isla", { scale: 1.22, xPercent: 2.2, yPercent: -5.0 }, { scale: 1.13, xPercent: -2.0, yPercent: -3.2, duration: 0.22, ease: "none" }, 0.18);
      } else {
        tl.fromTo("#hero-img-torre", { scale: 1.13, yPercent: -2.2 }, { scale: 1.04, yPercent: 1.8, duration: 0.22, ease: "none" }, 0.18);
        tl.fromTo("#hero-img-isla", { scale: 1.13, yPercent: 2.2 }, { scale: 1.04, yPercent: -1.8, duration: 0.22, ease: "none" }, 0.18);
      }

      // ---- GPU SCENE 3 (0.35 -> 0.59): ISOMÉTRICO 1:1 X-RAY -> SÓLIDO ----
      tl.fromTo("#hero-s3", { opacity: 0 }, { opacity: 1, duration: 0.045, ease: "power2.out" }, 0.35);
      tl.fromTo("#hero-img-iso-wire, #hero-img-iso-solid", { scale: 1.02 }, { scale: 1.1, duration: 0.24, ease: "none" }, 0.35);
      if (isMobileMode) {
        tl.fromTo(
          "#hero-iso-solid-wrap",
          { clipPath: "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.105, ease: "power3.inOut" },
          0.42
        );
        tl.fromTo(
          "#hero-wipe-h",
          { y: 0, opacity: 0.95 },
          { y: () => (heroPin ? heroPin.clientHeight : 844), opacity: 0, duration: 0.105, ease: "power3.inOut" },
          0.42
        );
      } else {
        tl.fromTo(
          "#hero-iso-solid-wrap",
          { clipPath: "inset(0% 100% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.105, ease: "power3.inOut" },
          0.42
        );
        tl.fromTo(
          "#hero-wipe-v",
          { x: 0, opacity: 0.95 },
          { x: () => (heroPin ? heroPin.clientWidth : 1280), opacity: 0, duration: 0.105, ease: "power3.inOut" },
          0.42
        );
      }

      // ---- GPU SCENE 4 (0.54 -> 0.78): RENDER APROBADO ----
      tl.set("#hero-s4", { opacity: 1 }, 0.54);
      tl.fromTo(
        "#hero-s4",
        { clipPath: isMobileMode ? "inset(12% 14% 12% 14%)" : "inset(12% 10% 12% 10%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.075, ease: "power4.inOut" },
        0.54
      );
      if (isMobileMode) {
        tl.fromTo("#hero-img-render", { scale: 1.07, xPercent: -44 }, { scale: 1.01, xPercent: -56, duration: 0.24, ease: "power2.out" }, 0.54);
      } else {
        tl.fromTo("#hero-img-render", { scale: 1.09, xPercent: 0 }, { scale: 1.01, xPercent: 0, duration: 0.24, ease: "power2.out" }, 0.54);
      }

      // ---- GPU SCENE 5 (0.72 -> 1.00): FOTO REAL EN VIDA DIARIA ----
      tl.set("#hero-s5", { opacity: 1 }, 0.72);
      tl.fromTo(
        "#hero-s5",
        { clipPath: "inset(0% 0% 0% 100%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.09, ease: "power3.inOut" },
        0.72
      );
      tl.fromTo(
        "#hero-wipe-v",
        { x: () => (heroPin ? heroPin.clientWidth : 1280), opacity: 1 },
        { x: 0, opacity: 0, duration: 0.09, ease: "power3.inOut" },
        0.72
      );
      if (isMobileMode) {
        tl.fromTo("#hero-img-real", { scale: 1.07, xPercent: -61 }, { scale: 1.0, xPercent: -54, duration: 0.28, ease: "power2.out" }, 0.72);
      } else {
        tl.fromTo("#hero-img-real", { scale: 1.08, xPercent: 0 }, { scale: 1.0, xPercent: 0, duration: 0.28, ease: "power2.out" }, 0.72);
      }

      // ---- 5-STEP PROGRESSIVE INTERACTIVE HERO CHOREOGRAPHY (slower, deliberate title cadence) ----
      tl.fromTo("#hero-w1", { opacity: 1, y: 0 }, { opacity: 1, y: 0, duration: 0.05, ease: "none" }, 0);
      tl.fromTo("#hero-w2", { opacity: 0.85, y: 0 }, { opacity: 1, y: 0, duration: 0.09, ease: "power2.out" }, 0.0);
      tl.fromTo("#hero-w3", { opacity: 0.78, scale: 0.96, transformOrigin: "left center" }, { opacity: 1, scale: 1, duration: 0.13, ease: "power3.out" }, 0.03);
      tl.to("#hero-q1-rule-wrap", { opacity: 1, duration: 0.03 }, 0.055);
      tl.to("#hero-q1-rule-fill", { scaleX: 1, duration: 0.14, ease: "power2.inOut" }, 0.06);

      tl.fromTo("#hero-sec-0", { opacity: 0, y: 18, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.06, ease: "back.out(1.3)" }, 0.18);
      tl.fromTo("#hero-sec-1", { opacity: 0, y: 18, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.06, ease: "back.out(1.3)" }, 0.22);
      tl.fromTo("#hero-sec-2", { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.04, ease: "power2.out" }, 0.26);
      tl.fromTo("#hero-sec-3", { opacity: 0, y: 18, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.065, ease: "back.out(1.3)" }, 0.285);

      tl.fromTo("#hero-mid-wrap", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.08, ease: "power3.out" }, 0.345);
      tl.to("#hero-mid-rule", { scaleY: 1, duration: 0.07, ease: "power3.out" }, 0.36);

      tl.fromTo("#hero-rotator-block", { opacity: 0, y: 18, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.065, ease: "power3.out" }, 0.405);

      tl.fromTo("#hero-dyn-0", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.045, ease: "power3.out" }, 0.425);
      tl.to("#hero-prog-0", { scaleX: 1, duration: 0.10, ease: "none" }, 0.43);
      tl.to("#hero-dyn-0", { opacity: 0, y: -20, duration: 0.032, ease: "power2.in" }, 0.52);

      tl.fromTo("#hero-rotator-edge", { opacity: 0.4 }, { opacity: 1, duration: 0.025, ease: "power2.out" }, 0.54);
      tl.fromTo("#hero-dyn-1", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.045, ease: "power3.out" }, 0.54);
      tl.to("#hero-prog-1", { scaleX: 1, duration: 0.10, ease: "none" }, 0.545);
      tl.to("#hero-dyn-1", { opacity: 0, y: -20, duration: 0.032, ease: "power2.in" }, 0.635);

      tl.fromTo("#hero-rotator-edge", { opacity: 0.4 }, { opacity: 1, duration: 0.025, ease: "power2.out" }, 0.655);
      tl.fromTo("#hero-dyn-2", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.045, ease: "power3.out" }, 0.655);
      tl.to("#hero-prog-2", { scaleX: 1, duration: 0.10, ease: "none" }, 0.66);
      tl.to("#hero-dyn-2", { opacity: 0, y: -20, duration: 0.032, ease: "power2.in" }, 0.75);

      tl.fromTo("#hero-rotator-edge", { opacity: 0.4 }, { opacity: 1, duration: 0.025, ease: "power2.out" }, 0.77);
      tl.fromTo("#hero-dyn-3", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.045, ease: "power3.out" }, 0.77);
      tl.to("#hero-prog-3", { scaleX: 1, duration: 0.085, ease: "none" }, 0.775);

      tl.fromTo("#hero-cta-shell", { opacity: 0, y: 20, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.07, ease: "back.out(1.4)" }, 0.825);
      tl.fromTo("#hero-wa-ring", { scale: 1, opacity: 0.95 }, { scale: 2.6, opacity: 0, duration: 0.08, ease: "power2.out" }, 0.875);
      tl.fromTo("#hero-cta-sheen", { left: "-38%" }, { left: "135%", duration: 0.08, ease: "power2.inOut" }, 0.89);
      tl.fromTo("#hero-brand-close", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.06, ease: "power2.out" }, 0.865);
      tl.to({}, { duration: 0.05 }, 0.95);

      tl.time(0, false);
      return tl;
    };

    const mountHeroMode = (isMobileMode) => {
      const heroFilmTl = buildHeroMasterTimeline(isMobileMode);
      const lambda = isMobileMode ? 9.5 : 7.5;
      let targetP = 0;
      let smoothP = 0;
      let rafId = 0;
      let lastTs = 0;

      const applyHeroState = (progress) => {
        const clamped = Math.max(0, Math.min(1, progress));
        heroFilmTl.time(clamped, false);
        heroStage.dataset.progress = clamped.toFixed(3);

        if (heroScrubFill) heroScrubFill.style.transform = `scaleX(${clamped.toFixed(4)})`;
        if (heroPctEl) heroPctEl.textContent = `${String(Math.round(clamped * 100)).padStart(2, "0")}%`;
        if (heroScrollCue) heroScrollCue.classList.toggle("is-hidden", clamped > 0.035);

        const activeDot = clamped < 0.4 ? -1 : clamped < 0.52 ? 0 : clamped < 0.64 ? 1 : clamped < 0.76 ? 2 : 3;
        heroDots.forEach((dot, i) => dot?.classList.toggle("is-on", i === activeDot));
        if (heroStepBadge) {
          const nextStep = `PASO 0${Math.max(1, activeDot + 1)} / 04`;
          if (nextStep !== lastStepLabel) {
            lastStepLabel = nextStep;
            heroStepBadge.textContent = nextStep;
          }
        }

        let chapIdx = 4;
        let label = "EN EL ESPACIO";
        if (clamped < 0.18) {
          chapIdx = 0;
          label = "DIBUJO DEL ESPACIO";
        } else if (clamped < 0.35) {
          chapIdx = 1;
          label = "DIBUJOS DE FRENTE";
        } else if (clamped < 0.53) {
          chapIdx = 2;
          label = "MODELO 3D";
        } else if (clamped < 0.72) {
          chapIdx = 3;
          label = "IMAGEN APROBADA";
        }

        if (heroStageText && label !== lastStageLabel) {
          lastStageLabel = label;
          heroStageText.textContent = label;
        }
        if (chapIdx !== activeChapter) {
          activeChapter = chapIdx;
          const chapBar = document.getElementById("hero-chapters");
          heroChapterBtns.forEach((btn, i) => {
            const on = i === chapIdx;
            btn.classList.toggle("is-active", on);
            btn.setAttribute("aria-current", on ? "true" : "false");
            if (on && chapBar && window.innerWidth <= 960) {
              const left = btn.offsetLeft - (chapBar.clientWidth - btn.offsetWidth) / 2;
              chapBar.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
            }
          });
        }
      };

      const tickHero = (now) => {
        const dt = lastTs ? Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)) : 1 / 60;
        lastTs = now;
        const diff = targetP - smoothP;
        if (Math.abs(diff) < 0.0002) {
          smoothP = targetP;
          applyHeroState(smoothP);
          rafId = 0;
          lastTs = 0;
          return;
        }
        const alpha = 1 - Math.exp(-lambda * dt);
        smoothP += diff * alpha;
        applyHeroState(smoothP);
        rafId = window.requestAnimationFrame(tickHero);
      };

      const scheduleHero = (progress) => {
        targetP = Math.max(0, Math.min(1, progress));
        if (!rafId) {
          lastTs = 0;
          rafId = window.requestAnimationFrame(tickHero);
        }
      };

      applyHeroState(0);

      heroST = ScrollTrigger.create(
        isMobileMode
          ? {
              trigger: heroSection,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => scheduleHero(self.progress),
            }
          : {
              trigger: heroSection,
              start: "top top",
              end: "+=440%",
              pin: "#hero-pin",
              anticipatePin: 1,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => scheduleHero(self.progress),
            }
      );

      return () => {
        heroST?.kill();
        heroST = null;
        heroFilmTl.kill();
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    };

    const heroMm = gsap.matchMedia();
    heroMm.add("(min-width: 961px)", () => mountHeroMode(false));
    heroMm.add("(max-width: 960px)", () => mountHeroMode(true));

    heroChapterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!heroST) return;
        const p = Math.max(0, Math.min(1, Number(btn.dataset.heroProgress || 0)));
        const targetY = heroST.start + (heroST.end - heroST.start) * p;
        if (smoother) {
          smoother.scrollTo(targetY, true);
        } else if (window.ScrollToPlugin) {
          gsap.to(window, { scrollTo: { y: targetY }, duration: 0.9, ease: "power3.out" });
        } else {
          window.scrollTo({ top: targetY, behavior: "smooth" });
        }
      });
    });
  }

  /* ------------------------------------------------------------
     SEAM 1: WOOD SHAVINGS CANVAS TRANSITION (Hero -> Manifiesto)
     ------------------------------------------------------------ */
  const shavingsSeam = initShavingsSeam(document.getElementById("seam-shavings-canvas"), { reduceMotion });
  if (shavingsSeam) {
    ScrollTrigger.create({
      trigger: "#seam-shavings",
      start: "top 95%",
      end: "bottom 15%",
      scrub: true,
      onUpdate: (self) => shavingsSeam.update(self.progress),
    });
  }

  /* ------------------------------------------------------------
     ACT 2: MANIFIESTO — HANDLED BY UNIFIED WORD-SCRUB TITLE ENGINE BELOW
     ------------------------------------------------------------ */

  /* ------------------------------------------------------------
     SEAM 2: ARCHITECTURAL RULER LASER SWEEP (Manifiesto -> Plano)
     ------------------------------------------------------------ */
  const rulerSeam = document.getElementById("seam-ruler");
  if (rulerSeam) {
    ScrollTrigger.create({
      trigger: rulerSeam,
      start: "top 90%",
      end: "bottom 25%",
      scrub: true,
      onUpdate: (self) => rulerSeam.style.setProperty("--seam-p", self.progress.toFixed(3)),
    });
  }

  /* ------------------------------------------------------------
     ACT 3: DEL PLANO AL MUEBLE — EMOTIONAL PEAK (SVG + 3D PBR)
     ------------------------------------------------------------ */
  const drawLines = document.querySelectorAll(".draw-lines rect, .draw-lines line");
  const drawDims = document.querySelector(".draw-dims");

  if (drawLines.length) {
    if (window.DrawSVGPlugin) {
      gsap.set(drawLines, { drawSVG: "0%" });
    }
    if (drawDims) gsap.set(drawDims, { opacity: 0 });

    if (isDesktop) {
      const planoTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".plano",
          start: "top top",
          end: "+=210%",
          pin: ".plano-pin",
          anticipatePin: 1,
          scrub: 0.65,
          onUpdate: (self) => {
            if (manualPlanoLock) return;
            const p = self.progress;
            // Phase 0..0.34 = SVG elevation draws; Phase 0.34..1.0 = 3D PBR construction sequence
            const p3d = Math.max(0, Math.min(1, (p - 0.3) / 0.68));
            plano3D?.setProgress(p3d);

            if (p < 0.34) applyPlanoVisualState(0);
            else if (p < 0.78) applyPlanoVisualState(1);
            else applyPlanoVisualState(2);
          },
        },
      });

      if (window.DrawSVGPlugin) {
        planoTl.to(drawLines, { drawSVG: "100%", stagger: 0.03, duration: 0.32, ease: "none" }, 0);
      }
      if (drawDims) {
        planoTl.to(drawDims, { opacity: 1, duration: 0.12, ease: "none" }, 0.16);
      }
      if (svgWrap) {
        planoTl.to(svgWrap, { opacity: 0, duration: 0.16, ease: "power2.inOut" }, 0.3);
      }
      planoTl.to({}, { duration: 0.54 });
    } else {
      // Mobile: no heavy scroll pin; reveal blueprint cleanly & show 3D assembled on scroll
      ScrollTrigger.create({
        trigger: ".plano",
        start: "top 70%",
        once: true,
        onEnter: () => {
          if (window.DrawSVGPlugin) {
            gsap.to(drawLines, { drawSVG: "100%", stagger: 0.025, duration: 0.7, ease: "power2.out" });
          }
          if (drawDims) gsap.to(drawDims, { opacity: 1, duration: 0.4, delay: 0.35 });
          window.setTimeout(() => {
            if (!manualPlanoLock && svgWrap) {
              gsap.to(svgWrap, { opacity: 0, duration: 0.5 });
              plano3D?.setProgress(1);
              applyPlanoVisualState(2);
            }
          }, 1100);
        },
      });
    }
  }

  /* ------------------------------------------------------------
     SEAM 3: DEPTH CURTAIN BAR (Del Plano -> Oferta)
     ------------------------------------------------------------ */
  const curtainBar = document.querySelector(".seam-curtain-bar");
  if (curtainBar) {
    gsap.fromTo(
      curtainBar,
      { scaleX: 0.15 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: "#seam-curtain", start: "top 92%", end: "bottom 35%", scrub: true },
      }
    );
  }

  /* ------------------------------------------------------------
     ACT 4A: RESIDENCIAL — 8-ENVIRONMENT SCROLL DISSOLVE & WIPE
     - Desktop: GSAP pin with scrubbed 8-room sequence
     - Mobile: native CSS position: sticky runway driven by ScrollTrigger
     ------------------------------------------------------------ */
  if (resSection && resSlides.length && !reduceMotion) {
    if (isDesktop) {
      ScrollTrigger.create({
        trigger: resSection,
        start: "top top",
        end: () => `+=${resSlides.length * 46}%`,
        pin: "#res-pin",
        anticipatePin: 1,
        scrub: true,
        onUpdate: (self) => {
          if (resManualLock) return;
          const idx = Math.min(resSlides.length - 1, Math.floor(self.progress * resSlides.length));
          if (idx !== activeRes) {
            showResSlide(idx, idx > activeRes ? 1 : -1, false);
          }
        },
      });
    } else {
      // Mobile: zero JS pin transform (native CSS sticky) + smooth scroll progression
      ScrollTrigger.create({
        trigger: resSection,
        start: "top top+=76",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          if (resManualLock) return;
          const idx = Math.min(resSlides.length - 1, Math.floor(self.progress * resSlides.length));
          if (idx !== activeRes) {
            showResSlide(idx, idx > activeRes ? 1 : -1, false);
          }
        },
      });
    }
  }

  /* ------------------------------------------------------------
     UNIFIED WORD-SCRUB BLUR-TO-FOCUS TITLE REVEALS & IMAGE CLIP REVEALS
     ------------------------------------------------------------ */
  function whenLoaderGone(cb) {
    if (!loader || loader.hidden || loader.style.display === "none") {
      cb();
      return;
    }
    const obs = new MutationObserver(() => {
      if (loader.hidden || loader.style.display === "none") {
        obs.disconnect();
        cb();
      }
    });
    obs.observe(loader, { attributes: true, attributeFilter: ["hidden", "style", "class"] });
  }

  function titleFollowers(heading) {
    const block =
      heading.closest(".hero-copy") ||
      heading.closest(".manifesto-inner") ||
      heading.closest(".plano-copy") ||
      heading.closest(".acto-res-copy") ||
      heading.closest(".acto-retail-copy") ||
      heading.closest(".aliados-copy") ||
      heading.closest(".cadena-sidebar") ||
      heading.closest(".realidad-head") ||
      heading.closest(".material-head") ||
      heading.closest(".film-head") ||
      heading.closest(".cnc-top") ||
      heading.closest(".cotizar-grid") ||
      heading.closest(".cierre-monumental-inner");
    if (!block) return [];
    const raw = [
      ...block.querySelectorAll(
        ".hero-signature, .section-mark, .manifesto-foot, p, .hero-actions, .zone, .plano-specs, .plano-badges, .retail-bars, .aliados-deliverables, .cadena-hud, .realidad-lede, .material-text, .cnc-progress-wrap, .cotizar-right, .cierre-monogram-block, .cierre-monumental-copy, .cierre-monumental-actions, .cierre-meta"
      ),
    ].filter((el) => el !== heading && !heading.contains(el));
    if (heading.closest("#plano")) {
      const planoHeadEls = document.querySelectorAll("#plano .plano-head .section-mark, #plano .plano-phase-pills");
      planoHeadEls.forEach((el) => raw.unshift(el));
    }
    if (heading.closest("#cadena")) {
      const etapas = document.getElementById("etapas");
      if (etapas) raw.push(etapas);
    }
    if (heading.closest("#cnc")) {
      const track = document.getElementById("cnc-track");
      if (track) raw.push(track);
    }
    return raw.filter((el, idx, arr) => arr.indexOf(el) === idx && !arr.some((other) => other !== el && other.contains(el)) && !el.classList.contains("res-lead") && !el.classList.contains("res-furniture-desc") && !(el.classList.contains("section-mark") && el.closest("#oferta-residencial")));
  }

  function initScrollWordTitle(heading) {
    const words = prepareWordScrub(heading);
    if (!words.length) return;
    const followers = titleFollowers(heading);

    const applyWords = (p) => {
      const count = words.length;
      words.forEach((word, idx) => {
        const local = Math.max(0, Math.min(1, p * (count + 2.4) - idx * 1.15));
        word.style.setProperty("--word-progress", local.toFixed(3));
      });
    };

    const setFollowersAlpha = (alpha) => {
      const op = alpha.toFixed(3);
      const vis = alpha > 0.01 ? "visible" : "hidden";
      followers.forEach((el) => {
        el.style.opacity = op;
        el.style.visibility = vis;
      });
    };

    if (heading.closest("#oferta-residencial")) {
      applyWords(0);
      const state = { p: 0, played: false };
      const playTitle = () => {
        if (state.played) return;
        state.played = true;
        gsap.to(state, {
          p: 1,
          duration: 2.05,
          ease: "power2.out",
          onUpdate: () => applyWords(state.p),
        });
      };
      ScrollTrigger.create({
        trigger: heading.closest("#oferta-residencial"),
        start: "top 82%",
        once: true,
        onEnter: playTitle,
      });
      if (heading.getBoundingClientRect().top < window.innerHeight * 0.92) playTitle();
      return;
    }

    if (heading.closest("#plano") || heading.closest("#cadena")) {
      const section = heading.closest("#plano") || heading.closest("#cadena");
      applyWords(0);
      if (followers.length) setFollowersAlpha(0);
      const state = { p: 0, played: false };
      const playTitle = () => {
        if (state.played) return;
        state.played = true;
        gsap.to(state, {
          p: 1,
          duration: 2.05,
          ease: "power2.out",
          onUpdate: () => applyWords(state.p),
        });
        if (followers.length) {
          gsap.to(followers, {
            autoAlpha: 1,
            duration: 0.7,
            delay: 0.42,
            ease: "power2.out",
            onComplete: () => setFollowersAlpha(1),
          });
        }
      };
      ScrollTrigger.create({
        trigger: section,
        start: "top 78%",
        once: true,
        onEnter: playTitle,
      });
      if (section.getBoundingClientRect().top < window.innerHeight * 0.86) playTitle();
      return;
    }

    if (heading.id === "hero-title") {
      applyWords(0);
      if (followers.length) setFollowersAlpha(0);
      const state = { p: 0 };
      whenLoaderGone(() => {
        gsap.to(state, {
          p: 1,
          duration: 2.4,
          ease: "power2.out",
          onUpdate: () => applyWords(state.p),
        });
        if (followers.length) {
          gsap.to(followers, {
            autoAlpha: 1,
            duration: 0.55,
            stagger: 0.08,
            ease: "power2.out",
            delay: 0.72,
          });
        }
      });
      return;
    }

    applyWords(0);
    if (followers.length) setFollowersAlpha(0);

    const isCierreHeading = Boolean(heading.closest("#cierre"));
    const triggerEl = heading.id === "manifesto-line" ? heading.closest(".manifesto") || heading : heading;
    ScrollTrigger.create({
      trigger: isCierreHeading ? heading.closest("#cierre") || heading : triggerEl,
      start: isCierreHeading ? "top 96%" : "top 94%",
      end: isCierreHeading ? "bottom bottom" : "top 22%",
      scrub: isDesktop ? 1.45 : 1.2,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        // Slower, unhurried word-by-word reveal across 0..0.95 of the extended 72vh scroll span
        applyWords(Math.min(1, p / 0.95));
        // Kicker, body, chips and CTA follow cleanly after title leads (0.65..1.0)
        if (followers.length) {
          setFollowersAlpha(Math.max(0, Math.min(1, (p - 0.65) / 0.35)));
        }
      },
    });
  }

  document.fonts.ready.then(() => {
    document.querySelectorAll("[data-split-lines], [data-word-scrub]").forEach((heading) => {
      initScrollWordTitle(heading);
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });

  // Chamfered architectural image clip-path reveal + inner image parallax
  document.querySelectorAll("[data-image-reveal]").forEach((figure) => {
    const frame = figure.querySelector(".media-frame, .macro-frame");
    const img = figure.querySelector("img");
    if (!frame || !img) return;

    gsap.fromTo(
      frame,
      { clipPath: "inset(8% 0% 0% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.9,
        ease: "power4.out",
        scrollTrigger: { trigger: figure, start: "top 92%", once: true },
      }
    );

    if (isDesktop) {
      gsap.to(img, {
        yPercent: 8,
        ease: "none",
        scrollTrigger: { trigger: figure, start: "top bottom", end: "bottom top", scrub: 1 },
      });
    }
  });

  /* ------------------------------------------------------------
     SEAM 4: CONTOUR / SAW-KERF SEAM CANVAS (Oferta -> Cadena)
     ------------------------------------------------------------ */
  const contourSeam = initContourSeam(document.getElementById("seam-contour-canvas"), { reduceMotion });
  if (contourSeam) {
    ScrollTrigger.create({
      trigger: "#seam-contour",
      start: "top 95%",
      end: "bottom 15%",
      scrub: true,
      onUpdate: (self) => contourSeam.update(self.progress),
    });
  }

  /* ------------------------------------------------------------
     ACT 5: CADENA DIGITAL — 7 STAGES PINNED TIMELINE + LIVE HUD
     ------------------------------------------------------------ */
  const stages = [...document.querySelectorAll("#etapas li")];
  const stepNum = document.getElementById("cadena-step-num");
  const stepTag = document.getElementById("cadena-step-tag");
  const progressFill = document.getElementById("cadena-progress-fill");
  const diagramHighlight = document.getElementById("diagram-highlight");
  const diagramScan = document.getElementById("diagram-scan");

  const diagramRects = [
    { x: 18, y: 22, w: 86, h: 96, scan: 36 },
    { x: 116, y: 22, w: 88, h: 96, scan: 112 },
    { x: 216, y: 22, w: 86, h: 96, scan: 164 },
    { x: 18, y: 22, w: 186, h: 52, scan: 204 },
    { x: 18, y: 58, w: 284, h: 60, scan: 244 },
    { x: 116, y: 22, w: 186, h: 96, scan: 278 },
    { x: 18, y: 22, w: 284, h: 96, scan: 304 },
  ];

  const setActiveStage = (idx) => {
    stages.forEach((li, i) => {
      li.classList.toggle("is-on", i <= idx);
      li.classList.toggle("is-current", i === idx);
    });
    const current = stages[idx];
    if (stepNum) stepNum.textContent = `${String(idx + 1).padStart(2, "0")} / 07`;
    if (stepTag && current) stepTag.textContent = current.dataset.tag || "";
    if (progressFill) progressFill.style.transform = `scaleX(${((idx + 1) / stages.length).toFixed(3)})`;

    const r = diagramRects[idx] || diagramRects[0];
    if (diagramHighlight) {
      gsap.to(diagramHighlight, {
        attr: { x: r.x, y: r.y, width: r.w, height: r.h },
        duration: 0.4,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
    if (diagramScan) {
      gsap.to(diagramScan, {
        attr: { x1: r.scan, x2: r.scan },
        duration: 0.4,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  };

  stages.forEach((li, idx) => {
    li.addEventListener("click", () => setActiveStage(idx));
  });

  if (stages.length && isDesktop) {
    ScrollTrigger.create({
      trigger: ".cadena",
      start: "top top",
      end: "+=190%",
      pin: ".cadena-pin",
      anticipatePin: 1,
      scrub: true,
      onUpdate: (self) => {
        const idx = Math.min(stages.length - 1, Math.floor(self.progress * stages.length));
        setActiveStage(idx);
      },
    });
  } else {
    stages.forEach((li) => li.classList.add("is-on"));
  }

  /* ------------------------------------------------------------
     SEAM 5: DUAL-SHUTTER SPLIT APERTURE (Cadena -> Realidad)
     ------------------------------------------------------------ */
  const splitSeam = document.getElementById("seam-split");
  if (splitSeam) {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: splitSeam, start: "top 88%", end: "bottom 25%", scrub: 0.5 },
    });
    tl.to(".seam-shutter-l", { xPercent: -100, ease: "none" }, 0)
      .to(".seam-shutter-r", { xPercent: 100, ease: "none" }, 0);
  }

  /* ------------------------------------------------------------
     ACT 6: SUBTLE SCROLL SWEEP ON CAD <-> RENDER SLIDER
     ------------------------------------------------------------ */
  if (compareApi) {
    ScrollTrigger.create({
      trigger: "#compare-stage",
      start: "top 80%",
      end: "bottom 35%",
      scrub: 0.6,
      onUpdate: (self) => {
        // Gentle architectural X-ray sweep from 66% -> 34% -> 50% unless user drags manually
        const p = self.progress;
        const val = 50 + Math.sin(p * Math.PI * 2) * 18;
        compareApi.setAutoSplit(val);
      },
    });
  }

  /* ------------------------------------------------------------
     ACT 7B: SCROLL-SCRUBBED IMMERSIVE CINEMA (WEBP CANVAS SEQUENCE)
     - 223 crisp WebP frames (12fps @ 1280x720) rendered to <canvas>
     - Progressive keyframe-first preload + damped 60fps rAF lerp
     - Desktop: GSAP pinned full-viewport runway (+=340%)
     - Mobile: native CSS sticky runway driven by ScrollTrigger
     ------------------------------------------------------------ */
  const scrubRunway = document.getElementById("film-scroll-runway");
  const scrubCanvas = document.getElementById("film-proceso-canvas");
  if (scrubRunway && scrubCanvas) {
    const ctx = scrubCanvas.getContext("2d", { alpha: false });
    const scrubFill = document.getElementById("film-scrub-fill");
    const chapterIdxEl = document.getElementById("film-chapter-idx");
    const chapterNameEl = document.getElementById("film-chapter-name");
    const chapterPctEl = document.getElementById("film-chapter-pct");
    const scrollCueEl = document.getElementById("film-scroll-cue");
    const chapterBtns = [...document.querySelectorAll("#film-chapters .film-chapter-btn")];

    const TOTAL_FRAMES = 223;
    const DURATION_SEC = 18.6;
    const frameSrc = (i) => `assets/proceso-frames/f-${String(i + 1).padStart(3, "0")}.webp`;

    const chapters = [
      { start: 0, end: 3.0, name: "Dibujo de frente" },
      { start: 3.0, end: 6.2, name: "Piezas en 3D" },
      { start: 6.2, end: 9.0, name: "Corte en máquina" },
      { start: 9.0, end: 12.2, name: "Bisagras" },
      { start: 12.2, end: 15.6, name: "Cocina terminada" },
      { start: 15.6, end: 18.6, name: "Modula 3D" },
    ];

    // Off-main-thread ImageBitmap Ring Buffer + Sub-frame Crossfade + dt-normalized Inertial Smoothing
    const supportsBitmap = typeof window.createImageBitmap === "function" && typeof window.fetch === "function";
    const RING_RADIUS = isDesktop ? 22 : 12; // Keeps GPU VRAM bounded (<40MB on mobile Safari)
    const ANCHOR_STEP = 18;
    const anchorSet = new Set([0, TOTAL_FRAMES - 1]);
    for (let i = ANCHOR_STEP; i < TOTAL_FRAMES; i += ANCHOR_STEP) anchorSet.add(i);

    const bitmaps = new Map();
    const pendingLoads = new Set();
    const loadQueue = [];
    let inFlight = 0;
    const MAX_CONCURRENT = isDesktop ? 8 : 6;

    let targetFrame = 0;
    let currentFrame = 0;
    let lastDrawnFloat = -1;
    let rafId = 0;
    let lastRafTs = 0;
    let activeChapter = -1;

    const findNearestLoaded = (idx) => {
      if (bitmaps.has(idx)) return idx;
      for (let d = 1; d < TOTAL_FRAMES; d += 1) {
        if (idx - d >= 0 && bitmaps.has(idx - d)) return idx - d;
        if (idx + d < TOTAL_FRAMES && bitmaps.has(idx + d)) return idx + d;
      }
      return -1;
    };

    const retainRingWindow = (center) => {
      const min = Math.max(0, center - RING_RADIUS);
      const max = Math.min(TOTAL_FRAMES - 1, center + RING_RADIUS);

      for (const [idx, bmp] of bitmaps) {
        if ((idx < min || idx > max) && !anchorSet.has(idx)) {
          if (typeof bmp.close === "function") bmp.close();
          bitmaps.delete(idx);
        }
      }

      enqueueFrame(center, true);
      for (let offset = 1; offset <= RING_RADIUS; offset += 1) {
        if (center + offset <= max) enqueueFrame(center + offset, offset <= 3);
        if (center - offset >= min) enqueueFrame(center - offset, offset <= 3);
      }
    };

    const drawSubFrame = (floatIdx, velocityFrames = 0, force = false) => {
      if (!ctx) return;
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, floatIdx));
      if (!force && Math.abs(clamped - lastDrawnFloat) < 0.008) return;

      const baseIdx = Math.floor(clamped);
      const nextIdx = Math.min(TOTAL_FRAMES - 1, baseIdx + 1);
      const frac = clamped - baseIdx;

      const baseBmp = bitmaps.get(baseIdx) || bitmaps.get(findNearestLoaded(baseIdx));
      if (!baseBmp) return;

      const fastFlick = Math.abs(velocityFrames) > 3.5;
      ctx.globalAlpha = fastFlick ? 0.74 : 1.0;
      ctx.drawImage(baseBmp, 0, 0, scrubCanvas.width, scrubCanvas.height);

      if (frac > 0.02 && nextIdx !== baseIdx) {
        const nextBmp = bitmaps.get(nextIdx);
        if (nextBmp) {
          ctx.globalAlpha = fastFlick ? frac * 0.74 : frac;
          ctx.drawImage(nextBmp, 0, 0, scrubCanvas.width, scrubCanvas.height);
        }
      }
      ctx.globalAlpha = 1.0;

      lastDrawnFloat = clamped;
      scrubCanvas.dataset.frame = String(Math.round(clamped) + 1);
    };

    const enqueueFrame = (idx, highPriority = false) => {
      if (idx < 0 || idx >= TOTAL_FRAMES || bitmaps.has(idx) || pendingLoads.has(idx)) return;
      pendingLoads.add(idx);
      if (highPriority) loadQueue.unshift(idx);
      else loadQueue.push(idx);
      pumpQueue();
    };

    const decodeFrame = async (idx) => {
      if (supportsBitmap) {
        const res = await fetch(frameSrc(idx));
        if (!res.ok) throw new Error("Frame fetch failed");
        const blob = await res.blob();
        return createImageBitmap(blob);
      }
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = frameSrc(idx);
      });
    };

    const pumpQueue = () => {
      while (inFlight < MAX_CONCURRENT && loadQueue.length > 0) {
        const idx = loadQueue.shift();
        if (bitmaps.has(idx)) {
          pendingLoads.delete(idx);
          continue;
        }
        inFlight += 1;
        decodeFrame(idx)
          .then((bmp) => {
            pendingLoads.delete(idx);
            const center = Math.round(targetFrame);
            if (Math.abs(idx - center) <= RING_RADIUS + 4 || anchorSet.has(idx)) {
              bitmaps.set(idx, bmp);
              if (lastDrawnFloat < 0 || Math.abs(idx - currentFrame) <= 1.5) {
                drawSubFrame(currentFrame, 0, true);
              }
            } else if (typeof bmp.close === "function") {
              bmp.close();
            }
          })
          .catch(() => {
            pendingLoads.delete(idx);
          })
          .finally(() => {
            inFlight -= 1;
            pumpQueue();
          });
      }
    };

    anchorSet.forEach((idx) => enqueueFrame(idx, idx === 0));
    retainRingWindow(0);

    const updateHud = (progress) => {
      const clamped = Math.max(0, Math.min(1, progress));
      const t = clamped * DURATION_SEC;

      if (scrubFill) scrubFill.style.transform = `scaleX(${clamped.toFixed(4)})`;
      if (chapterPctEl) chapterPctEl.textContent = `${String(Math.round(clamped * 100)).padStart(2, "0")}%`;
      if (scrollCueEl) scrollCueEl.classList.toggle("is-hidden", clamped > 0.04);

      let idx = chapters.length - 1;
      for (let i = 0; i < chapters.length; i += 1) {
        if (t < chapters[i].end) {
          idx = i;
          break;
        }
      }
      if (idx !== activeChapter) {
        activeChapter = idx;
        if (chapterIdxEl) chapterIdxEl.textContent = `${String(idx + 1).padStart(2, "0")} / 06`;
        if (chapterNameEl) chapterNameEl.textContent = chapters[idx].name;
        chapterBtns.forEach((btn, i) => {
          const on = i === idx;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-selected", String(on));
        });
      }
    };

    const scrubLambda = isDesktop ? 7.5 : 10.5;

    const tickScrub = (now) => {
      const dt = lastRafTs ? Math.min(0.05, Math.max(0.001, (now - lastRafTs) / 1000)) : 1 / 60;
      lastRafTs = now;
      const diff = targetFrame - currentFrame;

      if (Math.abs(diff) < 0.015) {
        currentFrame = targetFrame;
        drawSubFrame(currentFrame, 0, true);
        rafId = 0;
        lastRafTs = 0;
        return;
      }

      const alpha = 1 - Math.exp(-scrubLambda * dt);
      currentFrame += diff * alpha;
      retainRingWindow(Math.round(currentFrame));
      drawSubFrame(currentFrame, diff);
      rafId = window.requestAnimationFrame(tickScrub);
    };

    const scheduleScrub = (progress) => {
      const clamped = Math.max(0, Math.min(1, progress));
      targetFrame = clamped * (TOTAL_FRAMES - 1);
      retainRingWindow(Math.round(targetFrame));
      updateHud(clamped);
      if (!rafId) {
        lastRafTs = 0;
        rafId = window.requestAnimationFrame(tickScrub);
      }
    };

    let filmST = null;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 961px)", () => {
      filmST = ScrollTrigger.create({
        trigger: scrubRunway,
        start: "top top",
        end: "+=400%",
        pin: "#film-scroll-pin",
        anticipatePin: 1,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => scheduleScrub(self.progress),
      });
      return () => {
        filmST?.kill();
        filmST = null;
      };
    });
    mm.add("(max-width: 960px)", () => {
      filmST = ScrollTrigger.create({
        trigger: scrubRunway,
        start: "top top+=76",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => scheduleScrub(self.progress),
      });
      return () => {
        filmST?.kill();
        filmST = null;
      };
    });

    // Clickable chapter buttons scroll smoothly to that scene in the film
    chapterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!filmST) return;
        const sec = Number(btn.dataset.filmTime || 0);
        const targetProgress = Math.max(0, Math.min(1, sec / DURATION_SEC));
        const targetY = filmST.start + (filmST.end - filmST.start) * targetProgress;
        if (smoother) {
          smoother.scrollTo(targetY, true);
        } else if (window.ScrollToPlugin) {
          gsap.to(window, { scrollTo: { y: targetY }, duration: 0.85, ease: "power3.out" });
        } else {
          window.scrollTo({ top: targetY, behavior: "smooth" });
        }
      });
    });

    updateHud(0);
  }

  /* ------------------------------------------------------------
     SEAM 7: CNC SPINDLE GROOVE SWEEP (Material -> CNC)
     ------------------------------------------------------------ */
  const cncSeam = document.getElementById("seam-cnc");
  if (cncSeam) {
    ScrollTrigger.create({
      trigger: cncSeam,
      start: "top 90%",
      end: "bottom 25%",
      scrub: true,
      onUpdate: (self) => cncSeam.style.setProperty("--seam-p", self.progress.toFixed(3)),
    });
  }

  /* ------------------------------------------------------------
     ACT 8: PROCESO CNC — PINNED HORIZONTAL WORKSHOP TRACK
     ------------------------------------------------------------ */
  const cncTrack = document.getElementById("cnc-track");
  const cncMeter = document.getElementById("cnc-meter-fill");
  if (cncTrack && isDesktop) {
    const getDistance = () => Math.max(0, cncTrack.scrollWidth - window.innerWidth + 140);
    if (getDistance() > 40) {
      gsap.to(cncTrack, {
        x: () => -getDistance(),
        ease: "none",
        scrollTrigger: {
          trigger: ".cnc",
          start: "top top",
          end: () => `+=${getDistance() + window.innerHeight * 0.45}`,
          pin: ".cnc-pin",
          anticipatePin: 1,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (cncMeter) cncMeter.style.transform = `scaleX(${Math.max(0.15, self.progress).toFixed(3)})`;
          },
        },
      });
    }
  }

  window.addEventListener("load", () => ScrollTrigger.refresh());
}

boot();
