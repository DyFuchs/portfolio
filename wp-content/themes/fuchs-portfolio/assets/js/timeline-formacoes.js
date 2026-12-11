/**
 * Formações — Controlador da Linha do Tempo Vertical Animada (v3.2.0)
 * - Suporta 4 modos de posicionamento:
 *   1. desproporcional (uniforme)
 *   2. proporcional_media (média entre ano inicial e final)
 *   3. proporcional_fim (ano final)
 *   4. proporcional_inicio (ano inicial)
 * - Renderiza bolinhas semi-transparentes dos anos intermediários nos modos proporcionais
 * - Conecta exatamente o centro da bolinha inicial ao centro da bolinha final ("Hoje")
 * - Anima preenchimento no scroll (ida e volta) e acompanha expansões a 60fps
 */
(function () {
    'use strict';

    function initTimeline(root) {
        const rail      = root.querySelector('.ft-rail');
        const yearLayer = root.querySelector('.js-ft-year-ticks');
        const startCap  = root.querySelector('.js-ft-start');
        const endCap    = root.querySelector('.js-ft-end');
        const items     = Array.from(root.querySelectorAll('.ft-item'));

        if (!rail || !items.length) return;

        const mode      = root.dataset.ftMode || 'proporcional_media';
        const isProp    = mode !== 'desproporcional';
        const showYears = root.dataset.ftShowYears !== '0';
        const rawStart  = parseInt(root.dataset.ftStartYear || '0', 10) || 0;
        const startYear = rawStart ? Math.min(2099, Math.max(1900, rawStart)) : 0;
        // "Hoje" sempre acompanha a data atual no mundo real (1900..2099), mesmo com cache HTML
        const nowReal   = new Date();
        const endYear   = Math.min(2099, Math.max(1900, nowReal.getFullYear()));
        const yearSpan  = Math.max(1, endYear - startYear);

        // Recalcula a fração proporcional em tempo real no cliente com base na data real atual
        if (isProp && startYear && endYear > startYear) {
            items.forEach(it => {
                const ty = parseFloat(it.dataset.ftTargetYear || '0');
                if (ty >= 1900 && ty <= 2099) {
                    const liveFrac = Math.max(0.02, Math.min(0.98, (ty - startYear) / yearSpan));
                    it.dataset.ftTargetFrac = liveFrac.toFixed(4);
                }
            });
        }

        const startDot = startCap ? startCap.querySelector('.ft-cap-dot') : null;
        const endDot   = endCap ? endCap.querySelector('.ft-cap-dot') : null;
        const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let railTop = 0;
        let railHeight = 1;
        let nodeFractions = [];
        let yearTickEls = [];
        let scrollRaf = 0;
        let animLoopId = 0;
        let animLoopUntil = 0;

        // Aplica espaçamentos proporcionais (preservando fluxo normal para que expansões empurrem os demais itens)
        function applyProportionalLayout() {
            if (!isProp || !startYear || endYear <= startYear) {
                root.classList.remove('is-proportional');
                items.forEach(it => { it.style.marginTop = ''; });
                if (endCap) endCap.style.marginTop = '';
                return;
            }

            root.classList.add('is-proportional');
            const isMobile = window.innerWidth <= 520;
            const isTablet = window.innerWidth <= 768;
            // ~10% mais compacta que os ~773px anteriores (~665-695px no desktop)
            const baseSpan = isMobile ? 410 : (isTablet ? 470 : 510);
            const minGap   = isMobile ? 42 : 48;

            let prevFrac = 0;
            items.forEach((it, idx) => {
                const rawF = parseFloat(it.dataset.ftTargetFrac || '0');
                const f = Math.max(0.02, Math.min(0.98, isNaN(rawF) ? ((idx + 1) / (items.length + 1)) : rawF));
                const deltaF = Math.max(0, f - prevFrac);
                const px = Math.max(idx === 0 ? 28 : minGap, Math.round(deltaF * baseSpan));
                it.style.marginTop = px + 'px';
                prevFrac = Math.max(prevFrac, f);
            });

            if (endCap) {
                const remF = Math.max(0, 1 - prevFrac);
                const endPx = Math.max(36, Math.round(remF * baseSpan));
                endCap.style.marginTop = endPx + 'px';
            }
        }

        // Cria bolinhas semi-transparentes para os anos intermediários (1900..2099), respeitando toggle do WP
        function buildYearTicks() {
            if (!yearLayer) return;
            yearLayer.innerHTML = '';
            yearTickEls = [];
            if (!showYears || !isProp || !startYear || endYear <= startYear + 1) return;

            // Passo inteligente caso o intervalo seja muito amplo (ex.: 1900..2099)
            const step = yearSpan > 100 ? 10 : (yearSpan > 50 ? 5 : (yearSpan > 26 ? 2 : 1));

            for (let y = startYear + step; y < endYear; y += step) {
                const frac = (y - startYear) / yearSpan;
                const el = document.createElement('div');
                el.className = 'ft-year-tick';
                el.dataset.year = String(y);
                el.dataset.frac = frac.toFixed(4);
                el.innerHTML = '<span class="ft-year-tick-dot"></span><span class="ft-year-tick-lbl">' + y + '</span>';
                yearLayer.appendChild(el);
                yearTickEls.push({ el: el, year: y, frac: frac, actualFrac: frac });
            }
        }

        function centerYRelativeToRoot(el, rootRect) {
            const r = el.getBoundingClientRect();
            return (r.top + r.height / 2) - rootRect.top;
        }

        function syncGeometry() {
            const rootRect = root.getBoundingClientRect();
            if (rootRect.width < 20) return;

            const firstAnchor = items[0].querySelector('.ft-anchor');
            const lastAnchor  = items[items.length - 1].querySelector('.ft-anchor');

            const yStart = startDot
                ? centerYRelativeToRoot(startDot, rootRect)
                : (firstAnchor ? centerYRelativeToRoot(firstAnchor, rootRect) : 0);

            const yEnd = endDot
                ? centerYRelativeToRoot(endDot, rootRect)
                : (lastAnchor ? centerYRelativeToRoot(lastAnchor, rootRect) : rootRect.height);

            railTop = Math.max(0, yStart);
            railHeight = Math.max(1, yEnd - yStart);

            rail.style.top = railTop.toFixed(1) + 'px';
            rail.style.height = railHeight.toFixed(1) + 'px';

            // Pontos de controle reais (ano -> y) para interpolar bolinhas de anos mesmo com cards abertos
            const controlPts = [{ year: startYear, y: 0 }];

            nodeFractions = items.map(item => {
                const anchor = item.querySelector('.ft-anchor');
                const ay = anchor ? centerYRelativeToRoot(anchor, rootRect) : yStart;
                const relY = Math.max(0, Math.min(railHeight, ay - yStart));
                const frac = Math.max(0.03, Math.min(0.97, relY / railHeight));
                const tYear = parseFloat(item.dataset.ftTargetYear || '0');
                if (tYear > startYear && tYear < endYear) {
                    controlPts.push({ year: tYear, y: relY });
                }
                return { el: item, frac: frac, relY: relY };
            });

            controlPts.push({ year: endYear, y: railHeight });
            controlPts.sort((a, b) => a.year - b.year);

            // Posiciona cada bolinha de ano interpolada entre os pontos de controle reais
            yearTickEls.forEach(t => {
                let yPos = t.frac * railHeight;
                for (let i = 0; i < controlPts.length - 1; i++) {
                    const p0 = controlPts[i];
                    const p1 = controlPts[i + 1];
                    if (t.year >= p0.year && t.year <= p1.year) {
                        const spanY = Math.max(0.0001, p1.year - p0.year);
                        const localT = (t.year - p0.year) / spanY;
                        yPos = p0.y + localT * (p1.y - p0.y);
                        break;
                    }
                }
                t.actualFrac = yPos / railHeight;
                t.el.style.top = yPos.toFixed(1) + 'px';

                // Oculta rótulo numérico se estiver muito próximo de uma âncora (< 22px)
                const nearAnchor = nodeFractions.some(n => Math.abs(n.relY - yPos) < 22);
                t.el.classList.toggle('is-near-anchor', nearAnchor);
            });

            syncScroll();
        }

        function syncScroll() {
            scrollRaf = 0;

            if (reducedMotion) {
                root.style.setProperty('--ft-progress', '1');
                root.classList.add('is-complete');
                if (startCap) startCap.classList.add('is-visible');
                if (endCap) endCap.classList.add('is-visible');
                nodeFractions.forEach(n => {
                    n.el.classList.add('is-visible');
                    if (n.el.classList.contains('has-details') && n.el.dataset.userCollapsed !== '1') {
                        setItemOpen(n.el, true, false);
                    }
                });
                yearTickEls.forEach(t => t.el.classList.add('is-passed'));
                return;
            }

            const railRect = rail.getBoundingClientRect();
            const vh = window.innerHeight || document.documentElement.clientHeight;

            const cursorY = vh * 0.76;
            let prog = (cursorY - railRect.top) / Math.max(1, railRect.height);

            const docEl = document.documentElement;
            const atPageBottom = (window.scrollY + vh) >= (docEl.scrollHeight - 24);
            if (atPageBottom && railRect.bottom <= vh) {
                prog = 1;
            }

            prog = Math.max(0, Math.min(1, prog));

            root.style.setProperty('--ft-progress', prog.toFixed(4));
            root.classList.toggle('is-active', prog > 0.005 && prog < 0.995);
            root.classList.toggle('is-complete', prog >= 0.995);

            if (startCap) {
                const startVisible = prog > 0.005 || railRect.top < vh * 0.86;
                startCap.classList.toggle('is-visible', startVisible);
            }

            let anyDetailsChanged = false;
            nodeFractions.forEach(n => {
                const shown = prog >= (n.frac - 0.015);
                n.el.classList.toggle('is-visible', shown);

                // 2c & 2l: Descrições abrem automaticamente JUNTO com sua âncora e fecham ao rolar de volta
                // (nunca antes da âncora; se o usuário clicou para minimizar, respeita data-user-collapsed="1")
                if (n.el.classList.contains('has-details')) {
                    const shouldOpen = shown && n.el.dataset.userCollapsed !== '1';
                    if (n.el.classList.contains('is-open') !== shouldOpen) {
                        setItemOpen(n.el, shouldOpen, false);
                        anyDetailsChanged = true;
                    }
                }
            });
            if (anyDetailsChanged) {
                startTransitionTracking(460);
            }

            yearTickEls.forEach(t => {
                t.el.classList.toggle('is-passed', prog >= t.actualFrac);
            });

            if (endCap) {
                endCap.classList.toggle('is-visible', prog >= 0.985);
            }
        }

        function scheduleScroll() {
            if (!scrollRaf) {
                scrollRaf = requestAnimationFrame(syncScroll);
            }
        }

        function startTransitionTracking(durationMs) {
            animLoopUntil = performance.now() + durationMs;
            if (animLoopId) return;
            function tick(now) {
                syncGeometry();
                if (now < animLoopUntil) {
                    animLoopId = requestAnimationFrame(tick);
                } else {
                    animLoopId = 0;
                    syncGeometry();
                }
            }
            animLoopId = requestAnimationFrame(tick);
        }

        function setItemOpen(item, open, track) {
            item.classList.toggle('is-open', open);
            item.querySelectorAll('.js-ft-toggle').forEach(btn => {
                btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
            const panel = item.querySelector('.ft-details');
            if (panel) {
                panel.setAttribute('aria-hidden', open ? 'false' : 'true');
            }
            if (track) startTransitionTracking(480);
        }

        root.addEventListener('click', function (e) {
            // Permite clicar na âncora, título ou no próprio card de descrição (exceto botões de tag/link) para minimizar/reabrir
            if (e.target.closest('a, .js-jump-skill, .meta-badge-btn')) return;
            const trigger = e.target.closest('.js-ft-toggle, .ft-details-card');
            if (!trigger) return;

            const item = trigger.closest('.ft-item');
            if (!item || !item.classList.contains('has-details')) return;

            const nextOpen = !item.classList.contains('is-open');
            item.dataset.userCollapsed = nextOpen ? '0' : '1';
            setItemOpen(item, nextOpen, true);
        });

        window.addEventListener('scroll', scheduleScroll, { passive: true });
        window.addEventListener('resize', function () {
            applyProportionalLayout();
            syncGeometry();
        }, { passive: true });

        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(function () {
                syncGeometry();
            });
            ro.observe(root);
        }

        applyProportionalLayout();
        buildYearTicks();
        syncGeometry();
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(syncGeometry);
        }
        window.addEventListener('load', syncGeometry);
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('.js-ft-timeline').forEach(initTimeline);
    });
})();
