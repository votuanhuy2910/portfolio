// Cursor: a dot sits on the mouse while a ring chases it, stretching like a comet tail,
// and hugs the button under it.
// Idea from github.com/Naresh-Khatri/3d-portfolio (MIT), see assets/keyboard/LICENSE-3d-portfolio.txt
(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const SIZE = 50, PADDING = 7, RADIUS = 12;
    const TARGETS = ".btn, .icon-btn, .top-link, .logo, #menu-toggle, .navbar a, .credits > a";
    // The springs keep their speed when the goal moves, so the ring never restarts mid-motion.
    // Loose while chasing (it trails behind and bounces once), firm for hugging and resizing.
    const CHASE = [240, 16], FIRM = [420, 36];

    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    ring.ariaHidden = "true";
    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    dot.ariaHidden = "true";
    document.body.append(ring, dot);

    const axis = value => ({ value, speed: 0 });
    const x = axis(0), y = axis(0), w = axis(SIZE), h = axis(SIZE);
    const pointer = { x: 0, y: 0 };
    let target = null, visible = false, running = false, last = 0, size = "";

    function step(a, goal, dt, [stiffness, damping]) {
        a.speed += ((goal - a.value) * stiffness - a.speed * damping) * dt;
        a.value += a.speed * dt;
        return Math.abs(goal - a.value) + Math.abs(a.speed) * 0.01;
    }

    function frame(now) {
        // Small fixed slices behave the same at 60, 120 or an uneven number of frames per second
        const elapsed = Math.min(0.064, Math.max(0, now - last) / 1000);
        last = now;
        if (target && !target.isConnected) target = null;
        const box = target?.getBoundingClientRect();
        const goal = box
            ? [box.left + box.width / 2, box.top + box.height / 2, box.width + PADDING * 2, box.height + PADDING * 2]
            : [pointer.x, pointer.y, SIZE, SIZE];
        // The further the ring lags behind the mouse, the longer and thinner it gets
        const gapX = pointer.x - x.value, gapY = pointer.y - y.value;
        const stretch = box ? 0 : Math.min(Math.hypot(gapX, gapY) / 800, 0.27);
        goal[2] += stretch * 300;
        const slices = Math.max(1, Math.ceil(elapsed / 0.004));
        let rest = 0;
        for (let i = 0; i < slices; i++) {
            rest = Math.max(...[x, y, w, h].map((a, n) => step(a, goal[n], elapsed / slices, n < 2 && !box ? CHASE : FIRM)));
        }

        const turn = stretch > 0.002 ? ` rotate(${Math.atan2(gapY, gapX).toFixed(3)}rad) scale(${(1 + stretch).toFixed(3)}, ${(1 - stretch * 2).toFixed(3)})` : "";
        ring.style.transform = `translate3d(${x.value.toFixed(2)}px, ${y.value.toFixed(2)}px, 0) translate(-50%, -50%)${turn}`;

        const nextSize = `${Math.round(w.value)}x${Math.round(h.value)}`;
        if (nextSize !== size) {
            size = nextSize;
            ring.style.width = `${Math.round(w.value)}px`;
            ring.style.height = `${Math.round(h.value)}px`;
            ring.style.borderRadius = `${target ? RADIUS : Math.min(w.value, h.value) / 2}px`;
        }

        // Sleep once settled; a hugged button may still scroll, so stay awake for that
        running = visible && (rest > 0.05 || Boolean(target));
        if (running) requestAnimationFrame(frame);
    }

    function wake() {
        if (running) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
    }

    function show(on) {
        if (on === visible) return;
        visible = on;
        ring.style.opacity = on ? 1 : 0;
        dot.style.opacity = on && !target ? 1 : 0;
    }

    window.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        if (!visible) {
            Object.assign(x, axis(pointer.x));
            Object.assign(y, axis(pointer.y));
        }
        dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0) translate(-50%, -50%)`;
        show(true);
        wake();
    }, { passive: true });

    document.addEventListener("pointerover", (e) => {
        if (e.pointerType !== "mouse") return;
        target = e.target.closest?.(TARGETS) ?? null;
        dot.style.opacity = visible && !target ? 1 : 0;
        size = "";
        wake();
    }, { passive: true });

    document.documentElement.addEventListener("mouseleave", () => { target = null; show(false); });
    window.addEventListener("blur", () => { target = null; });
})();
