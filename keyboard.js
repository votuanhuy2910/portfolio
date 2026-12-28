// Interactive 3D keyboard.
// Keycap model, sounds and proportions: github.com/Naresh-Khatri/3d-portfolio (MIT),
// see assets/keyboard/LICENSE-3d-portfolio.txt
import * as THREE from "three";
import { GLTFLoader } from "./assets/vendor/three/loaders/GLTFLoader.js";
import { RoomEnvironment } from "./assets/vendor/three/environments/RoomEnvironment.js";
import { ICONS } from "./assets/keyboard/icons.js";

const MINT = "#84dcc6", CORAL = "#ff8d68", CREAM = "#f6eadc", SLATE = "#3b4855";
const NAME = "Vo Tuan Huy";

// Every line below comes from the text of the page itself.
// `code` is the physical key that presses this keycap.
const KEYS = [
    { id: "html", label: "HTML", text: "95%", color: CORAL, code: "Digit1" },
    { id: "css", label: "CSS", text: "80%", color: MINT, code: "Digit2" },
    { id: "js", label: "JavaScript", text: "60%", color: CREAM, code: "Digit3" },
    { id: "uiux", label: "UI/UX Design", text: "75%", color: SLATE, code: "Digit4", glyph: "UI/UX" },
    { id: "react", label: "React", text: "Front-end developer internship", color: SLATE, code: "KeyQ" },
    { id: "flutter", label: "Flutter", text: "(2020 - 2021)", color: CREAM, code: "KeyW" },
    { id: "php", label: "PHP", text: "(2021 - 2022)", color: SLATE, code: "KeyE" },
    { id: "cpp", label: "C++", text: "(2018 - 2019)", color: CORAL, code: "KeyR" },
    { id: "csharp", label: "C#", text: "(2018 - 2019)", color: SLATE, code: "KeyA" },
    { id: "v", label: NAME, text: "Front-end developer", color: MINT, code: "KeyS", glyph: "V" },
    { id: "t", label: NAME, text: "Front-end developer", color: MINT, code: "KeyD", glyph: "T" },
    { id: "h", label: NAME, text: "Front-end developer", color: MINT, code: "KeyF", glyph: "H" },
];
const COLS = 4, ROWS = 3;
// Proportions of keycaps.glb, in key widths
const PITCH = 1.04468, KEY_Y = 1.21117, LOGO_Y = 0.13985, TRAVEL = 0.42;
const BOARD_W = (COLS - 1) * PITCH + 1.96, BOARD_D = (ROWS - 1) * PITCH + 1.96;

const POSES = {
    hero: { yaw: -0.42, tilt: 0.1 },
    skills: { yaw: -0.16, tilt: 0.34 },
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.querySelector("#keyboard");
const readout = document.querySelector("#readout");
const slots = [...document.querySelectorAll(".kb-slot")];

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
    g.fillStyle = key.color === SLATE ? "#ffffff" : "#1d262d";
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
    const material = new THREE.MeshStandardMaterial({ color: "#1f2830", roughness: 0.55 });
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
        new THREE.MeshStandardMaterial({ color: "#11171b", roughness: 0.85 }));
    plate.position.y = 0.2;
    [rim, plate].forEach(m => { m.castShadow = m.receiveShadow = true; group.add(m); });
    return group;
}

async function start() {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;

    const [gltf] = await Promise.all([
        new GLTFLoader().loadAsync("assets/keyboard/keycaps.glb"),
        // Legends are drawn with the display font; carry on without it if it is slow
        Promise.race([
            document.fonts.load("700 100px Unbounded", "VTHUIX/").catch(() => {}),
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
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 });
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 4;
    const rimLight = new THREE.DirectionalLight(MINT, 1.1);
    scene.add(sun, sun.target, rimLight, rimLight.target);

    const board = new THREE.Group();
    const layout = new THREE.Group();
    layout.position.y = -0.65;
    layout.add(buildCase());
    board.add(layout);
    board.visible = false;
    scene.add(board);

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
        cap.userData.index = i;
        // y/v: spring state; drop: height left to fall during the intro
        return { key, cap, y: 0, v: 0, down: false, drop: reduceMotion ? 0 : 5 + i * 0.9 };
    });

    // ---------- Input ----------
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const look = { x: 0, y: 0 };
    const meshes = caps.map(c => c.cap);
    const bars = Object.fromEntries([...document.querySelectorAll(".progress[data-key]")].map(el => [el.dataset.key, el]));
    let shown = null;
    let hovered = null;

    function show(item) {
        if (shown === item) return;
        if (shown) bars[shown.key.id]?.classList.remove("lit");
        shown = item;
        readout.children[0].textContent = item ? item.key.label : "";
        readout.children[1].textContent = item ? item.key.text : "Hover, tap, or press a key";
        if (item) bars[item.key.id]?.classList.add("lit");
    }
    readout.children[1].textContent = "Hover, tap, or press a key";

    function hit(e) {
        // The canvas sits behind the page, so ignore anything over real content
        if (!board.visible || !(e.target instanceof Element) || document.body.classList.contains("menu-open")) return null;
        if (e.target.closest("a, button, p, h1, h2, h3, .topbar, .progress")) return null;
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
        look.x = e.clientX / window.innerWidth * 2 - 1;
        look.y = e.clientY / window.innerHeight * 2 - 1;
        hovered = hit(e);
        document.body.classList.toggle("key-hover", Boolean(hovered));
        if (hovered) show(hovered);
    });
    window.addEventListener("pointerdown", (e) => {
        const item = e.button === 0 && hit(e);
        if (item) press(item);
    });
    const releasePointer = () => caps.forEach(c => { if (!c.byKeyboard) release(c); });
    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);

    window.addEventListener("keydown", (e) => {
        if (!board.visible || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.body.classList.contains("menu-open")) return;
        const item = caps.find(c => c.key.code === e.code);
        if (!item) return;
        item.byKeyboard = true;
        press(item);
    });
    window.addEventListener("keyup", (e) => {
        const item = caps.find(c => c.key.code === e.code);
        if (item) { release(item); item.byKeyboard = false; }
    });
    window.addEventListener("blur", () => caps.forEach(c => { release(c); c.byKeyboard = false; }));

    // Hovering a skill bar presses its keycap, and the other way round
    Object.entries(bars).forEach(([id, el]) => {
        const item = caps.find(c => c.key.id === id);
        el.addEventListener("pointerenter", () => { item.nudge = true; show(item); });
        el.addEventListener("pointerleave", () => { item.nudge = false; });
    });

    // ---------- Render loop ----------
    let width = 0, height = 0;
    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    const lookNow = { x: 0, y: 0 };
    const turn = new THREE.Quaternion(), spin = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0);
    let last = performance.now();
    let elapsed = 0;

    // The board follows whichever empty .kb-slot is on screen
    function visibleSlot() {
        return slots
            .map(el => ({ el, box: el.getBoundingClientRect() }))
            .find(({ box }) => box.height && box.bottom > -120 && box.top < height + 120);
    }

    function frame(now) {
        const dt = Math.min(0.033, (now - last) / 1000);
        last = now;
        const slot = visibleSlot();
        if (!slot) {
            if (board.visible) {
                board.visible = false;
                document.body.classList.remove("key-hover");
                renderer.clear();
            }
            return;
        }
        board.visible = true;
        elapsed += dt;

        const { box } = slot;
        const pose = POSES[slot.el.dataset.pose];
        const unitsPerPx = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / height;
        const cx = box.left + box.width / 2 - width / 2;
        const cy = height / 2 - (box.top + box.height / 2);
        const idle = reduceMotion ? 0 : 1;
        board.position.set(0, 0, 0)
            .addScaledVector(right, cx * unitsPerPx)
            .addScaledVector(up, cy * unitsPerPx + Math.sin(elapsed * 1.1) * 0.06 * idle);
        board.scale.setScalar(Math.min(box.width / 6.4, box.height / 5.2) * unitsPerPx);

        const ease = 1 - Math.exp(-dt * 6);
        lookNow.x += (look.x * idle - lookNow.x) * ease;
        lookNow.y += (look.y * idle - lookNow.y) * ease;
        // Swings round a little as it scrolls through the viewport
        const travel = THREE.MathUtils.clamp(cy / height, -1, 1) * idle;
        turn.setFromAxisAngle(right, pose.tilt + lookNow.y * 0.1);
        spin.setFromAxisAngle(yAxis, pose.yaw + lookNow.x * 0.18 + travel * 0.9);
        board.quaternion.copy(turn).multiply(spin);

        sun.target.position.copy(board.position);
        sun.position.copy(board.position).add(new THREE.Vector3(-6, 13, 3));
        rimLight.target.position.copy(board.position);
        rimLight.position.copy(board.position).add(new THREE.Vector3(7, 4, -7));

        caps.forEach((c, i) => {
            if (c.drop > 0) c.drop = Math.max(0, c.drop - dt * 11);
            const wave = Math.max(0, Math.sin(elapsed * 1.4 - (i % COLS) * 0.5 - Math.floor(i / COLS) * 0.7) - 0.75) * -0.35 * idle;
            const target = c.down ? -TRAVEL : c === hovered || c.nudge ? -0.2 : wave;
            const steps = 4;
            for (let s = 0; s < steps; s++) {
                c.v += ((target - c.y) * 620 - c.v * 30) * dt / steps;
                c.y += c.v * dt / steps;
            }
            if (reduceMotion) c.y = target;
            const p = Math.min(1, c.drop / 5);
            c.cap.position.y = KEY_Y + c.y + p * p * 5;
            c.cap.scale.setScalar(Math.max(0.001, 1 - p));
        });
        renderer.render(scene, camera);
    }
    renderer.setAnimationLoop(frame);

    canvas.addEventListener("webglcontextlost", () => {
        renderer.setAnimationLoop(null);
        board.visible = false;
        fallback();
    });
}
