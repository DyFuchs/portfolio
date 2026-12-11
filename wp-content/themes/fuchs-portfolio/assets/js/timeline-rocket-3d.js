/**
 * Formações — Cena 3D Disco-Voador Alienígena + Planeta de Pouso + Camada Profunda Desfocada (v3.7.0)
 * - Substitui o foguete por um Disco-Voador 3D metálico/reflexivo (sem giro de 180°)
 * - Luzes perimetrais giratórias e piscantes em onda neon
 * - Trem de pouso retrátil + propulsores de plasma ativados no pouso e na decolagem
 * - Física de inércia suave (spring-damper) responsiva à rolagem da página
 * - Interação: clicar no disco-voador abre a cúpula reflexiva e revela um alienígena verdinho surpreso!
 */
import * as THREE from 'https://esm.sh/three@0.160.0';

function makeEnvMap() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.32, '#a855f7');
    g.addColorStop(0.5, '#f8fafc');
    g.addColorStop(0.62, '#38bdf8');
    g.addColorStop(1, '#09090b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    // Faixas especulares brilhantes para reflexo metálico realista na cúpula e no casco
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(0, 58, 512, 18);
    ctx.fillStyle = 'rgba(204,255,0,0.55)';
    ctx.fillRect(0, 145, 512, 12);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    return tex;
}

function makePlanetTexture(baseHex, bandHex, craterHex) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, baseHex);
    g.addColorStop(0.5, bandHex);
    g.addColorStop(1, baseHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 18; i++) {
        ctx.fillStyle = `rgba(255,255,255,${(Math.random() * 0.06).toFixed(3)})`;
        ctx.fillRect(0, Math.random() * 256, 512, 4 + Math.random() * 14);
    }
    for (let i = 0; i < 42; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 256;
        const r = 4 + Math.random() * 18;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = craterHex;
        ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
}

function createSpiralGalaxy(armCount, particleCount, radius, colorInner, colorOuter) {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const cIn = new THREE.Color(colorInner);
    const cOut = new THREE.Color(colorOuter);

    for (let i = 0; i < particleCount; i++) {
        const r = Math.pow(Math.random(), 1.5) * radius;
        const armAngle = ((i % armCount) / armCount) * Math.PI * 2;
        const spin = r * 1.15;
        const scatter = (Math.random() - 0.5) * 0.5 * (r / radius + 0.25);
        const angle = armAngle + spin + scatter;

        positions[i * 3]     = Math.cos(angle) * r;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 0.2 * (1 - r / radius);
        positions[i * 3 + 2] = Math.sin(angle) * r;

        const mixed = cIn.clone().lerp(cOut, r / radius);
        colors[i * 3]     = mixed.r;
        colors[i * 3 + 1] = mixed.g;
        colors[i * 3 + 2] = mixed.b;
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 0.13,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    return new THREE.Points(geom, mat);
}

function createUfoWithAlien(envMap) {
    const ufo = new THREE.Group();

    // Materiais metálicos de alto brilho e reflexividade
    const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbe4f0,
        metalness: 0.94,
        roughness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMap: envMap,
        envMapIntensity: 1.8,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
        color: 0x1e2235,
        metalness: 0.85,
        roughness: 0.26,
        envMap: envMap,
        envMapIntensity: 1.3,
    });
    const accentTrimMat = new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        emissive: 0x6d28d9,
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.2,
    });
    const domeMat = new THREE.MeshPhysicalMaterial({
        color: 0xa5f3fc,
        metalness: 0.58,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.78,
        envMap: envMap,
        envMapIntensity: 2.4,
        side: THREE.DoubleSide,
    });

    // Casco principal esculpido (disco superior + anel equatorial + barriga inferior)
    const upperHull = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.32, 0.28, 48), chromeMat);
    upperHull.position.y = 0.08;
    ufo.add(upperHull);

    const rimBand = new THREE.Mesh(new THREE.TorusGeometry(1.30, 0.095, 18, 64), gunmetalMat);
    rimBand.rotation.x = Math.PI / 2;
    rimBand.position.y = -0.02;
    ufo.add(rimBand);

    const lowerHull = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 0.54, 0.26, 48), gunmetalMat);
    lowerHull.position.y = -0.15;
    ufo.add(lowerHull);

    const bellyCore = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 14, 40), accentTrimMat);
    bellyCore.rotation.x = Math.PI / 2;
    bellyCore.position.y = -0.27;
    ufo.add(bellyCore);

    // Base interna da cabine (anel luminoso)
    const cockpitRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 14, 48), accentTrimMat);
    cockpitRim.rotation.x = Math.PI / 2;
    cockpitRim.position.y = 0.22;
    ufo.add(cockpitRim);

    const cockpitFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 32), gunmetalMat);
    cockpitFloor.position.y = 0.20;
    ufo.add(cockpitFloor);

    // Anel giratório com 12 luzes piscantes ao redor da nave
    const lightsRing = new THREE.Group();
    lightsRing.position.y = -0.02;
    const rimLights = [];
    const lightColors = [0x38bdf8, 0xccff00, 0xec4899, 0xa855f7];
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const col = lightColors[i % lightColors.length];
        const lMat = new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 1.4,
            roughness: 0.15,
            metalness: 0.2,
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), lMat);
        bulb.position.set(Math.cos(angle) * 1.37, 0, Math.sin(angle) * 1.37);
        lightsRing.add(bulb);
        rimLights.push({ mesh: bulb, mat: lMat, phase: (i / 12) * Math.PI * 2 });
    }
    ufo.add(lightsRing);

    // Cúpula metálica/vidro super reflexiva articulada (abre para trás ao clicar!)
    const domePivot = new THREE.Group();
    domePivot.position.set(0, 0.22, -0.60);
    const domeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.52),
        domeMat
    );
    domeMesh.position.set(0, 0, 0.60);
    domePivot.add(domeMesh);

    // Aro metálico na borda da cúpula
    const domeLip = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.024, 12, 48), chromeMat);
    domeLip.rotation.x = Math.PI / 2;
    domeLip.position.set(0, 0, 0.60);
    domePivot.add(domeLip);
    ufo.add(domePivot);

    // Alienígena verdinho detalhado dentro da cabine!
    const alien = new THREE.Group();
    alien.position.set(0, 0.24, 0);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x15803d, emissiveIntensity: 0.18, roughness: 0.35, metalness: 0.08 });
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.4, metalness: 0.35 });
    const eyeMat  = new THREE.MeshPhysicalMaterial({ color: 0x050508, roughness: 0.04, metalness: 0.2, clearcoat: 1.0 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x09090b });

    // Tronco / traje espacial
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.22, 18), suitMat);
    torso.position.y = 0.10;
    alien.add(torso);

    // Cabeça alienígena estilizada
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.34;
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 24), skinMat);
    cranium.scale.set(1.06, 1.16, 0.96);
    headGroup.add(cranium);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 18), skinMat);
    chin.position.set(0, -0.11, 0.05);
    chin.scale.set(0.95, 0.85, 0.9);
    headGroup.add(chin);

    // Olhos grandes brilhantes (se arregalam quando surpreso!)
    const eyes = [];
    [-1, 1].forEach(s => {
        const eyeWrap = new THREE.Group();
        eyeWrap.position.set(s * 0.082, 0.02, 0.155);
        eyeWrap.rotation.z = s * -0.22;
        eyeWrap.rotation.y = s * 0.25;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), eyeMat);
        eye.scale.set(0.85, 1.25, 0.5);
        eyeWrap.add(eye);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), whiteMat);
        glint.position.set(s * 0.015, 0.025, 0.028);
        eyeWrap.add(glint);
        headGroup.add(eyeWrap);
        eyes.push(eyeWrap);
    });

    // Boca surpresa ("O")
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), mouthMat);
    mouth.position.set(0, -0.105, 0.145);
    mouth.scale.set(0.8, 0.2, 0.5);
    headGroup.add(mouth);

    // 2 Anteninhas luminosas
    [-1, 1].forEach(s => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.14, 8), skinMat);
        ant.position.set(s * 0.09, 0.22, 0);
        ant.rotation.z = s * -0.35;
        headGroup.add(ant);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), new THREE.MeshBasicMaterial({ color: 0xccff00 }));
        tip.position.set(s * 0.125, 0.285, 0);
        headGroup.add(tip);
    });
    alien.add(headGroup);

    // 2 Bracinhos que se levantam de susto!
    const arms = [];
    [-1, 1].forEach(s => {
        const armPivot = new THREE.Group();
        armPivot.position.set(s * 0.15, 0.18, 0.02);
        const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 6, 12), skinMat);
        armMesh.position.set(s * 0.04, -0.07, 0.04);
        armMesh.rotation.z = s * 0.35;
        armPivot.add(armMesh);
        alien.add(armPivot);
        arms.push({ pivot: armPivot, side: s });
    });

    const cockpitLight = new THREE.PointLight(0x4ade80, 0.4, 3);
    cockpitLight.position.set(0, 0.48, 0.2);
    ufo.add(cockpitLight);
    ufo.add(alien);

    // Trem de pouso retrátil (3 pernas articuladas)
    const legs = [];
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        const legPivot = new THREE.Group();
        legPivot.position.set(Math.cos(a) * 0.72, -0.22, Math.sin(a) * 0.72);
        legPivot.rotation.y = -a;

        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.46, 10), chromeMat);
        strut.position.set(0.14, -0.20, 0);
        strut.rotation.z = 0.48;
        legPivot.add(strut);

        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.04, 16), gunmetalMat);
        pad.position.set(0.26, -0.40, 0);
        legPivot.add(pad);

        legPivot.scale.set(0.01, 0.01, 0.01);
        ufo.add(legPivot);
        legs.push(legPivot);
    }

    // Propulsores inferiores de pouso/decolagem (feixe anti-gravidade + 3 jatos)
    const thrusterGroup = new THREE.Group();
    thrusterGroup.position.y = -0.28;

    const beamMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.62, 1.35, 28, 1, true),
        new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.32,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    beamMesh.position.y = -0.65;
    thrusterGroup.add(beamMesh);

    const coreJet = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.85, 20),
        new THREE.MeshBasicMaterial({
            color: 0xccff00,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    coreJet.rotation.x = Math.PI;
    coreJet.position.y = -0.42;
    thrusterGroup.add(coreJet);

    const thrusterLight = new THREE.PointLight(0x38bdf8, 0, 7.5);
    thrusterLight.position.y = -0.35;
    thrusterGroup.add(thrusterLight);
    ufo.add(thrusterGroup);

    // Esfera invisível para detecção fácil de clique na nave (Easter Egg do Alien!)
    const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    ufo.add(hitSphere);

    return {
        ufo, lightsRing, rimLights, domePivot, alien, headGroup, eyes, mouth, arms,
        cockpitLight, legs, thrusterGroup, thrusterLight, hitSphere,
    };
}

function initUfoScene(section) {
    const deepCanvas   = section.querySelector('.js-ft-deep-canvas');
    const rocketCanvas = section.querySelector('.js-ft-rocket-canvas');
    const timeline     = section.querySelector('.js-ft-timeline');
    if (!rocketCanvas || !timeline) return;

    const layout = section.dataset.ftBgLayout || 'left_rocket_right';
    if (layout === 'center_no_rocket') return;

    const pr = Math.min(window.devicePixelRatio || 1, 1.75);
    const envMap = makeEnvMap();

    // Camada 1: Fundo Profundo Desfocado (3 galáxias espirais + 2 planetas parallax)
    const deepRenderer = deepCanvas ? new THREE.WebGLRenderer({ canvas: deepCanvas, antialias: false, alpha: true }) : null;
    if (deepRenderer) deepRenderer.setPixelRatio(Math.min(pr, 1.25));
    const deepScene = new THREE.Scene();
    const deepCam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);
    deepCam.position.set(0, 0, 10);

    deepScene.add(new THREE.AmbientLight(0x94a3b8, 0.8));
    const deepSun = new THREE.DirectionalLight(0xffffff, 1.6);
    deepSun.position.set(5, 6, 6);
    deepScene.add(deepSun);

    const galaxies = [
        { obj: createSpiralGalaxy(3, 520, 4.2, '#e879f9', '#3b82f6'), x: -5.2, y: 2.8,  z: -20, rx: 1.15, rz: 0.4,  spd: 0.08 },
        { obj: createSpiralGalaxy(4, 460, 3.6, '#38bdf8', '#8b5cf6'), x: 4.4,  y: 0.8,  z: -24, rx: 0.95, rz: -0.5, spd: -0.06 },
        { obj: createSpiralGalaxy(2, 400, 3.2, '#ccff00', '#0d9488'), x: -1.0, y: -2.0, z: -22, rx: 1.25, rz: 0.25, spd: 0.05 },
        // Nebulosa adicional na esquerda inferior
        { obj: createSpiralGalaxy(3, 480, 3.8, '#38bdf8', '#a855f7'), x: -7.2, y: -2.9, z: -19, rx: 1.05, rz: -0.35, spd: 0.07 },
    ];
    galaxies.forEach(g => {
        g.obj.position.set(g.x, g.y, g.z);
        g.obj.rotation.set(g.rx, 0, g.rz);
        deepScene.add(g.obj);
    });

    const bgPlanet1 = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 28, 28),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('#1e3a8a', '#3b82f6', 'rgba(15,23,42,0.28)'), roughness: 0.85, metalness: 0.1 })
    );
    const bgRing = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 2.0, 44),
        new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide, transparent: true, opacity: 0.3 })
    );
    bgRing.rotation.x = Math.PI * 0.42;
    bgRing.rotation.y = 0.3;
    bgPlanet1.add(bgRing);
    deepScene.add(bgPlanet1);

    const bgPlanet2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 24, 24),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('#581c87', '#ec4899', 'rgba(20,10,35,0.32)'), roughness: 0.8, metalness: 0.15 })
    );
    deepScene.add(bgPlanet2);

    // Planeta bem distante adicional na direita
    const bgPlanet3 = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 22, 22),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('#0f766e', '#2dd4bf', 'rgba(10,25,30,0.35)'), roughness: 0.82, metalness: 0.12 })
    );
    deepScene.add(bgPlanet3);

    // Camada 2: Primeiro Plano Nítido (Disco-Voador + Planeta de Pouso)
    const fgRenderer = new THREE.WebGLRenderer({ canvas: rocketCanvas, antialias: true, alpha: true });
    fgRenderer.setPixelRatio(pr);
    fgRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    fgRenderer.toneMappingExposure = 1.22;

    const fgScene = new THREE.Scene();
    fgScene.environment = envMap;
    const fgCam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);
    fgCam.position.set(0, 0, 10);

    fgScene.add(new THREE.AmbientLight(0xb8c5e8, 0.9));
    const fgSun = new THREE.DirectionalLight(0xffffff, 2.1);
    fgSun.position.set(5, 7, 6);
    fgScene.add(fgSun);
    const purpleRim = new THREE.PointLight(0xa855f7, 4.5, 26);
    purpleRim.position.set(-5, 2, 4);
    fgScene.add(purpleRim);
    const cyanRim = new THREE.PointLight(0x38bdf8, 3.8, 26);
    cyanRim.position.set(5, -2, 4);
    fgScene.add(cyanRim);

    const landingPlanetGroup = new THREE.Group();
    const landingPlanet = new THREE.Mesh(
        new THREE.SphereGeometry(5.2, 52, 52),
        new THREE.MeshStandardMaterial({
            map: makePlanetTexture('#1e1b4b', '#4c1d95', 'rgba(12,10,28,0.42)'),
            roughness: 0.78,
            metalness: 0.18,
        })
    );
    landingPlanetGroup.add(landingPlanet);

    const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(5.38, 44, 44),
        new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.2, side: THREE.BackSide, blending: THREE.AdditiveBlending })
    );
    landingPlanetGroup.add(atmo);
    fgScene.add(landingPlanetGroup);

    const parts = createUfoWithAlien(envMap);
    fgScene.add(parts.ufo);

    // Estado da física de inércia (spring-damper) e interação do alienígena
    let smoothProg = 0;
    let lastTargetProg = 0;
    let scrollDir = 'down';
    let ufoY = 4.5;
    let ufoVelY = 0;
    let gearDeploy = 0;
    let surpriseStart = -1; // timestamp em segundos quando o usuário clicou na nave
    let lastW = 0;
    let lastH = 0;

    // Raycaster para detectar cliques no Disco-Voador sem bloquear cliques na timeline
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    function hitTestUfo(clientX, clientY) {
        const r = rocketCanvas.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) return false;
        if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return false;
        pointerNdc.x = ((clientX - r.left) / r.width) * 2 - 1;
        pointerNdc.y = -((clientY - r.top) / r.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, fgCam);
        return raycaster.intersectObject(parts.hitSphere, false).length > 0;
    }

    window.addEventListener('click', (e) => {
        // Ignora cliques em botões, links ou cards da timeline
        if (e.target.closest('button, a, .ft-details-card, .ft-header-btn, .fuchs-chatbot-widget')) return;
        if (hitTestUfo(e.clientX, e.clientY)) {
            surpriseStart = performance.now() * 0.001;
        }
    });

    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        if (e.target.closest('button, a, .ft-details-card, .ft-header-btn')) {
            section.style.cursor = '';
            return;
        }
        section.style.cursor = hitTestUfo(e.clientX, e.clientY) ? 'pointer' : '';
    }, { passive: true });

    function resizeViewport() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w < 20 || h < 20 || (w === lastW && h === lastH)) return;
        lastW = w;
        lastH = h;
        const aspect = w / h;

        fgRenderer.setSize(w, h, false);
        fgCam.aspect = aspect;
        fgCam.updateProjectionMatrix();

        if (deepRenderer) {
            deepRenderer.setSize(w, h, false);
            deepCam.aspect = aspect;
            deepCam.updateProjectionMatrix();
        }
    }

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resizeViewport, 120);
    }, { passive: true });
    resizeViewport();

    function animate(t) {
        requestAnimationFrame(animate);
        const dt = t * 0.001;

        const targetProg = Math.max(0, Math.min(1, parseFloat(getComputedStyle(timeline).getPropertyValue('--ft-progress')) || 0));
        const progDelta = targetProg - lastTargetProg;
        if (progDelta > 0.0008) {
            scrollDir = 'down';
            lastTargetProg = targetProg;
        } else if (progDelta < -0.0008) {
            scrollDir = 'up';
            lastTargetProg = targetProg;
        }
        smoothProg += (targetProg - smoothProg) * 0.11;

        const isMob = window.innerWidth <= 900;
        const sideSign = layout === 'right_rocket_left' ? -1 : 1;

        // Escala elegante do Disco-Voador no desktop e mobile
        const ufoScale = isMob ? 0.42 : 0.68;
        parts.ufo.scale.setScalar(ufoScale);

        const targetX = isMob
            ? sideSign * Math.min(1.15, fgCam.aspect * 1.42)
            : sideSign * Math.min(3.25, Math.max(2.0, fgCam.aspect * 1.78));

        const halfH = Math.tan(THREE.MathUtils.degToRad(fgCam.fov / 2)) * fgCam.position.z;

        // Planeta de pouso ancorado à posição real do marco "Hoje" na tela
        const planetScale = isMob ? 0.62 : 0.92;
        landingPlanetGroup.scale.setScalar(planetScale);
        const planetRadius = 5.2 * planetScale;

        const endCapEl = timeline.querySelector('.js-ft-end');
        let planetSurfaceY = -halfH + (isMob ? 1.85 : 2.25);
        if (endCapEl) {
            const cr = endCapEl.getBoundingClientRect();
            const vh = window.innerHeight || 900;
            const targetScreenY = cr.bottom + (isMob ? 48 : 26);
            const ndcY = 1 - (targetScreenY / vh) * 2;
            planetSurfaceY = THREE.MathUtils.clamp(ndcY * halfH, -halfH + 0.8, halfH - 1.2);
        }

        landingPlanetGroup.position.set(targetX, planetSurfaceY - planetRadius, -0.4);
        landingPlanet.rotation.y = dt * 0.06;

        // Posicionamento direto sem inércia/rebote (2)
        const startY = halfH + 1.0;
        const landY  = planetSurfaceY + (ufoScale * 0.64);
        const desiredY = THREE.MathUtils.lerp(startY, landY, smoothProg);
        const stepVel = desiredY - ufoY;
        ufoY = desiredY;

        const hoverBob = (smoothProg < 0.96) ? Math.sin(dt * 2.4) * 0.045 : 0;
        parts.ufo.position.set(targetX, ufoY + hoverBob, 0.35);

        // Sem giro de 180º e sem inclinação de inércia
        parts.ufo.rotation.z = Math.sin(dt * 1.4) * 0.025;
        parts.ufo.rotation.x = 0.14;

        // Luzes perimetrais girando e piscando em onda neon
        parts.lightsRing.rotation.y = dt * 2.4;
        parts.rimLights.forEach(l => {
            const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(dt * 7.5 - l.phase * 2), 2);
            l.mat.emissiveIntensity = 0.35 + pulse * 2.1;
            const s = 0.85 + pulse * 0.35;
            l.mesh.scale.setScalar(s);
        });

        // Trem de pouso retrátil abre ao se aproximar do planeta (> 0.72) e recolhe ao subir
        const wantGear = smoothProg > 0.72 ? THREE.MathUtils.clamp((smoothProg - 0.72) / 0.18, 0, 1) : 0;
        gearDeploy += (wantGear - gearDeploy) * 0.12;
        parts.legs.forEach(lg => {
            const s = Math.max(0.001, gearDeploy);
            lg.scale.set(s, s, s);
            lg.visible = gearDeploy > 0.02;
        });

        // Propulsores ativam ao se aproximar para pousar OU ao decolar subindo
        let thrust = 0;
        if (smoothProg > 0.70 && smoothProg < 0.985) {
            const rampIn  = THREE.MathUtils.clamp((smoothProg - 0.70) / 0.12, 0, 1);
            const rampOut = THREE.MathUtils.clamp((0.99 - smoothProg) / 0.05, 0, 1);
            thrust = rampIn * rampOut;
        } else if (scrollDir === 'up' && Math.abs(stepVel) > 0.01 && smoothProg > 0.02 && smoothProg < 0.98) {
            thrust = 0.72;
        }

        const flicker = 0.86 + Math.sin(dt * 38) * 0.14;
        parts.thrusterGroup.visible = thrust > 0.03;
        parts.thrusterGroup.scale.set(0.8 + thrust * 0.35, Math.max(0.01, thrust * 1.1 * flicker), 0.8 + thrust * 0.35);
        parts.thrusterLight.intensity = thrust * 4.2 * flicker;

        // Easter Egg: clicar na nave abre a cúpula e revela o alienígena verdinho surpreso!
        let domeOpen = 0;
        let surpriseAmt = 0;
        if (surpriseStart >= 0) {
            const el = dt - surpriseStart;
            if (el < 0.45) {
                const p = el / 0.45;
                domeOpen = p * p * (3 - 2 * p);
                surpriseAmt = domeOpen;
            } else if (el < 2.45) {
                domeOpen = 1;
                surpriseAmt = 1;
            } else if (el < 3.10) {
                const p = 1 - (el - 2.45) / 0.65;
                domeOpen = p * p * (3 - 2 * p);
                surpriseAmt = domeOpen;
            } else {
                surpriseStart = -1;
            }
        }

        // Abre a cúpula para trás (-70°)
        parts.domePivot.rotation.x = -domeOpen * 1.22;
        parts.cockpitLight.intensity = 0.35 + domeOpen * 2.2;

        // Expressão de susto do alienígena (sobe um pouco, olhos arregalam, boca faz "O", braços levantam!)
        parts.alien.position.y = 0.24 + surpriseAmt * 0.10;
        parts.headGroup.rotation.z = surpriseAmt * Math.sin(dt * 18) * 0.12;
        parts.eyes.forEach(ew => {
            const es = 1 + surpriseAmt * 0.32;
            ew.scale.set(es, es, 1);
        });
        parts.mouth.scale.set(0.8 + surpriseAmt * 0.4, 0.2 + surpriseAmt * 1.15, 0.5);
        parts.arms.forEach(a => {
            // Levanta os bracinhos para cima em susto!
            a.pivot.rotation.z = a.side * (surpriseAmt * 2.1 + surpriseAmt * Math.sin(dt * 22) * 0.18);
        });

        // Planetas e galáxias de fundo (planeta azul mais à esquerda no desktop + planeta distante à direita + nebulosa à esquerda)
        const bgScale = isMob ? 0.52 : 1.0;
        bgPlanet1.scale.setScalar(bgScale);
        bgPlanet1.position.set(isMob ? -1.4 : -6.6, 1.9 + (smoothProg - 0.5) * 1.6, -10.5);
        bgPlanet1.rotation.y = dt * 0.08;

        bgPlanet2.scale.setScalar(bgScale);
        bgPlanet2.position.set(isMob ? 1.5 : 5.0, 2.4 + (smoothProg - 0.5) * 2.2, -13.0);
        bgPlanet2.rotation.y = -dt * 0.1;

        bgPlanet3.scale.setScalar(bgScale);
        bgPlanet3.position.set(isMob ? 1.7 : 6.4, -1.5 + (smoothProg - 0.5) * 1.4, -16.0);
        bgPlanet3.rotation.y = dt * 0.06;

        galaxies.forEach(g => {
            g.obj.scale.setScalar(bgScale);
            g.obj.rotation.y = dt * g.spd;
            g.obj.position.y = g.y + (smoothProg - 0.5) * 1.0;
        });

        if (deepRenderer) deepRenderer.render(deepScene, deepCam);
        fgRenderer.render(fgScene, fgCam);
    }
    requestAnimationFrame(animate);
}

document.addEventListener('DOMContentLoaded', () => {
    const sec = document.getElementById('formacoes-timeline');
    if (sec) initUfoScene(sec);
});
