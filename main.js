const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Smooth wheel scrolling (Lenis): each wheel notch glides instead of jumping ----------
const lenis = !reduceMotion && window.Lenis ? new Lenis({
    autoRaf: true,
    lerp: 0.085,
    // Menu and button jumps start and stop softly
    anchors: { duration: 1.5, easing: t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 },
    // Let the menu and the terminal scroll on their own
    prevent: node => node.id === "menu" || (node.id === "log" && node.scrollHeight > node.clientHeight),
}) : null;

// ---------- Drop-down menu ----------
const menuToggle = document.querySelector("#menu-toggle");
const menu = document.querySelector("#menu");
const navLinks = menu.querySelectorAll(".navbar a");
const main = document.querySelector("main");

function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    menu.inert = !open;
    if (open) lenis?.stop();
    else lenis?.start();
    main.inert = open;
    menuToggle.setAttribute("aria-expanded", open);
    menuToggle.querySelector(".menu-label").textContent = open ? "Close" : "Menu";
}

menuToggle.addEventListener("click", () => setMenu(menu.inert));
navLinks.forEach(link => link.addEventListener("click", () => setMenu(false)));
document.querySelector(".logo").addEventListener("click", () => setMenu(false));
document.querySelector("#menu-shade").addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.inert) {
        setMenu(false);
        menuToggle.focus();
    }
});

// ---------- Light / dark theme, remembered between visits ----------
const themeToggle = document.querySelector("#theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
    root.dataset.theme = theme;
    const next = theme === "dark" ? "light" : "dark";
    themeToggle.classList.toggle("fa-moon", theme === "dark");
    themeToggle.classList.toggle("fa-sun", theme === "light");
    themeToggle.title = `Switch to ${next} theme`;
    themeToggle.setAttribute("aria-label", themeToggle.title);
    themeColor.content = theme === "dark" ? "#020817" : "#f1f5f9";
}

applyTheme(root.dataset.theme);
themeToggle.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try { localStorage.setItem("portfolio-theme", theme); } catch (e) { /* storage blocked */ }
});

// ---------- Reveal on scroll ----------
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
    });
}, { rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".heading > *").forEach(el => el.classList.add("reveal"));
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

// ---------- Scroll state: top bar, active link ----------
const topbar = document.querySelector(".topbar");
const pinned = [...document.querySelectorAll(".heading")]
    .filter(el => getComputedStyle(el).position === "sticky" && el.nextElementSibling)
    .map(el => ({ el, next: el.nextElementSibling }))
    .filter(item => !item.next.classList.contains("stats"));
const hero = document.querySelector(".content");
const linked = [...navLinks].map(link => ({ link, section: document.querySelector(link.hash) }));
let heroLeft = 0;

function onScroll() {
    // Read every position first and write styles after, so the browser lays out only once
    const line = window.innerHeight * 0.4;
    const tops = linked.map(item => item.section.getBoundingClientRect().top);
    const fades = pinned.map(({ el, next }) => {
        const box = el.getBoundingClientRect();
        return (next.getBoundingClientRect().top - box.top) / box.height;
    });
    const atEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 4;

    const current = atEnd ? linked.length - 1 : Math.max(0, tops.findLastIndex(top => top <= line));
    topbar.classList.toggle("scrolled", window.scrollY > 40);
    linked.forEach(({ link }, i) => link.classList.toggle("active", i === current));
    // Fade a pinned title while its cards slide over it, so it never shows in the gaps
    pinned.forEach(({ el }, i) => { el.style.opacity = Math.min(1, Math.max(0, fades[i])); });
    // The introduction drifts away more slowly than the page and fades out
    const left = Math.min(1, window.scrollY / (window.innerHeight * 0.8));
    if (!reduceMotion && left !== heroLeft) {
        heroLeft = left;
        hero.style.transform = left ? `translateY(${(left * window.innerHeight * 0.2).toFixed(1)}px)` : "";
        hero.style.opacity = 1 - left;
    }
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

// ---------- Copy buttons (project links) ----------
const toast = document.querySelector("#toast");
let toastTimer;

function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
}

async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }
    // Fallback for pages opened over http or from a local file
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    if (!copied) throw new Error("copy failed");
}

document.querySelectorAll("[data-copy]").forEach(btn => {
    btn.addEventListener("click", async () => {
        try {
            await copyText(btn.dataset.copy);
            showToast("Copied: " + btn.dataset.copy);
        } catch (e) {
            showToast("Could not copy, please copy it manually");
        }
    });
});

// ---------- Ask me: terminal ----------
// Each answer is a list of lines. A line is text, or a list mixing text and [label, address] links.
const EMAIL_LINE = ["Email     ", ["votuanhuy2910@gmail.com", "mailto:votuanhuy2910@gmail.com"]];
const PHONE_LINE = ["Phone     ", ["+84 789 833 953", "tel:+84789833953"]];
const CV = "assets/pdf/VO-TUAN-HUY-TopCV-NEW.pdf";
const COMMANDS = {
    help: () => ["Commands: " + Object.keys(COMMANDS).join(", ")],
    skills: () => [
        ...[...document.querySelectorAll(".stat")].map(el => ({
            bar: el.querySelector("span").textContent,
            level: parseInt(el.querySelector("b").textContent, 10),
            color: el.style.getPropertyValue("--key"),
        })),
        "Also: " + [...document.querySelectorAll(".skill-list li")].map(li => li.textContent).join(", "),
    ],
    experience: () => [...document.querySelectorAll(".job")].map(job =>
        `${job.querySelector(".when").textContent}\n${job.querySelector("h3").textContent}, ${job.querySelector(".company").textContent}`),
    education: () => ["Ho Chi Minh City University of Education", ...[...document.querySelectorAll(".stair")].map(step =>
        `${step.querySelector("p").textContent.padEnd(13)}${step.querySelector("h3").textContent}`)],
    projects: () => [...document.querySelectorAll(".project")].map(card => {
        const url = card.querySelector(".project-links a").href;
        return [card.querySelector("h3").textContent.padEnd(16), [new URL(url).host, url]];
    }),
    contact: () => [EMAIL_LINE, PHONE_LINE,
        ["GitHub    ", ["votuanhuy2910", "https://github.com/votuanhuy2910"]],
        ["Facebook  ", ["tuanhuy.2910", "https://www.facebook.com/tuanhuy.2910"]]],
    cv: () => [["Here it is: ", ["Download CV", CV]]],
    hire: () => ["Good choice. I'm open to front-end developer roles and freelance web projects.", EMAIL_LINE, PHONE_LINE, ["CV        ", ["Download CV", CV]]],
    theme: () => {
        themeToggle.click();
        return [`Switched to the ${root.dataset.theme} theme.`];
    },
    clear: () => [],
};
const log = document.querySelector("#log");
const commandInput = document.querySelector("#command");
const past = [];
let pastIndex = 0;
let finishTyping = null;

function buildLine(line) {
    const p = document.createElement("p");
    if (line.bar) {
        p.className = "bar-line";
        p.style.setProperty("--key", line.color);
        p.style.setProperty("--level", line.level);
        const name = document.createElement("span"), value = document.createElement("span");
        name.textContent = line.bar;
        value.textContent = `${line.level}%`;
        p.append(name, document.createElement("i"), value);
        return p;
    }
    [].concat(line).forEach(part => {
        if (!Array.isArray(part)) return p.append(part);
        const a = document.createElement("a");
        [a.textContent, a.href] = part;
        if (part[1] === CV) a.download = "";
        else if (part[1].startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
        p.append(a);
    });
    return p;
}

// Type the lines out, nudging the 3D keyboard along the way
function typeOut(lines) {
    finishTyping?.();
    const items = lines.map(p => {
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push({ node: walker.currentNode, text: walker.currentNode.data });
        return { p, nodes };
    });
    const showAll = () => {
        items.forEach(({ p, nodes }) => {
            nodes.forEach(n => { n.node.data = n.text; });
            log.append(p);
        });
        log.scrollTop = log.scrollHeight;
    };
    if (reduceMotion) return showAll();

    const queue = items.flatMap(({ p, nodes }) => nodes.map((n, i) => ({ ...n, line: i === 0 ? p : null })));
    items.forEach(({ nodes }) => nodes.forEach(n => { n.node.data = ""; }));
    let at = 0, chars = 0, last = performance.now(), beat = 0, raf;
    finishTyping = () => { cancelAnimationFrame(raf); showAll(); finishTyping = null; };
    const tick = now => {
        chars += (now - last) * 0.14;
        last = now;
        while (at < queue.length) {
            const item = queue[at];
            if (item.line) log.append(item.line);
            item.node.data = item.text.slice(0, Math.floor(chars));
            if (chars < item.text.length) break;
            chars -= item.text.length;
            at++;
        }
        log.scrollTop = log.scrollHeight;
        if (now - beat > 70) {
            beat = now;
            document.dispatchEvent(new CustomEvent("terminal-type"));
        }
        if (at < queue.length) raf = requestAnimationFrame(tick);
        else finishTyping = null;
    };
    raf = requestAnimationFrame(tick);
}

function run(raw) {
    const text = raw.trim();
    if (!text) return;
    past.push(text);
    pastIndex = past.length;
    const name = text.toLowerCase();
    finishTyping?.();
    if (name === "clear") {
        log.replaceChildren();
        return;
    }
    const asked = document.createElement("p");
    asked.className = "asked";
    asked.textContent = `> ${text}`;
    log.append(asked);
    const lines = (Object.hasOwn(COMMANDS, name) ? COMMANDS[name]() : [`Command not found: ${text}. Type help to see what works.`]).map(buildLine);
    document.querySelector("#answer").textContent = lines.map(p => p.textContent).join(". ");
    typeOut(lines);
}

document.querySelector("#prompt").addEventListener("submit", (e) => {
    e.preventDefault();
    run(commandInput.value || commandInput.placeholder);
    commandInput.value = "";
});
document.querySelectorAll("[data-run]").forEach(btn => btn.addEventListener("click", () => run(btn.dataset.run)));
// Arrow keys bring back earlier commands
commandInput.addEventListener("keydown", (e) => {
    const move = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!move || !past.length) return;
    e.preventDefault();
    pastIndex = Math.min(past.length, Math.max(0, pastIndex + move));
    commandInput.value = past[pastIndex] ?? "";
});

// ---------- Project artwork leans towards the pointer ----------
if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".project").forEach(card => {
        const art = card.querySelector(".art");
        let box;
        const lean = (x, y) => { art.style.setProperty("--mx", x); art.style.setProperty("--my", y); };
        card.addEventListener("pointerenter", () => { box = null; });
        card.addEventListener("pointermove", (e) => {
            box ??= { left: card.getBoundingClientRect().left, top: card.getBoundingClientRect().top + window.scrollY, width: card.offsetWidth, height: card.offsetHeight };
            lean(((e.clientX - box.left) / box.width * 2 - 1).toFixed(2), ((e.clientY + window.scrollY - box.top) / box.height * 2 - 1).toFixed(2));
        }, { passive: true });
        card.addEventListener("pointerleave", () => lean(0, 0));
    });
}

// ---------- Age from birthday, and the current year in the footer ----------
const ageEl = document.querySelector("#age");
const birth = new Date(ageEl.dataset.birthday);
const now = new Date();
let age = now.getFullYear() - birth.getFullYear();
const hadBirthday = now.getMonth() > birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
if (!hadBirthday) age--;
ageEl.textContent = age;
document.querySelector("#year").textContent = now.getFullYear();

// ---------- Typing effect on the home section ----------
const typing = document.querySelector(".typing");

if (!reduceMotion) {
    const words = JSON.parse(typing.dataset.words);
    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = true;

    function typeStep() {
        let delay;
        if (deleting) {
            charIndex--;
            delay = 50;
            if (charIndex === 0) {
                deleting = false;
                wordIndex = (wordIndex + 1) % words.length;
                delay = 400;
            }
        } else {
            charIndex++;
            delay = 100;
            if (charIndex === words[wordIndex].length) {
                deleting = true;
                delay = 2000;
            }
        }
        typing.textContent = words[wordIndex].slice(0, charIndex);
        setTimeout(typeStep, delay);
    }

    // Start by showing the first word, then begin cycling
    setTimeout(typeStep, 2500);
}

// ---------- Drifting particles behind the page ----------
const particles = document.querySelector("#particles");
const ctx = particles.getContext("2d");
let dots = [];
let lastScroll = window.scrollY;

function sizeParticles() {
    const dpr = 1; // soft dots gain nothing from a sharper, heavier canvas
    particles.width = window.innerWidth * dpr;
    particles.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(110, Math.round(window.innerWidth * window.innerHeight / 13000));
    dots = Array.from({ length: count }, () => {
        const depth = 0.3 + Math.random() * 0.7;
        return {
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            depth,
            vx: (Math.random() - 0.5) * 0.12,
            vy: -0.05 - Math.random() * 0.12,
        };
    });
    if (reduceMotion) drawParticles();
}

function drawParticles() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const scrolled = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = root.dataset.theme === "dark" ? "#ffffff" : "#64748b";
    dots.forEach(d => {
        if (!reduceMotion) {
            d.x = (d.x + d.vx + w) % w;
            d.y = (((d.y + d.vy - scrolled * d.depth * 0.15) % h) + h) % h;
        }
        ctx.globalAlpha = d.depth * 0.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.depth * 1.5, 0, Math.PI * 2);
        ctx.fill();
    });
    if (!reduceMotion) requestAnimationFrame(drawParticles);
}

let particleWidth = 0;
function onParticleResize() {
    // Phones fire resize when the address bar hides; only react to width changes there
    if (window.innerWidth === particleWidth && window.innerHeight * 0.8 < particles.clientHeight) return;
    particleWidth = window.innerWidth;
    sizeParticles();
}
window.addEventListener("resize", onParticleResize);
onParticleResize();
if (reduceMotion) themeToggle.addEventListener("click", drawParticles);
else requestAnimationFrame(drawParticles);

// ---------- Draw heavy effects once while the page loads ----------
// The GPU prepares each effect the first time it is drawn, which would freeze a frame
// mid-scroll. Painting nearly transparent copies up front moves that cost to loading.
window.addEventListener("load", async () => {
    // Decode the pictures now too, instead of when they first scroll into view
    const pictures = [...document.querySelectorAll("main img")];
    pictures.forEach(img => { img.loading = "eager"; });
    await Promise.race([
        Promise.allSettled(pictures.map(img => img.decode())),
        new Promise(done => setTimeout(done, 4000)),
    ]);
    const stage = document.createElement("div");
    stage.className = "warm-up";
    stage.inert = true;
    stage.ariaHidden = "true";
    document.querySelectorAll(".about-panel, .job, .project").forEach(el => {
        const copy = el.cloneNode(true);
        copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
        copy.classList.remove("in");
        stage.append(copy);
    });
    document.body.append(stage);
    topbar.classList.add("scrolled");
    setTimeout(() => stage.querySelectorAll(".reveal").forEach(el => el.classList.add("in")), 100);
    setTimeout(() => {
        stage.remove();
        onScroll();
    }, 1200);
});
