const menu = document.querySelector("#menu-bars");
const header = document.querySelector("header");
const navLinks = document.querySelectorAll("header .navbar a");
const sections = document.querySelectorAll("section[id]");

function toggleMenu() {
    menu.classList.toggle("fa-times");
    header.classList.toggle("active");
}

menu.addEventListener("click", toggleMenu);
onKeyActivate(menu, toggleMenu);

// Close the mobile menu after choosing a link
navLinks.forEach(link => link.addEventListener("click", () => {
    menu.classList.remove("fa-times");
    header.classList.remove("active");
}));

// Highlight the menu item of the section in view
window.addEventListener("scroll", () => {
    menu.classList.remove("fa-times");
    header.classList.remove("active");

    const top = window.scrollY;
    sections.forEach(sec => {
        const offset = sec.offsetTop - 150;
        const height = sec.offsetHeight;

        if (top >= offset && top < offset + height) {
            const current = document.querySelector(`header .navbar a[href="#${sec.id}"]`);
            if (!current) return;
            navLinks.forEach(link => link.classList.remove("active"));
            current.classList.add("active");
        }
    });
});

// Custom cursor: only on devices with a real mouse
const cursor1 = document.querySelector(".cursor-1");
const cursor2 = document.querySelector(".cursor-2");
const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (hasMouse) {
    window.addEventListener("mousemove", (e) => {
        document.body.classList.add("cursor-ready");
        cursor1.style.top = e.clientY + "px";
        cursor1.style.left = e.clientX + "px";
        cursor2.style.top = e.clientY + "px";
        cursor2.style.left = e.clientX + "px";
    });

    document.addEventListener("mouseleave", () => document.body.classList.remove("cursor-ready"));

    const hoverTargets = "a, button, [role='button']";
    document.addEventListener("mouseover", (e) => {
        if (e.target.closest(hoverTargets)) {
            cursor1.classList.add("active");
            cursor2.classList.add("active");
        }
    });
    document.addEventListener("mouseout", (e) => {
        if (e.target.closest(hoverTargets)) {
            cursor1.classList.remove("active");
            cursor2.classList.remove("active");
        }
    });
}

// Show / hide project descriptions
document.querySelectorAll(".portfolio .toggle-desc").forEach(btn => {
    btn.addEventListener("click", () => {
        const description = btn.closest(".box").querySelector(".description");
        const shown = description.classList.toggle("active");
        btn.classList.toggle("fa-eye", shown);
        btn.classList.toggle("fa-eye-slash", !shown);
        btn.setAttribute("aria-pressed", shown);
        btn.title = shown ? "Hide description" : "Show description";
        btn.setAttribute("aria-label", btn.title);
    });
});

// Background color picker, remembered between visits
const themeToggler = document.querySelector("#theme-toggler");
const toggle = document.querySelector(".theme");
const bg = document.querySelector(".bg");
const BG_KEY = "portfolio-bg";

function toggleThemePicker() {
    toggle.classList.toggle("active");
    bg.classList.toggle("active");
}

themeToggler.addEventListener("click", toggleThemePicker);
onKeyActivate(themeToggler, toggleThemePicker);

function setBackground(value) {
    document.body.style.background = value;
    try { localStorage.setItem(BG_KEY, value); } catch (e) { /* storage blocked */ }
}

document.querySelectorAll(".bg span").forEach(color => {
    const pick = () => setBackground(color.style.background);
    color.addEventListener("click", pick);
    onKeyActivate(color, pick);
});

try {
    const savedBg = localStorage.getItem(BG_KEY);
    if (savedBg) document.body.style.background = savedBg;
} catch (e) { /* storage blocked */ }

// Copy buttons (project links, email, phone)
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
    document.execCommand("copy");
    area.remove();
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

// Skill bars fill up when they scroll into view
const bars = document.querySelectorAll(".skills .bar span[data-percent]");
if ("IntersectionObserver" in window) {
    const barObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.width = entry.target.dataset.percent + "%";
                barObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    bars.forEach(bar => barObserver.observe(bar));
} else {
    bars.forEach(bar => bar.style.width = bar.dataset.percent + "%");
}

// Age from birthday, and the current year in the footer
const ageEl = document.querySelector("#age");
if (ageEl) {
    const birth = new Date(ageEl.dataset.birthday);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const hadBirthday = now.getMonth() > birth.getMonth() ||
        (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
    if (!hadBirthday) age--;
    ageEl.textContent = age;
}

document.querySelector("#year").textContent = new Date().getFullYear();

// Let Enter / Space activate elements that act as buttons
function onKeyActivate(el, handler) {
    el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handler();
        }
    });
}
