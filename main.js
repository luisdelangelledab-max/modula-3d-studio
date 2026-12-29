import { initHero3D } from "./js/hero-3d.js";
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

  // Initialize 3D stages lazily (skip desktop hero 3D monogram on mobile <=960px where vertical scroll-scrubbed video hero takes over)
  const isDesktopViewport = window.innerWidth > 960;
  const hero3D = isDesktopViewport
    ? await initHero3D({
        canvas: document.getElementById("hero-canvas"),
        stage: document.getElementById("hero-stage"),
        reduceMotion,
      })
    : null;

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
    "Elevación as-built · líneas constructivas",
    "Despiece 3D · paneles, holguras y herrajes",
    "Mueble ensamblado · listo para aprobar y maquinar",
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
  const resBeam = document.getElementById("res-wipe-beam");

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
    if (resCapSeal) resCapSeal.textContent = nextSlide.dataset.seal || "RENDER";
    if (resCapText) resCapText.textContent = nextSlide.dataset.cap || "";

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

  const HERO_TITLE_DURATION = 1.45;

  // Accessible full-screen closing video (responsive desktop 16:9 / mobile 9:16) + synchronized 16s progressive interactive sequence
  const cierreSection = document.getElementById("cierre");
  const cierreVideo = document.getElementById("cierre-video");
  const cierrePlayBtn = document.getElementById("cierre-play-btn");
  const cierreStageText = document.getElementById("cierre-stage-text");
  const cierreStepBadge = document.getElementById("cierre-step-badge");
  const cierreMedia = cierreSection?.querySelector(".cierre-media");

  if (cierreSection && cierreVideo && cierrePlayBtn) {
    let userPausedCierre = false;
    let cierreInView = false;
    let cierreRaf = 0;
    let cierreFallbackPlaying = false;

    // Responsive native 9:16 mobile vertical video & poster switching
    const mobileVideoMq = window.matchMedia("(max-width: 768px)");
    const CIERRE_SOURCES = {
      desktop: {
        src: "assets/cierre-depa-hero.mp4?v=20261229-4",
        poster: "assets/cierre-depa-poster.webp?v=20261229-4",
        width: 1280,
        height: 720,
      },
      mobile: {
        src: "assets/cierre-depa-hero-mobile.mp4?v=20261229-8",
        poster: "assets/cierre-depa-poster-mobile.webp?v=20261229-8",
        width: 720,
        height: 1280,
      },
    };
    let activeCierreProfile = "";

    const applyCierreVideoProfile = (isMobile) => {
      const nextKey = isMobile ? "mobile" : "desktop";
      if (activeCierreProfile === nextKey) return;
      activeCierreProfile = nextKey;
      const cfg = CIERRE_SOURCES[nextKey];
      const wasPlaying = !cierreVideo.paused;
      const resumeAt = cierreVideo.currentTime || 0;

      cierreVideo.setAttribute("poster", cfg.poster);
      cierreVideo.setAttribute("width", String(cfg.width));
      cierreVideo.setAttribute("height", String(cfg.height));
      if (cierreMedia) {
        cierreMedia.style.backgroundImage = `url('${cfg.poster}')`;
      }

      const sourceEl = cierreVideo.querySelector("source");
      if (sourceEl && sourceEl.getAttribute("src") !== cfg.src) {
        sourceEl.setAttribute("src", cfg.src);
        cierreVideo.load();
        if (resumeAt > 0.1) {
          cierreVideo.addEventListener(
            "loadedmetadata",
            () => {
              try {
                cierreVideo.currentTime = Math.min(resumeAt, Math.max(0, (cierreVideo.duration || 16) - 0.1));
              } catch {}
              if (wasPlaying && cierreInView && !reduceMotion && !userPausedCierre) {
                cierreVideo.play().catch(() => {});
              }
            },
            { once: true }
          );
        } else if (wasPlaying && cierreInView && !reduceMotion && !userPausedCierre) {
          cierreVideo.play().catch(() => {});
        }
      }
    };

    applyCierreVideoProfile(mobileVideoMq.matches);
    mobileVideoMq.addEventListener?.("change", (ev) => applyCierreVideoProfile(ev.matches));

    // Build paused 16s GSAP master choreography synced 1:1 to cierreVideo.currentTime
    let cierreTl = null;
    const cierreDots = [0, 1, 2, 3].map((i) => document.getElementById(`cierre-dot-${i}`));

    const updateCierreStepUI = (t) => {
      const activeDot = t < 6.0 ? -1 : t < 7.8 ? 0 : t < 9.6 ? 1 : t < 11.4 ? 2 : 3;
      cierreDots.forEach((dot, i) => dot?.classList.toggle("is-on", i === activeDot));
      if (cierreStepBadge) {
        const stepNum = Math.max(1, activeDot + 1);
        cierreStepBadge.textContent = `PASO 0${stepNum} / 04`;
      }
    };

    const buildCierreTimeline = (titleWords) => {
      const tl = gsap.timeline({
        paused: true,
        onUpdate: () => {
          if (cierreFallbackPlaying) updateCierreStepUI(tl.time());
        },
      });
      // Initial hidden state at t=0 (ZERO logo, full text, or button in second 0)
      tl.set(
        [
          "#cierre-q1",
          "#cierre-q1-rule-wrap",
          "#cierre-sec-0",
          "#cierre-sec-1",
          "#cierre-sec-2",
          "#cierre-sec-3",
          "#cierre-mid-wrap",
          "#cierre-rotator-block",
          "#cierre-dyn-0",
          "#cierre-dyn-1",
          "#cierre-dyn-2",
          "#cierre-dyn-3",
          "#cierre-cta-shell",
          "#cierre-brand-close",
        ],
        { opacity: 0 },
        0
      );
      tl.set("#cierre-q1-rule-fill", { scaleX: 0 }, 0);
      tl.set("#cierre-mid-rule", { scaleY: 0 }, 0);
      tl.set(["#cierre-prog-0", "#cierre-prog-1", "#cierre-prog-2", "#cierre-prog-3"], { scaleX: 0 }, 0);

      // 1. Primer texto (0.85s): "¿Tienes un proyecto?" — mayor jerarquía + enfoque palabra por palabra + regla viva
      tl.set("#cierre-q1", { opacity: 1 }, 0.85);
      if (titleWords.length) {
        const q1State = { p: 0 };
        const applyQ1 = () => {
          const count = titleWords.length;
          titleWords.forEach((word, idx) => {
            const local = Math.max(0, Math.min(1, q1State.p * (count + 1.4) - idx * 0.92));
            word.style.setProperty("--word-progress", local.toFixed(3));
          });
        };
        applyQ1();
        tl.to(q1State, { p: 1, duration: 1.35, ease: "power2.out", onUpdate: applyQ1 }, 0.85);
      }
      tl.to("#cierre-q1-rule-wrap", { opacity: 1, duration: 0.25 }, 1.65);
      tl.to("#cierre-q1-rule-fill", { scaleX: 1, duration: 0.95, ease: "power3.inOut" }, 1.7);

      // 2. Segundo texto (2.75s): "Residencial, retail o de hostelería" — chips interactivos escalonados
      tl.fromTo("#cierre-sec-0", { opacity: 0, y: 18, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.52, ease: "back.out(1.4)" }, 2.75);
      tl.fromTo("#cierre-sec-1", { opacity: 0, y: 18, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.52, ease: "back.out(1.4)" }, 3.12);
      tl.fromTo("#cierre-sec-2", { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.35, ease: "power2.out" }, 3.46);
      tl.fromTo("#cierre-sec-3", { opacity: 0, y: 18, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.4)" }, 3.68);

      // 3. Encabezado intermedio en grande (4.65s): "Escríbenos con:"
      tl.fromTo("#cierre-mid-wrap", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 4.65);
      tl.to("#cierre-mid-rule", { scaleY: 1, duration: 0.65, ease: "power3.out" }, 4.8);

      // 4. Tarjeta interactiva con elementos dinámicos y progreso vivo (5.75s -> 12.6s)
      tl.fromTo("#cierre-rotator-block", { opacity: 0, y: 22, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" }, 5.65);

      // Paso 01: Tipo de mueble o espacio
      tl.fromTo("#cierre-dyn-0", { opacity: 0, y: 30, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power3.out" }, 6.0);
      tl.to("#cierre-prog-0", { scaleX: 1, duration: 1.65, ease: "none" }, 6.05);
      tl.to("#cierre-dyn-0", { opacity: 0, y: -26, filter: "blur(5px)", duration: 0.45, ease: "power2.in" }, 7.45);

      // Paso 02: Ciudad
      tl.fromTo("#cierre-rotator-edge", { opacity: 0.4 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 7.8);
      tl.fromTo("#cierre-dyn-1", { opacity: 0, y: 30, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power3.out" }, 7.8);
      tl.to("#cierre-prog-1", { scaleX: 1, duration: 1.65, ease: "none" }, 7.85);
      tl.to("#cierre-dyn-1", { opacity: 0, y: -26, filter: "blur(5px)", duration: 0.45, ease: "power2.in" }, 9.25);

      // Paso 03: Medidas, planos o foto del lugar
      tl.fromTo("#cierre-rotator-edge", { opacity: 0.4 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 9.6);
      tl.fromTo("#cierre-dyn-2", { opacity: 0, y: 30, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power3.out" }, 9.6);
      tl.to("#cierre-prog-2", { scaleX: 1, duration: 1.65, ease: "none" }, 9.65);
      tl.to("#cierre-dyn-2", { opacity: 0, y: -26, filter: "blur(5px)", duration: 0.45, ease: "power2.in" }, 11.05);

      // Paso 04: Fecha objetivo
      tl.fromTo("#cierre-rotator-edge", { opacity: 0.4 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, 11.4);
      tl.fromTo("#cierre-dyn-3", { opacity: 0, y: 30, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "power3.out" }, 11.4);
      tl.to("#cierre-prog-3", { scaleX: 1, duration: 1.45, ease: "none" }, 11.45);

      // 5. Cierre / Botón "Cotizar por WhatsApp" con esquina verde WhatsApp, pulso y destello (12.65s -> 16.0s)
      tl.fromTo("#cierre-cta-shell", { opacity: 0, y: 24, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.75, ease: "back.out(1.4)" }, 12.65);
      tl.fromTo("#cierre-wa-ring", { scale: 1, opacity: 0.95 }, { scale: 2.6, opacity: 0, duration: 0.95, ease: "power2.out" }, 13.3);
      tl.fromTo("#cierre-wa-ring", { scale: 1, opacity: 0.9 }, { scale: 2.6, opacity: 0, duration: 0.95, ease: "power2.out" }, 14.45);
      tl.fromTo("#cierre-cta-sheen", { left: "-38%" }, { left: "135%", duration: 0.9, ease: "power2.inOut" }, 13.55);
      tl.to("#cierre-cta-shell", { scale: 1.022, duration: 0.22, ease: "power2.out" }, 14.35);
      tl.to("#cierre-cta-shell", { scale: 1, duration: 0.28, ease: "power2.inOut" }, 14.57);

      // Firma Modula al final
      tl.fromTo("#cierre-brand-close", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.75, ease: "power3.out" }, 13.35);
      tl.to({}, { duration: 1.8 }, 14.2);

      tl.time(0, false);
      return tl;
    };

    if (!reduceMotion && window.gsap) {
      const cierreQ1 = document.getElementById("cierre-q1");
      if (cierreQ1) {
        const q1Words = prepareWordScrub(cierreQ1);
        cierreTl = buildCierreTimeline(q1Words);
      }
    }

    const syncFromVideoTime = () => {
      const t = cierreVideo.currentTime || 0;
      if (cierreTl && !cierreFallbackPlaying) cierreTl.time(Math.min(15.99, t), false);

      if (cierreStageText) {
        if (t < 2.9) cierreStageText.textContent = "PLANO AS-BUILT · CA 1";
        else if (t < 5.5) cierreStageText.textContent = "ELEVACIONES · CA 7 / CA 3";
        else if (t < 8.4) cierreStageText.textContent = "MODELO 3D · CA 13 → CA 11";
        else if (t < 11.5) cierreStageText.textContent = "RENDER APROBADO";
        else cierreStageText.textContent = "OBRA EN VIDA REAL";
      }

      if (!cierreFallbackPlaying) updateCierreStepUI(t);

      if (cierreInView && !cierreVideo.paused) {
        cierreRaf = window.requestAnimationFrame(syncFromVideoTime);
      } else {
        cierreRaf = 0;
      }
    };

    const startSyncLoop = () => {
      if (!cierreRaf) cierreRaf = window.requestAnimationFrame(syncFromVideoTime);
    };

    const stopSyncLoop = () => {
      if (cierreRaf) {
        window.cancelAnimationFrame(cierreRaf);
        cierreRaf = 0;
      }
    };

    const playCierre = () => {
      cierreVideo
        .play()
        .then(() => {
          cierreFallbackPlaying = false;
          cierrePlayBtn.textContent = "Pausar";
          cierrePlayBtn.setAttribute("aria-pressed", "true");
          startSyncLoop();
        })
        .catch(() => {
          if (cierreTl && !reduceMotion) {
            cierreFallbackPlaying = true;
            cierreTl.play();
          }
        });
    };

    const pauseCierre = () => {
      cierreVideo.pause();
      cierrePlayBtn.textContent = "Reproducir";
      cierrePlayBtn.setAttribute("aria-pressed", "false");
      stopSyncLoop();
      if (!cierreFallbackPlaying) syncFromVideoTime();
    };

    cierreVideo.addEventListener("timeupdate", () => {
      if (!cierreRaf) syncFromVideoTime();
    });

    cierrePlayBtn.addEventListener("click", () => {
      if (cierreVideo.paused) {
        userPausedCierre = false;
        playCierre();
      } else {
        userPausedCierre = true;
        pauseCierre();
      }
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            cierreInView = entry.isIntersecting;
            if (entry.isIntersecting && !reduceMotion && !userPausedCierre) {
              if (cierreVideo.currentTime > 15.2) cierreVideo.currentTime = 0;
              playCierre();
            } else {
              pauseCierre();
            }
          });
        },
        { threshold: 0.25 }
      ).observe(cierreSection);
    }

    if (reduceMotion) pauseCierre();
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
      smooth: 1.05,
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
      if (smoother) {
        smoother.scrollTo(target, true, "top 76px");
      } else if (window.ScrollToPlugin) {
        gsap.to(window, { scrollTo: { y: target, offsetY: 76 }, duration: 0.9, ease: "power3.out" });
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
     ACT 1: HERO PARALLAX (DESKTOP) + SCROLL-SCRUBBED 9:16 VERTICAL VIDEO HERO (MOBILE)
     ------------------------------------------------------------ */
  if (isDesktop) {
    gsap.to(".hero-bg-photo", {
      yPercent: 10,
      scale: 1.06,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });

    gsap.to(".plane-back", {
      yPercent: 22,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });

    gsap.to(".plane-mid", {
      yPercent: -16,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });

    ScrollTrigger.create({
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        hero3D?.setExplode(self.progress);
      },
    });
  }

  // Mobile-only (<=960px) scroll-scrubbed vertical 9:16 video hero + progressive interactive text sequence
  const hmRunway = document.getElementById("hero-mobile-scrub");
  const hmCanvas = document.getElementById("hero-mobile-canvas");
  if (hmRunway && hmCanvas) {
    const hmMm = gsap.matchMedia();
    hmMm.add("(max-width: 960px)", () => {
      const ctx = hmCanvas.getContext("2d", { alpha: false });
      const hmStageText = document.getElementById("hm-stage-text");
      const hmStepBadge = document.getElementById("hm-step-badge");
      const hmRailFill = document.getElementById("hm-scroll-rail-fill");

      const HM_TOTAL_FRAMES = 160;
      const hmFrameSrc = (i) => `assets/hero-mobile-frames/f-${String(i + 1).padStart(3, "0")}.webp`;
      const hmFrames = new Array(HM_TOTAL_FRAMES).fill(null);
      const hmLoading = new Uint8Array(HM_TOTAL_FRAMES);

      let targetFrame = 0;
      let currentFrame = 0;
      let lastDrawn = -1;
      let rafId = 0;

      const findNearest = (idx) => {
        if (hmFrames[idx]) return idx;
        for (let d = 1; d < HM_TOTAL_FRAMES; d += 1) {
          if (idx - d >= 0 && hmFrames[idx - d]) return idx - d;
          if (idx + d < HM_TOTAL_FRAMES && hmFrames[idx + d]) return idx + d;
        }
        return -1;
      };

      const drawHmFrame = (idx, force = false) => {
        if (!ctx) return;
        const clamped = Math.max(0, Math.min(HM_TOTAL_FRAMES - 1, Math.round(idx)));
        const drawIdx = findNearest(clamped);
        if (drawIdx < 0) return;
        if (drawIdx === lastDrawn && !force) return;
        const img = hmFrames[drawIdx];
        if (!img) return;
        ctx.drawImage(img, 0, 0, hmCanvas.width, hmCanvas.height);
        lastDrawn = drawIdx;
        hmCanvas.dataset.frame = String(drawIdx + 1);
      };

      const queue = [];
      let inFlight = 0;
      const MAX_INFLIGHT = 6;

      const enqueue = (idx, urgent = false) => {
        if (idx < 0 || idx >= HM_TOTAL_FRAMES || hmFrames[idx] || hmLoading[idx]) return;
        hmLoading[idx] = 1;
        if (urgent) queue.unshift(idx);
        else queue.push(idx);
        pump();
      };

      const pump = () => {
        while (inFlight < MAX_INFLIGHT && queue.length > 0) {
          const idx = queue.shift();
          inFlight += 1;
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            hmFrames[idx] = img;
            inFlight -= 1;
            const desired = Math.round(currentFrame);
            if (idx === desired || lastDrawn < 0 || Math.abs(idx - desired) < Math.abs(lastDrawn - desired)) {
              drawHmFrame(desired, true);
            }
            pump();
          };
          img.onerror = () => {
            inFlight -= 1;
            pump();
          };
          img.src = hmFrameSrc(idx);
        }
      };

      // Priority pass: frame 0 immediately, then every 8th keyframe, then fill intermediate frames on idle
      enqueue(0, true);
      for (let i = 8; i < HM_TOTAL_FRAMES; i += 8) enqueue(i, false);
      enqueue(HM_TOTAL_FRAMES - 1, false);

      let fullStarted = false;
      const startFull = () => {
        if (fullStarted) return;
        fullStarted = true;
        for (let step = 4; step >= 1; step = Math.floor(step / 2)) {
          for (let i = 0; i < HM_TOTAL_FRAMES; i += step) enqueue(i, false);
        }
      };
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(startFull, { timeout: 900 });
      } else {
        window.setTimeout(startFull, 300);
      }

      // Build paused 0..1 GSAP master timeline synced 1:1 to scroll progress
      const hmTl = gsap.timeline({ paused: true });
      hmTl.set(
        [
          "#hm-rule-wrap",
          "#hm-sec-0",
          "#hm-sec-1",
          "#hm-sec-2",
          "#hm-sec-3",
          "#hm-mid-wrap",
          "#hm-switcher",
          "#hm-dyn-0",
          "#hm-dyn-1",
          "#hm-dyn-2",
          "#hm-dyn-3",
          "#hm-cta-shell",
          "#hm-footer-meta",
        ],
        { opacity: 0 },
        0
      );
      hmTl.set("#hm-rule-fill", { scaleX: 0 }, 0);
      hmTl.set("#hm-mid-bar", { scaleY: 0 }, 0);
      hmTl.set(["#hm-prog-0", "#hm-prog-1", "#hm-prog-2", "#hm-prog-3"], { scaleX: 0 }, 0);

      // 1. Primer texto (0.00 -> 0.14): "¿Tienes un proyecto?" limpio sin recorte desde scroll 0 y con énfasis interactivo al avanzar
      hmTl.fromTo("#hm-w1", { opacity: 1, y: 0 }, { opacity: 1, y: 0, duration: 0.04, ease: "none" }, 0);
      hmTl.fromTo("#hm-w2", { opacity: 0.88, y: 0 }, { opacity: 1, y: 0, duration: 0.05, ease: "power2.out" }, 0);
      hmTl.fromTo("#hm-w3", { opacity: 0.84, scale: 0.97, transformOrigin: "left center" }, { opacity: 1, scale: 1, duration: 0.08, ease: "power3.out" }, 0);
      hmTl.to("#hm-rule-wrap", { opacity: 1, duration: 0.02 }, 0.025);
      hmTl.to("#hm-rule-fill", { scaleX: 1, duration: 0.1, ease: "power2.inOut" }, 0.03);

      // 2. Segundo texto (0.16 -> 0.30): "Residencial, retail o de hostelería" — chips interactivos
      hmTl.fromTo("#hm-sec-0", { opacity: 0, y: 16, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.045, ease: "back.out(1.4)" }, 0.16);
      hmTl.fromTo("#hm-sec-1", { opacity: 0, y: 16, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.045, ease: "back.out(1.4)" }, 0.195);
      hmTl.fromTo("#hm-sec-2", { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.03, ease: "power2.out" }, 0.23);
      hmTl.fromTo("#hm-sec-3", { opacity: 0, y: 16, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.05, ease: "back.out(1.4)" }, 0.25);

      // 3. Encabezado intermedio en grande (0.32 -> 0.40): "Escríbenos con:"
      hmTl.fromTo("#hm-mid-wrap", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.065, ease: "power3.out" }, 0.32);
      hmTl.to("#hm-mid-bar", { scaleY: 1, duration: 0.055, ease: "power3.out" }, 0.335);

      // 4. Tarjeta dinámica 1 por 1 ligada al scroll (0.39 -> 0.85)
      hmTl.fromTo("#hm-switcher", { opacity: 0, y: 18, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.055, ease: "power3.out" }, 0.385);

      // 01: Tipo de mueble o espacio
      hmTl.fromTo("#hm-dyn-0", { opacity: 0, y: 26, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.04, ease: "power3.out" }, 0.41);
      hmTl.to("#hm-prog-0", { scaleX: 1, duration: 0.105, ease: "none" }, 0.415);
      hmTl.to("#hm-dyn-0", { opacity: 0, y: -22, filter: "blur(4px)", duration: 0.03, ease: "power2.in" }, 0.51);

      // 02: Ciudad
      hmTl.fromTo("#hm-dyn-1", { opacity: 0, y: 26, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.04, ease: "power3.out" }, 0.53);
      hmTl.to("#hm-prog-1", { scaleX: 1, duration: 0.105, ease: "none" }, 0.535);
      hmTl.to("#hm-dyn-1", { opacity: 0, y: -22, filter: "blur(4px)", duration: 0.03, ease: "power2.in" }, 0.63);

      // 03: Medidas, planos o foto del lugar
      hmTl.fromTo("#hm-dyn-2", { opacity: 0, y: 26, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.04, ease: "power3.out" }, 0.65);
      hmTl.to("#hm-prog-2", { scaleX: 1, duration: 0.105, ease: "none" }, 0.655);
      hmTl.to("#hm-dyn-2", { opacity: 0, y: -22, filter: "blur(4px)", duration: 0.03, ease: "power2.in" }, 0.75);

      // 04: Fecha objetivo
      hmTl.fromTo("#hm-dyn-3", { opacity: 0, y: 26, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.04, ease: "power3.out" }, 0.77);
      hmTl.to("#hm-prog-3", { scaleX: 1, duration: 0.09, ease: "none" }, 0.775);

      // 5. Cierre / Botón WhatsApp con acento verde + pulso + destello (0.81 -> 1.00)
      hmTl.fromTo("#hm-cta-shell", { opacity: 0, y: 20, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.065, ease: "back.out(1.4)" }, 0.81);
      hmTl.fromTo("#hm-wa-ring", { scale: 1, opacity: 0.95 }, { scale: 2.6, opacity: 0, duration: 0.075, ease: "power2.out" }, 0.86);
      hmTl.fromTo("#hm-cta-sheen", { left: "-38%" }, { left: "135%", duration: 0.075, ease: "power2.inOut" }, 0.875);
      hmTl.fromTo("#hm-footer-meta", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.05, ease: "power2.out" }, 0.855);
      hmTl.to({}, { duration: 0.06 }, 0.94);

      const updateHmUI = (p) => {
        const clamped = Math.max(0, Math.min(1, p));
        hmTl.time(clamped, false);
        if (hmRailFill) hmRailFill.style.transform = `scaleX(${clamped.toFixed(4)})`;

        if (hmStageText) {
          if (clamped < 0.18) hmStageText.textContent = "PLANO AS-BUILT · CA 1";
          else if (clamped < 0.35) hmStageText.textContent = "ELEVACIONES · CA 7 / CA 3";
          else if (clamped < 0.53) hmStageText.textContent = "MODELO 3D · CA 13 → CA 11";
          else if (clamped < 0.72) hmStageText.textContent = "RENDER APROBADO";
          else hmStageText.textContent = "OBRA EN VIDA REAL";
        }

        if (hmStepBadge) {
          if (clamped < 0.52) hmStepBadge.textContent = "PASO 01 / 04";
          else if (clamped < 0.64) hmStepBadge.textContent = "PASO 02 / 04";
          else if (clamped < 0.76) hmStepBadge.textContent = "PASO 03 / 04";
          else hmStepBadge.textContent = "PASO 04 / 04";
        }
      };

      const tickHm = () => {
        const diff = targetFrame - currentFrame;
        if (Math.abs(diff) < 0.08) {
          currentFrame = targetFrame;
          rafId = 0;
        } else {
          currentFrame += diff * 0.28;
          rafId = window.requestAnimationFrame(tickHm);
        }
        const rounded = Math.round(currentFrame);
        if (!hmFrames[rounded]) enqueue(rounded, true);
        drawHmFrame(rounded);
      };

      const scheduleHm = (p) => {
        startFull();
        const clamped = Math.max(0, Math.min(1, p));
        targetFrame = clamped * (HM_TOTAL_FRAMES - 1);
        updateHmUI(clamped);
        if (!rafId) rafId = window.requestAnimationFrame(tickHm);
      };

      updateHmUI(0);

      const hmST = ScrollTrigger.create({
        trigger: hmRunway,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => scheduleHm(self.progress),
      });

      return () => {
        hmST.kill();
        hmTl.kill();
        if (rafId) window.cancelAnimationFrame(rafId);
      };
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
      heading.closest(".cierre-hero-copy");
    if (!block) return [];
    const raw = [
      ...block.querySelectorAll(
        ".hero-signature, .section-mark, .manifesto-foot, p, .hero-actions, .zone, .plano-specs, .plano-badges, .res-counter-bar, .tipo-list, .retail-bars, .aliados-deliverables, .cadena-hud, .realidad-lede, .material-text, .cnc-progress-wrap, .cotizar-right, .cierre-cta-row"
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
    return raw.filter((el, idx, arr) => arr.indexOf(el) === idx && !arr.some((other) => other !== el && other.contains(el)));
  }

  function initScrollWordTitle(heading) {
    const words = prepareWordScrub(heading);
    if (!words.length) return;
    const followers = titleFollowers(heading);

    const applyWords = (p) => {
      const count = words.length;
      words.forEach((word, idx) => {
        const local = Math.max(0, Math.min(1, p * (count + 1.4) - idx * 0.92));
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

    if (heading.id === "hero-title") {
      applyWords(0);
      if (followers.length) setFollowersAlpha(0);
      const state = { p: 0 };
      whenLoaderGone(() => {
        gsap.to(state, {
          p: 1,
          duration: HERO_TITLE_DURATION,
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

    const triggerEl = heading.id === "manifesto-line" ? heading.closest(".manifesto") || heading : heading;
    ScrollTrigger.create({
      trigger: triggerEl,
      start: "top 92%",
      end: "top 44%",
      scrub: 0.55,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        // Words focus progressively across 0..0.82 of scroll discovery
        applyWords(Math.min(1, p / 0.82));
        // Kicker, body, chips and CTA follow cleanly after title leads (0.58..1.0)
        if (followers.length) {
          setFollowersAlpha(Math.max(0, Math.min(1, (p - 0.58) / 0.42)));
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
      { start: 0, end: 3.0, name: "Elevación 2D" },
      { start: 3.0, end: 6.2, name: "Despiece 3D" },
      { start: 6.2, end: 9.0, name: "Maquinado CNC" },
      { start: 9.0, end: 12.2, name: "Ensamble y herrajes" },
      { start: 12.2, end: 15.6, name: "Cocina en su espacio" },
      { start: 15.6, end: 18.6, name: "Modula 3D Studio" },
    ];

    const frames = new Array(TOTAL_FRAMES).fill(null);
    const loading = new Uint8Array(TOTAL_FRAMES);

    let targetFrame = 0;
    let currentFrame = 0;
    let lastDrawnIndex = -1;
    let rafId = 0;
    let activeChapter = -1;

    const findNearestLoaded = (idx) => {
      if (frames[idx]) return idx;
      for (let d = 1; d < TOTAL_FRAMES; d += 1) {
        if (idx - d >= 0 && frames[idx - d]) return idx - d;
        if (idx + d < TOTAL_FRAMES && frames[idx + d]) return idx + d;
      }
      return -1;
    };

    const drawFrame = (idx, force = false) => {
      if (!ctx) return;
      const clampedIdx = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(idx)));
      const drawIdx = findNearestLoaded(clampedIdx);
      if (drawIdx < 0) return;
      if (drawIdx === lastDrawnIndex && !force) return;
      const img = frames[drawIdx];
      if (!img) return;
      ctx.drawImage(img, 0, 0, scrubCanvas.width, scrubCanvas.height);
      lastDrawnIndex = drawIdx;
      scrubCanvas.dataset.frame = String(drawIdx + 1);
    };

    // Priority concurrency-capped loader (keyframes first, then full sequence)
    const loadQueue = [];
    let inFlight = 0;
    const MAX_CONCURRENT = 6;

    const enqueueFrame = (idx, highPriority = false) => {
      if (idx < 0 || idx >= TOTAL_FRAMES || frames[idx] || loading[idx]) return;
      loading[idx] = 1;
      if (highPriority) loadQueue.unshift(idx);
      else loadQueue.push(idx);
      pumpQueue();
    };

    const pumpQueue = () => {
      while (inFlight < MAX_CONCURRENT && loadQueue.length > 0) {
        const idx = loadQueue.shift();
        inFlight += 1;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          frames[idx] = img;
          inFlight -= 1;
          const desired = Math.round(currentFrame);
          if (idx === desired || lastDrawnIndex < 0 || Math.abs(idx - desired) < Math.abs(lastDrawnIndex - desired)) {
            drawFrame(desired, true);
          }
          pumpQueue();
        };
        img.onerror = () => {
          inFlight -= 1;
          pumpQueue();
        };
        img.src = frameSrc(idx);
      }
    };

    // Pass 1: Frame 0 immediately + every 8th keyframe across the entire film
    enqueueFrame(0, true);
    for (let i = 8; i < TOTAL_FRAMES; i += 8) enqueueFrame(i, false);
    enqueueFrame(TOTAL_FRAMES - 1, false);

    // Pass 2: Fill all remaining intermediate frames once browser is idle or section approaches
    let fullPreloadStarted = false;
    const startFullPreload = () => {
      if (fullPreloadStarted) return;
      fullPreloadStarted = true;
      for (let step = 4; step >= 1; step = Math.floor(step / 2)) {
        for (let i = 0; i < TOTAL_FRAMES; i += step) enqueueFrame(i, false);
      }
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(startFullPreload, { timeout: 1200 });
    } else {
      window.setTimeout(startFullPreload, 400);
    }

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

    const tickScrub = () => {
      const diff = targetFrame - currentFrame;
      if (Math.abs(diff) < 0.08) {
        currentFrame = targetFrame;
        rafId = 0;
      } else {
        currentFrame += diff * 0.24;
        rafId = window.requestAnimationFrame(tickScrub);
      }
      const rounded = Math.round(currentFrame);
      if (!frames[rounded]) enqueueFrame(rounded, true);
      drawFrame(rounded);
    };

    const scheduleScrub = (progress) => {
      startFullPreload();
      const clamped = Math.max(0, Math.min(1, progress));
      targetFrame = clamped * (TOTAL_FRAMES - 1);
      updateHud(clamped);
      if (!rafId) {
        rafId = window.requestAnimationFrame(tickScrub);
      }
    };

    let filmST = null;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 961px)", () => {
      filmST = ScrollTrigger.create({
        trigger: scrubRunway,
        start: "top top",
        end: "+=340%",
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
