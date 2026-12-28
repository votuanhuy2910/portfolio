const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Full-screen menu ----------
const menuToggle = document.querySelector("#menu-toggle");
const menu = document.querySelector("#menu");
const navLinks = menu.querySelectorAll(".navbar a");
const main = document.querySelector("main");

function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    menu.inert = !open;
    main.inert = open;
    menuToggle.setAttribute("aria-expanded", open);
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

menuToggle.addEventListener("click", () => setMenu(menu.inert));
navLinks.forEach(link => link.addEventListener("click", () => setMenu(false)));
document.querySelector(".logo").addEventListener("click", () => setMenu(false));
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
    themeToggle.classList.toggle("fa-sun", theme === "dark");
    themeToggle.classList.toggle("fa-moon", theme === "light");
    themeToggle.title = `Switch to ${next} theme`;
    themeToggle.setAttribute("aria-label", themeToggle.title);
    themeColor.content = theme === "dark" ? "#0b1014" : "#fcf2e8";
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
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

// ---------- Scroll state: top bar, active link, timeline fill ----------
const topbar = document.querySelector(".topbar");
const timeline = document.querySelector("#timeline");
const linked = [...navLinks].map(link => ({ link, section: document.querySelector(link.hash) }));

function onScroll() {
    topbar.classList.toggle("scrolled", window.scrollY > 40);

    let current = linked[0];
    linked.forEach(item => {
        if (item.section.getBoundingClientRect().top <= window.innerHeight * 0.4) current = item;
    });
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 4) current = linked[linked.length - 1];
    navLinks.forEach(link => link.classList.toggle("active", link === current.link));

    const box = timeline.getBoundingClientRect();
    const progress = (window.innerHeight * 0.65 - box.top) / box.height;
    timeline.style.setProperty("--fill-line", Math.min(1, Math.max(0, progress)));
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

// ---------- Copy buttons (project links, email, phone) ----------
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
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    ctx.fillStyle = root.dataset.theme === "dark" ? "#c4e6dc" : "#8a7a68";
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
