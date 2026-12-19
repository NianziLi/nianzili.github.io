(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const nav = $("nav");
  const links = [...nav.querySelectorAll("a")];
  const sections = links.map(link => $(link.hash));
  const bar = $("header");
  const main = $("main");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0, destination = null, frame = 0, pending = false;

  function select(i) {
    if (current === i) return;
    links[current].removeAttribute("aria-current");
    links[i].setAttribute("aria-current", "location");
    current = i;
  }
  function track() {
    pending = false;
    if (destination !== null) return;
    const line = bar.offsetHeight + Math.min(180, innerHeight * .24);
    let index = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) index = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) index = sections.length - 1;
    select(index);
  }
  function stopScroll() {
    if (destination === null) return;
    cancelAnimationFrame(frame);
    main.style.opacity = "";
    destination = null;
    track();
  }
  function go(index) {
    cancelAnimationFrame(frame);
    main.style.opacity = "";
    // Choose the transition by section order, regardless of viewport or content height.
    const skipSections = Math.abs(index - current) > 1;
    destination = index;
    select(index);
    const section = sections[index];
    const start = scrollY;
    const end = Math.max(0, Math.min(start + section.getBoundingClientRect().top - bar.offsetHeight,
                                   document.documentElement.scrollHeight - innerHeight));
    const distance = end - start;
    const span = Math.sign(distance) * Math.min(90, innerHeight * .12);
    const duration = motion.matches ? 0 : skipSections ? 650 : Math.min(1350, 425 + .41 * Math.abs(distance));
    const started = performance.now();
    const step = time => {
      const t = duration ? Math.min(1, Math.max(0, (time - started) / duration)) : 1;
      if (skipSections && t < 1) {
        const leaving = t < .39;
        const portion = leaving ? t / .39 : (1 - t) / .61;
        const amount = leaving ? portion ** 2 : portion ** 3;
        main.style.opacity = 1 - portion * portion * (3 - 2 * portion);
        window.scrollTo(0, leaving ? start + span * amount : end - span * amount);
      } else {
        const eased = (1 - Math.cos(t * Math.PI)) / 2;
        window.scrollTo(0, start + distance * eased);
      }
      if (t < 1 && Math.abs(end - start) > 1) frame = requestAnimationFrame(step);
      else {
        main.style.opacity = "";
        section.focus({preventScroll: true});
        destination = null;
        track();
      }
    };
    frame = requestAnimationFrame(step);
  }

  document.querySelectorAll('a[href^="#"]').forEach(a => {
    const index = sections.findIndex(s => "#" + s.id === a.hash);
    if (index < 0) return;
    a.addEventListener("click", event => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== a.hash) history.pushState(null, "", a.hash);
      go(index);
    });
  });
  for (const event of ["wheel", "touchstart", "pointerdown", "popstate"]) {
    addEventListener(event, stopScroll, {passive:true});
  }
  addEventListener("keydown", e => {
    if (/^(Arrow|Page|Home|End|Escape|Tab| )/.test(e.key)) stopScroll();
  });
  addEventListener("scroll", () => {
    if (!pending) { pending = true; requestAnimationFrame(track); }
  }, {passive:true});
  let pageWidth = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth !== pageWidth) stopScroll();
    pageWidth = innerWidth;
    track();
  });
  addEventListener("pageshow", track);
  $("details").addEventListener("toggle", track);
  track();

  const dialog = document.querySelector("dialog");
  const portrait = document.querySelector(".portrait-link");
  if (typeof dialog.showModal === "function") {
    portrait.setAttribute("aria-haspopup", "dialog");
    portrait.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
    });
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }
})();
