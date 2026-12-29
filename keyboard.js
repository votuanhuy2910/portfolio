// Interactive 3D keyboard.
// Keycap model, sounds and proportions: github.com/Naresh-Khatri/3d-portfolio (MIT),
// see assets/keyboard/LICENSE-3d-portfolio.txt
import * as THREE from "three";
import { GLTFLoader } from "./assets/vendor/three/loaders/GLTFLoader.js";
import { RoomEnvironment } from "./assets/vendor/three/environments/RoomEnvironment.js";
import { ICONS } from "./assets/keyboard/icons.js";

const DARK = "#23262c", WHITE = "#e9ecf2";
const NAME = "Vo Tuan Huy";

// Every line below comes from the page text or the CV.
// `code` is the physical key that presses this keycap.
const KEYS = [
    { id: "html", label: "HTML", text: "95%", color: "#e8501f", code: "Digit1" },
    { id: "css", label: "CSS", text: "80%", color: "#0a78c8", code: "Digit2" },
    { id: "js", label: "JavaScript", text: "60%", color: "#e59a00", code: "Digit3" },
    { id: "uiux", label: "UI/UX Design", text: "75%", color: "#d9528f", code: "Digit4", glyph: "UI/UX" },
    { id: "react", label: "React", text: "Front-end internship", color: "#06a3bd", code: "KeyQ" },
    { id: "laravel", label: "Laravel", text: "E-commerce website", color: "#e5301f", code: "KeyW" },
    { id: "github", label: "GitHub", text: "votuanhuy2910", color: DARK, code: "KeyE" },
    { id: "flutter", label: "Flutter", text: "Mobile internship", color: "#0a8fe0", code: "KeyR" },
    { id: "php", label: "PHP", text: "2021 - 2022", color: "#6a5fc4", code: "KeyA" },
    { id: "mysql", label: "MySQL", text: "E-commerce website", color: "#0b6b86", code: "KeyS" },
    { id: "csharp", label: "C#", text: "2018 - 2019", color: "#16903c", code: "KeyD" },
    { id: "cpp", label: "C++", text: "2018 - 2019", color: "#e07a10", code: "KeyF" },
    { id: "v", label: NAME, text: "Front-end developer", color: WHITE, code: "KeyZ", glyph: "V" },
    { id: "t", label: NAME, text: "Front-end developer", color: WHITE, code: "KeyX", glyph: "T" },
    { id: "h", label: NAME, text: "Front-end developer", color: WHITE, code: "KeyC", glyph: "H" },
    { id: "vscode", label: "VS Code", text: "Code editor", color: "#0a78c8", code: "KeyV" },
];
const FOLLOW = 8; // how quickly the board catches up with the scroll position
const COLS = 4, ROWS = 4;
const TITLE = "Explore my skills", HINT = "Hover, tap, or press a key";
// Proportions of keycaps.glb, in key widths
const PITCH = 1.04468, KEY_Y = 1.21117, LOGO_Y = 0.13985, TRAVEL = 0.42;
const BOARD_W = (COLS - 1) * PITCH + 1.96, BOARD_D = (ROWS - 1) * PITCH + 1.96;

// Where the board sits while each section is on screen.
// x, y: board centre as a share of the viewport; size: board width, as a share of the
// smaller of viewport width and 1.6 x viewport height; angles in radians.
// dim: 1 fades and blurs the board behind sections with cards to read.
const POSES = {
    home: { x: 0.7, y: 0.51, size: 0.29, yaw: -0.3, tilt: 0.3, roll: -0.12, spin: 1 },
    about: { x: 0.815, y: 0.54, size: 0.215, yaw: -Math.PI * 1.8, tilt: 0.25, roll: 0 },
    skills: { x: 0.51, y: 0.585, size: 0.32, yaw: -Math.PI * 1.75, tilt: 0.1, roll: 0, text: 1 },
    exp: { x: 0.52, y: 0.58, size: 0.36, yaw: -Math.PI * 1.75, tilt: 0.1, roll: 0, dim: 1 },
    edu: { x: 0.5, y: 0.58, size: 0.36, yaw: -Math.PI * 2.15, tilt: 0.1, roll: 0, dim: 1 },
    portfolio: { x: 0.5, y: 0.5, size: 0.33, yaw: -Math.PI * 2.2, tilt: 0.1, roll: 0 },
    ask: { x: 0.79, y: 0.66, size: 0.22, yaw: -Math.PI * 2.12, tilt: 0.05, roll: 0, float: 1 },
};
const SMALL_POSES = {
    home: { x: 0.5, y: 0.77, size: 0.46 },
    about: { x: 0.5, y: 0.6, size: 0.5 },
    skills: { x: 0.52, y: 0.6, size: 0.5 },
    exp: { x: 0.54, y: 0.52, size: 0.52 },
    edu: { x: 0.5, y: 0.52, size: 0.52 },
    portfolio: { x: 0.5, y: 0.42, size: 0.54 },
    ask: { x: 0.5, y: 0.6, size: 0.5 },
};

// Timings below follow the original 3d-portfolio motion
const backInOut = p => {
    const s = 1.70158 * 1.525;
    p *= 2;
    return p < 1 ? p * p * ((s + 1) * p - s) / 2 : ((p - 2) * (p - 2) * ((s + 1) * (p - 2) + s) + 2) / 2;
};
const easeOut = p => 1 - (1 - p) * (1 - p);
const elasticOut = (p, period) => p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2 ** (-10 * p) * Math.sin((p - period / 4) * 2 * Math.PI / period);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.querySelector("#keyboard");
const readout = document.querySelector("#readout");
const sections = Object.keys(POSES).map(id => document.getElementById(id));

start().catch(err => {
    console.warn("3D keyboard unavailable:", err);
    fallback();
});

function fallback() {
    document.documentElement.classList.add("no-3d");
    canvas.hidden = true;
}

function legend(key) {
    const size = 256;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    g.fillStyle = key.color === WHITE ? "#16181d" : "#ffffff";
    if (key.glyph) {
        g.font = `700 ${key.glyph.length > 1 ? 74 : 190}px Unbounded, sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(key.glyph, size / 2, size / 2 + 6, size - 8);
    } else {
        g.scale(size / 24, size / 24);
        g.fill(new Path2D(ICONS[key.id]));
    }
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

function roundedRect(path, w, d, r) {
    const x = w / 2, y = d / 2;
    path.moveTo(-x + r, -y);
    path.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0);
    path.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
    path.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
    path.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    return path;
}

function buildCase() {
    const material = new THREE.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.6 });
    const group = new THREE.Group();
    const bevel = 0.07;
    const shape = roundedRect(new THREE.Shape(), BOARD_W - bevel * 2, BOARD_D - bevel * 2, 0.3);
    const opening = [(COLS - 1) * PITCH + 1.16 + bevel * 2, (ROWS - 1) * PITCH + 1.16 + bevel * 2];
    shape.holes.push(roundedRect(new THREE.Path(), ...opening, 0.14));
    const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
        depth: 0.77 - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12,
    }), material);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = bevel;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(opening[0], 0.3, opening[1]),
        new THREE.MeshStandardMaterial({ color: "#0e0f11", roughness: 0.85 }));
    plate.position.y = 0.2;
    [rim, plate].forEach(m => { m.castShadow = m.receiveShadow = true; group.add(m); });
    return group;
}

async function start() {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.NeutralToneMapping;

    const [gltf] = await Promise.all([
        new GLTFLoader().loadAsync("assets/keyboard/keycaps.glb"),
        // Legends are drawn with the display font; carry on without it if it is slow
        Promise.race([
            Promise.all([
                document.fonts.load("700 100px Unbounded", "VTHUIX/"),
                document.fonts.load("500 100px 'Space Grotesk'", "abc"),
            ]).catch(() => {}),
            new Promise(done => setTimeout(done, 2500)),
        ]),
    ]);
    let capGeometry;
    gltf.scene.traverse(o => { if (o.isMesh && !capGeometry) capGeometry = o.geometry; });

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(26, 1, 1, 80);
    camera.position.set(0, 14, 17);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const distance = camera.position.length();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);

    const sun = new THREE.DirectionalLight("#fff4e8", 2.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 4;
    const rimLight = new THREE.DirectionalLight("#c9d8ff", 1);
    scene.add(sun, sun.target, rimLight, rimLight.target);

    const board = new THREE.Group();
    const layout = new THREE.Group();
    layout.position.y = -0.65;
    layout.add(buildCase());
    board.add(layout);
    scene.add(board);

    // Raised lettering that lies along the back edge of the board
    // Each line is drawn and sent to the GPU once per theme, so pointing at a key only swaps textures
    const letters = new Map();
    function lettering(key) {
        const light = document.documentElement.dataset.theme === "light";
        const id = `${light}-${key ? key.id : ""}`;
        if (letters.has(id)) return letters.get(id);
        const c = document.createElement("canvas");
        c.width = 1024;
        c.height = 256;
        const g = c.getContext("2d");
        g.textAlign = "center";
        g.fillStyle = light ? "#20242c" : "#f4f6fa";
        g.font = "700 90px Unbounded, sans-serif";
        g.fillText(key ? key.label : TITLE, 512, 118, 1000);
        g.fillStyle = light ? "#4a5568" : "#c3cad6";
        g.font = "500 62px 'Space Grotesk', sans-serif";
        g.fillText(key ? key.text : HINT, 512, 210, 1000);
        const texture = new THREE.CanvasTexture(c);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        renderer.initTexture(texture);
        letters.set(id, texture);
        return texture;
    }
    const prepareLetters = () => [null, ...KEYS].forEach(lettering);
    prepareLetters();
    const textGeometry = new THREE.PlaneGeometry(6, 1.5).rotateX(-Math.PI / 2);
    const LAYERS = 9;
    const textLayers = Array.from({ length: LAYERS }, (_, i) => {
        const top = i === LAYERS - 1;
        const layer = new THREE.Mesh(textGeometry, new THREE.MeshBasicMaterial({
            map: lettering(null), transparent: true, depthWrite: false, toneMapped: false,
            color: top ? "#ffffff" : "#8b8f98",
        }));
        layer.position.set(0, 0.75 + i * 0.012, -BOARD_D / 2 - 0.95);
        layer.renderOrder = 10 + i;
        layout.add(layer);
        return layer;
    });
    const legendGeometry = new THREE.PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2);
    const caps = KEYS.map((key, i) => {
        const cap = new THREE.Mesh(capGeometry, new THREE.MeshPhysicalMaterial({
            color: key.color, roughness: 0.36, clearcoat: 0.15, clearcoatRoughness: 0.4,
        }));
        cap.castShadow = cap.receiveShadow = true;
        cap.position.set((i % COLS - (COLS - 1) / 2) * PITCH, KEY_Y, (Math.floor(i / COLS) - (ROWS - 1) / 2) * PITCH);
        const art = new THREE.Mesh(legendGeometry, new THREE.MeshStandardMaterial({
            map: legend(key), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2,
        }));
        art.position.y = LOGO_Y;
        cap.add(art);
        layout.add(cap);
        // y/v: spring state; drop: height left to fall during the intro
        return { key, cap, y: 0, v: 0, phase: i * 2.4, delay: (i * 7 % 16) * 0.25, height: 0.8 + Math.random() * 0.9, time: 2 + Math.random() * 2, down: false, drop: reduceMotion ? 0 : 5 + i * 0.9 };
    });

    // ---------- Input ----------
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const look = { x: 0, y: 0 };
    // Plain boxes stand in for the detailed keycaps when looking for the key under the pointer
    const hitBox = new THREE.BoxGeometry(1, 0.76, 1).translate(0, -0.25, 0);
    const meshes = caps.map((c, i) => {
        const box = new THREE.Mesh(hitBox);
        box.visible = false;
        box.userData.index = i;
        c.cap.add(box);
        return box;
    });
    const stats = Object.fromEntries([...document.querySelectorAll(".stat")].map(el => [el.dataset.key, el]));
    let moved = null; // latest mouse position, looked up once per frame
    let shown = null;
    let hovered = null;

    function show(item) {
        if (shown === item) return;
        shown = item;
        letter();
        readout.textContent = item ? `${item.key.label}: ${item.key.text}` : "";
    }
    function letter() {
        const map = lettering(shown?.key ?? null);
        textLayers.forEach(layer => { layer.material.map = map; });
    }
    new MutationObserver(() => { prepareLetters(); letter(); })
        .observe(document.documentElement, { attributeFilter: ["data-theme"] });

    function hit(e) {
        // The canvas sits behind the page, so ignore anything over real content
        if (!(e.target instanceof Element) || document.body.classList.contains("menu-open")) return null;
        if (e.target.closest("a, button, p, h1, h2, h3, .topbar, .panel, .project, .stat, .credits")) return null;
        pointer.set(e.clientX / window.innerWidth * 2 - 1, 1 - e.clientY / window.innerHeight * 2);
        ray.setFromCamera(pointer, camera);
        const found = ray.intersectObjects(meshes, false)[0];
        return found ? caps[found.object.userData.index] : null;
    }

    let audio;
    const sounds = {};
    async function play(name) {
        try {
            audio ??= new AudioContext();
            sounds[name] ??= fetch(`assets/keyboard/${name}.mp3`).then(r => r.arrayBuffer()).then(b => audio.decodeAudioData(b));
            const source = audio.createBufferSource();
            const gain = audio.createGain();
            gain.gain.value = 0.35;
            source.buffer = await sounds[name];
            source.connect(gain).connect(audio.destination);
            source.start();
        } catch (e) { /* sound is optional */ }
    }

    function press(item) {
        if (item.down) return;
        item.down = true;
        show(item);
        play("press");
    }
    function release(item) {
        if (!item.down) return;
        item.down = false;
        play("release");
    }

    window.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        look.x = e.clientX / width * 2 - 1;
        look.y = e.clientY / height * 2 - 1;
        moved = { target: e.target, clientX: e.clientX, clientY: e.clientY };
    }, { passive: true });
    function hover(item) {
        if (item === hovered) return;
        hovered = item;
        document.body.classList.toggle("key-hover", Boolean(item));
        if (item) show(item);
    }
    window.addEventListener("scroll", () => { moved = null; hover(null); }, { passive: true });
    // Pointing at a percentage dips its keycap
    Object.entries(stats).forEach(([id, el]) => {
        const item = caps.find(c => c.key.id === id);
        el.addEventListener("pointerenter", () => { item.nudge = true; show(item); });
        el.addEventListener("pointerleave", () => { item.nudge = false; });
    });
    window.addEventListener("pointerdown", (e) => {
        const item = e.button === 0 && hit(e);
        if (item) press(item);
    });
    const releasePointer = () => caps.forEach(c => { if (!c.byKeyboard) release(c); });
    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);

    // Typing in the terminal moves some keycap for every key; elsewhere only the mapped ones
    function keyFor(e) {
        const mapped = caps.find(c => c.key.code === e.code);
        if (mapped || e.target.id !== "command" || !e.code) return mapped;
        return caps[[...e.code].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % caps.length];
    }
    // The terminal writes its answers on the board
    document.addEventListener("terminal-type", () => {
        caps[Math.floor(Math.random() * caps.length)].v -= 9;
    });

    window.addEventListener("keydown", (e) => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.body.classList.contains("menu-open")) return;
        const item = keyFor(e);
        if (!item) return;
        item.byKeyboard = true;
        press(item);
    });
    window.addEventListener("keyup", (e) => {
        const item = keyFor(e);
        if (item) { release(item); item.byKeyboard = false; }
    });
    window.addEventListener("blur", () => caps.forEach(c => { release(c); c.byKeyboard = false; }));

    // ---------- Render loop ----------
    let width = 0, height = 0;
    // Sharpness steps down on slower machines so motion stays fluid
    const SHARPNESS = [2, 1.5, 1.25, 1, 0.75];
    let level = 0, slow = 0, counted = 0;
    function setQuality() {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, SHARPNESS[level]));
        renderer.setSize(width, height, false);
    }
    function watchSpeed(ms) {
        if (ms > 250) return; // tab was in the background
        counted++;
        if (ms > 22) slow++;
        if (counted < 90) return;
        if (slow > 30) {
            // Skip steps that change nothing on this screen
            const now = Math.min(window.devicePixelRatio || 1, SHARPNESS[level]);
            const next = SHARPNESS.findIndex(s => s < now);
            if (next > 0) { level = next; setQuality(); }
        }
        counted = slow = 0;
    }

    // Section positions are measured when the layout changes, not on every frame
    let tops = [];
    const measure = () => { tops = sections.map(el => el.getBoundingClientRect().top + window.scrollY); };
    new ResizeObserver(measure).observe(document.querySelector("main"));
    measure();

    let dimmed = 0;
    function setDim(amount) {
        const next = Math.round(Math.min(1, Math.max(0, amount)) * 50) / 50;
        if (next === dimmed) return;
        dimmed = next;
        canvas.style.opacity = 1 - next * 0.5;
        canvas.style.filter = next ? `blur(${next * 3}px)` : "";
    }

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        setQuality();
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    const lookNow = { x: 0, y: 0 };
    const spin = new THREE.Quaternion(), lean = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0), zAxis = new THREE.Vector3(0, 0, 1);
    let last = performance.now();
    let elapsed = 0;
    let frames = 0;
    // The first frame draws everything once, so nothing is left to load mid-scroll
    let warmedUp = false;
    let heroTime = 0, contactTime = 0;

    function sectionPose({ id }) {
        return { text: 0, float: 0, spin: 0, dim: 0, ...POSES[id], ...(width <= 860 && SMALL_POSES[id]) };
    }
    // Around the border between two sections the pose follows the scroll position,
    // so the board travels with the page instead of leaving once the border is crossed
    function targetPose() {
        const line = window.scrollY + height * 0.5;
        const band = height * 0.8;
        const next = tops.findIndex(top => top + band / 2 > line);
        if (next === -1) return sectionPose(sections.at(-1));
        const from = sectionPose(sections[Math.max(0, next - 1)]);
        const share = Math.max(0, (line - tops[next]) / band + 0.5);
        const mix = reduceMotion ? Math.round(share) : share * share * (3 - 2 * share);
        const to = sectionPose(sections[next]);
        Object.keys(from).forEach(k => { from[k] += (to[k] - from[k]) * mix; });
        return from;
    }
    const pose = targetPose();
    const speed = Object.fromEntries(Object.keys(pose).map(k => [k, 0]));

    function frame(now) {
        if (warmedUp) watchSpeed(now - last);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        elapsed += dt;
        const idle = reduceMotion ? 0 : 1;

        const goal = targetPose();
        // A spring without bounce: it picks up speed gently, unlike easing that starts at full speed
        Object.keys(pose).forEach(k => {
            if (reduceMotion) { pose[k] = goal[k]; return; }
            speed[k] += ((goal[k] - pose[k]) * FOLLOW * FOLLOW - speed[k] * 2 * FOLLOW) * dt;
            pose[k] += speed[k] * dt;
        });
        setDim(pose.dim);

        // Home: one full turn in 10s, then back again. Ask me: a quarter turn each way in 5s.
        heroTime = pose.spin > 0.02 ? heroTime + dt : 0;
        contactTime = pose.float > 0.02 ? contactTime + dt : 0;
        const heroTurn = heroTime / 10 % 2;
        const contactTurn = contactTime / 5 % 2;
        const turning = idle * (
            pose.spin * Math.PI * 2 * backInOut(heroTurn < 1 ? heroTurn : 2 - heroTurn)
            - pose.float * Math.PI / 2 * (contactTurn < 1 ? easeOut(contactTurn) : 1 - easeOut(contactTurn - 1)));

        const unitsPerPx = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / height;
        board.position.set(0, 0, 0)
            .addScaledVector(right, (pose.x - 0.5) * width * unitsPerPx)
            .addScaledVector(up, (0.5 - pose.y) * height * unitsPerPx + Math.sin(elapsed * 1.1) * 0.06 * idle);
        board.scale.setScalar(pose.size * Math.min(width, height * 1.6) * unitsPerPx / BOARD_W);

        const ease = 1 - Math.exp(-dt * 6);
        lookNow.x += (look.x * idle - lookNow.x) * ease;
        lookNow.y += (look.y * idle - lookNow.y) * ease;
        board.quaternion.setFromAxisAngle(right, pose.tilt + lookNow.y * 0.06);
        lean.setFromAxisAngle(zAxis, pose.roll);
        spin.setFromAxisAngle(yAxis, pose.yaw + turning + lookNow.x * 0.1);
        board.quaternion.multiply(lean).multiply(spin);

        sun.target.position.copy(board.position);
        sun.position.copy(board.position).add(new THREE.Vector3(-6, 13, 3));
        rimLight.target.position.copy(board.position);
        rimLight.position.copy(board.position).add(new THREE.Vector3(7, 4, -7));

        textLayers.forEach(layer => {
            layer.visible = !warmedUp || pose.text > 0.02;
            layer.material.opacity = Math.max(0, pose.text * 1.4 - 0.4);
        });

        caps.forEach((c, i) => {
            if (c.drop > 0) c.drop = Math.max(0, c.drop - dt * 11);
            const wave = Math.max(0, Math.sin(elapsed * 1.4 - (i % COLS) * 0.5 - Math.floor(i / COLS) * 0.7) - 0.75) * -0.35 * idle;
            const target = c.down ? -TRAVEL : c === hovered ? -0.2 : c.nudge ? -TRAVEL : wave;
            const steps = 6;
            for (let s = 0; s < steps; s++) {
                c.v += ((target - c.y) * 620 - c.v * 30) * dt / steps;
                c.y += c.v * dt / steps;
            }
            if (reduceMotion) c.y = target;
            // In the ask-me section the keycaps spring out one after another, sink back and repeat
            const hop = Math.max(0, contactTime - c.delay) / c.time % 2;
            const lift = pose.float * c.height * (reduceMotion ? 1 : hop < 1 ? elasticOut(hop, 0.3) : 2 - hop);
            const p = Math.min(1, c.drop / 5);
            c.cap.position.y = KEY_Y + c.y + p * p * 5 + lift;
            c.cap.rotation.set(
                Math.sin(elapsed * 0.6 + c.phase) * 0.25 * lift,
                Math.cos(elapsed * 0.4 + c.phase) * 0.25 * lift,
                Math.cos(elapsed * 0.7 + c.phase) * 0.25 * lift);
            c.cap.scale.setScalar(Math.max(0.001, 1 - p));
        });
        if (moved) { hover(hit(moved)); moved = null; }
        // Blurred shadows can lag a frame, which halves their cost behind the reading sections
        frames++;
        renderer.shadowMap.needsUpdate = dimmed < 0.5 || frames % 2 === 0;
        renderer.render(scene, camera);
        warmedUp = true;
    }
    renderer.setAnimationLoop(frame);

    canvas.addEventListener("webglcontextlost", () => {
        renderer.setAnimationLoop(null);
        fallback();
    });
}
