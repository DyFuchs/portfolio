document.addEventListener('DOMContentLoaded', () => {
    const section = document.getElementById('hero-3d-section');
    const canvas  = document.getElementById('hero-3d-canvas');
    const cfgEl   = document.getElementById('fuchs-hero-3d-config');
    if (!section || !canvas || !cfgEl || typeof THREE === 'undefined') return;

    let cfg = {};
    try { cfg = JSON.parse(cfgEl.textContent || '{}'); } catch (e) {}

    const hintEl       = document.getElementById('hero-3d-hint');
    const hudSobre     = document.getElementById('hero-hud-sobre');
    const hudPortfolio = document.getElementById('hero-hud-portfolio');
    const hudBlackHole = document.getElementById('hero-hud-blackhole');
    const hudTag       = document.getElementById('hero-hud-tag');
    const hudTagEyebrow= document.getElementById('hud-tag-eyebrow');
    const hudTagGrid   = document.getElementById('hud-tag-grid');
    const hudTagLink   = document.getElementById('hud-tag-link');
    const hudConfirm   = document.getElementById('hero-hud-confirm');
    const hudConfirmTxt= document.getElementById('hero-confirm-text');
    const hudConfirmYes= document.getElementById('hero-confirm-yes');
    const hudConfirmNo = document.getElementById('hero-confirm-no');
    const astroBubble  = document.getElementById('astronaut-bubble');
    const dizzyBubble  = document.getElementById('astronaut-dizzy-bubble');
    const astroYesBtn  = document.getElementById('astro-btn-yes');
    const astroNoBtn   = document.getElementById('astro-btn-no');
    const flightCanvas = document.getElementById('astronaut-flight-canvas');

    const isMobile = () => window.innerWidth <= 767;
    const getBaseCamZ = () => isMobile() ? 13.4 : 6.9;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(section.clientWidth, section.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, section.clientWidth / section.clientHeight, 0.1, 160);
    camera.position.set(0, 0, getBaseCamZ() + 7.5);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(6, 5, 7);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(new THREE.Color(cfg.color1 || '#A855F7'), 1.8, 35);
    rimLight.position.set(-7, -3, 4);
    scene.add(rimLight);

    function fbm3D(x, y, z, seed = 0) {
        let val = 0, amp = 0.55, freq = 1.9;
        for (let i = 0; i < 5; i++) {
            const n = Math.sin(x * freq + seed + i * 1.7) *
                      Math.cos(y * freq - seed * 0.7 + i * 2.3) +
                      Math.sin((z * freq + x * freq * 0.65) + i * 3.1) * 0.55;
            val += n * amp;
            freq *= 2.02;
            amp *= 0.48;
        }
        return val;
    }

    function createTerrainPlanetGeo(radius, segs, noiseAmp, seed) {
        const geo = new THREE.SphereGeometry(radius, segs, segs);
        const pos = geo.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            const dir = v.clone().normalize();
            const n = fbm3D(dir.x, dir.y, dir.z, seed);
            const r = radius + n * noiseAmp;
            pos.setXYZ(i, dir.x * r, dir.y * r, dir.z * r);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        return geo;
    }

    // Nebulosas e Estrelas
    function createNebula(hex, x, y, z, scale) {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
        g.addColorStop(0, hex); g.addColorStop(0.5, hex + '44'); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
        sp.position.set(x, y, z); sp.scale.set(scale, scale * 0.72, 1);
        scene.add(sp);
        return sp;
    }
    const neb1 = createNebula(cfg.color1 || '#A855F7', -7, 2.5, -18, 20);
    const neb2 = createNebula(cfg.color2 || '#2563EB', 8, -2.5, -20, 22);

    const starCount = 260;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starMeta = [];
    for (let i = 0; i < starCount; i++) {
        starPos[i * 3]     = (Math.random() - 0.5) * 42;
        starPos[i * 3 + 1] = (Math.random() - 0.5) * 24;
        starPos[i * 3 + 2] = -10 - Math.random() * 18;
        starCol[i * 3] = starCol[i * 3 + 1] = starCol[i * 3 + 2] = 0.85;
        starMeta.push({ phase: Math.random() * Math.PI * 2, speed: 0.0005 + Math.random() * 0.0014 });
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })));

    // Estrela cadente 30s
    const shootGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-2.4, 0.7, 0)]);
    const shootMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    const shootingStar = new THREE.Line(shootGeo, shootMat);
    shootingStar.position.set(-14, 5, -3.5);
    scene.add(shootingStar);
    let shootActive = false, shootStart = 0;
    const triggerShootingStar = () => { shootActive = true; shootStart = performance.now(); };
    setTimeout(() => { triggerShootingStar(); setInterval(triggerShootingStar, 30000); }, 6000);

    function createPlanetTex(c1, c2) {
        const w = 512, h = 256;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, c1); grad.addColorStop(1, c2);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
        const img = ctx.getImageData(0, 0, w, h);
        const d = img.data;
        for (let y = 0; y < h; y++) {
            const v = y / h;
            for (let x = 0; x < w; x++) {
                const u = (x / w) * Math.PI * 2;
                const wave = Math.sin(u * 2 + v * 5) * 10 + Math.cos(u * 3 - v * 7) * 7;
                const grain = (Math.random() - 0.5) * 14;
                const idx = (y * w + x) * 4;
                d[idx]     = Math.max(0, Math.min(255, d[idx] + wave + grain));
                d[idx + 1] = Math.max(0, Math.min(255, d[idx + 1] + wave * 0.8 + grain));
                d[idx + 2] = Math.max(0, Math.min(255, d[idx + 2] + wave * 1.1 + grain));
            }
        }
        ctx.putImageData(img, 0, 0);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        return tex;
    }

    // Item 4: Nuvens com cor configurável por planeta
    function createCloudsTex(seed = 0, cloudHex = '#FFFFFF') {
        const col = new THREE.Color(cloudHex || '#FFFFFF');
        const cr = Math.round(col.r * 255), cg = Math.round(col.g * 255), cb = Math.round(col.b * 255);
        const w = 512, h = 256;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(w, h);
        const d = img.data;
        for (let y = 0; y < h; y++) {
            const lat = (y / h) * Math.PI, sinLat = Math.sin(lat);
            for (let x = 0; x < w; x++) {
                const lon = (x / w) * Math.PI * 2;
                const n = fbm3D(Math.cos(lon) * sinLat * 1.7, Math.cos(lat) * 2.1, Math.sin(lon) * sinLat * 1.7, seed);
                const alpha = Math.max(0, Math.min(1, (n - 0.18) * 1.65)) * 225;
                const idx = (y * w + x) * 4;
                d[idx] = cr; d[idx + 1] = cg; d[idx + 2] = cb; d[idx + 3] = Math.round(alpha);
            }
        }
        ctx.putImageData(img, 0, 0);
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        return tex;
    }

    function createRingTex(text, col, fontFam, fSize, mode, sColor, sWidth, sMode) {
        const c = document.createElement('canvas'); c.width = 4096; c.height = 256;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, c.width, c.height);
        const baseSize = Math.max(24, Math.min(200, fSize * 1.65));
        ctx.font = `700 ${baseSize}px "${fontFam}", "Syne", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';

        const drawStyled = (str, x, y) => {
            if (sWidth > 0) {
                ctx.strokeStyle = sColor;
                if (sMode === 'outer') {
                    ctx.lineWidth = sWidth * 2; ctx.strokeText(str, x, y);
                    ctx.fillStyle = col; ctx.fillText(str, x, y);
                } else if (sMode === 'inner') {
                    ctx.fillStyle = col; ctx.fillText(str, x, y);
                    ctx.save(); ctx.globalCompositeOperation = 'source-atop';
                    ctx.lineWidth = sWidth * 1.6; ctx.strokeText(str, x, y); ctx.restore();
                } else {
                    ctx.fillStyle = col; ctx.fillText(str, x, y);
                    ctx.lineWidth = sWidth; ctx.strokeText(str, x, y);
                }
            } else {
                ctx.fillStyle = col; ctx.fillText(str, x, y);
            }
        };

        const str = (text || '').toUpperCase();
        if (mode === 'nao-completar') {
            drawStyled(str, c.width / 2, c.height / 2);
        } else if (mode === 'esticar') {
            const w = ctx.measureText(str).width || 1;
            ctx.save(); ctx.translate(c.width / 2, c.height / 2); ctx.scale((c.width * 0.96) / w, 1);
            drawStyled(str, 0, 0); ctx.restore();
        } else if (mode === 'preencher') {
            const chars = Array.from(str);
            const totalW = c.width * 0.94, step = totalW / Math.max(1, chars.length);
            const startX = (c.width - totalW) / 2 + step / 2;
            chars.forEach((ch, i) => drawStyled(ch, startX + i * step, c.height / 2));
        } else {
            const sepChar = cfg.separator === 'pipe' ? '|' : (cfg.separator === 'none' ? ' ' : '•');
            const unit = str + sepChar;
            const unitW = ctx.measureText(unit).width || 400;
            const reps = Math.max(1, Math.floor(c.width / unitW));
            drawStyled(unit.repeat(reps), c.width / 2, c.height / 2);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
        return tex;
    }

    function createRingShaderMat(tex, planetPosVec, tintHex = null) {
        const tint = tintHex ? new THREE.Color(tintHex) : new THREE.Color(0xffffff);
        return new THREE.ShaderMaterial({
            uniforms: {
                uMap: { value: tex },
                uPlanetPos: { value: planetPosVec },
                uTint: { value: tint },
                uUseTint: { value: tintHex ? 1.0 : 0.0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vWorldPos;
                void main() {
                    vUv = uv;
                    vec4 wp = modelMatrix * vec4(position, 1.0);
                    vWorldPos = wp.xyz;
                    gl_Position = projectionMatrix * viewMatrix * wp;
                }
            `,
            fragmentShader: `
                uniform sampler2D uMap;
                uniform vec3 uPlanetPos;
                uniform vec3 uTint;
                uniform float uUseTint;
                varying vec2 vUv;
                varying vec3 vWorldPos;
                void main() {
                    vec4 tex = texture2D(uMap, vUv);
                    if (tex.a < 0.02) discard;
                    vec3 radial = normalize(vWorldPos - uPlanetPos);
                    vec3 toCam  = normalize(cameraPosition - uPlanetPos);
                    float facing = dot(radial, toCam);
                    float shade = smoothstep(-0.18, 0.72, facing);
                    float alphaFade = smoothstep(-0.25, 0.55, facing);
                    vec3 baseCol = mix(tex.rgb, uTint, uUseTint);
                    vec3 finalRgb = baseCol * (0.12 + 0.88 * shade);
                    gl_FragColor = vec4(finalRgb, tex.a * (0.08 + 0.92 * alphaFade));
                }
            `,
            transparent: true, side: THREE.DoubleSide, depthWrite: false
        });
    }

    function buildPlanet({ radius, segs, noiseAmp, seed, c1, c2, cloudColor, ringText, tcolor, ringStatic, pos, tiltDeg = 12, role = 'main', spd = 1.0, hspd = 0.28 }) {
        const group = new THREE.Group();
        group.position.set(pos[0], pos[1], pos[2]);
        group.rotation.z = THREE.MathUtils.degToRad(tiltDeg);
        scene.add(group);

        const mat = new THREE.MeshStandardMaterial({
            map: createPlanetTex(c1, c2), roughness: 0.72, metalness: 0.12,
            emissive: new THREE.Color(c1), emissiveIntensity: 0.06
        });
        const mesh = new THREE.Mesh(createTerrainPlanetGeo(radius, segs, noiseAmp, seed), mat);
        mesh.userData.planetRole = role;
        group.add(mesh);

        const clouds = new THREE.Mesh(
            new THREE.SphereGeometry(radius + noiseAmp * 1.15 + 0.05, 64, 64),
            new THREE.MeshStandardMaterial({
                map: createCloudsTex(seed + 3.1, cloudColor),
                transparent: true, opacity: 0.80, roughness: 0.9, depthWrite: false
            })
        );
        clouds.userData.planetRole = role;
        group.add(clouds);

        const ringGroup = new THREE.Group();
        let radiusMult = 1.62;
        if (role === 'main') {
            const preset = cfg.ringRadius || 'normal';
            if (preset === 'proximo') radiusMult = 1.18;
            else if (preset === 'distante') radiusMult = 1.78;
            else radiusMult = 1.32; // normal (~30% menor em relação ao afastamento anterior)
        }
        const ringR = radius * radiusMult;
        const ringH = (ringR * 2 * Math.PI) / 16;
        const pPosVec = group.position;
        const ringSegments = [];

        if (role === 'main' && Array.isArray(cfg.ringItems) && cfg.ringItems.length > 0) {
            const items = cfg.ringItems;
            const count = items.length;
            const slotArc = (Math.PI * 2) / count;
            const wsFactor = Math.max(0.55, Math.min(0.98, 0.96 - (cfg.wordSpacing ?? 10) * 0.008));
            const usableArc = slotArc * wsFactor;
            const sepGlyph = cfg.separator === 'pipe' ? '|' : (cfg.separator === 'none' ? '' : '•');
            const fontFam = cfg.font || 'Syne';

            function drawWithLetterSpacing(ctx, str, cx, cy, lsPx, strokeW, strokeCol, fillCol) {
                const chars = Array.from(str);
                const widths = chars.map(ch => ctx.measureText(ch).width);
                const totalW = widths.reduce((a, b) => a + b, 0) + lsPx * Math.max(0, chars.length - 1);
                let x = cx - totalW / 2;
                ctx.textAlign = 'left';
                chars.forEach((ch, ci) => {
                    if (strokeW > 0) {
                        ctx.strokeStyle = strokeCol;
                        ctx.lineWidth = strokeW * 2;
                        ctx.strokeText(ch, x, cy);
                    }
                    ctx.fillStyle = fillCol;
                    ctx.fillText(ch, x, cy);
                    x += widths[ci] + lsPx;
                });
                ctx.textAlign = 'center';
            }

            items.forEach((it, idx) => {
                const centerTheta = idx * slotArc;
                const startTheta  = centerTheta - usableArc / 2;

                const segC = document.createElement('canvas');
                segC.width = 1024; segC.height = 256;
                const sCtx = segC.getContext('2d');
                const segTex = new THREE.CanvasTexture(segC);
                segTex.anisotropy = 8;

                const itemFontSize = (it.size && it.size > 0) ? it.size : (cfg.fontSize || 44);
                const itemLS       = (it.ls && it.ls !== 0) ? it.ls : (cfg.letterSpacing || 0);

                const drawSegText = () => {
                    sCtx.clearRect(0, 0, segC.width, segC.height);
                    const baseSize = Math.max(20, Math.min(200, itemFontSize * 1.45));
                    sCtx.font = `700 ${baseSize}px "${fontFam}", sans-serif`;
                    const str = (it.text || '').toUpperCase();
                    const estW = (sCtx.measureText(str).width || 1) + Math.max(0, itemLS) * str.length;
                    const maxW = segC.width * 0.82;
                    const adjSize = estW > maxW ? Math.max(18, Math.floor(baseSize * (maxW / estW))) : baseSize;
                    sCtx.font = `700 ${adjSize}px "${fontFam}", sans-serif`;
                    sCtx.textAlign = 'center'; sCtx.textBaseline = 'middle'; sCtx.lineJoin = 'round';
                    if (itemLS !== 0) {
                        drawWithLetterSpacing(sCtx, str, segC.width / 2, segC.height / 2, itemLS * 1.4, cfg.strokeWidth || 0, cfg.strokeColor || '#000', tcolor);
                    } else {
                        if ((cfg.strokeWidth || 0) > 0) {
                            sCtx.strokeStyle = cfg.strokeColor || '#000';
                            sCtx.lineWidth = cfg.strokeWidth * 2;
                            sCtx.strokeText(str, segC.width / 2, segC.height / 2);
                        }
                        sCtx.fillStyle = tcolor;
                        sCtx.fillText(str, segC.width / 2, segC.height / 2);
                    }
                    // Divisória exata ("|" ou "•") sem espaços extras
                    if (sepGlyph && count > 1) {
                        sCtx.fillStyle = tcolor;
                        sCtx.globalAlpha = 0.72;
                        sCtx.fillText(sepGlyph, segC.width * 0.97, segC.height / 2);
                        sCtx.globalAlpha = 1.0;
                    }
                    segTex.needsUpdate = true;
                };
                drawSegText();
                // Item 5: Redesenha assim que a Google Font selecionada terminar de carregar
                if (document.fonts && document.fonts.load) {
                    document.fonts.load(`700 44px "${fontFam}"`).then(drawSegText).catch(() => {});
                }

                // Item 5: Extrusão 3D restaurada também para o planeta principal (camadas concêntricas atrás da face frontal)
                if (cfg.extrude) {
                    const layers = Math.min(10, Math.max(1, cfg.extrudeDepth || 4));
                    const extMat = createRingShaderMat(segTex, pPosVec, cfg.extrudeColor || '#4C1D95');
                    for (let l = 1; l <= layers; l++) {
                        const rLayer = ringR - l * 0.018;
                        const extGeo = new THREE.CylinderGeometry(rLayer, rLayer, ringH, 24, 1, true, startTheta, usableArc);
                        ringGroup.add(new THREE.Mesh(extGeo, extMat));
                    }
                }

                const segMat = new THREE.ShaderMaterial({
                    uniforms: {
                        uMap: { value: segTex },
                        uPlanetPos: { value: pPosVec },
                        uHighlight: { value: 0.0 }
                    },
                    vertexShader: `
                        varying vec2 vUv;
                        varying vec3 vWorldPos;
                        void main() {
                            vUv = uv;
                            vec4 wp = modelMatrix * vec4(position, 1.0);
                            vWorldPos = wp.xyz;
                            gl_Position = projectionMatrix * viewMatrix * wp;
                        }
                    `,
                    fragmentShader: `
                        uniform sampler2D uMap;
                        uniform vec3 uPlanetPos;
                        uniform float uHighlight;
                        varying vec2 vUv;
                        varying vec3 vWorldPos;
                        void main() {
                            vec4 tex = texture2D(uMap, vUv);
                            if (tex.a < 0.02) discard;
                            vec3 radial = normalize(vWorldPos - uPlanetPos);
                            vec3 toCam  = normalize(cameraPosition - uPlanetPos);
                            float facing = dot(radial, toCam);
                            float shade = smoothstep(-0.18, 0.72, facing);
                            float alphaFade = smoothstep(-0.25, 0.55, facing);
                            vec3 hiCol = vec3(0.80, 1.0, 0.25);
                            vec3 col = mix(tex.rgb, hiCol, uHighlight * 0.65);
                            vec3 lit = col * (0.14 + 0.86 * shade + uHighlight * 0.25);
                            gl_FragColor = vec4(lit, tex.a * (0.08 + 0.92 * alphaFade));
                        }
                    `,
                    transparent: true, side: THREE.DoubleSide, depthWrite: false
                });

                const segGeo = new THREE.CylinderGeometry(ringR, ringR, ringH, 28, 1, true, startTheta, usableArc);
                const segMesh = new THREE.Mesh(segGeo, segMat);
                segMesh.userData.isRingWord  = true;
                segMesh.userData.wordIndex   = idx;
                segMesh.userData.centerTheta = centerTheta;
                ringGroup.add(segMesh);
                ringSegments.push({
                    mesh: segMesh, mat: segMat, index: idx,
                    text: it.text || '', url: it.url || '',
                    isTag: !!it.isTag, projects: Array.isArray(it.projects) ? it.projects : [],
                    centerTheta
                });
            });
            group.add(ringGroup);
            return { group, mesh, mat, clouds, ring: ringGroup, frontRing: ringGroup, ringSegments, ringR, ringStatic, baseTilt: THREE.MathUtils.degToRad(tiltDeg), role, spd, hspd };
        }

        const ringTex = createRingTex(ringText, tcolor, cfg.font || 'Syne', cfg.fontSize || 44, ringStatic ? 'nao-completar' : (cfg.ringMode || 'repetir'), cfg.strokeColor || '#000', cfg.strokeWidth || 0, cfg.strokeMode || 'center');
        if (cfg.extrude) {
            const layers = Math.min(10, Math.max(1, cfg.extrudeDepth || 4));
            const extMat = createRingShaderMat(ringTex, pPosVec, cfg.extrudeColor || '#4C1D95');
            for (let l = 1; l <= layers; l++) {
                const rLayer = ringR - l * 0.016;
                const layerMesh = new THREE.Mesh(new THREE.CylinderGeometry(rLayer, rLayer, ringH, 72, 1, true, Math.PI, Math.PI * 2), extMat);
                ringGroup.add(layerMesh);
            }
        }
        const frontRing = new THREE.Mesh(
            new THREE.CylinderGeometry(ringR, ringR, ringH, 96, 1, true, Math.PI, Math.PI * 2),
            createRingShaderMat(ringTex, pPosVec, null)
        );
        frontRing.userData.planetRole = role;
        ringGroup.add(frontRing);
        group.add(ringGroup);

        return { group, mesh, mat, clouds, ring: ringGroup, frontRing, ringSegments, ringR, ringStatic, baseTilt: THREE.MathUtils.degToRad(tiltDeg), role, spd, hspd };
    }

    const leftRole  = cfg.sideOrder === 'left_portfolio' ? 'portfolio' : 'sobre';
    const rightRole = leftRole === 'sobre' ? 'portfolio' : 'sobre';

    const mainP = buildPlanet({
        radius: 1.48, segs: 96, noiseAmp: 0.13, seed: 1.2,
        c1: cfg.color1 || '#A855F7', c2: cfg.color2 || '#2563EB', cloudColor: cfg.cloudColor || '#FFFFFF',
        ringText: cfg.ringText || 'DY FUCHS', tcolor: cfg.textColor || '#F8FAFC',
        ringStatic: !!cfg.ringStatic, pos: [0, 0, 0], tiltDeg: 12, role: 'main', spd: cfg.mainSpd ?? 1.0, hspd: cfg.mainHspd ?? 0.28
    });

    const leftPos  = isMobile() ? [-2.2, 3.3, -4.2] : [-4.8, 2.35, -4.5];
    const rightPos = isMobile() ? [2.3, -2.9, -5.5] : [5.4, -1.25, -7.8];

    const leftP = buildPlanet({
        radius: 1.05, segs: 72, noiseAmp: 0.09, seed: 7.3,
        c1: cfg.p1?.c1 || '#2563EB', c2: cfg.p1?.c2 || '#1E1B4B', cloudColor: cfg.p1?.cloud || '#FFFFFF',
        ringText: cfg.p1?.text || (leftRole === 'sobre' ? 'SOBRE MIM' : 'PORTFÓLIO'),
        tcolor: cfg.p1?.tcolor || '#F8FAFC', ringStatic: cfg.p1?.static !== false,
        pos: leftPos, tiltDeg: -10, role: leftRole, spd: cfg.p1?.spd ?? 0.8, hspd: cfg.p1?.hspd ?? 0.25
    });

    const rightP = buildPlanet({
        radius: 0.88, segs: 64, noiseAmp: 0.08, seed: 13.7,
        c1: cfg.p2?.c1 || '#EC4899', c2: cfg.p2?.c2 || '#A855F7', cloudColor: cfg.p2?.cloud || '#FFFFFF',
        ringText: cfg.p2?.text || (rightRole === 'sobre' ? 'SOBRE MIM' : 'PORTFÓLIO'),
        tcolor: cfg.p2?.tcolor || '#F8FAFC', ringStatic: cfg.p2?.static !== false,
        pos: rightPos, tiltDeg: 14, role: rightRole, spd: cfg.p2?.spd ?? 0.8, hspd: cfg.p2?.hspd ?? 0.25
    });

    // Textura procedural leve de tecido espacial (trama sutil + painéis)
    let _suitTexCache = null;
    function getSuitTexture() {
        if (_suitTexCache) return _suitTexCache;
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#eef2f6';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 256; i += 8) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(18, 18, 220, 220);
        _suitTexCache = new THREE.CanvasTexture(c);
        _suitTexCache.wrapS = _suitTexCache.wrapT = THREE.RepeatWrapping;
        return _suitTexCache;
    }

    // Item 1: Astronauta High-Resolution leve (geometrias suavizadas, textura de traje, visor reflexivo, juntas articuladas)
    function createLowPolyAstronaut(scale = 0.28) {
        const root = new THREE.Group();
        root.scale.setScalar(scale);

        const suitTex   = getSuitTexture();
        const suitMat   = new THREE.MeshStandardMaterial({ map: suitTex, color: 0xf8fafc, roughness: 0.48, metalness: 0.08 });
        const jointMat  = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.25 });
        const accentMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.35, metalness: 0.35 });
        const metalMat  = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
        const visorMat  = new THREE.MeshStandardMaterial({ color: 0x0b1120, metalness: 0.96, roughness: 0.06, emissive: 0x312e81, emissiveIntensity: 0.35 });
        const ledMat    = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        const flameMat  = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0 });
        const flameCore = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 });

        // Tronco arredondado (cilindro + ombros + cintura)
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.12, 24), suitMat);
        torso.scale.set(1.08, 1, 0.78);
        root.add(torso);
        const torsoTop = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 16), suitMat);
        torsoTop.position.y = 0.52; torsoTop.scale.set(1.08, 0.45, 0.78);
        root.add(torsoTop);
        const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 16), jointMat);
        pelvis.position.y = -0.54; pelvis.scale.set(1.04, 0.55, 0.76);
        root.add(pelvis);

        // Módulo de controle frontal no peito
        const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.16), metalMat);
        chestBox.position.set(0, 0.18, 0.36);
        const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.04), accentMat);
        chestStripe.position.set(0, 0.09, 0.08);
        const led1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), ledMat);
        led1.position.set(-0.12, -0.06, 0.08);
        const led2 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), accentMat);
        led2.position.set(0.0, -0.06, 0.08);
        chestBox.add(chestStripe, led1, led2);
        root.add(chestBox);

        // Anel metálico do pescoço
        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 16, 32), metalMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.68;
        root.add(collar);

        // Textura reflexiva escura para o visor (reflexo espacial + brilho especular)
        const vCanvas = document.createElement('canvas'); vCanvas.width = 256; vCanvas.height = 128;
        const vCtx = vCanvas.getContext('2d');
        const vGrad = vCtx.createLinearGradient(0, 0, 256, 128);
        vGrad.addColorStop(0, '#020617');
        vGrad.addColorStop(0.45, '#0f172a');
        vGrad.addColorStop(0.75, '#1e1b4b');
        vGrad.addColorStop(1, '#020617');
        vCtx.fillStyle = vGrad; vCtx.fillRect(0, 0, 256, 128);
        // Reflexo diagonal suave simulando luz espacial no vidro
        const glare = vCtx.createLinearGradient(30, 10, 140, 90);
        glare.addColorStop(0, 'rgba(255,255,255,0.0)');
        glare.addColorStop(0.45, 'rgba(226,232,240,0.48)');
        glare.addColorStop(0.55, 'rgba(168,85,247,0.22)');
        glare.addColorStop(1, 'rgba(255,255,255,0.0)');
        vCtx.fillStyle = glare;
        vCtx.beginPath(); vCtx.ellipse(95, 42, 62, 18, -0.32, 0, Math.PI * 2); vCtx.fill();
        const visorTex = new THREE.CanvasTexture(vCanvas);
        const darkVisorMat = new THREE.MeshPhongMaterial({
            map: visorTex,
            color: 0x0b1120,
            specular: 0xe2e8f0,
            shininess: 140,
            emissive: 0x1e1b4b,
            emissiveIntensity: 0.28
        });

        // Capacete fechado de alta resolução + visor escuro saliente e reflexivo (pivot no pescoço)
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.72, 0); // pivot na base do pescoço
        const headMeshGroup = new THREE.Group();
        headMeshGroup.position.set(0, 0.40, 0);
        const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), suitMat);
        const visor = new THREE.Mesh(new THREE.SphereGeometry(0.49, 32, 24), darkVisorMat);
        visor.position.set(0, 0.01, 0.23);
        visor.scale.set(0.98, 0.82, 0.84);
        const visorRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.036, 14, 32), metalMat);
        visorRim.position.set(0, 0.01, 0.36);
        visorRim.scale.set(0.98, 0.82, 1.0);
        headMeshGroup.add(helmet, visor, visorRim);
        headGroup.add(headMeshGroup);
        root.add(headGroup);

        // Mochila a jato detalhada (PLSS) + propulsores duplos
        const jetpack = new THREE.Group();
        jetpack.position.set(0, 0.08, -0.44);
        const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.0, 0.34), suitMat);
        const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.88, 18), metalMat);
        tankL.position.set(-0.24, 0, -0.14);
        const tankR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.88, 18), metalMat);
        tankR.position.set(0.24, 0, -0.14);
        const nozzleL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 16, 1, true), jointMat);
        nozzleL.position.set(-0.22, -0.55, -0.05);
        const nozzleR = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 16, 1, true), jointMat);
        nozzleR.position.set(0.22, -0.55, -0.05);

        const flameL = new THREE.Group(); flameL.position.set(-0.22, -0.64, -0.05);
        const fLOut = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 16), flameMat); fLOut.rotation.x = Math.PI; fLOut.position.y = -0.35;
        const fLIn  = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.48, 12), flameCore); fLIn.rotation.x = Math.PI; fLIn.position.y = -0.22;
        flameL.add(fLOut, fLIn);

        const flameR = new THREE.Group(); flameR.position.set(0.22, -0.64, -0.05);
        const fROut = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 16), flameMat); fROut.rotation.x = Math.PI; fROut.position.y = -0.35;
        const fRIn  = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.48, 12), flameCore); fRIn.rotation.x = Math.PI; fRIn.position.y = -0.22;
        flameR.add(fROut, fRIn);

        jetpack.add(packBody, tankL, tankR, nozzleL, nozzleR, flameL, flameR);
        root.add(jetpack);

        // Membros com rigging articulado nos ombros, cotovelos, quadris e joelhos
        function makeArm(side) {
            const shoulderG = new THREE.Group();
            const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), suitMat);
            const upper    = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.125, 0.46, 18), suitMat);
            upper.position.y = -0.23;

            const elbowG = new THREE.Group();
            elbowG.position.set(0, -0.46, 0);
            const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), jointMat);
            const fore  = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.42, 18), suitMat);
            fore.position.y = -0.21;
            const cuff  = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 10, 20), accentMat);
            cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.40;
            const glove = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), jointMat);
            glove.position.y = -0.48; glove.scale.set(0.95, 1.1, 0.85);
            elbowG.add(elbow, fore, cuff, glove);

            shoulderG.add(shoulder, upper, elbowG);
            shoulderG.position.set(side * 0.56, 0.44, 0);
            return { upper: shoulderG, elbow: elbowG };
        }

        function makeLeg(side) {
            const hipG = new THREE.Group();
            const hip   = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), suitMat);
            const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.15, 0.52, 18), suitMat);
            thigh.position.y = -0.26;

            const kneeG = new THREE.Group();
            kneeG.position.set(0, -0.52, 0);
            const knee = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), jointMat);
            const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.48, 18), suitMat);
            shin.position.y = -0.24;
            const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.42), jointMat);
            boot.position.set(0, -0.52, 0.08);
            kneeG.add(knee, shin, boot);

            hipG.add(hip, thigh, kneeG);
            hipG.position.set(side * 0.24, -0.64, 0);
            return { upper: hipG, knee: kneeG };
        }

        const aL = makeArm(-1), aR = makeArm(1);
        const lL = makeLeg(-1), lR = makeLeg(1);
        root.add(aL.upper, aR.upper, lL.upper, lR.upper);

        // Hitbox invisível ampla para facilitar clique/toque no astronauta
        const hitSphere = new THREE.Mesh(
            new THREE.SphereGeometry(1.55, 12, 12),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        hitSphere.position.y = 0.2;
        root.add(hitSphere);

        const origOpacityProp = {
            get opacity() { return flameMat.opacity; },
            set opacity(v) { flameMat.opacity = v; flameCore.opacity = v; }
        };

        return {
            root, headGroup,
            armL: aL.upper, elbowL: aL.elbow,
            armR: aR.upper, elbowR: aR.elbow,
            legL: lL.upper, kneeL: lL.knee,
            legR: lR.upper, kneeR: lR.knee,
            flameMat: origOpacityProp, flameL, flameR
        };
    }

    let astro = null;
    let astroAngle = 0.7;
    let astroPaused = false;
    let astroSurpriseStart = 0;
    let astroHiddenForFlight = false;
    const astroHitList = [];

    const astroLayer = cfg.astroLayer || 'front';
    const astroMode  = cfg.astroMode  || 'orbit';
    const astroScaleMap = { small: 0.135, normal: 0.27, large: 0.351 };
    const astroScale = astroScaleMap[cfg.astroSize || 'normal'] || 0.27;

    if (cfg.astronaut !== false) {
        astro = createLowPolyAstronaut(astroScale);
        if (astroLayer === 'front') astro.root.renderOrder = 10;
        scene.add(astro.root);
        astro.root.traverse(o => {
            if (o.isMesh) {
                o.userData.isAstronaut = true;
                if (astroLayer === 'front') o.renderOrder = 10;
                astroHitList.push(o);
            }
        });
    }

    function updateAstroBubblePos() {
        if (!astro || !astroBubble || !astroBubble.classList.contains('is-open')) return;
        const headWorld = new THREE.Vector3(0, 1.35, 0);
        astro.headGroup.localToWorld(headWorld);
        headWorld.project(camera);
        const x = (headWorld.x * 0.5 + 0.5) * section.clientWidth + 24;
        const y = (-headWorld.y * 0.5 + 0.5) * section.clientHeight - 28;
        astroBubble.style.left = Math.min(section.clientWidth - 220, Math.max(12, x)) + 'px';
        astroBubble.style.top  = Math.max(76, Math.min(section.clientHeight - 130, y)) + 'px';
    }

    let astroAutoDismissTimer = null;
    let astroBringToFront = false;

    function openAstroBubble(autoDismissMs = 0) {
        clearTimeout(astroAutoDismissTimer);
        astroPaused = true;
        if (astroBubble) {
            astroBubble.classList.add('is-open');
            astroBubble.setAttribute('aria-hidden', 'false');
            updateAstroBubblePos();
        }
        if (autoDismissMs > 0) {
            astroAutoDismissTimer = setTimeout(() => {
                closeAstroBubble();
            }, autoDismissMs);
        }
    }

    function closeAstroBubble() {
        clearTimeout(astroAutoDismissTimer);
        astroPaused = false;
        astroBringToFront = false;
        if (astroBubble) {
            astroBubble.classList.remove('is-open');
            astroBubble.setAttribute('aria-hidden', 'true');
        }
    }

    // Item 1: Após 1 minuto na Home, o Astronauta vem para frente do planeta principal e oferece contato (30s timeout)
    if (astro) {
        setTimeout(() => {
            if (activeFocus === 'main' && !astroHiddenForFlight && !astroPaused && !astroDizzyActive && window.scrollY < 120) {
                astroBringToFront = true;
                astroSurpriseStart = performance.now();
                openAstroBubble(30000);
            }
        }, 60000);
    }

    // Voo do Astronauta com Jetpack até a sessão #contato -> comemoração -> sobe de volta
    function launchAstronautToContact() {
        closeAstroBubble();
        const contatoEl = document.getElementById('contato');
        if (!contatoEl || !flightCanvas) {
            contatoEl?.scrollIntoView({ behavior: 'smooth' });
            return;
        }
        if (document.body.classList.contains('home')) document.body.classList.add('home-is-risen');

        astroHiddenForFlight = true;
        if (astro) astro.root.visible = false;

        flightCanvas.classList.add('is-flying');
        const fRenderer = new THREE.WebGLRenderer({ canvas: flightCanvas, antialias: true, alpha: true });
        fRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        fRenderer.setSize(window.innerWidth, window.innerHeight);

        const fScene = new THREE.Scene();
        const fCam = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 50);
        fCam.position.set(0, 0, 8);
        fScene.add(new THREE.AmbientLight(0xffffff, 0.7));
        const fLight = new THREE.DirectionalLight(0xffffff, 1.4);
        fLight.position.set(4, 5, 6);
        fScene.add(fLight);

        const flyer = createLowPolyAstronaut(0.55);
        flyer.root.position.set(0, 2.2, 0);
        fScene.add(flyer.root);

        const startScroll = window.scrollY;
        const targetScroll = Math.max(0, contatoEl.getBoundingClientRect().top + window.scrollY - 80);
        const descendDur = 2100;
        const celebrateDur = 1400;
        const ascendDur = 1200;
        const t0 = performance.now();

        function flightLoop(now) {
            const elapsed = now - t0;
            if (elapsed < descendDur) {
                // Fase 1: Descendo com mochila a jato junto com o scroll
                const p = elapsed / descendDur;
                const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
                window.scrollTo(0, startScroll + (targetScroll - startScroll) * ease);

                flyer.root.position.y = 2.0 - Math.sin(p * Math.PI) * 1.4 - p * 1.2;
                flyer.root.position.x = Math.sin(p * Math.PI * 2) * 0.65;
                flyer.root.rotation.x = 0.45;
                flyer.root.rotation.z = -Math.cos(p * Math.PI * 2) * 0.22;
                flyer.flameMat.opacity = 0.85 + Math.random() * 0.15;
                flyer.flameL.scale.y = 0.8 + Math.random() * 0.6;
                flyer.flameR.scale.y = 0.8 + Math.random() * 0.6;
                flyer.headGroup.rotation.x = -0.28;
                flyer.headGroup.rotation.y = Math.sin(p * Math.PI * 2) * 0.25;
                flyer.armL.rotation.z = -0.48; flyer.armR.rotation.z = 0.48;
                flyer.elbowL.rotation.x = -0.65; flyer.elbowR.rotation.x = -0.65;
                flyer.legL.rotation.x = -0.22; flyer.legR.rotation.x = 0.15;
                flyer.kneeL.rotation.x = 0.55; flyer.kneeR.rotation.x = 0.38;
            } else if (elapsed < descendDur + celebrateDur) {
                // Fase 2: Chegou em Contato -> comemoração articulada
                const cp = (elapsed - descendDur) / celebrateDur;
                flyer.flameMat.opacity = 0.0;
                flyer.root.rotation.x *= 0.85;
                flyer.root.rotation.z *= 0.85;
                flyer.root.position.y = -0.2 + Math.abs(Math.sin(cp * Math.PI * 4)) * 0.55;
                flyer.headGroup.rotation.x = Math.sin(cp * Math.PI * 6) * 0.18;
                flyer.headGroup.rotation.y = Math.sin(cp * Math.PI * 4) * 0.28;
                flyer.armL.rotation.z = -2.05 - Math.sin(cp * Math.PI * 8) * 0.25;
                flyer.armR.rotation.z = 2.05 + Math.sin(cp * Math.PI * 8) * 0.25;
                flyer.elbowL.rotation.x = -0.45 - Math.abs(Math.sin(cp * Math.PI * 8)) * 0.5;
                flyer.elbowR.rotation.x = -0.45 - Math.abs(Math.sin(cp * Math.PI * 8)) * 0.5;
                flyer.legL.rotation.x = Math.sin(cp * Math.PI * 6) * 0.32;
                flyer.legR.rotation.x = -Math.sin(cp * Math.PI * 6) * 0.32;
                flyer.kneeL.rotation.x = Math.max(0, -flyer.legL.rotation.x * 1.4);
                flyer.kneeR.rotation.x = Math.max(0, -flyer.legR.rotation.x * 1.4);
            } else if (elapsed < descendDur + celebrateDur + ascendDur) {
                // Fase 3: Sobe de volta ao topo com jetpack
                const ap = (elapsed - descendDur - celebrateDur) / ascendDur;
                flyer.flameMat.opacity = 0.9;
                flyer.flameL.scale.y = 1.2 + Math.random() * 0.6;
                flyer.flameR.scale.y = 1.2 + Math.random() * 0.6;
                flyer.root.position.y = -0.2 + ap * ap * 9.5;
                flyer.headGroup.rotation.x = -0.35;
                flyer.armL.rotation.z = -0.35; flyer.armR.rotation.z = 0.35;
                flyer.elbowL.rotation.x = -0.35; flyer.elbowR.rotation.x = -0.35;
                flyer.kneeL.rotation.x = 0.25; flyer.kneeR.rotation.x = 0.15;
            } else {
                flightCanvas.classList.remove('is-flying');
                fRenderer.dispose();
                astroHiddenForFlight = false;
                if (astro) astro.root.visible = true;
                return;
            }
            fRenderer.render(fScene, fCam);
            requestAnimationFrame(flightLoop);
        }
        requestAnimationFrame(flightLoop);
    }

    astroNoBtn?.addEventListener('click', closeAstroBubble);
    astroYesBtn?.addEventListener('click', launchAstronautToContact);


    // Item 6: Buraco Negro 80% menor (scale 0.20), oculto por 10s -> explosão + crescimento rápido + nebulosa que some aos poucos
    const bhGroup = new THREE.Group();
    const getBhPos = () => isMobile() ? [2.15, 3.25, -4.6] : [-5.2, -2.05, -7.2];
    const bhInitPos = getBhPos();
    bhGroup.position.set(bhInitPos[0], bhInitPos[1], bhInitPos[2]);
    bhGroup.scale.setScalar(0.0001);
    bhGroup.visible = false;
    scene.add(bhGroup);

    const bhTargetScale = 0.20;
    let bhBorn = false;
    let bhBirthTime = 0;

    const bhCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 48, 48),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    bhCore.userData.planetRole = 'blackhole';
    bhGroup.add(bhCore);

    // Hitbox amigável para facilitar o clique no buraco negro reduzido
    const bhHitbox = new THREE.Mesh(
        new THREE.SphereGeometry(3.2, 12, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    bhHitbox.userData.planetRole = 'blackhole';
    bhGroup.add(bhHitbox);

    const bhLensMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            void main() {
                vec2 p = (vUv - 0.5) * 2.0;
                float r = length(p);
                float ang = atan(p.y, p.x);
                float warp = sin(ang * 4.0 + uTime * 2.4) * 0.035 + cos(ang * 7.0 - uTime * 1.8) * 0.02;
                float dr = r + warp;
                float photonRing = exp(-pow((dr - 0.42) * 14.0, 2.0));
                float outerWarp  = exp(-pow((dr - 0.62) * 5.0, 2.0)) * 0.55;
                float swirl = 0.65 + 0.35 * sin(ang * 3.0 - uTime * 3.0 + dr * 8.0);
                vec3 col = mix(vec3(0.66, 0.33, 0.97), vec3(1.0, 0.72, 0.28), photonRing);
                col += vec3(0.93, 0.28, 0.6) * outerWarp * swirl;
                float alpha = clamp((photonRing * 1.25 + outerWarp * swirl) * smoothstep(1.0, 0.72, r), 0.0, 1.0);
                if (r < 0.36) alpha = 0.0;
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const bhLensPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), bhLensMat);
    bhLensPlane.userData.planetRole = 'blackhole';
    bhGroup.add(bhLensPlane);

    const bhDiskMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            void main() {
                vec2 p = (vUv - 0.5) * 2.0;
                float r = length(p);
                float a = atan(p.y, p.x);
                if (r < 0.34 || r > 1.0) discard;
                float bands = 0.55 + 0.45 * sin(r * 24.0 - uTime * 3.5 + sin(a * 3.0 + uTime) * 1.5);
                float spiral = 0.6 + 0.4 * cos(a * 2.0 + r * 9.0 - uTime * 2.6);
                float edge = smoothstep(0.34, 0.44, r) * smoothstep(1.0, 0.55, r);
                vec3 innerC = vec3(1.0, 0.84, 0.45);
                vec3 midC   = vec3(0.93, 0.28, 0.6);
                vec3 outC   = vec3(0.45, 0.18, 0.85);
                vec3 col = mix(innerC, midC, smoothstep(0.36, 0.65, r));
                col = mix(col, outC, smoothstep(0.62, 0.95, r));
                gl_FragColor = vec4(col * (0.75 + 0.5 * bands), edge * spiral * 0.92);
            }
        `,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const bhDisk = new THREE.Mesh(new THREE.RingGeometry(0.75, 2.25, 72), bhDiskMat);
    bhDisk.rotation.x = Math.PI * 0.42;
    bhDisk.rotation.y = 0.24;
    bhDisk.userData.planetRole = 'blackhole';
    bhGroup.add(bhDisk);

    // Flash de explosão inicial e nuvem de nebulosa temporária ao redor do buraco negro
    const bhBlastMat = new THREE.SpriteMaterial({
        map: (() => {
            const c = document.createElement('canvas'); c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
            g.addColorStop(0, '#ffffff'); g.addColorStop(0.28, '#fde047'); g.addColorStop(0.6, '#ec489966'); g.addColorStop(1, 'transparent');
            ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
            return new THREE.CanvasTexture(c);
        })(),
        transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const bhBlast = new THREE.Sprite(bhBlastMat);
    bhBlast.position.copy(bhGroup.position);
    bhBlast.visible = false;
    scene.add(bhBlast);

    const bhNebMat = new THREE.SpriteMaterial({
        map: (() => {
            const c = document.createElement('canvas'); c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
            g.addColorStop(0, '#a855f7cc'); g.addColorStop(0.45, '#ec489966'); g.addColorStop(0.78, '#2563eb22'); g.addColorStop(1, 'transparent');
            ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
            return new THREE.CanvasTexture(c);
        })(),
        transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const bhBirthNebula = new THREE.Sprite(bhNebMat);
    bhBirthNebula.position.copy(bhGroup.position);
    bhBirthNebula.visible = false;
    scene.add(bhBirthNebula);

    // Dispara surgimento do buraco negro após 10 segundos
    setTimeout(() => {
        bhBorn = true;
        bhBirthTime = performance.now();
        bhGroup.visible = true;
        bhBlast.visible = true;
        bhBirthNebula.visible = true;
    }, 10000);

    const allPlanets = [mainP, leftP, rightP];
    // Item 1: Planeta principal removido de clickTargets para nunca bloquear o clique no Astronauta
    const sidePlanets = [leftP, rightP];
    sidePlanets.forEach(p => {
        const hb = new THREE.Mesh(
            new THREE.SphereGeometry(p.mesh.geometry.parameters.radius * 1.45, 12, 12),
            new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
        );
        hb.userData.planetRole = p.role;
        p.group.add(hb);
        p.hitbox = hb;
    });
    const clickTargets = [...astroHitList, ...sidePlanets.flatMap(p => [p.hitbox, p.mesh, p.clouds, p.frontRing]), bhHitbox, bhCore, bhLensPlane, bhDisk];

    let activeFocus = 'main';
    let focusZoom   = 1.0; // Item 5: 0.60 (mais próximo) a 1.20 (mais afastado)
    let currentZoom = 1.0;
    let baseFocusOffset = new THREE.Vector3(0, 0, getBaseCamZ());
    let focusAnchorPos  = new THREE.Vector3(0, 0, 0);
    let camTargetPos = new THREE.Vector3(0, 0, getBaseCamZ());
    let lookTarget   = new THREE.Vector3(0, 0, 0);
    let currentLook  = new THREE.Vector3(0, 0, 0);
    let hudTimer     = null;

    function closeHuds() {
        hudSobre?.classList.remove('is-open');
        hudSobre?.setAttribute('aria-hidden', 'true');
        hudPortfolio?.classList.remove('is-open');
        hudPortfolio?.setAttribute('aria-hidden', 'true');
        hudBlackHole?.classList.remove('is-open');
        hudBlackHole?.setAttribute('aria-hidden', 'true');
    }

    function focusPlanet(role) {
        clearTimeout(hudTimer);
        closeHuds();
        closeAstroBubble();
        closeWordPanels();
        activeFocus = role;
        focusZoom = 1.0;

        if (role === 'main') {
            focusAnchorPos.set(0, 0, 0);
            baseFocusOffset.set(0, 0, getBaseCamZ());
            camTargetPos.copy(baseFocusOffset);
            lookTarget.set(0, 0, 0);
            if (hintEl) hintEl.textContent = 'Clique nos planetas para explorar';
            return;
        }

        let pos = null;
        if (role === 'blackhole') {
            if (!bhBorn) return;
            pos = bhGroup.position;
            focusAnchorPos.copy(pos);
            if (isMobile()) {
                baseFocusOffset.set(0, -0.32, 2.35);
                lookTarget.set(pos.x, pos.y - 0.22, pos.z);
            } else {
                baseFocusOffset.set(0.45, 0, 1.85);
                lookTarget.set(pos.x + 0.40, pos.y, pos.z);
            }
        } else {
            const p = allPlanets.find(x => x.role === role);
            if (!p) return;
            pos = p.group.position;
            focusAnchorPos.copy(pos);
            if (isMobile()) {
                baseFocusOffset.set(0, -0.85, 7.2);
                lookTarget.set(pos.x, pos.y - 0.6, pos.z);
            } else {
                baseFocusOffset.set(1.15, 0, 5.15);
                lookTarget.set(pos.x + 1.05, pos.y, pos.z);
            }
        }
        camTargetPos.copy(focusAnchorPos).add(baseFocusOffset);
        if (hintEl) hintEl.textContent = '';

        hudTimer = setTimeout(() => {
            const hud = role === 'sobre' ? hudSobre : (role === 'blackhole' ? hudBlackHole : hudPortfolio);
            if (hud && activeFocus === role) {
                hud.classList.add('is-open');
                hud.setAttribute('aria-hidden', 'false');
            }
        }, 620);
    }

    document.querySelectorAll('.js-hud-back').forEach(b => b.addEventListener('click', () => focusPlanet('main')));

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(99, 99);
    let mouseParX = 0, mouseParY = 0;
    let hoveredRole = null;
    let mainSpeed = 1.0;

    section.addEventListener('mousemove', e => {
        const r = section.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
        mouse.set(nx, ny);
        mouseParX = nx * 0.45;
        mouseParY = ny * 0.28;
    });
    section.addEventListener('mouseleave', () => { mouse.set(99, 99); mouseParX = 0; mouseParY = 0; hoveredRole = null; });

    // Item 5: Zoom gradual (60% a 120%) com sensibilidade baixa na roda do mouse e pinça no planeta fixado
    section.addEventListener('wheel', e => {
        if (activeFocus === 'main') return;
        if (e.target.closest('.hero-hud-panel')) return;
        e.preventDefault();
        focusZoom = Math.min(1.20, Math.max(0.60, focusZoom + e.deltaY * 0.00038));
    }, { passive: false });

    let pinchStartDist = 0;
    let wasPinching = false;
    let pDownX = 0, pDownY = 0;

    section.addEventListener('touchstart', e => {
        if (e.touches.length === 2 && activeFocus !== 'main') {
            wasPinching = true;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchStartDist = Math.hypot(dx, dy);
        } else if (e.touches.length === 1) {
            wasPinching = false;
            pDownX = e.touches[0].clientX;
            pDownY = e.touches[0].clientY;
        }
    }, { passive: true });

    section.addEventListener('touchmove', e => {
        if (e.touches.length === 2 && activeFocus !== 'main' && pinchStartDist > 0) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy);
            const delta = pinchStartDist - dist;
            pinchStartDist = dist;
            focusZoom = Math.min(1.20, Math.max(0.60, focusZoom + delta * 0.0022));
        }
    }, { passive: false });

    // Item 1: Giroscópio no mobile para movimento suave da câmera 3D
    let gyroX = 0, gyroY = 0;
    function bindGyro() {
        window.addEventListener('deviceorientation', ev => {
            if (ev.gamma == null || ev.beta == null) return;
            gyroX = Math.max(-1, Math.min(1, ev.gamma / 32)) * 0.72;
            gyroY = Math.max(-1, Math.min(1, (ev.beta - 45) / 32)) * 0.45;
        }, { passive: true });
    }
    if (isMobile() && typeof DeviceOrientationEvent !== 'undefined') {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
            section.addEventListener('touchstart', () => {
                DeviceOrientationEvent.requestPermission().then(st => { if (st === 'granted') bindGyro(); }).catch(() => {});
            }, { once: true, passive: true });
        } else {
            bindGyro();
        }
    }

    // Item 2: Estado de pausa, arrasto horizontal, hold 0.8s nos textos do anel e setas do teclado (Desktop)
    let mainPaused = false;
    let isDraggingMain = false;
    let dragLastX = 0;
    let dragVelX = 0;
    let mainInertiaVel = 0;
    let hardSpinCount = 0;
    let astroDizzyActive = false;
    let astroDizzyStart = 0;
    let astroQueuedContact = false;
    const DIZZY_DUR = 4400;
    let mainTargetRingY = null;
    let selectedWordIdx = -1;

    const ringWordMeshes = (mainP.ringSegments || []).map(s => s.mesh);
    const mainDragMeshes = [mainP.mesh, mainP.clouds, ...ringWordMeshes];

    function closeWordPanels() {
        hudTag?.classList.remove('is-open');
        hudTag?.setAttribute('aria-hidden', 'true');
        hudConfirm?.classList.remove('is-open');
        hudConfirm?.setAttribute('aria-hidden', 'true');
    }

    document.querySelectorAll('.js-close-tag-hud').forEach(b => b.addEventListener('click', closeWordPanels));
    hudConfirmNo?.addEventListener('click', closeWordPanels);

    function openWordAction(seg) {
        closeWordPanels();
        if (!seg) return;
        if (seg.isTag) {
            if (hudTagEyebrow) hudTagEyebrow.textContent = 'TAG: ' + (seg.text || '').toUpperCase();
            if (hudTagLink) hudTagLink.href = seg.url || '/portfolio/';
            if (hudTagGrid) {
                if (seg.projects && seg.projects.length > 0) {
                    hudTagGrid.innerHTML = seg.projects.map(p => `
                        <a href="${p.url}" class="hud-proj-card">
                            ${p.thumb ? `<img src="${p.thumb}" alt="${p.title}">` : ''}
                            <span class="hud-proj-title">${p.title}</span>
                        </a>
                    `).join('');
                } else {
                    hudTagGrid.innerHTML = '<p style="color:var(--color-text-secondary);font-size:0.86rem;grid-column:1/-1;margin:0;">Nenhum projeto cadastrado nesta tag ainda.</p>';
                }
            }
            hudTag?.classList.add('is-open');
            hudTag?.setAttribute('aria-hidden', 'false');
        } else if (seg.url) {
            if (hudConfirmTxt) hudConfirmTxt.textContent = `Navegar para "${seg.text}"?`;
            if (hudConfirmYes) hudConfirmYes.href = seg.url;
            hudConfirm?.classList.add('is-open');
            hudConfirm?.setAttribute('aria-hidden', 'false');
        }
    }

    function selectRingWord(idx, triggerPanel = true) {
        const segs = mainP.ringSegments || [];
        if (!segs.length) return;
        selectedWordIdx = ((idx % segs.length) + segs.length) % segs.length;
        const seg = segs[selectedWordIdx];
        const currentY = mainP.ring.rotation.y;
        const desired = -seg.centerTheta;
        const diff = Math.atan2(Math.sin(desired - currentY), Math.cos(desired - currentY));
        mainTargetRingY = currentY + diff;
        segs.forEach((s, i) => { s.mat.uniforms.uHighlight.value = (i === selectedWordIdx) ? 1.0 : 0.0; });
        if (triggerPanel) openWordAction(seg);
    }

    document.addEventListener('keydown', e => {
        if (isMobile() || !mainPaused || activeFocus !== 'main') return;
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            selectRingWord(selectedWordIdx < 0 ? 0 : selectedWordIdx + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            selectRingWord(selectedWordIdx < 0 ? 0 : selectedWordIdx - 1);
        }
    });

    let dragAxisLocked = null; // 'x' | 'y' | null

    function getFrontWordHit() {
        if (!ringWordMeshes.length) return null;
        const wHits = raycaster.intersectObjects(ringWordMeshes);
        const toCam = new THREE.Vector3().subVectors(camera.position, mainP.group.position).normalize();
        for (let i = 0; i < wHits.length; i++) {
            const radial = new THREE.Vector3().subVectors(wHits[i].point, mainP.group.position).normalize();
            if (radial.dot(toCam) > 0.15) return wHits[i];
        }
        return null;
    }

    section.addEventListener('pointerdown', e => {
        if (wasPinching) return;
        pDownX = e.clientX;
        pDownY = e.clientY;
        dragLastX = e.clientX;
        dragVelX = 0;
        dragAxisLocked = null;

        if (activeFocus === 'main' && !e.target.closest('.hero-bottom-actions, .hero-hud-panel, .astronaut-bubble')) {
            const r = section.getBoundingClientRect();
            const cx = ((e.clientX - r.left) / r.width) * 2 - 1;
            const cy = -(((e.clientY - r.top) / r.height) * 2 - 1);
            mouse.set(cx, cy);
            raycaster.setFromCamera(mouse, camera);

            // Não iniciar arrasto se clicou no astronauta
            if (raycaster.intersectObjects(astroHitList).length > 0) return;

            if (raycaster.intersectObjects(mainDragMeshes).length > 0) {
                isDraggingMain = true;
            }
        }
    });

    section.addEventListener('pointermove', e => {
        if (!isDraggingMain || wasPinching) return;
        const totalDx = Math.abs(e.clientX - pDownX);
        const totalDy = Math.abs(e.clientY - pDownY);
        if (!dragAxisLocked && (totalDx > 6 || totalDy > 6)) {
            dragAxisLocked = totalDx >= totalDy ? 'x' : 'y';
            if (dragAxisLocked === 'y') {
                // Usuário está rolando a página verticalmente no mobile
                isDraggingMain = false;
                return;
            }
        }
        if (dragAxisLocked === 'x') {
            const dx = e.clientX - dragLastX;
            dragLastX = e.clientX;
            dragVelX = dx;
            mainTargetRingY = null;
            const sens = isMobile() ? 0.011 : 0.008;
            mainP.mesh.rotation.y   += dx * sens;
            mainP.clouds.rotation.y += dx * sens;
            mainP.ring.rotation.y   += dx * sens;
        }
    });

    function handleSceneTap(clientX, clientY, target) {
        if (target.closest('.hero-bottom-actions') || target.closest('.hero-hud-panel') || target.closest('.astronaut-bubble')) return;
        const r = section.getBoundingClientRect();
        const cx = ((clientX - r.left) / r.width) * 2 - 1;
        const cy = -(((clientY - r.top) / r.height) * 2 - 1);
        mouse.set(cx, cy);
        raycaster.setFromCamera(mouse, camera);

        const activeTargets = clickTargets.filter(o => o.visible && (o.userData.planetRole !== 'blackhole' || bhBorn));
        const hits = raycaster.intersectObjects(activeTargets);
        if (hits.length > 0) {
            // Prioriza o astronauta se estiver entre os objetos atingidos
            const astroHit = hits.find(h => h.object.userData.isAstronaut);
            if (astroHit && !astroHiddenForFlight) {
                closeWordPanels();
                if (astroDizzyActive) {
                    // Item 4: Não sobrepor animações — enfileira contato para rodar ao terminar zureta
                    astroQueuedContact = true;
                    return;
                }
                if (astroSurpriseStart > 0 && (performance.now() - astroSurpriseStart) < 580) return;
                astroPaused = true;
                astroSurpriseStart = performance.now();
                if (astroBubble) {
                    astroBubble.classList.add('is-open');
                    astroBubble.setAttribute('aria-hidden', 'false');
                    updateAstroBubblePos();
                }
                return;
            }
            const role = hits[0].object.userData.planetRole;
            if (role && role !== 'main') {
                focusPlanet(role);
            }
        } else if (activeFocus !== 'main') {
            focusPlanet('main');
        } else {
            closeAstroBubble();
            closeWordPanels();
        }
    }

    section.addEventListener('pointerup', e => {
        const moveDist = Math.hypot(e.clientX - pDownX, e.clientY - pDownY);
        const wasHorizDrag = isDraggingMain && dragAxisLocked === 'x' && moveDist > 10;
        const wasVertScroll = dragAxisLocked === 'y' || moveDist > 16;
        isDraggingMain = false;
        dragAxisLocked = null;

        if (wasPinching) { wasPinching = false; return; }
        if (wasHorizDrag) {
            // Inércia ao girar o planeta principal rapidamente (desktop e mobile)
            const velMult = isMobile() ? 0.012 : 0.0095;
            const hardThreshold = isMobile() ? 12 : 16;
            mainInertiaVel = Math.max(-0.28, Math.min(0.28, dragVelX * velMult));
            if (Math.abs(dragVelX) >= hardThreshold && !astroDizzyActive && !astroPaused && !astroHiddenForFlight && astro) {
                hardSpinCount++;
                if (hardSpinCount >= 5) {
                    hardSpinCount = 0;
                    astroDizzyActive = true;
                    astroDizzyStart = performance.now();
                    closeAstroBubble();
                    if (dizzyBubble) {
                        dizzyBubble.classList.add('is-open');
                        dizzyBubble.setAttribute('aria-hidden', 'false');
                    }
                }
            }
            dragVelX = 0;
            return;
        }
        if (wasVertScroll) return;

        // Desktop & Mobile: toque preciso nos textos frontais do anel ou no planeta principal
        if (activeFocus === 'main' && !e.target.closest('.hero-bottom-actions, .hero-hud-panel, .astronaut-bubble')) {
            const r = section.getBoundingClientRect();
            const cx = ((e.clientX - r.left) / r.width) * 2 - 1;
            const cy = -(((e.clientY - r.top) / r.height) * 2 - 1);
            mouse.set(cx, cy);
            raycaster.setFromCamera(mouse, camera);
            const aHits = raycaster.intersectObjects(astroHitList);
            if (aHits.length === 0) {
                const frontWord = getFrontWordHit();
                if (frontWord) {
                    const wi = frontWord.object.userData.wordIndex;
                    mainPaused = true;
                    selectRingWord(wi, true);
                    if (hintEl) hintEl.innerHTML = isMobile() ? 'Arraste para girar o planeta' : 'Arraste ou use <svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> <svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg> no teclado para navegar';
                    return;
                }
                const mHits = raycaster.intersectObjects(mainDragMeshes);
                if (mHits.length > 0) {
                    mainPaused = !mainPaused;
                    mainTargetRingY = null;
                    if (!mainPaused) {
                        selectedWordIdx = -1;
                        closeWordPanels();
                        (mainP.ringSegments || []).forEach(s => { s.mat.uniforms.uHighlight.value = 0.0; });
                        if (hintEl) hintEl.textContent = 'Clique nos planetas para explorar';
                    } else {
                        if (hintEl) hintEl.innerHTML = isMobile() ? 'Arraste ou toque num termo' : 'Arraste, clique num termo ou use <svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> <svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg> no teclado';
                    }
                    return;
                }
            }
        }

        handleSceneTap(e.clientX, e.clientY, e.target);
    });

    window.addEventListener('resize', () => {
        const w = section.clientWidth, h = section.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (activeFocus === 'main') camTargetPos.z = getBaseCamZ();
    });

    function animate(now) {
        requestAnimationFrame(animate);

        const cols = starGeo.attributes.color.array;
        for (let i = 0; i < starCount; i++) {
            const m = starMeta[i];
            const b = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(now * m.speed + m.phase));
            cols[i * 3] = b; cols[i * 3 + 1] = b * 0.96; cols[i * 3 + 2] = Math.min(1, b * 1.08);
        }
        starGeo.attributes.color.needsUpdate = true;

        neb1.material.opacity = 0.20 + 0.07 * Math.sin(now * 0.0004);
        neb2.material.opacity = 0.18 + 0.07 * Math.cos(now * 0.00035);
        if (bhBorn) {
            bhLensMat.uniforms.uTime.value = now * 0.001;
            bhDiskMat.uniforms.uTime.value = now * 0.001;
            bhLensPlane.lookAt(camera.position);

            const age = now - bhBirthTime;
            // Crescimento rápido (0 -> 0.20) com leve overshoot
            if (age < 700) {
                const p = age / 700;
                const sc = bhTargetScale * (1 - Math.pow(1 - p, 3) * Math.cos(p * Math.PI * 1.5));
                bhGroup.scale.setScalar(Math.max(0.001, sc));
            } else {
                bhGroup.scale.setScalar(bhTargetScale);
            }
            // Explosão rápida inicial (550ms)
            if (age < 550) {
                const bp = age / 550;
                bhBlast.scale.setScalar(0.3 + bp * 3.4);
                bhBlastMat.opacity = Math.sin(bp * Math.PI) * 0.95;
            } else {
                bhBlast.visible = false;
            }
            // Nebulosa residual que vai sumindo aos poucos (4.8s)
            if (age < 4800) {
                const np = age / 4800;
                bhBirthNebula.scale.setScalar(1.4 + np * 2.8);
                bhNebMat.opacity = Math.sin(Math.min(1, np * 6) * Math.PI * 0.5) * (1 - np) * 0.72;
            } else {
                bhBirthNebula.visible = false;
            }
        }

        if (shootActive) {
            const t = (now - shootStart) / 1300;
            if (t >= 1) { shootActive = false; shootMat.opacity = 0; }
            else {
                shootingStar.position.x = -14 + t * 28;
                shootingStar.position.y = 5.5 - t * 8;
                shootMat.opacity = Math.sin(t * Math.PI) * 0.95;
            }
        }

        currentZoom += (focusZoom - currentZoom) * 0.08;
        if (activeFocus !== 'main') {
            camTargetPos.set(
                focusAnchorPos.x + baseFocusOffset.x * currentZoom,
                focusAnchorPos.y + baseFocusOffset.y * currentZoom,
                focusAnchorPos.z + baseFocusOffset.z * currentZoom
            );
        }
        const parX = isMobile() ? gyroX : mouseParX;
        const parY = isMobile() ? gyroY : mouseParY;
        const desiredX = camTargetPos.x + (activeFocus === 'main' ? parX : parX * 0.22);
        const desiredY = camTargetPos.y + (activeFocus === 'main' ? parY : parY * 0.22);
        camera.position.x += (desiredX - camera.position.x) * 0.045;
        camera.position.y += (desiredY - camera.position.y) * 0.045;
        camera.position.z += (camTargetPos.z - camera.position.z) * 0.045;
        currentLook.lerp(lookTarget, 0.05);
        camera.lookAt(currentLook);

        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(clickTargets);
        const hitObj = hits.length > 0 ? hits[0].object : null;
        hoveredRole = hitObj ? (hitObj.userData.isAstronaut ? 'astronaut' : hitObj.userData.planetRole) : null;
        canvas.style.cursor = hoveredRole ? 'pointer' : 'default';

        // Astronauta em órbita + animação de susto
        if (astro && !astroHiddenForFlight) {
            const mainRingR = mainP.ringR || 2.15;
            const layerOffset = astroLayer === 'back' ? -0.32 : 0.36;

            if (astroDizzyActive) {
                const dElapsed = now - astroDizzyStart;
                if (dElapsed < DIZZY_DUR) {
                    const dp = dElapsed / DIZZY_DUR;
                    const targetPos = new THREE.Vector3(0.15, 0.25, camera.position.z - 3.0);
                    astro.root.position.lerp(targetPos, 0.08);
                    astro.root.lookAt(camera.position);
                    // Balança a cabeça negativamente
                    astro.headGroup.rotation.y = Math.sin(dElapsed * 0.018) * 0.52;
                    astro.headGroup.rotation.x = 0.05;
                    astro.armL.rotation.z = -0.78; astro.armR.rotation.z = 0.78;
                    if (dizzyBubble) {
                        const hw = new THREE.Vector3(0, 1.35, 0);
                        astro.headGroup.localToWorld(hw);
                        hw.project(camera);
                        const bx = (hw.x * 0.5 + 0.5) * section.clientWidth + 24;
                        const by = (-hw.y * 0.5 + 0.5) * section.clientHeight - 36;
                        dizzyBubble.style.left = Math.min(section.clientWidth - 230, Math.max(12, bx)) + 'px';
                        dizzyBubble.style.top  = Math.max(76, Math.min(section.clientHeight - 100, by)) + 'px';
                    }
                } else {
                    astroDizzyActive = false;
                    if (dizzyBubble) {
                        dizzyBubble.classList.remove('is-open');
                        dizzyBubble.setAttribute('aria-hidden', 'true');
                    }
                    if (astroQueuedContact) {
                        astroQueuedContact = false;
                        astroSurpriseStart = performance.now();
                        openAstroBubble(0);
                    }
                }
            } else if (astroMode === 'fixed') {
                const fx = isMobile() ? 1.45 : 1.85;
                const fy = 0.85 + Math.sin(now * 0.0022) * 0.16;
                const fz = astroLayer === 'back' ? -0.65 : (mainRingR + 0.35);
                astro.root.position.lerp(new THREE.Vector3(fx, fy, fz), 0.065);
            } else {
                if (astroBringToFront) {
                    const frontAng = Math.PI * 0.5;
                    const diffA = Math.atan2(Math.sin(frontAng - astroAngle), Math.cos(frontAng - astroAngle));
                    astroAngle += diffA * 0.06;
                } else if (!astroPaused) {
                    astroAngle += 0.0045;
                }
                const orbitR = Math.max(1.78, mainRingR + layerOffset);
                const orbitTarget = new THREE.Vector3(
                    Math.cos(astroAngle) * orbitR,
                    Math.sin(astroAngle * 1.4) * 0.62 + 0.32,
                    Math.sin(astroAngle) * orbitR
                );
                astro.root.position.lerp(orbitTarget, 0.065);
            }
            astro.root.lookAt(camera.position);

            const sElapsed = now - astroSurpriseStart;
            if (astroDizzyActive) { /* handled above */ } else if (astroSurpriseStart > 0 && sElapsed < 580) {
                const sp = Math.sin((sElapsed / 580) * Math.PI);
                astro.headGroup.rotation.x = -sp * 0.32;
                astro.headGroup.rotation.z = Math.sin(sElapsed * 0.04) * 0.14 * sp;
                // Braços abrem PARA FORA (esquerdo negativo, direito positivo) sem nunca encostar no tronco
                astro.armL.rotation.z = -0.68 - sp * 1.38;
                astro.armR.rotation.z =  0.68 + sp * 1.38;
                astro.armL.rotation.x = -sp * 0.35;
                astro.armR.rotation.x = -sp * 0.35;
                astro.elbowL.rotation.x = -0.25 - sp * 0.45;
                astro.elbowR.rotation.x = -0.25 - sp * 0.45;
                astro.legL.rotation.z = -0.14 - sp * 0.48;
                astro.legR.rotation.z =  0.14 + sp * 0.48;
                astro.kneeL.rotation.x = 0.15 + sp * 0.45;
                astro.kneeR.rotation.x = 0.15 + sp * 0.45;
            } else {
                const fl = Math.sin(now * 0.0024) * 0.14;
                const fl2 = Math.cos(now * 0.0019) * 0.18;
                astro.headGroup.rotation.y = Math.sin(now * 0.0014) * 0.24;
                astro.headGroup.rotation.z = Math.cos(now * 0.0011) * 0.09;
                astro.headGroup.rotation.x = Math.sin(now * 0.0018) * 0.08;
                // Pose de flutuação natural em gravidade zero, braços levemente abertos fora do tronco
                astro.armL.rotation.z = -0.68 - Math.abs(fl) * 0.45;
                astro.armR.rotation.z =  0.68 + Math.abs(fl) * 0.45;
                astro.armL.rotation.x = -0.22 + fl2 * 0.55;
                astro.armR.rotation.x = -0.22 - fl2 * 0.55;
                astro.elbowL.rotation.x = -0.52 - Math.abs(fl) * 0.55;
                astro.elbowR.rotation.x = -0.52 - Math.abs(fl) * 0.55;
                astro.legL.rotation.z = -0.12;
                astro.legR.rotation.z =  0.12;
                astro.legL.rotation.x = Math.sin(now * 0.0021) * 0.22 - 0.10;
                astro.legR.rotation.x = -Math.sin(now * 0.0021) * 0.22 - 0.10;
                astro.kneeL.rotation.x = 0.30 + Math.max(0, Math.sin(now * 0.0021)) * 0.36;
                astro.kneeR.rotation.x = 0.30 + Math.max(0, -Math.sin(now * 0.0021)) * 0.36;
            }
            updateAstroBubblePos();
        }

        allPlanets.forEach(p => {
            const isHov = hoveredRole === p.role;
            p.mat.emissiveIntensity += ((isHov ? 0.30 : 0.06) - p.mat.emissiveIntensity) * 0.06;

            if (p.role === 'main') {


                if (Math.abs(mainInertiaVel) > 0.0002) {
                    p.mesh.rotation.y   += mainInertiaVel;
                    p.clouds.rotation.y += mainInertiaVel;
                    p.ring.rotation.y   += mainInertiaVel;
                    mainInertiaVel *= 0.978; // desaceleração suave até ~5s
                } else {
                    mainInertiaVel = 0;
                }
                if (mainPaused) {
                    mainSpeed += (0 - mainSpeed) * 0.08;
                    if (mainTargetRingY !== null) {
                        const delta = mainTargetRingY - p.ring.rotation.y;
                        p.ring.rotation.y   += delta * 0.085;
                        p.mesh.rotation.y   += delta * 0.085;
                        p.clouds.rotation.y += delta * 0.085;
                    }
                } else {
                    const tSpeed = isHov ? p.hspd : p.spd;
                    mainSpeed += (tSpeed - mainSpeed) * 0.035;
                    p.mesh.rotation.y   += 0.0052 * mainSpeed;
                    p.clouds.rotation.y += 0.0034 * mainSpeed;
                    if (!p.ringStatic) p.ring.rotation.y += 0.0020 * mainSpeed;
                }
            } else {
                const curSpd = isHov ? p.hspd : p.spd;
                p.mesh.rotation.y   += 0.0038 * (isHov ? 0.35 : 1.0);
                p.clouds.rotation.y += 0.0025 * (isHov ? 0.35 : 1.0);
                if (!p.ringStatic) p.ring.rotation.y += 0.0020 * curSpd;
            }
        });

        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
});
