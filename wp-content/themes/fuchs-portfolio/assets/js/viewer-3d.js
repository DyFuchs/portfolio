/**
 * Visualizador 3D Interativo (v3.4.0)
 * - Suporta múltiplos objetos 3D por projeto (GLB, GLTF, FBX, OBJ + Humanóide Exemplo)
 * - Escala, posição inicial de câmera (X/Y/Z) e zoom configuráveis no WP Admin
 * - Auto-girar DESLIGADO por padrão
 * - Sem animação de "sobe-desce"
 * - Zoom-in até 100% mais próximo (near=0.005, minDistance=0.35) sem cortar a malha
 */
import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/DRACOLoader.js';
import { FBXLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/FBXLoader.js';
import { OBJLoader } from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/OBJLoader.js';

// Decoder Draco compartilhado — necessário para GLBs comprimidos com KHR_draco_mesh_compression.
// Criado uma única vez e reutilizado por todos os GLTFLoader (evita múltiplos decoders em memória).
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
dracoLoader.setDecoderConfig({ type: 'js' });

function createHumanoidSample() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x26293a, metalness: 0.62, roughness: 0.28 });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x161822, metalness: 0.75, roughness: 0.35 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7c3aed, emissiveIntensity: 0.75, metalness: 0.4, roughness: 0.2 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0xccff00, emissive: 0xccff00, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.1 });

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.08, 40), jointMat);
    ped.position.y = 0.04;
    group.add(ped);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.015, 12, 64), accentMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.08;
    group.add(pedRing);

    [-0.17, 0.17].forEach(x => {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), jointMat);
        foot.position.set(x, 0.12, 0.04);
        group.add(foot);
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.38, 8, 16), bodyMat);
        shin.position.set(x, 0.4, 0);
        group.add(shin);
        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), accentMat);
        knee.position.set(x, 0.64, 0.02);
        group.add(knee);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.38, 8, 16), bodyMat);
        thigh.position.set(x, 0.9, 0);
        group.add(thigh);
    });

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.18, 20), jointMat);
    pelvis.position.y = 1.15;
    group.add(pelvis);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.56, 24), bodyMat);
    torso.position.y = 1.5;
    group.add(torso);
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), accentMat);
    chestCore.position.set(0, 1.56, 0.25);
    group.add(chestCore);

    [-1, 1].forEach(side => {
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), accentMat);
        shoulder.position.set(side * 0.36, 1.7, 0);
        group.add(shoulder);
        const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.28, 8, 16), bodyMat);
        upperArm.position.set(side * 0.41, 1.46, 0);
        upperArm.rotation.z = side * 0.12;
        group.add(upperArm);
        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 8, 16), jointMat);
        forearm.position.set(side * 0.45, 1.16, 0.04);
        forearm.rotation.x = -0.18;
        group.add(forearm);
    });

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.12, 16), jointMat);
    neck.position.y = 1.84;
    group.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 24), bodyMat);
    head.scale.set(0.92, 1.08, 0.98);
    head.position.y = 2.04;
    group.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.08), visorMat);
    visor.position.set(0, 2.05, 0.14);
    group.add(visor);

    return group;
}

async function loadModelByItem(item, onProgress) {
    const useSample = item && item.use_sample === '1';
    const url = (!useSample && item && item.url) ? item.url : '';
    if (!url) {
        if (onProgress) onProgress(100);
        return createHumanoidSample();
    }
    const clean = url.split('?')[0].toLowerCase();
    const progCb = (xhr) => {
        if (onProgress && xhr && xhr.lengthComputable && xhr.total > 0) {
            onProgress(Math.min(98, Math.round((xhr.loaded / xhr.total) * 100)));
        }
    };
    if (clean.endsWith('.glb') || clean.endsWith('.gltf')) {
        const gltfLoader = new GLTFLoader();
        // Registra o decoder compartilhado: obrigatório para GLBs com KHR_draco_mesh_compression.
        gltfLoader.setDRACOLoader(dracoLoader);
        const gltf = await gltfLoader.loadAsync(url, progCb);
        return gltf.scene;
    }
    if (clean.endsWith('.fbx')) return await new FBXLoader().loadAsync(url, progCb);
    if (clean.endsWith('.obj')) return await new OBJLoader().loadAsync(url, progCb);
    return createHumanoidSample();
}

function mountViewer(container, item) {
    const canvas = container.querySelector('canvas');
    if (!canvas) return null;

    const loaderEl   = container.querySelector('.js-3d-loader');
    const loaderFill = container.querySelector('.js-3d-loader-fill');
    const loaderPct  = container.querySelector('.js-3d-loader-pct');

    function setProgress(pct) {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        if (loaderFill) loaderFill.style.width = clamped + '%';
        if (loaderPct) loaderPct.textContent = clamped + '%';
    }
    if (loaderEl) {
        loaderEl.classList.remove('is-done');
        setProgress(12);
    }

    const cfgScale  = Math.max(0.1, Math.min(10, parseFloat(item.scale) || 1));
    const cfgCamX   = isNaN(parseFloat(item.cam_x)) ? 0 : parseFloat(item.cam_x);
    const cfgCamY   = isNaN(parseFloat(item.cam_y)) ? 0.35 : parseFloat(item.cam_y);
    const cfgCamZ   = Math.max(0.4, parseFloat(item.cam_z) || 4.1);
    const cfgZoom   = Math.max(0.3, Math.min(4, parseFloat(item.cam_zoom) || 1));
    const cfgOrbitH = THREE.MathUtils.degToRad(isNaN(parseFloat(item.cam_orbit_h)) ? 0 : parseFloat(item.cam_orbit_h));
    const cfgOrbitV = THREE.MathUtils.degToRad(isNaN(parseFloat(item.cam_orbit_v)) ? 0 : parseFloat(item.cam_orbit_v));

    function computeInitialCamPos() {
        const base = new THREE.Vector3(cfgCamX, cfgCamY, cfgCamZ);
        if (cfgOrbitH !== 0 || cfgOrbitV !== 0) {
            const sph = new THREE.Spherical().setFromVector3(base);
            sph.theta += cfgOrbitH;
            sph.phi = THREE.MathUtils.clamp(sph.phi - cfgOrbitV, 0.12, Math.PI - 0.12);
            base.setFromSpherical(sph);
        }
        return base;
    }

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();

    // near=0.005 permite aproximar +100% no zoom-in sem cortar a renderização do objeto
    const camera = new THREE.PerspectiveCamera(42, 3 / 4, 0.005, 150);
    camera.position.set(cfgCamX, cfgCamY, cfgCamZ);
    camera.zoom = cfgZoom;
    camera.updateProjectionMatrix();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = false; // Desligado por padrão
    controls.autoRotateSpeed = 1.3;
    controls.minDistance = 0.35; // 100%+ mais zoom-in do que antes (1.2 -> 0.35)
    controls.maxDistance = 16;

    scene.add(new THREE.AmbientLight(0xd8ddff, 0.9));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xa855f7, 3.5, 14);
    rimLight.position.set(-2.5, 2.2, -2.5);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(0x3b82f6, 2.4, 14);
    fillLight.position.set(2.5, 0.8, -2);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(5, 16, 0x4c1d95, 0x1e1b2e);
    grid.position.y = -1.1;
    scene.add(grid);

    let rootObj = null;
    let wireframeOn = false;
    let disposed = false;

    function fitAndApply(obj) {
        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = (2.2 / maxDim) * cfgScale;
        obj.scale.multiplyScalar(scale);

        box.setFromObject(obj);
        box.getCenter(center);
        obj.position.sub(center);

        const p = computeInitialCamPos();
        camera.position.copy(p);
        camera.zoom = cfgZoom;
        camera.updateProjectionMatrix();
        controls.target.set(0, 0, 0);
        controls.update();
    }

    function resize() {
        const r = container.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) return;
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
    }

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    loadModelByItem(item, pct => { if (!disposed) setProgress(pct); })
        .then(obj => {
            if (disposed) return;
            rootObj = obj;
            scene.add(rootObj);
            fitAndApply(rootObj);
            setProgress(100);
            if (loaderEl) setTimeout(() => loaderEl.classList.add('is-done'), 180);
        })
        .catch(() => {
            if (disposed) return;
            rootObj = createHumanoidSample();
            scene.add(rootObj);
            fitAndApply(rootObj);
            setProgress(100);
            if (loaderEl) setTimeout(() => loaderEl.classList.add('is-done'), 180);
        });

    let rafId = 0;
    function animate() {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        // Sem animação de "sobe-desce" — objeto estável
        controls.update();
        renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(animate);

    const instance = {
        toggleWireframe() {
            wireframeOn = !wireframeOn;
            if (rootObj) {
                rootObj.traverse(ch => {
                    if (ch.isMesh && ch.material) {
                        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
                        mats.forEach(m => { m.wireframe = wireframeOn; });
                    }
                });
            }
            return wireframeOn;
        },
        toggleAutoRotate() {
            controls.autoRotate = !controls.autoRotate;
            return controls.autoRotate;
        },
        resetCamera() {
            camera.position.copy(computeInitialCamPos());
            camera.zoom = cfgZoom;
            camera.updateProjectionMatrix();
            controls.target.set(0, 0, 0);
            controls.update();
        },
        resize,
        dispose() {
            disposed = true;
            cancelAnimationFrame(rafId);
            ro.disconnect();
            controls.dispose();
            renderer.dispose();
        },
    };

    // Registra a instância no palco para permitir dispose externo (modal, troca de projeto).
    container.__fuchsViewer = instance;
    return instance;
}

document.addEventListener('DOMContentLoaded', () => {
    const stage = document.querySelector('.js-fuchs-3d-viewer');
    const dataEl = document.getElementById('fuchs-project-3d-list');
    if (!stage || !dataEl) return;

    let models = [];
    try { models = JSON.parse(dataEl.textContent || '[]'); } catch (e) {}
    if (!models.length) return;

    let activeIdx = 0;
    let inlineViewer = null;
    const titleEl = document.getElementById('project-3d-active-title');
    const descEl  = document.getElementById('project-3d-active-desc');
    const fsTitle = document.getElementById('fuchs-3d-fs-title');
    const wfBtn = document.querySelector('.js-3d-wireframe');
    const arBtn = document.querySelector('.js-3d-autorotate');
    const rstBtn = document.querySelector('.js-3d-reset');
    const fsBtn = document.querySelector('.js-3d-fullscreen');
    const fsModal = document.getElementById('fuchs-3d-fullscreen');
    const fsStage = document.getElementById('fuchs-3d-fs-stage');
    const defaultDescHtml = descEl ? descEl.innerHTML : '';

    function loadInline(idx) {
        activeIdx = idx;
        const item = models[idx] || models[0];
        if (titleEl) titleEl.textContent = item.titulo || 'Modelo 3D Interativo';
        if (fsTitle) fsTitle.textContent = item.titulo || 'Modelo 3D Interativo';
        if (descEl) {
            descEl.innerHTML = (item.descricao && item.descricao.trim() !== '') ? item.descricao : defaultDescHtml;
        }
        if (wfBtn) wfBtn.classList.remove('is-active');
        if (arBtn) arBtn.classList.remove('is-active');
        if (inlineViewer) inlineViewer.dispose();
        inlineViewer = mountViewer(stage, item);
    }

    loadInline(0);

    document.querySelectorAll('.js-3d-select').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset['3dIdx'] || btn.getAttribute('data-3d-idx') || '0', 10);
            document.querySelectorAll('.js-3d-select').forEach(b => b.classList.toggle('is-active', b === btn));
            loadInline(idx);
        });
    });

    if (wfBtn) wfBtn.addEventListener('click', () => inlineViewer && wfBtn.classList.toggle('is-active', inlineViewer.toggleWireframe()));
    if (arBtn) arBtn.addEventListener('click', () => inlineViewer && arBtn.classList.toggle('is-active', inlineViewer.toggleAutoRotate()));
    if (rstBtn) rstBtn.addEventListener('click', () => inlineViewer && inlineViewer.resetCamera());

    let fsViewer = null;
    function closeFs() {
        if (!fsModal) return;
        fsModal.classList.remove('is-open');
        fsModal.setAttribute('aria-hidden', 'true');
        if (fsViewer) { fsViewer.dispose(); fsViewer = null; }
    }

    if (fsBtn && fsModal && fsStage) {
        const fsWf = fsModal.querySelector('.js-3d-fs-wireframe');
        const fsAr = fsModal.querySelector('.js-3d-fs-autorotate');
        const fsRst = fsModal.querySelector('.js-3d-fs-reset');

        fsBtn.addEventListener('click', () => {
            const item = models[activeIdx] || models[0];
            if (fsWf) fsWf.classList.remove('is-active');
            if (fsAr) fsAr.classList.remove('is-active');
            fsModal.classList.add('is-open');
            fsModal.setAttribute('aria-hidden', 'false');
            if (fsViewer) fsViewer.dispose();
            fsViewer = mountViewer(fsStage, item);
            setTimeout(() => fsViewer && fsViewer.resize(), 80);
        });

        fsModal.querySelectorAll('.js-3d-close-fs').forEach(b => b.addEventListener('click', closeFs));
        if (fsWf) fsWf.addEventListener('click', () => fsViewer && fsWf.classList.toggle('is-active', fsViewer.toggleWireframe()));
        if (fsAr) fsAr.addEventListener('click', () => fsViewer && fsAr.classList.toggle('is-active', fsViewer.toggleAutoRotate()));
        if (fsRst) fsRst.addEventListener('click', () => fsViewer && fsViewer.resetCamera());

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && fsModal.classList.contains('is-open')) closeFs();
        });
    }
});

// ---------------------------------------------------------------------------
// API pública: permite montar o visualizador em qualquer palco (ex.: modal de
// Projetos Pessoais na home, que não tem a página single-projeto).
// Exposto em window.FuchsViewer3D pelo main.js / outros módulos.
// ---------------------------------------------------------------------------
window.FuchsViewer3D = { mountViewer, disposeAll };
function disposeAll() {
    document.querySelectorAll('.js-fuchs-3d-viewer').forEach(stage => {
        const inst = stage.__fuchsViewer;
        if (inst && typeof inst.dispose === 'function') {
            inst.dispose();
            stage.__fuchsViewer = null;
        }
    });
}
