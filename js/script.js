/* ==========================================================================
   Rasiha Krishnan — Portfolio Script
   Stage 3: Multi-page nav (3 pages), command palette across pages,
   scroll reveal motion, project image gallery, page-enter transition
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initPageTransition();
  initPageEnter();
  initScrollProgress();
  initHeaderScrollState();
  initNavIndicator();
  initCommandPalette();
  initScrollReveal();
  initProjectGalleries();
  initHashScroll();
  initNetworkBackgrounds();
});

/* ---- Current page filename, e.g. "index.html" ---- */
function currentPageFile() {
  const file = window.location.pathname.split("/").pop();
  return file === "" ? "index.html" : file;
}

/* ---- Page transition: a wipe panel that covers on exit, reveals on load ---- */
let pageTransitionEl = null;
let isNavigating = false;

function initPageTransition() {
  pageTransitionEl = document.getElementById("pageTransition");
  if (!pageTransitionEl) return;

  // Reveal the current page (panel slides off to the right)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => pageTransitionEl.classList.add("is-open"));
  });

  // Intercept internal nav links so every page-to-page hop uses the same wipe
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest("a[href]");
    if (!link) return;

    const href = link.getAttribute("href");
    if (!href || href.startsWith("#")) return; // same-page anchors: leave to smooth-scroll
    if (link.target === "_blank" || link.hasAttribute("download")) return;
    if (/^(https?:|mailto:|tel:)/.test(href)) return; // external links: normal behavior

    e.preventDefault();
    navigateTo(href);
  });
}

function navigateTo(href) {
  if (isNavigating) return;
  isNavigating = true;

  if (!pageTransitionEl) {
    window.location.href = href;
    return;
  }

  pageTransitionEl.classList.remove("is-open");
  pageTransitionEl.classList.add("is-closing");
  setTimeout(() => { window.location.href = href; }, 460);
}

/* ---- Fade the page content in once it's ready ---- */
function initPageEnter() {
  const main = document.querySelector("main[data-page-enter]");
  if (!main) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => main.classList.add("is-ready"));
  });
}

/* ---- Thin progress bar under the header ---- */
function initScrollProgress() {
  const bar = document.getElementById("scrollProgress");
  if (!bar) return;

  const update = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + "%";
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

/* ---- Header gains a background/border once the page scrolls ---- */
function initHeaderScrollState() {
  const header = document.getElementById("siteHeader");
  if (!header) return;

  const toggle = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  toggle();
  window.addEventListener("scroll", toggle, { passive: true });
}

/* ---- Magnetic sliding indicator across the 3 top-level page tabs ---- */
function initNavIndicator() {
  const tabsList = document.getElementById("navTabs");
  const indicator = document.getElementById("navIndicator");
  if (!tabsList || !indicator) return;

  const tabs = Array.from(tabsList.querySelectorAll(".navbar__tab"));
  const page = currentPageFile();
  let activeTab = tabs.find((t) => t.dataset.page === page) || null;
  if (activeTab) activeTab.classList.add("is-active");

  const moveIndicatorTo = (el) => {
    if (!el) {
      indicator.classList.remove("is-visible");
      return;
    }
    const listRect = tabsList.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    indicator.style.left = (elRect.left - listRect.left) + "px";
    indicator.style.width = elRect.width + "px";
    indicator.classList.add("is-visible");
  };

  tabs.forEach((tab) => {
    tab.addEventListener("mouseenter", () => moveIndicatorTo(tab));
  });
  tabsList.addEventListener("mouseleave", () => moveIndicatorTo(activeTab));

  // Position once layout has settled, and again on resize/font load
  window.addEventListener("load", () => moveIndicatorTo(activeTab));
  setTimeout(() => moveIndicatorTo(activeTab), 60);
  window.addEventListener("resize", () => moveIndicatorTo(activeTab));
}

/* ---- Command palette: cmd/jump-to trigger + mobile menu, filter, keyboard nav, cross-page ---- */
function initCommandPalette() {
  const palette = document.getElementById("commandPalette");
  const input = document.getElementById("cpInput");
  const list = document.getElementById("cpList");
  const emptyState = document.getElementById("cpEmpty");
  const emptyQuery = document.getElementById("cpEmptyQuery");
  const cmdTrigger = document.getElementById("cmdTrigger");
  const menuToggle = document.getElementById("menuToggle");
  if (!palette || !input || !list) return;

  const items = Array.from(list.querySelectorAll(".command-palette__item"));
  let lastFocused = null;

  const visibleItems = () => items.filter((i) => !i.hasAttribute("hidden"));

  const setActiveItem = (item) => {
    items.forEach((i) => i.classList.remove("is-active"));
    if (item) item.classList.add("is-active");
  };

  const openPalette = () => {
    lastFocused = document.activeElement;
    palette.classList.add("is-open");
    palette.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    menuToggle && menuToggle.setAttribute("aria-expanded", "true");
    input.value = "";
    filterItems("");
    setTimeout(() => input.focus(), 50);
  };

  const closePalette = () => {
    palette.classList.remove("is-open");
    palette.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    menuToggle && menuToggle.setAttribute("aria-expanded", "false");
    if (lastFocused) lastFocused.focus();
  };

  const isOpen = () => palette.classList.contains("is-open");

  const goToTarget = (item) => {
    const page = item.dataset.page;
    const anchor = item.dataset.anchor;
    const samePage = page === currentPageFile();
    closePalette();

    if (samePage) {
      const target = document.getElementById(anchor);
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
      }
    } else {
      navigateTo(page + "#" + anchor);
    }
  };

  const filterItems = (query) => {
    const q = query.trim().toLowerCase();
    let firstVisible = null;
    items.forEach((item) => {
      const label = item.querySelector(".cp-label").textContent.toLowerCase();
      const matches = label.includes(q);
      item.toggleAttribute("hidden", !matches);
      if (matches && !firstVisible) firstVisible = item;
    });
    setActiveItem(firstVisible);

    const anyVisible = visibleItems().length > 0;
    emptyState.hidden = anyVisible;
    if (!anyVisible) emptyQuery.textContent = query;
  };

  cmdTrigger && cmdTrigger.addEventListener("click", openPalette);
  menuToggle && menuToggle.addEventListener("click", () => {
    isOpen() ? closePalette() : openPalette();
  });

  palette.querySelectorAll("[data-cp-close]").forEach((el) => {
    el.addEventListener("click", closePalette);
  });

  items.forEach((item) => {
    item.addEventListener("click", () => goToTarget(item));
    item.addEventListener("mouseenter", () => setActiveItem(item));
  });

  input.addEventListener("input", (e) => filterItems(e.target.value));

  input.addEventListener("keydown", (e) => {
    if (/^[1-8]$/.test(e.key) && input.value === "") {
      e.preventDefault();
      const match = items.find((i) => i.dataset.key === e.key);
      if (match) goToTarget(match);
      return;
    }

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const visible = visibleItems();
      if (!visible.length) return;
      const currentIndex = visible.findIndex((i) => i.classList.contains("is-active"));
      let nextIndex;
      if (e.key === "ArrowDown") {
        nextIndex = currentIndex < visible.length - 1 ? currentIndex + 1 : 0;
      } else {
        nextIndex = currentIndex > 0 ? currentIndex - 1 : visible.length - 1;
      }
      setActiveItem(visible[nextIndex]);
      visible[nextIndex].scrollIntoView({ block: "nearest" });
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const active = items.find((i) => i.classList.contains("is-active"));
      const target = active || visibleItems()[0];
      if (target) goToTarget(target);
    }
  });

  document.addEventListener("keydown", (e) => {
    const typing = ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName);
    if (e.key === "/" && !typing) {
      e.preventDefault();
      openPalette();
    }
    if (e.key === "Escape" && isOpen()) {
      closePalette();
    }
  });
}

/* ---- Scroll-reveal: fade/rise elements into view, staggered ---- */
function initScrollReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (!items.length) return;

  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );

  items.forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    observer.observe(el);
  });
}

/* ---- Project media gallery: click a thumb to swap the main image with a fade ---- */
function initProjectGalleries() {
  const galleries = document.querySelectorAll("[data-gallery]");
  galleries.forEach((gallery) => {
    const mainImg = gallery.querySelector("[data-gallery-main]");
    const thumbs = gallery.querySelectorAll(".project-card__thumb");
    if (!mainImg || !thumbs.length) return;

    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => {
        const newSrc = thumb.dataset.src;
        if (!newSrc || newSrc === mainImg.getAttribute("src")) return;

        mainImg.classList.add("is-fading");
        setTimeout(() => {
          mainImg.setAttribute("src", newSrc);
          mainImg.classList.remove("is-fading");
        }, 200);

        thumbs.forEach((t) => t.classList.remove("is-active"));
        thumb.classList.add("is-active");
      });
    });
  });
}

/* ---- Smooth-scroll to an in-page hash target on load (cross-page links land smoothly) ---- */
function initHashScroll() {
  if (!window.location.hash) return;
  const target = document.querySelector(window.location.hash);
  if (!target) return;
  setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
}

/* ---- Animated particle-network background (Hero + page intros) ---- */
function initNetworkBackgrounds() {
  const canvases = document.querySelectorAll(".bg-network");
  if (!canvases.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  canvases.forEach((canvas) => setupNetworkCanvas(canvas, reduceMotion));
}

function setupNetworkCanvas(canvas, reduceMotion) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width, height, particles, dpr;
  const linkDistance = 130;
  const accentColor = "76, 141, 255";

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeParticles() {
    const count = Math.max(18, Math.min(55, Math.floor((width * height) / 22000)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.6 + 0.8,
    }));
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < linkDistance) {
          ctx.strokeStyle = `rgba(${accentColor}, ${0.16 * (1 - dist / linkDistance)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    particles.forEach((p) => {
      ctx.fillStyle = `rgba(${accentColor}, 0.7)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function step() {
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;
    });
    drawFrame();
    if (!reduceMotion) requestAnimationFrame(step);
  }

  resize();
  makeParticles();
  drawFrame();

  if (!reduceMotion) {
    requestAnimationFrame(step);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      makeParticles();
      drawFrame();
    }, 150);
  });
}
