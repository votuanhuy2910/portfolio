const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Smooth wheel scrolling (Lenis): each wheel notch glides instead of jumping ----------
const lenis = !reduceMotion && window.Lenis ? new Lenis({
    autoRaf: true,
    duration: 2,
    anchors: true,
    // Let the menu and a long message scroll on their own
    prevent: node => node.id === "menu" || (node.tagName === "TEXTAREA" && node.scrollHeight > node.clientHeight),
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
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

// ---------- Scroll state: top bar, active link ----------
const topbar = document.querySelector(".topbar");
const pinned = [...document.querySelectorAll(".heading")]
    .filter(el => getComputedStyle(el).position === "sticky" && el.nextElementSibling)
    .map(el => ({ el, next: el.nextElementSibling }))
    .filter(item => !item.next.classList.contains("sr-only"));
const linked = [...navLinks].map(link => ({ link, section: document.querySelector(link.hash) }));

function onScroll() {
    topbar.classList.toggle("scrolled", window.scrollY > 40);

    let current = linked[0];
    linked.forEach(item => {
        if (item.section.getBoundingClientRect().top <= window.innerHeight * 0.4) current = item;
    });
    if (window.scrollY + window.innerHeight >= root.scrollHeight - 4) current = linked[linked.length - 1];
    navLinks.forEach(link => link.classList.toggle("active", link === current.link));

    // Fade a pinned title while its cards slide over it, so it never shows in the gaps
    pinned.forEach(({ el, next }) => {
        const box = el.getBoundingClientRect();
        const left = (next.getBoundingClientRect().top - box.top) / box.height;
        el.style.opacity = Math.min(1, Math.max(0, left));
    });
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

// ---------- Contact form: the site has no server, so hand the message to the visitor's email app ----------
document.querySelector("#contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const subject = `Portfolio message from ${data.get("name")}`;
    const body = `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`.replace(/\r?\n/g, "\r\n");
    window.location.href = `mailto:votuanhuy2910@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showToast("Opening your email app...");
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
window.addEventListener("load", () => {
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
