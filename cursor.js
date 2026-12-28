// Elastic cursor: a ring that springs after the mouse and hugs the button under it.
// Behaviour and values adapted from github.com/Naresh-Khatri/3d-portfolio (MIT),
// see assets/keyboard/LICENSE-3d-portfolio.txt
(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const SIZE = 50, WRAP_PADDING = 8, WRAP_RADIUS = 12;
    const TARGETS = ".btn, .icon-btn, .top-link, .logo, .copy, #menu-toggle, .navbar a, .credits > a";

    const lerp = (a, b, t) => a + (b - a) * t;
    const limit = (v, max) => Math.max(-max, Math.min(max, v));
    const elastic = (p, period) => p >= 1 ? 1 : 1 + 2 ** (-10 * p) * Math.sin((p - period / 4) * 2 * Math.PI / period);

    const ring = document.createElement("div");
    const dot = document.createElement("div");
    ring.className = "cursor-ring";
    dot.className = "cursor-dot";
    ring.ariaHidden = dot.ariaHidden = "true";
    document.body.append(ring, dot);

    const pointer = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };                 // springs after the pointer
    const spring = { x: 0, y: 0, start: 0 };    // where and when the current spring began
    const shape = { x: 0, y: 0, w: SIZE, h: SIZE, r: SIZE / 2 };
    const releasing = new Map();                // buttons swinging back into place
    let target = null, pull = { x: 0, y: 0 };
    let visible = false;

    function release() {
        if (!target) return;
        releasing.set(target, { ...pull, start: performance.now() });
        target = null;
    }

    window.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        if (!visible) {
            visible = true;
            Object.assign(pos, pointer);
            Object.assign(shape, pointer);
        }
        Object.assign(spring, pos, { start: performance.now() });
    }, { passive: true });

    document.addEventListener("pointerover", (e) => {
        if (e.pointerType !== "mouse") return;
        const next = e.target.closest?.(TARGETS) ?? null;
        if (next === target) return;
        release();
        if (next) {
            releasing.delete(next);
            next.style.translate = "";
            target = next;
            pull = { x: 0, y: 0 };
        }
    });
    document.documentElement.addEventListener("mouseleave", () => { release(); visible = false; });
    window.addEventListener("blur", release);

    // Easing speeds were tuned per 60 Hz frame; keep them equal on faster screens
    let last = performance.now();
    function frame(now) {
        const step = Math.min(3, Math.max(0, now - last) / (1000 / 60));
        last = now;
        const rate = t => 1 - (1 - t) ** step;

        const k = elastic(Math.max(0, now - spring.start) / 1500, 0.5);
        pos.x = spring.x + (pointer.x - spring.x) * k;
        pos.y = spring.y + (pointer.y - spring.y) * k;

        let transform = "";
        if (target) {
            const box = target.getBoundingClientRect();
            const cx = box.left - pull.x + box.width / 2;
            const cy = box.top - pull.y + box.height / 2;
            const dx = pointer.x - cx, dy = pointer.y - cy;
            pull.x = lerp(pull.x, limit(dx * 0.35, 12), rate(0.25));
            pull.y = lerp(pull.y, limit(dy * 0.35, 12), rate(0.25));
            target.style.translate = `${pull.x}px ${pull.y}px`;
            const t = rate(0.2);
            shape.x = lerp(shape.x, cx + pull.x + limit(dx * 0.12, 10), t);
            shape.y = lerp(shape.y, cy + pull.y + limit(dy * 0.12, 10), t);
            shape.w = lerp(shape.w, box.width + WRAP_PADDING * 2, t);
            shape.h = lerp(shape.h, box.height + WRAP_PADDING * 2, t);
            shape.r = lerp(shape.r, WRAP_RADIUS, t);
        } else {
            // The further the ring lags behind, the more it stretches
            const vx = (pointer.x - pos.x) * 1.2, vy = (pointer.y - pos.y) * 1.2;
            const stretch = Math.min(Math.hypot(vx, vy) / 735, 0.35);
            const t = rate(0.4);
            shape.x = pos.x;
            shape.y = pos.y;
            shape.w = lerp(shape.w, SIZE + stretch * 300, t);
            shape.h = lerp(shape.h, SIZE, t);
            shape.r = lerp(shape.r, SIZE / 2, t);
            transform = ` rotate(${Math.atan2(vy, vx)}rad) scale(${1 + stretch}, ${1 - stretch * 2})`;
        }

        ring.style.width = `${shape.w}px`;
        ring.style.height = `${shape.h}px`;
        ring.style.borderRadius = `${shape.r}px`;
        ring.style.transform = `translate(${shape.x}px, ${shape.y}px) translate(-50%, -50%)${transform}`;
        ring.style.opacity = visible ? 1 : 0;
        dot.style.transform = `translate(${pointer.x}px, ${pointer.y}px) translate(-50%, -50%)`;
        dot.style.opacity = visible && !target ? 1 : 0;

        releasing.forEach((from, el) => {
            const p = (now - from.start) / 700;
            const left = 1 - elastic(p, 0.35);
            el.style.translate = p >= 1 ? "" : `${from.x * left}px ${from.y * left}px`;
            if (p >= 1) releasing.delete(el);
        });
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
