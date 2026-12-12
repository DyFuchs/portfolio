const FUCHS_SVG = {
    arrowRight: '<svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    arrowLeft: '<svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    arrowUpRight: '<svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>',
    eye: '<svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    download: '<svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    lock: '<svg class="fuchs-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'
};

document.addEventListener('DOMContentLoaded', () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 0. Portal de Modais: move todos os modais diretamente para <body> para jamais serem cobertos pelo footer ou afetados por transform
    document.querySelectorAll('.js-portal-modal').forEach(m => {
        if (m.parentElement !== document.body) {
            document.body.appendChild(m);
        }
    });

    // 1. Mobile Drawer
    const toggle = document.getElementById('menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (toggle && drawer) {
        toggle.addEventListener('click', () => {
            const isOpen = drawer.classList.toggle('is-open');
            toggle.setAttribute('aria-expanded', isOpen);
            drawer.setAttribute('aria-hidden', !isOpen);
        });
        drawer.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                drawer.classList.remove('is-open');
                toggle.setAttribute('aria-expanded', 'false');
            });
        });
    }

    // 2. Home Content Sheet
    if (document.body.classList.contains('home') && document.getElementById('home-content-sheet')) {
        const updateHomeRise = () => {
            document.body.classList.toggle('home-is-risen', window.scrollY > 15);
        };
        updateHomeRise();
        window.addEventListener('scroll', updateHomeRise, { passive: true });
    }

    // 3. Profile 1:1 Carousel
    document.querySelectorAll('.js-profile-carousel').forEach(carousel => {
        const slides = carousel.querySelectorAll('.profile-slide');
        if (slides.length < 2) return;
        let cur = 0;
        const show = (idx) => {
            cur = (idx + slides.length) % slides.length;
            slides.forEach((s, i) => s.classList.toggle('is-active', i === cur));
        };
        carousel.querySelector('.js-profile-prev')?.addEventListener('click', () => show(cur - 1));
        carousel.querySelector('.js-profile-next')?.addEventListener('click', () => show(cur + 1));
    });

    // 4. Smooth scroll to #contato
    document.querySelectorAll('.js-scroll-contato').forEach(link => {
        link.addEventListener('click', e => {
            const target = document.getElementById('contato');
            if (target) {
                e.preventDefault();
                if (document.body.classList.contains('home')) document.body.classList.add('home-is-risen');
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // 5. Copy email
    document.querySelectorAll('.js-copy-email').forEach(btn => {
        btn.addEventListener('click', () => {
            const email = btn.dataset.email;
            if (!email) return;
            navigator.clipboard.writeText(email).then(() => {
                const orig = btn.textContent;
                btn.textContent = 'Copiado!';
                setTimeout(() => { btn.textContent = orig; }, 2000);
            });
        });
    });

    // 6. Showreel Modal
    const modal = document.getElementById('showreel-modal');
    if (modal) {
        const slot = modal.querySelector('.showreel-player-slot');
        document.querySelectorAll('.js-open-showreel').forEach(btn => {
            btn.addEventListener('click', () => {
                if (slot && !slot.innerHTML.trim()) slot.innerHTML = slot.dataset.embed || '';
                modal.classList.add('is-open');
                modal.setAttribute('aria-hidden', 'false');
            });
        });
        modal.querySelectorAll('.js-close-showreel').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.remove('is-open');
                modal.setAttribute('aria-hidden', 'true');
                if (slot) slot.innerHTML = '';
            });
        });
    }

    // 7. Métricas / Contadores Animados (Sequencial ease-out + re-animação no hover — Item 5)
    function animateMetric(itemEl, delayMs = 0) {
        const numEl = itemEl.querySelector('.js-metric-num');
        const target = parseInt(itemEl.dataset.target || '0', 10);
        const suffix = itemEl.dataset.suffix || '';
        if (!numEl) return;
        if (prefersReduced || target <= 0) {
            numEl.textContent = target + suffix;
            return;
        }
        const duration = 1500;
        const easeOut = t => 1 - Math.pow(1 - t, 3);
        const run = () => {
            const start = performance.now();
            function tick(now) {
                const p = Math.min(1, (now - start) / duration);
                numEl.textContent = Math.round(easeOut(p) * target) + suffix;
                if (p < 1) requestAnimationFrame(tick);
                else numEl.textContent = target + suffix;
            }
            requestAnimationFrame(tick);
        };
        if (delayMs > 0) setTimeout(run, delayMs);
        else run();
    }

    document.querySelectorAll('.js-metrics-bar').forEach(bar => {
        const items = bar.querySelectorAll('.js-metric-item');
        const triggerAll = () => {
            bar.classList.add('is-revealed');
            items.forEach((it, idx) => animateMetric(it, idx * 140));
        };
        if ('IntersectionObserver' in window && !prefersReduced) {
            const mo = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        triggerAll();
                        mo.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.25 });
            mo.observe(bar);
        } else {
            triggerAll();
        }
        items.forEach(it => {
            it.addEventListener('mouseenter', () => animateMetric(it, 0));
        });
    });

    // 8. Testimonials Infinite Loop Carousel
    const track = document.getElementById('testimonials-track');
    if (track) {
        const origCards = Array.from(track.querySelectorAll('.testimonial-card'));
        const prev = document.querySelector('.js-carousel-prev');
        const next = document.querySelector('.js-carousel-next');

        if (origCards.length >= 2) {
            const beforeFrag = document.createDocumentFragment();
            const afterFrag = document.createDocumentFragment();
            origCards.forEach(card => {
                const c1 = card.cloneNode(true); c1.setAttribute('aria-hidden', 'true'); beforeFrag.appendChild(c1);
                const c2 = card.cloneNode(true); c2.setAttribute('aria-hidden', 'true'); afterFrag.appendChild(c2);
            });
            track.insertBefore(beforeFrag, track.firstChild);
            track.appendChild(afterFrag);

            const getSetWidth = () => track.scrollWidth / 3;
            requestAnimationFrame(() => { track.scrollLeft = getSetWidth(); });

            let loopAdjusting = false;
            track.addEventListener('scroll', () => {
                if (loopAdjusting) return;
                const setW = getSetWidth();
                if (track.scrollLeft <= 12) {
                    loopAdjusting = true; track.scrollLeft += setW;
                    requestAnimationFrame(() => { loopAdjusting = false; });
                } else if (track.scrollLeft >= setW * 2 - 12) {
                    loopAdjusting = true; track.scrollLeft -= setW;
                    requestAnimationFrame(() => { loopAdjusting = false; });
                }
            }, { passive: true });

            const getStep = () => {
                const card = track.querySelector('.testimonial-card');
                return card ? card.offsetWidth + 18 : track.clientWidth * 0.6;
            };
            if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -getStep(), behavior: 'smooth' }));
            if (next) next.addEventListener('click', () => track.scrollBy({ left: getStep(), behavior: 'smooth' }));
        }
    }

    // 9. Projetos Pessoais — Modal Flutuante (Tags clicáveis + Descrição expansível com fade-out — Item 8)
    const pDataEl = document.getElementById('fuchs-pessoais-data');
    const pModal  = document.getElementById('pessoal-modal');
    if (pDataEl && pModal) {
        let pData = {};
        try { pData = JSON.parse(pDataEl.textContent || '{}'); } catch (e) {}

        const pmTitle = document.getElementById('pessoal-modal-title');
        const pmSub   = document.getElementById('pessoal-modal-sub');
        const pmMedia = document.getElementById('pessoal-modal-media');
        const pmNav   = document.getElementById('pessoal-modal-nav');
        const pmCount = document.getElementById('pessoal-media-counter');
        const pmDescWrap = document.getElementById('pessoal-desc-wrap');
        const pmDesc  = document.getElementById('pessoal-modal-desc');
        const pmDescToggle = document.getElementById('pessoal-desc-toggle');
        const pmMeta  = document.getElementById('pessoal-modal-meta');
        const pmLinks = document.getElementById('pessoal-modal-links');
        let curMedia = [];
        let curIdx = 0;

        function renderPersonalSlide(idx) {
            if (!curMedia.length) { pmMedia.innerHTML = ''; pmNav.hidden = true; return; }
            curIdx = (idx + curMedia.length) % curMedia.length;
            const m = curMedia[curIdx];
            const viewsHtml = m.views ? `<div style="text-align:right;margin-top:6px;"><span class="video-views-badge">${FUCHS_SVG.eye} ${m.views}</span></div>` : '';
            pmMedia.innerHTML = (m.html || '') + viewsHtml;
            if (curMedia.length > 1) {
                pmNav.hidden = false;
                pmCount.textContent = `${curIdx + 1} / ${curMedia.length}`;
            } else {
                pmNav.hidden = true;
            }
        }

        if (pmDescToggle && pmDescWrap) {
            pmDescToggle.addEventListener('click', () => {
                const exp = pmDescWrap.classList.toggle('is-expanded');
                pmDescToggle.setAttribute('aria-expanded', exp ? 'true' : 'false');
            });
        }

        document.querySelectorAll('.js-open-pessoal').forEach(card => {
            const openIt = () => {
                const item = pData[card.dataset.pessoalIdx];
                if (!item) return;
                pmTitle.textContent = item.title || '';
                pmSub.textContent   = item.subtitle || '';
                pmDesc.innerHTML    = item.description || '';
                curMedia = Array.isArray(item.media) ? item.media : [];
                renderPersonalSlide(0);

                // Viewer 3D abaixo do carrossel (só quando o projeto tem objetos 3D cadastrados).
                p3dSetup(Array.isArray(item.modelos_3d) ? item.modelos_3d : []);

                // Apenas Período e Tags clicáveis (sem duplicação de Ferramentas)
                let metaHtml = '';
                if (item.periodo) metaHtml += `<div class="meta-item"><dt>Período</dt><dd>${item.periodo}</dd></div>`;
                if (item.tags && item.tags.length) {
                    const sobreBase = item.sobre_url || '/sobre/';
                    metaHtml += `<div class="meta-item"><dt>Tags</dt><dd class="badge-list">${item.tags.map(t => `<a href="${sobreBase}?skill=${encodeURIComponent(t.slug)}#ferramentas-habilidades" class="meta-badge meta-badge-accent meta-badge-btn">${t.name} ${FUCHS_SVG.arrowUpRight}</a>`).join('')}</dd></div>`;
                }
                pmMeta.innerHTML = metaHtml;
                pmLinks.innerHTML = item.links_html || '';

                pmDescWrap.classList.remove('is-expanded', 'is-short');
                pModal.classList.add('is-open');
                pModal.setAttribute('aria-hidden', 'false');

                requestAnimationFrame(() => {
                    const needsToggle = pmDesc.scrollHeight > 125;
                    if (needsToggle) {
                        pmDescToggle.hidden = false;
                        pmDescToggle.setAttribute('aria-expanded', 'false');
                    } else {
                        pmDescWrap.classList.add('is-short');
                        pmDescToggle.hidden = true;
                    }
                });
            };
            card.addEventListener('click', openIt);
            card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); } });
        });

        pModal.querySelector('.js-pessoal-prev')?.addEventListener('click', () => renderPersonalSlide(curIdx - 1));
        pModal.querySelector('.js-pessoal-next')?.addEventListener('click', () => renderPersonalSlide(curIdx + 1));

        // --- Viewer 3D no modal (Projetos Pessoais com objetos 3D cadastrados) ---
        const p3dSection   = document.getElementById('pessoal-3d-section');
        const p3dStage     = document.getElementById('pessoal-3d-stage');
        const p3dTitleEl   = document.getElementById('pessoal-3d-active-title');
        const p3dDescEl    = document.getElementById('pessoal-3d-active-desc');
        const p3dRosterWrap = document.getElementById('pessoal-3d-roster-wrap');
        const p3dRoster    = document.getElementById('pessoal-3d-roster');
        const p3dRosterCount = document.getElementById('pessoal-3d-roster-count');
        const p3dWf        = pModal.querySelector('.js-3d-pessoal-wireframe');
        const p3dAr        = pModal.querySelector('.js-3d-pessoal-autorotate');
        const p3dRst       = pModal.querySelector('.js-3d-pessoal-reset');
        let p3dModels = [];
        let p3dActive = 0;
        let p3dViewer = null;
        let p3dOpenPoll = null;

        function p3dDispose() {
            if (p3dOpenPoll) { clearTimeout(p3dOpenPoll); p3dOpenPoll = null; }
            // O viewer reutiliza o canvas do markup: dispose só, sem remover o elemento.
            const inst = (p3dViewer && typeof p3dViewer.dispose === 'function')
                ? p3dViewer
                : (p3dStage && p3dStage.__fuchsViewer);
            if (inst && typeof inst.dispose === 'function') {
                try { inst.dispose(); } catch (e) {}
            }
            if (p3dStage) p3dStage.__fuchsViewer = null;
            p3dViewer = null;
        }

        function p3dLoad(idx) {
            if (!window.FuchsViewer3D || !p3dStage) return;
            p3dActive = idx;
            const item = p3dModels[idx] || p3dModels[0];
            if (!item) return;
            if (p3dTitleEl) p3dTitleEl.textContent = item.titulo || 'Modelo 3D Interativo';
            if (p3dDescEl) p3dDescEl.innerHTML = (item.descricao && item.descricao.trim() !== '')
                ? item.descricao
                : '<p>Inspecione a malha em 360° com zoom aproximado.</p>';
            if (p3dWf && p3dWf.classList) p3dWf.classList.remove('is-active');
            if (p3dAr && p3dAr.classList) p3dAr.classList.remove('is-active');
            if (p3dStage.__fuchsViewer) p3dStage.__fuchsViewer.dispose();
            p3dViewer = window.FuchsViewer3D.mountViewer(p3dStage, item);
        }

        function p3dRenderRoster() {
            if (!p3dRoster) return;
            p3dRoster.innerHTML = '';
            p3dModels.forEach((m, i) => {
                const ext = (m.url && m.use_sample !== '1')
                    ? (m.url.split('?')[0].split('.').pop() || '3D').toUpperCase()
                    : 'SAMPLE';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'p3d-roster-btn js-3d-pessoal-select' + (i === p3dActive ? ' is-active' : '');
                btn.setAttribute('role', 'tab');
                btn.setAttribute('aria-selected', i === p3dActive ? 'true' : 'false');
                btn.dataset.p3dIdx = String(i);
                btn.innerHTML = `<span class="p3d-roster-idx">${String(i + 1).padStart(2, '0')}</span><span class="p3d-roster-name">${(m.titulo || 'Modelo 3D')}</span><span class="p3d-roster-ext">${ext}</span>`;
                btn.addEventListener('click', () => {
                    p3dRoster.querySelectorAll('.js-3d-pessoal-select').forEach(b => {
                        b.classList.toggle('is-active', b === btn);
                        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
                    });
                    p3dLoad(i);
                });
                p3dRoster.appendChild(btn);
            });
            if (p3dRosterCount) {
                p3dRosterCount.textContent = `${p3dModels.length} ${p3dModels.length === 1 ? 'modelo' : 'modelos'}`;
            }
            if (p3dRosterWrap) p3dRosterWrap.hidden = p3dModels.length < 2;
        }

        function p3dSetup(models) {
            p3dDispose();
            p3dModels = Array.isArray(models)
                ? models.filter(m => m && (m.url || m.use_sample === '1'))
                : [];
            // Roster e estado visual sempre zerados (evita resíduo de projeto anterior).
            if (p3dRoster) p3dRoster.innerHTML = '';
            if (p3dWf) p3dWf.classList.remove('is-active');
            if (p3dAr) p3dAr.classList.remove('is-active');
            if (p3dRosterWrap) p3dRosterWrap.hidden = true;
            if (p3dTitleEl) p3dTitleEl.textContent = 'Modelo 3D Interativo';
            if (p3dDescEl) p3dDescEl.innerHTML = '';
            p3dActive = 0;
            if (!p3dSection) return;
            p3dSection.hidden = p3dModels.length === 0;
            if (!p3dModels.length) return;
            p3dRenderRoster();
            p3dLoad(0);
        }

        if (p3dWf) p3dWf.addEventListener('click', () => {
            if (p3dViewer) p3dWf.classList.toggle('is-active', p3dViewer.toggleWireframe());
        });
        if (p3dAr) p3dAr.addEventListener('click', () => {
            if (p3dViewer) p3dAr.classList.toggle('is-active', p3dViewer.toggleAutoRotate());
        });
        if (p3dRst) p3dRst.addEventListener('click', () => {
            if (p3dViewer) p3dViewer.resetCamera();
        });

        const closePessoal = () => {
            pModal.classList.remove('is-open');
            pModal.setAttribute('aria-hidden', 'true');
            pmMedia.innerHTML = '';
            p3dDispose();
        };
        pModal.querySelectorAll('.js-close-pessoal').forEach(b => b.addEventListener('click', closePessoal));
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && pModal.classList.contains('is-open')) closePessoal(); });
    }

    // 10. Reveal Observer (cards, pastas e pop-up sequencial do Portfólio)
    const reveals = document.querySelectorAll('.reveal, .folder-reveal, .portfolio-card-pop');
    if ('IntersectionObserver' in window && !prefersReduced) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });
        reveals.forEach(el => io.observe(el));
    } else {
        reveals.forEach(el => el.classList.add('is-visible'));
    }

    // 11. Timeline Animada de Formações
    const timelines = document.querySelectorAll('.js-timeline');
    if (timelines.length) {
        if ('IntersectionObserver' in window && !prefersReduced) {
            const tlObs = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-revealed');
                        tlObs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.18 });
            timelines.forEach(tl => tlObs.observe(tl));
        } else {
            timelines.forEach(tl => tl.classList.add('is-revealed'));
        }
        document.querySelectorAll('.js-timeline-anchor').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = btn.closest('.timeline-item');
                if (!item) return;
                const open = item.classList.toggle('is-open');
                btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
        });
    }

    // 12. Highlight bidirecional (inclui ?skill=slug na URL vindo de Projetos Pessoais ou Single Projeto)
    function highlightElement(el) {
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('is-highlighted');
        void el.offsetWidth;
        el.classList.add('is-highlighted');
    }

    function jumpToSkillSlug(slug) {
        if (!slug) return;
        const allBtn = document.querySelector('.js-skill-filter[data-filter="all"]');
        if (allBtn && !allBtn.classList.contains('is-active')) allBtn.click();
        setTimeout(() => {
            const targetSkill = document.querySelector(`.tool-card[data-skill-slug="${slug}"]`);
            if (targetSkill) highlightElement(targetSkill);
            else document.getElementById('ferramentas-habilidades')?.scrollIntoView({ behavior: 'smooth' });
        }, 260);
    }

    document.querySelectorAll('.js-jump-skill').forEach(btn => {
        btn.addEventListener('click', e => {
            e.stopPropagation();
            jumpToSkillSlug(btn.dataset.skillSlug);
        });
    });

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('skill')) {
        setTimeout(() => jumpToSkillSlug(urlParams.get('skill')), 450);
    }

    // 13. Ferramentas & Habilidades (barra + % com motion blur + filtro shuffle)
    function animateSkillCounter(pctEl, targetPct, duration = 2200) {
        if (!pctEl) return;
        if (prefersReduced || targetPct <= 0) {
            pctEl.textContent = targetPct + '%';
            pctEl.classList.remove('is-counting');
            return;
        }
        const start = performance.now();
        pctEl.classList.add('is-counting');
        const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        function tick(now) {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            pctEl.textContent = Math.round(easeInOut(progress) * targetPct) + '%';
            if (progress < 1) requestAnimationFrame(tick);
            else { pctEl.textContent = targetPct + '%'; pctEl.classList.remove('is-counting'); }
        }
        requestAnimationFrame(tick);
    }

    function runCardSkillAnim(card) {
        const bar = card.querySelector('.js-tool-bar');
        const pctEl = card.querySelector('.js-tool-pct');
        const pct = parseInt(bar ? bar.dataset.pct : '0', 10) || 0;
        if (bar) { bar.style.transition = 'none'; bar.style.width = '0%'; }
        if (pctEl) pctEl.textContent = '0%';
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (bar) { bar.style.transition = ''; bar.style.width = pct + '%'; }
                animateSkillCounter(pctEl, pct, 2200);
            });
        });
    }

    const toolCards = document.querySelectorAll('.tool-card');
    if (toolCards.length) {
        if ('IntersectionObserver' in window && !prefersReduced) {
            const barObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        runCardSkillAnim(entry.target);
                        barObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.2 });
            toolCards.forEach(card => barObserver.observe(card));
        } else {
            toolCards.forEach(card => {
                const bar = card.querySelector('.js-tool-bar');
                const pctEl = card.querySelector('.js-tool-pct');
                const pct = parseInt(bar ? bar.dataset.pct : '0', 10) || 0;
                if (bar) bar.style.width = pct + '%';
                if (pctEl) pctEl.textContent = pct + '%';
            });
        }
    }

    const skillFilterBtns = document.querySelectorAll('.js-skill-filter');
    if (skillFilterBtns.length && toolCards.length) {
        skillFilterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.filter || 'all';
                skillFilterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
                toolCards.forEach(c => c.classList.add('is-shuffling'));
                setTimeout(() => {
                    toolCards.forEach(card => {
                        const match = filter === 'all' || card.dataset.skillType === filter;
                        card.hidden = !match;
                        if (match) {
                            requestAnimationFrame(() => {
                                card.classList.remove('is-shuffling');
                                runCardSkillAnim(card);
                            });
                        }
                    });
                }, 220);
            });
        });
    }

    // 14. Modal Expandido de Ferramenta / Habilidade
    const skillsDataEl = document.getElementById('fuchs-skills-data');
    const skillModal = document.getElementById('skill-modal');
    if (skillsDataEl && skillModal) {
        let skillsData = {};
        try { skillsData = JSON.parse(skillsDataEl.textContent || '{}'); } catch (e) {}

        const mIcon  = document.getElementById('skill-modal-icon');
        const mTitle = document.getElementById('skill-modal-title');
        const mTime  = document.getElementById('skill-modal-time');
        const mLevel = document.getElementById('skill-modal-level');
        const mPct   = document.getElementById('skill-modal-pct');
        const mFill  = document.getElementById('skill-modal-fill');
        const mDesc  = document.getElementById('skill-modal-desc');
        const mCursosWrap = document.getElementById('skill-modal-cursos-wrap');
        const mCursosList = document.getElementById('skill-modal-cursos-list');
        const mCount = document.getElementById('skill-modal-proj-count');
        const mList  = document.getElementById('skill-modal-proj-list');

        const closeSkill = () => {
            skillModal.classList.remove('is-open');
            skillModal.setAttribute('aria-hidden', 'true');
        };

        document.querySelectorAll('.js-open-skill').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = skillsData[btn.dataset.skillIdx];
                if (!item) return;

                if (mIcon) {
                    mIcon.innerHTML = item.icon_svg || '';
                    mIcon.hidden = !item.icon_svg;
                }
                mTitle.textContent = item.nome || '';
                mTime.textContent  = item.tempo || '';
                mTime.hidden       = !(item.tempo && item.tempo.trim() !== '');
                mLevel.textContent = item.nivel || '';

                if (item.descricao && item.descricao.trim() !== '') {
                    mDesc.textContent = item.descricao;
                    mDesc.hidden = false;
                } else {
                    mDesc.textContent = '';
                    mDesc.hidden = true;
                }

                const cursos = Array.isArray(item.cursos) ? item.cursos : [];
                mCursosList.innerHTML = '';
                if (cursos.length > 0) {
                    mCursosWrap.hidden = false;
                    cursos.forEach(c => {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'meta-badge meta-badge-btn';
                        b.innerHTML = `${c.tipo}: ${c.titulo} ${FUCHS_SVG.arrowUpRight}`;
                        b.addEventListener('click', () => {
                            closeSkill();
                            const targetCard = document.getElementById('curso-card-' + c.idx);
                            if (targetCard) highlightElement(targetCard);
                        });
                        mCursosList.appendChild(b);
                    });
                } else {
                    mCursosWrap.hidden = true;
                }

                const projs = Array.isArray(item.projects) ? item.projects : [];
                mList.innerHTML = '';
                if (projs.length > 0) {
                    mCount.textContent = `${projs.length} ${projs.length === 1 ? 'Projeto relacionado' : 'Projetos relacionados'} (tag "${item.nome}")`;
                    projs.forEach(p => {
                        const li = document.createElement('li');
                        const a = document.createElement('a');
                        a.href = p.url;
                        const thumbHtml = p.thumb
                            ? `<img class="skill-proj-thumb" src="${p.thumb}" alt="" loading="lazy">`
                            : `<span class="skill-proj-thumb-fallback" aria-hidden="true">PRJ</span>`;
                        a.innerHTML = `${thumbHtml}<span class="skill-proj-title">${p.title}</span><span class="skill-proj-arrow">${FUCHS_SVG.arrowRight}</span>`;
                        li.appendChild(a);
                        mList.appendChild(li);
                    });
                } else {
                    mCount.textContent = `0 Projetos relacionados (tag "${item.nome}")`;
                    const pEmpty = document.createElement('p');
                    pEmpty.className = 'skill-empty-proj';
                    pEmpty.textContent = 'Nenhum projeto cadastrado com esta tag ainda.';
                    mList.appendChild(pEmpty);
                }

                mFill.style.transition = 'none'; mFill.style.width = '0%'; mFill.style.background = item.gradient || '';
                mPct.textContent = '0%';

                skillModal.classList.add('is-open');
                skillModal.setAttribute('aria-hidden', 'false');

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        mFill.style.transition = '';
                        mFill.style.width = (item.pct || 0) + '%';
                        animateSkillCounter(mPct, item.pct || 0, 2200);
                    });
                });
            });
        });

        skillModal.querySelectorAll('.js-close-skill').forEach(b => b.addEventListener('click', closeSkill));
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && skillModal.classList.contains('is-open')) closeSkill(); });
    }

    // 15. Modal de Cursos, Certificações & Premiações (Múltiplos arquivos — Item 4)
    const cursosDataEl = document.getElementById('fuchs-cursos-data');
    const cursoModal   = document.getElementById('curso-modal');
    if (cursosDataEl && cursoModal) {
        let cursosData = {};
        try { cursosData = JSON.parse(cursosDataEl.textContent || '{}'); } catch (e) {}

        const cTipo = document.getElementById('curso-modal-tipo');
        const cTitle = document.getElementById('curso-modal-title');
        const cPer   = document.getElementById('curso-modal-periodo');
        const cInst  = document.getElementById('curso-modal-inst');
        const cDesc  = document.getElementById('curso-modal-desc');
        const cTagsWrap = document.getElementById('curso-modal-tags-wrap');
        const cTags     = document.getElementById('curso-modal-tags');
        const cFileWrap = document.getElementById('curso-modal-file-wrap');
        const cFileActs = document.getElementById('curso-modal-file-actions');
        const cFilePrev = document.getElementById('curso-modal-file-preview');

        const closeCurso = () => {
            cursoModal.classList.remove('is-open');
            cursoModal.setAttribute('aria-hidden', 'true');
            cFilePrev.innerHTML = '';
        };

        document.querySelectorAll('.js-open-curso').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = cursosData[btn.dataset.cursoIdx];
                if (!item) return;

                cTipo.textContent  = item.tipo || 'Curso';
                cTitle.textContent = item.titulo || '';
                cPer.textContent   = item.periodo || '';
                cInst.textContent  = item.instituicao || '';

                if (item.descricao && item.descricao.trim() !== '') {
                    cDesc.textContent = item.descricao;
                    cDesc.hidden = false;
                } else {
                    cDesc.textContent = '';
                    cDesc.hidden = true;
                }

                cTags.innerHTML = '';
                if (item.tags && item.tags.length) {
                    cTagsWrap.hidden = false;
                    item.tags.forEach(t => {
                        const tb = document.createElement('button');
                        tb.type = 'button';
                        tb.className = 'meta-badge meta-badge-accent meta-badge-btn';
                        tb.innerHTML = t.name + ' ' + FUCHS_SVG.arrowUpRight;
                        tb.addEventListener('click', () => {
                            closeCurso();
                            jumpToSkillSlug(t.slug);
                        });
                        cTags.appendChild(tb);
                    });
                } else {
                    cTagsWrap.hidden = true;
                }

                cFileActs.innerHTML = '';
                cFilePrev.innerHTML = '';
                const arqs = Array.isArray(item.arquivos) ? item.arquivos : [];
                if (arqs.length > 0) {
                    cFileWrap.hidden = false;
                    arqs.forEach(arq => {
                        const row = document.createElement('div');
                        row.className = 'curso-file-item-row';

                        const nameSpan = document.createElement('span');
                        nameSpan.textContent = arq.label || 'Arquivo';
                        row.appendChild(nameSpan);

                        const btnGroup = document.createElement('div');
                        btnGroup.style.display = 'flex';
                        btnGroup.style.gap = '8px';

                        const ext = arq.url.split('.').pop().toLowerCase().split('?')[0];
                        const isImg = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext);
                        const isPdf = ext === 'pdf';

                        if (isPdf || isImg) {
                            const prevBtn = document.createElement('button');
                            prevBtn.type = 'button';
                            prevBtn.className = 'btn btn-glass btn-sm';
                            prevBtn.innerHTML = FUCHS_SVG.eye + ' Prévia';
                            prevBtn.addEventListener('click', () => {
                                cFilePrev.innerHTML = isPdf
                                    ? `<iframe src="${arq.url}" title="Prévia"></iframe>`
                                    : `<img src="${arq.url}" alt="${arq.label}">`;
                            });
                            btnGroup.appendChild(prevBtn);
                        }

                        const dlLink = document.createElement('a');
                        dlLink.href = arq.url;
                        dlLink.setAttribute('download', '');
                        dlLink.target = '_blank';
                        dlLink.rel = 'noopener noreferrer';
                        dlLink.className = 'btn btn-primary btn-sm';
                        dlLink.innerHTML = FUCHS_SVG.download + ' Baixar';
                        btnGroup.appendChild(dlLink);

                        row.appendChild(btnGroup);
                        cFileActs.appendChild(row);
                    });
                } else {
                    cFileWrap.hidden = true;
                }

                cursoModal.classList.add('is-open');
                cursoModal.setAttribute('aria-hidden', 'false');
            });
        });

        cursoModal.querySelectorAll('.js-close-curso').forEach(b => b.addEventListener('click', closeCurso));
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && cursoModal.classList.contains('is-open')) closeCurso(); });
    }
});


// === v1.5.0: Depoimentos em Anel 3D (Item 2) & Timeline SVG Contínua (Item 4) ===
document.addEventListener('DOMContentLoaded', () => {
    // 1. Depoimentos 3D Ring Carousel
    const depStage = document.getElementById('dep-ring-stage');
    const depRing  = document.getElementById('dep-ring');
    if (depStage && depRing) {
        const slides = Array.from(depRing.querySelectorAll('.dep-slide'));
        const count  = slides.length;
        let curIdx = 0;
        let curStep = 0;

        function layoutDepRing() {
            if (count <= 1) return;
            const w = depRing.clientWidth || 520;
            const stepAngle = 360 / count;
            const radius = count === 2 ? Math.round(w * 0.62) : Math.round((w / 2) / Math.tan(Math.PI / count)) + 64;
            slides.forEach((s, i) => {
                const deg = i * stepAngle;
                const sc  = i === curIdx ? 1.04 : 0.84;
                s.style.transform = `rotateY(${deg}deg) translateZ(${radius}px) scale(${sc})`;
            });
            depRing.style.transform = `translateZ(-${radius}px) rotateY(${-curStep * stepAngle}deg)`;
        }

        function goDep(delta) {
            if (count <= 1) return;
            curStep += delta;
            curIdx = ((curStep % count) + count) % count;
            slides.forEach((s, i) => s.classList.toggle('is-active', i === curIdx));
            layoutDepRing();
        }

        layoutDepRing();
        window.addEventListener('resize', layoutDepRing);
        document.querySelector('.js-dep-prev')?.addEventListener('click', () => goDep(-1));
        document.querySelector('.js-dep-next')?.addEventListener('click', () => goDep(1));

        // v2.5.9: Swipe horizontal com o dedo nos Depoimentos (Mobile)
        let depTouchX = 0, depTouchY = 0;
        depStage.addEventListener('touchstart', e => {
            if (e.touches.length !== 1) return;
            depTouchX = e.touches[0].clientX;
            depTouchY = e.touches[0].clientY;
        }, { passive: true });
        depStage.addEventListener('touchend', e => {
            if (!e.changedTouches.length) return;
            const dx = e.changedTouches[0].clientX - depTouchX;
            const dy = e.changedTouches[0].clientY - depTouchY;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                goDep(dx < 0 ? 1 : -1);
            }
        }, { passive: true });
        slides.forEach(s => {
            s.addEventListener('click', () => {
                const idx = parseInt(s.dataset.index, 10);
                if (idx !== curIdx) {
                    let diff = idx - curIdx;
                    if (diff > count / 2) diff -= count;
                    if (diff < -count / 2) diff += count;
                    goDep(diff);
                }
            });
        });
    }

    // 2. Timeline SVG Contínua Única em Zigue-Zague (Item 4)
    document.querySelectorAll('.timeline-zigzag-legacy-disabled').forEach(wrap => {
        const svg = wrap.querySelector('.timeline-continuous-svg');
        const rows = Array.from(wrap.querySelectorAll('.timeline-row'));
        if (!svg || !rows.length) return;

        function buildPath() {
            if (window.innerWidth <= 767) { svg.innerHTML = ''; return; }
            const wrapRect = wrap.getBoundingClientRect();
            const cStart = wrap.dataset.tlStart || '#3B82F6';
            const cEnd   = wrap.dataset.tlEnd   || '#8B5CF6';
            const padX = 12;
            const xL = padX;
            const xR = wrapRect.width - padX;
            const ys = rows.map(r => {
                const anchor = r.querySelector('.timeline-anchor');
                const ar = anchor ? anchor.getBoundingClientRect() : r.getBoundingClientRect();
                return (ar.top + ar.height / 2) - wrapRect.top;
            });

            let d = `M ${xL} ${ys[0]}`;
            for (let i = 0; i < ys.length; i++) {
                const goRight = (i % 2 === 0);
                const endX = goRight ? xR : xL;
                d += ` L ${endX} ${ys[i]}`;
                if (i < ys.length - 1) {
                    const nextY = ys[i + 1];
                    const midY = (ys[i] + nextY) / 2;
                    const curveX = goRight ? endX + 26 : endX - 26;
                    d += ` C ${curveX} ${ys[i]}, ${curveX} ${nextY}, ${endX} ${nextY}`;
                }
            }

            svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
            svg.innerHTML = `
                <defs>
                    <linearGradient id="tlGradAll" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${cStart}"/>
                        <stop offset="100%" stop-color="${cEnd}"/>
                    </linearGradient>
                </defs>
                <path d="${d}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" stroke-linecap="round"/>
                <path class="tl-anim-path" d="${d}" fill="none" stroke="url(#tlGradAll)" stroke-width="4" stroke-linecap="round"/>
            `;

            const animPath = svg.querySelector('.tl-anim-path');
            if (animPath) {
                const len = animPath.getTotalLength();
                animPath.style.strokeDasharray = len;
                animPath.style.strokeDashoffset = wrap.classList.contains('is-revealed') ? '0' : len;
                animPath.style.transition = 'stroke-dashoffset 3.2s cubic-bezier(0.22, 1, 0.36, 1)';
                if (wrap.classList.contains('is-revealed')) {
                    requestAnimationFrame(() => { animPath.style.strokeDashoffset = '0'; });
                }
            }
        }

        buildPath();
        window.addEventListener('resize', buildPath);

        const obs = new MutationObserver(() => {
            if (wrap.classList.contains('is-revealed')) {
                const p = svg.querySelector('.tl-anim-path');
                if (p) p.style.strokeDashoffset = '0';
            }
        });
        obs.observe(wrap, { attributes: true, attributeFilter: ['class'] });
    });
});


// === v1.6.0: Bio expansível (Item 11) & Filtros de Cursos/Certificações/Premiações (Item 12) ===
document.addEventListener('DOMContentLoaded', () => {
    // Bio toggle
    const bioCard = document.getElementById('about-bio-card');
    const bioToggle = document.getElementById('about-bio-toggle');
    if (bioCard && bioToggle) {
        bioToggle.addEventListener('click', () => {
            const exp = bioCard.classList.toggle('is-expanded');
            bioToggle.setAttribute('aria-expanded', exp ? 'true' : 'false');
            const lbl = bioToggle.querySelector('.bio-toggle-text');
            if (lbl) lbl.textContent = exp ? 'Recolher biografia' : 'Expandir biografia';
        });
    }

    // Filtros por tipo em Cursos, Certificações e Premiações
    const cursoBtns = document.querySelectorAll('.js-curso-filter');
    const cursoCards = document.querySelectorAll('.curso-card');
    if (cursoBtns.length && cursoCards.length) {
        cursoBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.filter || 'all';
                cursoBtns.forEach(b => b.classList.toggle('is-active', b === btn));
                cursoCards.forEach(card => {
                    const match = filter === 'all' || card.dataset.cursoTipo === filter;
                    card.hidden = !match;
                });
            });
        });
    }
});


// === v1.7.0: Fixes (Hero 4s timer, Depoimentos 2-3 items, Timeline ResizeObserver, Cursos senha & animação, Bio scroll) ===
document.addEventListener('DOMContentLoaded', () => {
    // Item 3: Timer exato de 4 segundos mantendo os gradientes sobre o vídeo Hero
    const plasmaIntro = document.querySelector('.hero-plasma-intro');
    if (plasmaIntro) {
        setTimeout(() => {
            plasmaIntro.classList.add('is-done');
        }, 4000);
    }

    // Item 2: Depoimentos com 2 ou 3 itens posicionados claramente nas laterais (sem esconder atrás)
    const depRing = document.getElementById('dep-ring');
    if (depRing) {
        const dSlides = Array.from(depRing.querySelectorAll('.dep-slide'));
        if (dSlides.length === 2 || dSlides.length === 3) {
            const relayoutFew = () => {
                const w = depRing.clientWidth || 520;
                const activeIdx = dSlides.findIndex(s => s.classList.contains('is-active'));
                const cur = activeIdx >= 0 ? activeIdx : 0;
                depRing.style.transform = 'none';
                dSlides.forEach((s, i) => {
                    const rel = (i - cur + dSlides.length) % dSlides.length;
                    if (rel === 0) {
                        s.style.transform = 'translateX(0) translateZ(0) rotateY(0deg) scale(1.03)';
                        s.style.zIndex = '50';
                    } else if (rel === 1) {
                        s.style.transform = `translateX(${Math.round(w * 0.62)}px) translateZ(-180px) rotateY(-28deg) scale(0.82)`;
                        s.style.zIndex = '20';
                    } else {
                        s.style.transform = `translateX(${-Math.round(w * 0.62)}px) translateZ(-180px) rotateY(28deg) scale(0.82)`;
                        s.style.zIndex = '20';
                    }
                });
            };
            relayoutFew();
            window.addEventListener('resize', relayoutFew);
            const dObs = new MutationObserver(relayoutFew);
            dSlides.forEach(s => dObs.observe(s, { attributes: true, attributeFilter: ['class'] }));
        }
    }

    // Item 5: Timeline SVG sempre ancorada às bolinhas mesmo ao expandir/contrair âncoras
    document.querySelectorAll('.timeline-zigzag-legacy-disabled').forEach(wrap => {
        const triggerRebuild = () => wrap.dispatchEvent(new CustomEvent('fuchs:timeline-rebuild'));
        if ('ResizeObserver' in window) {
            const ro = new ResizeObserver(triggerRebuild);
            ro.observe(wrap);
        }
        wrap.querySelectorAll('.js-timeline-anchor').forEach(btn => {
            btn.addEventListener('click', () => {
                const start = performance.now();
                function syncLoop(now) {
                    triggerRebuild();
                    if (now - start < 480) requestAnimationFrame(syncLoop);
                }
                requestAnimationFrame(syncLoop);
            });
        });
    });

    // Item 7: Acompanhamento gentil da visão do usuário ao expandir/contrair a Biografia
    const bioToggle = document.getElementById('about-bio-toggle');
    const bioCard   = document.getElementById('about-bio-card');
    if (bioToggle && bioCard) {
        bioToggle.addEventListener('click', () => {
            setTimeout(() => {
                if (bioCard.classList.contains('is-expanded')) {
                    bioToggle.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                } else {
                    bioCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 260);
        });
    }

    // Item 6: Animação suave nos filtros de Cursos, Certificações e Premiações + estado vazio
    const cBtns  = document.querySelectorAll('.js-curso-filter');
    const cCards = document.querySelectorAll('.curso-card');
    const cEmpty = document.getElementById('cursos-empty-msg');
    if (cBtns.length && cCards.length) {
        cBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.filter || 'all';
                cCards.forEach(c => c.classList.add('is-filtering'));
                setTimeout(() => {
                    let vis = 0;
                    cCards.forEach(card => {
                        const match = filter === 'all' || card.dataset.cursoTipo === filter;
                        card.hidden = !match;
                        if (match) {
                            vis++;
                            requestAnimationFrame(() => card.classList.remove('is-filtering'));
                        }
                    });
                    if (cEmpty) cEmpty.hidden = vis > 0;
                }, 200);
            });
        });
    }

    // Item 1: Proteção por senha nos arquivos de Cursos/Certificados/Prêmios + Modal Solicitar Senha
    const solModal = document.getElementById('solicitar-senha-modal');
    if (solModal) {
        solModal.querySelectorAll('.js-close-solicitar').forEach(b => {
            b.addEventListener('click', () => {
                solModal.classList.remove('is-open');
                solModal.setAttribute('aria-hidden', 'true');
            });
        });
    }

    const cursosDataEl = document.getElementById('fuchs-cursos-data');
    const cFileActs    = document.getElementById('curso-modal-file-actions');
    if (cursosDataEl && cFileActs) {
        let cData = {};
        try { cData = JSON.parse(cursosDataEl.textContent || '{}'); } catch (e) {}

        document.querySelectorAll('.js-open-curso').forEach(btn => {
            btn.addEventListener('click', () => {
                const item = cData[btn.dataset.cursoIdx];
                if (!item || !item.req_pass || !item.senha) return;

                // Envolve os botões de download em um gate de senha
                setTimeout(() => {
                    const origHtml = cFileActs.innerHTML;
                    if (!origHtml.trim()) return;
                    cFileActs.innerHTML = `
                        <div class="curso-pass-gate">
                            <span style="font-size:0.86rem;color:var(--color-text-secondary);">${FUCHS_SVG.lock} Este documento é protegido por senha.</span>
                            <div class="curso-pass-row">
                                <input type="password" class="curso-pass-input" placeholder="Digite a senha...">
                                <button type="button" class="btn btn-primary btn-sm js-unlock-curso">Desbloquear</button>
                                <button type="button" class="btn btn-glass btn-sm js-open-solicitar">Solicitar senha</button>
                            </div>
                            <p class="curso-pass-error" hidden>Senha incorreta. Tente novamente.</p>
                        </div>
                    `;
                    const inp = cFileActs.querySelector('.curso-pass-input');
                    const err = cFileActs.querySelector('.curso-pass-error');
                    const unlock = () => {
                        if (inp.value.trim() === item.senha) {
                            cFileActs.innerHTML = origHtml;
                        } else {
                            err.hidden = false;
                        }
                    };
                    cFileActs.querySelector('.js-unlock-curso')?.addEventListener('click', unlock);
                    inp?.addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });
                    cFileActs.querySelector('.js-open-solicitar')?.addEventListener('click', () => {
                        if (solModal) {
                            solModal.classList.add('is-open');
                            solModal.setAttribute('aria-hidden', 'false');
                        }
                    });
                }, 0);
            });
        });
    }
});


// === v1.8.0: Timeline SVG alinhada no eixo exato (sem offset de transform) + responsiva ao scroll (Item 2) ===
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.timeline-zigzag-legacy-disabled').forEach(wrap => {
        const svg  = wrap.querySelector('.timeline-continuous-svg');
        const rows = Array.from(wrap.querySelectorAll('.timeline-row'));
        const items = Array.from(wrap.querySelectorAll('.timeline-item'));
        if (!svg || !rows.length) return;

        let pathLen = 0;

        function buildExactPath() {
            if (window.innerWidth <= 767) { svg.innerHTML = ''; return; }
            const w = wrap.clientWidth;
            const h = wrap.clientHeight;
            const cStart = wrap.dataset.tlStart || '#3B82F6';
            const cEnd   = wrap.dataset.tlEnd   || '#8B5CF6';
            const padX = 12, xL = padX, xR = w - padX;

            // Usa offsetTop de layout puro (imune a translateY de animações)
            const ys = rows.map(r => {
                const span = r.querySelector('.timeline-span-wrap');
                const spanCenter = span ? (span.offsetTop + span.offsetHeight / 2) : 30;
                return r.offsetTop + spanCenter;
            });

            let d = `M ${xL} ${ys[0]}`;
            for (let i = 0; i < ys.length; i++) {
                const goRight = (i % 2 === 0);
                const endX = goRight ? xR : xL;
                d += ` L ${endX} ${ys[i]}`;
                if (i < ys.length - 1) {
                    const nextY = ys[i + 1];
                    const curveX = goRight ? endX + 26 : endX - 26;
                    d += ` C ${curveX} ${ys[i]}, ${curveX} ${nextY}, ${endX} ${nextY}`;
                }
            }

            svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
            svg.innerHTML = `
                <defs>
                    <linearGradient id="tlGradAll" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${cStart}"/>
                        <stop offset="100%" stop-color="${cEnd}"/>
                    </linearGradient>
                </defs>
                <path d="${d}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" stroke-linecap="round"/>
                <path class="tl-anim-path" d="${d}" fill="none" stroke="url(#tlGradAll)" stroke-width="4" stroke-linecap="round"/>
            `;

            const animPath = svg.querySelector('.tl-anim-path');
            if (animPath) {
                pathLen = animPath.getTotalLength();
                animPath.style.strokeDasharray = pathLen;
                animPath.style.transition = 'stroke-dashoffset 0.55s ease-out';
                updateScrollProgress();
            }
        }

        function updateScrollProgress() {
            const animPath = svg.querySelector('.tl-anim-path');
            if (!animPath || !pathLen) return;
            const rect = wrap.getBoundingClientRect();
            const vh = window.innerHeight;
            // Progresso suave de 0 a 1 conforme o usuário rola pela sessão
            const raw = (vh * 0.78 - rect.top) / (rect.height + vh * 0.22);
            const prog = Math.max(0, Math.min(1, raw));
            animPath.style.strokeDashoffset = (pathLen * (1 - prog)).toFixed(1);

            items.forEach((it, idx) => {
                const threshold = (idx + 0.35) / Math.max(1, items.length);
                it.classList.toggle('is-scroll-shown', prog >= threshold * 0.88);
            });
        }

        buildExactPath();
        window.addEventListener('scroll', updateScrollProgress, { passive: true });
        wrap.addEventListener('fuchs:timeline-rebuild', buildExactPath);
        window.addEventListener('resize', buildExactPath);
    });
});


// === v1.9.0: Transição Espacial (Item 1), Principais Projetos 0->100% (Item 2) & Timeline exata (Item 7) ===

document.addEventListener('DOMContentLoaded', () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Item 1: Transição espacial entre páginas
    const trans = document.getElementById('fuchs-space-transition');
    if (trans) {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => trans.classList.remove('is-entering'));
        });
        window.addEventListener('pageshow', () => {
            trans.classList.remove('is-entering', 'is-leaving');
            document.body.classList.remove('is-page-leaving');
        });
        if (!prefersReduced) {
            document.addEventListener('click', e => {
                const a = e.target.closest('a[href]');
                if (!a) return;
                const href = a.getAttribute('href');
                if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.target === '_blank' || a.hasAttribute('download')) return;
                try {
                    const dest = new URL(a.href, window.location.href);
                    if (dest.origin !== window.location.origin) return;
                    if (dest.pathname === window.location.pathname && dest.search === window.location.search && dest.hash) return;
                    e.preventDefault();
                    document.body.classList.add('is-page-leaving');
                    trans.classList.add('is-leaving');
                    setTimeout(() => { window.location.href = dest.href; }, 380);
                } catch (err) {}
            });
        }
    }

    // Item 2: Principais Projetos — entrada e saída sequencial 0% -> 100% conforme scroll
    const featCards = document.querySelectorAll('.js-feat-pop');
    if (featCards.length) {
        if ('IntersectionObserver' in window && !prefersReduced) {
            const featObs = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    entry.target.classList.toggle('is-in-view', entry.isIntersecting);
                });
            }, { threshold: 0.12 });
            featCards.forEach(c => featObs.observe(c));
        } else {
            featCards.forEach(c => c.classList.add('is-in-view'));
        }
    }

    // Item 7: Timeline SVG alinhada exatamente ao centro real de .timeline-anchor + âncoras reveladas na passagem exata da linha
    document.querySelectorAll('.timeline-zigzag-legacy-disabled').forEach(wrap => {
        const svg  = wrap.querySelector('.timeline-continuous-svg');
        const rows = Array.from(wrap.querySelectorAll('.timeline-row'));
        if (!svg || !rows.length) return;

        let pathLen = 0;
        let nodeThresholds = [];

        function rebuildAccurate() {
            if (window.innerWidth <= 767) { svg.innerHTML = ''; return; }
            const wr = wrap.getBoundingClientRect();
            const cStart = wrap.dataset.tlStart || '#3B82F6';
            const cEnd   = wrap.dataset.tlEnd   || '#8B5CF6';
            const padX = 12, xL = padX, xR = wr.width - padX;

            const ys = rows.map(r => {
                const anchor = r.querySelector('.timeline-anchor');
                const ar = anchor ? anchor.getBoundingClientRect() : r.getBoundingClientRect();
                return (ar.top + ar.height / 2) - wr.top;
            });

            let d = `M ${xL} ${ys[0]}`;
            for (let i = 0; i < ys.length; i++) {
                const goRight = (i % 2 === 0);
                const endX = goRight ? xR : xL;
                d += ` L ${endX} ${ys[i]}`;
                if (i < ys.length - 1) {
                    const nextY = ys[i + 1];
                    const curveX = goRight ? endX + 26 : endX - 26;
                    d += ` C ${curveX} ${ys[i]}, ${curveX} ${nextY}, ${endX} ${nextY}`;
                }
            }

            svg.setAttribute('viewBox', `0 0 ${wr.width} ${wr.height}`);
            svg.innerHTML = `
                <defs>
                    <linearGradient id="tlGradAll" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${cStart}"/>
                        <stop offset="100%" stop-color="${cEnd}"/>
                    </linearGradient>
                </defs>
                <path d="${d}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" stroke-linecap="round"/>
                <path class="tl-anim-path" d="${d}" fill="none" stroke="url(#tlGradAll)" stroke-width="4" stroke-linecap="round"/>
            `;

            const animPath = svg.querySelector('.tl-anim-path');
            if (animPath) {
                pathLen = animPath.getTotalLength();
                animPath.style.strokeDasharray = pathLen;
                animPath.style.transition = 'stroke-dashoffset 0.35s ease-out';

                // Mapeia a ordem real de passagem da linha por cada âncora (respeitando zigue-zague)
                nodeThresholds = [];
                const totalRows = rows.length;
                rows.forEach((r, rIdx) => {
                    const rowItems = Array.from(r.querySelectorAll('.timeline-item'));
                    const goRight = (rIdx % 2 === 0);
                    rowItems.forEach(it => {
                        const a = it.querySelector('.timeline-anchor');
                        const ar = a ? a.getBoundingClientRect() : it.getBoundingClientRect();
                        const ax = (ar.left + ar.width / 2) - wr.left;
                        const rowFrac = goRight ? ((ax - xL) / Math.max(1, xR - xL)) : ((xR - ax) / Math.max(1, xR - xL));
                        const globalFrac = (rIdx + Math.max(0.04, Math.min(0.96, rowFrac))) / totalRows;
                        nodeThresholds.push({ el: it, at: globalFrac });
                    });
                });
                syncLineScroll();
            }
        }

        function syncLineScroll() {
            const animPath = svg.querySelector('.tl-anim-path');
            if (!animPath || !pathLen) return;
            const rect = wrap.getBoundingClientRect();
            const vh = window.innerHeight;
            const raw = (vh * 0.78 - rect.top) / (rect.height + vh * 0.18);
            const prog = Math.max(0, Math.min(1, raw));
            animPath.style.strokeDashoffset = (pathLen * (1 - prog)).toFixed(1);

            nodeThresholds.forEach(n => {
                n.el.classList.toggle('is-scroll-shown', prog >= n.at);
            });
        }

        setTimeout(rebuildAccurate, 120);
        window.addEventListener('scroll', syncLineScroll, { passive: true });
        wrap.addEventListener('fuchs:timeline-rebuild', rebuildAccurate);
        window.addEventListener('resize', rebuildAccurate);
    });
});


// === v2.0.0: Mobile Filters Toggle (2d) + Mobile Vertical Timeline & Anchor Click Fix (2c) ===
document.addEventListener('DOMContentLoaded', () => {
    // 2d: Toggle filtros no Portfólio mobile
    const fToggle = document.getElementById('mobile-filter-toggle');
    const fPanel  = document.getElementById('portfolio-filters-collapsible');
    if (fToggle && fPanel) {
        fToggle.addEventListener('click', () => {
            const open = fPanel.classList.toggle('is-open');
            fToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }

    // 2c: Garantir clique funcional nas âncoras em qualquer tela (desktop e mobile) + linha vertical no mobile
    document.querySelectorAll('.timeline-zigzag-legacy-disabled').forEach(wrap => {
        const svg   = wrap.querySelector('.timeline-continuous-svg');
        const items = Array.from(wrap.querySelectorAll('.timeline-item'));
        if (!svg || !items.length) return;

        // Delegação limpa para abrir/fechar âncora
        wrap.addEventListener('click', e => {
            const btn = e.target.closest('.js-timeline-anchor');
            if (!btn) return;
            e.stopImmediatePropagation();
            const item = btn.closest('.timeline-item');
            if (!item) return;
            const open = item.classList.toggle('is-open');
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            setTimeout(() => wrap.dispatchEvent(new CustomEvent('fuchs:timeline-rebuild')), 60);
            setTimeout(() => wrap.dispatchEvent(new CustomEvent('fuchs:timeline-rebuild')), 420);
        }, true);

        let mobLen = 0;
        let mobNodes = [];

        function buildMobileVertical() {
            if (window.innerWidth > 767) return;
            const wr = wrap.getBoundingClientRect();
            const cStart = wrap.dataset.tlStart || '#3B82F6';
            const cEnd   = wrap.dataset.tlEnd   || '#8B5CF6';
            const cx = wr.width / 2;
            const firstA = items[0].querySelector('.timeline-anchor');
            const lastA  = items[items.length - 1].querySelector('.timeline-anchor');
            const y1 = firstA ? (firstA.getBoundingClientRect().top + 14 - wr.top) : 20;
            const y2 = lastA  ? (lastA.getBoundingClientRect().top + 14 - wr.top) : (wr.height - 20);
            const d  = `M ${cx} ${y1} L ${cx} ${y2}`;

            svg.setAttribute('viewBox', `0 0 ${wr.width} ${wr.height}`);
            svg.innerHTML = `
                <defs>
                    <linearGradient id="tlGradMob" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="${cStart}"/>
                        <stop offset="100%" stop-color="${cEnd}"/>
                    </linearGradient>
                </defs>
                <path d="${d}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="4" stroke-linecap="round"/>
                <path class="tl-anim-path" d="${d}" fill="none" stroke="url(#tlGradMob)" stroke-width="4" stroke-linecap="round"/>
            `;
            const animPath = svg.querySelector('.tl-anim-path');
            if (animPath) {
                mobLen = animPath.getTotalLength();
                animPath.style.strokeDasharray = mobLen;
                animPath.style.transition = 'stroke-dashoffset 0.35s ease-out';
                mobNodes = items.map((it, idx) => ({
                    el: it,
                    at: idx / Math.max(1, items.length - 1) * 0.92
                }));
                syncMobileScroll();
            }
        }

        function syncMobileScroll() {
            if (window.innerWidth > 767) return;
            const animPath = svg.querySelector('.tl-anim-path');
            if (!animPath || !mobLen) return;
            const rect = wrap.getBoundingClientRect();
            const vh = window.innerHeight;
            const raw = (vh * 0.78 - rect.top) / (rect.height + vh * 0.15);
            const prog = Math.max(0, Math.min(1, raw));
            animPath.style.strokeDashoffset = (mobLen * (1 - prog)).toFixed(1);
            mobNodes.forEach(n => n.el.classList.toggle('is-scroll-shown', prog >= n.at));
        }

        setTimeout(buildMobileVertical, 180);
        window.addEventListener('scroll', syncMobileScroll, { passive: true });
        wrap.addEventListener('fuchs:timeline-rebuild', buildMobileVertical);
        window.addEventListener('resize', buildMobileVertical);
    });
});


// === v2.1.0: Voltar ao Topo 50%+1 (Item 3), HUD Buraco Negro (Item 4) & Timeline 100% responsiva com Hoje na ponta (Item 2) ===
document.addEventListener('DOMContentLoaded', () => {
    // Item 2h: Botão Voltar ao Topo aparece a partir da segunda sessão de todas as páginas
    const btt = document.getElementById('fuchs-back-to-top');
    if (btt) {
        const checkBtt = () => {
            const main = document.getElementById('main-content') || document.body;
            const secs = Array.from(main.querySelectorAll('section')).filter(s => s.offsetHeight > 40);
            let show = false;
            if (secs.length >= 2) {
                const secondTop = secs[1].getBoundingClientRect().top + window.scrollY;
                show = window.scrollY >= Math.max(180, secondTop - window.innerHeight * 0.45);
            } else {
                show = window.scrollY > 280;
            }
            btt.classList.toggle('is-visible', show);
        };
        checkBtt();
        window.addEventListener('scroll', checkBtt, { passive: true });
        window.addEventListener('resize', checkBtt, { passive: true });
        btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    // Item 4: Cliques no HUD do Buraco Negro -> rola para #home-pessoais e abre modal do projeto pessoal
    document.querySelectorAll('.js-hud-goto-pessoal').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const idx = link.dataset.pessoalIdx;
            if (document.body.classList.contains('home')) document.body.classList.add('home-is-risen');
            const sec = document.getElementById('home-pessoais');
            sec?.scrollIntoView({ behavior: 'smooth' });
            setTimeout(() => {
                const card = document.querySelector(`.js-open-pessoal[data-pessoal-idx="${idx}"]`);
                card?.click();
            }, 520);
        });
    });
    document.querySelectorAll('.js-hud-scroll-pessoais').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            if (document.body.classList.contains('home')) document.body.classList.add('home-is-risen');
            document.getElementById('home-pessoais')?.scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Item 2: Timeline SVG 100% responsiva terminando na última formação + marco "Hoje" no fim absoluto
    document.querySelectorAll('.timeline-zigzag-legacy-disabled').forEach(wrap => {
        const svg     = wrap.querySelector('.timeline-continuous-svg');
        const rows    = Array.from(wrap.querySelectorAll('.timeline-row'));
        const hojeCap = wrap.querySelector('.js-timeline-hoje');
        if (!svg || !rows.length) return;

        let pathLen = 0;
        let nodePts = [];

        function buildResponsiveEndPath() {
            if (window.innerWidth <= 767) {
                if (hojeCap) hojeCap.hidden = true;
                return;
            }
            const wr = wrap.getBoundingClientRect();
            const cStart = wrap.dataset.tlStart || '#3B82F6';
            const cEnd   = wrap.dataset.tlEnd   || '#8B5CF6';
            const showHoje = wrap.dataset.showHoje === '1';
            const padX = 16, xL = padX, xR = wr.width - padX;

            const ys = rows.map(r => {
                const a = r.querySelector('.timeline-anchor');
                const ar = a ? a.getBoundingClientRect() : r.getBoundingClientRect();
                return (ar.top + ar.height / 2) - wr.top;
            });

            // Descobre a posição X exata do último nó da última linha
            const lastRowIdx = rows.length - 1;
            const lastGoRight = (lastRowIdx % 2 === 0);
            const lastRowItems = Array.from(rows[lastRowIdx].querySelectorAll('.timeline-item'));
            const lastItem = lastRowItems[lastRowItems.length - 1];
            const lastAnchor = lastItem?.querySelector('.timeline-anchor');
            const lastAx = lastAnchor ? (lastAnchor.getBoundingClientRect().left + lastAnchor.getBoundingClientRect().width / 2 - wr.left) : (lastGoRight ? xR : xL);

            // Extensão sutil após o último nó para encerrar a linha (e posicionar "Hoje")
            const ext = showHoje ? 64 : 36;
            const finalEndX = lastGoRight ? Math.min(xR, lastAx + ext) : Math.max(xL, lastAx - ext);
            const finalEndY = ys[lastRowIdx];

            let d = `M ${xL} ${ys[0]}`;
            for (let i = 0; i < ys.length; i++) {
                const goRight = (i % 2 === 0);
                const isLast = (i === lastRowIdx);
                const endX = isLast ? finalEndX : (goRight ? xR : xL);
                d += ` L ${endX} ${ys[i]}`;
                if (!isLast) {
                    const nextY = ys[i + 1];
                    const curveX = goRight ? endX + 26 : endX - 26;
                    d += ` C ${curveX} ${ys[i]}, ${curveX} ${nextY}, ${endX} ${nextY}`;
                }
            }

            svg.setAttribute('viewBox', `0 0 ${wr.width} ${wr.height}`);
            svg.innerHTML = `
                <defs>
                    <linearGradient id="tlGradResp" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${cStart}"/>
                        <stop offset="100%" stop-color="${cEnd}"/>
                    </linearGradient>
                </defs>
                <path d="${d}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" stroke-linecap="round"/>
                <path class="tl-anim-path" d="${d}" fill="none" stroke="url(#tlGradResp)" stroke-width="4" stroke-linecap="round"/>
            `;

            if (hojeCap) {
                hojeCap.hidden = false;
                hojeCap.style.left = finalEndX + 'px';
                hojeCap.style.top  = finalEndY + 'px';
            }

            const animPath = svg.querySelector('.tl-anim-path');
            if (animPath) {
                pathLen = animPath.getTotalLength();
                animPath.style.strokeDasharray = pathLen;
                animPath.style.transition = 'stroke-dashoffset 0.35s ease-out';

                // Mapeia o comprimento real ao longo do SVG para cada âncora
                nodePts = [];
                rows.forEach((r, rIdx) => {
                    const rowItems = Array.from(r.querySelectorAll('.timeline-item'));
                    const goRight = (rIdx % 2 === 0);
                    rowItems.forEach(it => {
                        const a = it.querySelector('.timeline-anchor');
                        const ar = a ? a.getBoundingClientRect() : it.getBoundingClientRect();
                        const ax = (ar.left + ar.width / 2) - wr.left;
                        const rowFrac = goRight ? ((ax - xL) / Math.max(1, xR - xL)) : ((xR - ax) / Math.max(1, xR - xL));
                        const globalFrac = (rIdx + Math.max(0.03, Math.min(0.95, rowFrac))) / Math.max(1, rows.length);
                        nodePts.push({ el: it, at: globalFrac * 0.94 });
                    });
                });
                syncRespScroll();
            }
        }

        function syncRespScroll() {
            if (window.innerWidth <= 767) return;
            const animPath = svg.querySelector('.tl-anim-path');
            if (!animPath || !pathLen) return;
            const rect = wrap.getBoundingClientRect();
            const vh = window.innerHeight;
            const raw = (vh * 0.78 - rect.top) / (rect.height + vh * 0.18);
            const prog = Math.max(0, Math.min(1, raw));
            animPath.style.strokeDashoffset = (pathLen * (1 - prog)).toFixed(1);
            nodePts.forEach(n => n.el.classList.toggle('is-scroll-shown', prog >= n.at));
        }

        setTimeout(buildResponsiveEndPath, 220);
        window.addEventListener('scroll', syncRespScroll, { passive: true });
        wrap.addEventListener('fuchs:timeline-rebuild', buildResponsiveEndPath);
        window.addEventListener('resize', buildResponsiveEndPath);
    });
});


// === v2.2.0 Item 4: Esconder texto "Clique nos planetas" com fade-out ao rolar minimamente ===
document.addEventListener('DOMContentLoaded', () => {
    const heroHint = document.getElementById('hero-3d-hint');
    if (heroHint) {
        const syncHeroHint = () => {
            heroHint.classList.toggle('is-scrolled-hidden', window.scrollY > 4);
        };
        syncHeroHint();
        window.addEventListener('scroll', syncHeroHint, { passive: true });
    }
});


// === v2.5.0: Timeline Unificada & Normalizada (Item 1) + HUDs Arrastáveis (Item 2) ===
document.addEventListener('DOMContentLoaded', () => {
    // Item 1 (v2.5.1): Arrastar janelas .hero-hud-panel sem pular ao clicar sem arrastar
    document.querySelectorAll('.hero-hud-panel').forEach(panel => {
        const handle = panel.querySelector('.js-hud-drag');
        if (!handle) return;
        let dragging = false, moved = false, startX = 0, startY = 0, offX = 0, offY = 0;

        handle.addEventListener('pointerdown', e => {
            e.preventDefault();
            e.stopPropagation();
            const rect = panel.getBoundingClientRect();
            startX = e.clientX;
            startY = e.clientY;
            offX = e.clientX - rect.left;
            offY = e.clientY - rect.top;
            dragging = true;
            moved = false;
            handle.setPointerCapture(e.pointerId);
        });

        handle.addEventListener('pointermove', e => {
            if (!dragging) return;
            if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return;
            const parentRect = (panel.offsetParent || document.body).getBoundingClientRect();
            if (!moved) {
                moved = true;
                panel.classList.add('is-dragged');
            }
            const nx = Math.max(8, Math.min(parentRect.width - panel.offsetWidth - 8, e.clientX - parentRect.left - offX));
            const ny = Math.max(64, Math.min(parentRect.height - panel.offsetHeight - 8, e.clientY - parentRect.top - offY));
            panel.style.setProperty('left', nx + 'px', 'important');
            panel.style.setProperty('top',  ny + 'px', 'important');
        });

        handle.addEventListener('pointerup', e => {
            if (!dragging) return;
            dragging = false;
            try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
        });
    });

    // Controlador Único da Linha Temporal Vertical Unificada (Desktop + Mobile)
    // Linha vertical central, caps Início/Hoje nas pontas, âncoras na linha, detalhes expandem à direita (desktop) / abaixo (mobile)
    document.querySelectorAll('.timeline-zigzag').forEach(wrap => {
        const svg     = wrap.querySelector('.timeline-continuous-svg');
        const items   = Array.from(wrap.querySelectorAll('.timeline-item'));
        const startCap = wrap.querySelector('.timeline-cap.cap-start');
        const hojeCap  = wrap.querySelector('.js-timeline-hoje');
        if (!svg || !items.length) return;

        // Delegação: abrir/fechar detalhes ao clicar na âncora
        wrap.addEventListener('click', e => {
            const btn = e.target.closest('.js-timeline-anchor');
            if (!btn) return;
            e.stopImmediatePropagation();
            const item = btn.closest('.timeline-item');
            if (!item) return;
            const open = item.classList.toggle('is-open');
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            // Rebuild para recalcular centralização quando detalhes abrem/fecham
            setTimeout(rebuildTimeline, 60);
            setTimeout(rebuildTimeline, 420);
        }, true);

        let pathLen = 0;
        let nodePts = [];

        function rebuildTimeline() {
            const wr = wrap.getBoundingClientRect();
            if (wr.width < 20) return;
            const cStart = wrap.dataset.tlStart || '#3B82F6';
            const cEnd   = wrap.dataset.tlEnd   || '#8B5CF6';
            const showHoje = wrap.dataset.showHoje === '1';

            // Centro horizontal do container (linha vertical passa por aqui)
            const cx = wr.width / 2;

            // Primeira e última âncora para definir y1 (topo) e y2 (base)
            const firstA = items[0]?.querySelector('.timeline-anchor');
            const lastA  = items[items.length - 1]?.querySelector('.timeline-anchor');
            const firstY = firstA ? (firstA.getBoundingClientRect().top + firstA.getBoundingClientRect().height / 2 - wr.top) : 56;
            const lastY  = lastA  ? (lastA.getBoundingClientRect().top  + lastA.getBoundingClientRect().height / 2  - wr.top) : (wr.height - 64);

            // Margem extra para caps nas pontas exatas
            const capMargin = 48;
            const y1 = Math.max(18, firstY - capMargin);
            const y2 = showHoje ? (lastY + capMargin) : (lastY + 32);

            // SVG path vertical simples
            const d = `M ${cx} ${y1} L ${cx} ${y2}`;

            svg.setAttribute('viewBox', `0 0 ${wr.width} ${Math.max(wr.height, y2 + 36)}`);
            svg.innerHTML = `
                <defs>
                    <linearGradient id="tlGradUnified" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">
                        <stop offset="0%" stop-color="${cStart}"/>
                        <stop offset="100%" stop-color="${cEnd}"/>
                    </defs>
                    <path d="${d}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="4" stroke-linecap="round"/>
                    <path class="tl-anim-path" d="${d}" fill="none" stroke="url(#tlGradUnified)" stroke-width="4" stroke-linecap="round"/>
                `;

            // CSS vars para posicionar caps via CSS (translate(-50%,-50%))
            wrap.style.setProperty('--tl-cap-start-x', cx + 'px');
            wrap.style.setProperty('--tl-cap-start-y', y1 + 'px');
            wrap.style.setProperty('--tl-cap-end-x', cx + 'px');
            wrap.style.setProperty('--tl-cap-end-y', y2 + 'px');

            // Cap Início
            if (startCap) {
                startCap.style.left = cx + 'px';
                startCap.style.top  = y1 + 'px';
            }

            // Cap Hoje
            if (hojeCap) {
                hojeCap.hidden = !showHoje;
                if (showHoje) {
                    hojeCap.style.left = cx + 'px';
                    hojeCap.style.top  = y2 + 'px';
                }
            }

            // Calcular fração de cada âncora ao longo da linha (para animação de revelação)
            const totalY = Math.max(1, y2 - y1);
            nodePts = items.map(it => {
                const a = it.querySelector('.timeline-anchor');
                const ay = a ? (a.getBoundingClientRect().top + a.getBoundingClientRect().height / 2 - wr.top) : y1;
                const frac = Math.max(0.06, Math.min(0.96, (ay - y1) / totalY));
                return { el: it, at: frac };
            });

            // Animar desenho da linha no scroll
            const animPath = svg.querySelector('.tl-anim-path');
            if (animPath) {
                pathLen = animPath.getTotalLength();
                animPath.style.strokeDasharray = pathLen;
                animPath.style.transition = 'stroke-dashoffset 0.22s ease-out';
                syncTimelineScroll();
            }
        }

        function syncTimelineScroll() {
            const animPath = svg.querySelector('.tl-anim-path');
            if (!animPath || !pathLen) return;
            const rect = wrap.getBoundingClientRect();
            const vh = window.innerHeight;
            // Janela de desenho: começa quando a timeline entra na base da tela
            // (triggerY = fim do viewport) e termina quando ela sai pelo topo.
            // Isso faz a linha preencher ao longo de TODO o scroll da seção,
            // e não apenas num salto de ~120px.
            const triggerY = vh * 0.9;
            const span = Math.max(160, rect.height + vh * 0.55);
            const prog = Math.max(0, Math.min(1, (triggerY - rect.top) / span));

            animPath.style.strokeDashoffset = (pathLen * (1 - prog)).toFixed(1);
            nodePts.forEach(n => n.el.classList.toggle('is-scroll-shown', prog >= n.at));
        }

        setTimeout(rebuildTimeline, 160);
        window.addEventListener('scroll', syncTimelineScroll, { passive: true });
        window.addEventListener('resize', rebuildTimeline);
    });
});


// === v2.5.8: Plasma Loader 4 cores automático para todos os vídeos (.fuchs-player-wrap) ===
document.addEventListener('DOMContentLoaded', () => {
    function attachVideoPlasma(wrap) {
        if (!wrap || wrap.dataset.plasmaBound === '1') return;
        const media = wrap.querySelector('iframe, video');
        if (!media) return;
        wrap.dataset.plasmaBound = '1';

        const loader = document.createElement('div');
        loader.className = 'fuchs-video-plasma-loader';
        loader.setAttribute('aria-hidden', 'true');
        loader.innerHTML = '<div class="v-plasma-blob v-plasma-blob-1"></div><div class="v-plasma-blob v-plasma-blob-2"></div><div class="v-plasma-blob v-plasma-blob-3"></div><div class="v-plasma-blob v-plasma-blob-4"></div><div class="v-plasma-grain"></div>';
        wrap.appendChild(loader);

        let done = false;
        const hideLoader = (delayMs = 0) => {
            if (done) return;
            done = true;
            setTimeout(() => {
                loader.classList.add('is-loaded');
                setTimeout(() => { if (loader.parentNode) loader.remove(); }, 720);
            }, delayMs);
        };

        if (media.tagName === 'VIDEO') {
            if (media.readyState >= 2) {
                hideLoader(120);
            } else {
                media.addEventListener('loadeddata', () => hideLoader(120), { once: true });
                media.addEventListener('canplay', () => hideLoader(120), { once: true });
                media.addEventListener('playing', () => hideLoader(0), { once: true });
                media.addEventListener('error', () => hideLoader(0), { once: true });
                setTimeout(() => hideLoader(0), 4500);
            }
        } else {
            // iframe (YouTube / Vimeo)
            media.addEventListener('load', () => hideLoader(260), { once: true });
            media.addEventListener('error', () => hideLoader(0), { once: true });
            setTimeout(() => hideLoader(0), 5000);
        }
    }

    document.querySelectorAll('.fuchs-player-wrap').forEach(attachVideoPlasma);

    if ('MutationObserver' in window) {
        const obs = new MutationObserver(mutations => {
            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.classList?.contains('fuchs-player-wrap')) attachVideoPlasma(node);
                    node.querySelectorAll?.('.fuchs-player-wrap').forEach(attachVideoPlasma);
                }
            }
        });
        obs.observe(document.body, { childList: true, subtree: true });
    }
});


// === v2.6.0: Prévia Flutuante Cyber-Brutalista no Índice Editorial de Cursos/Certificações/Premiações ===
document.addEventListener('DOMContentLoaded', () => {
    const dataEl  = document.getElementById('fuchs-cursos-data');
    const preview = document.getElementById('cursos-float-preview');
    const rows    = document.querySelectorAll('.curso-editorial-row');
    if (!dataEl || !preview || !rows.length) return;

    // Portal para document.body para garantir z-index acima de TODAS as sessões do site
    if (preview.parentElement !== document.body) {
        document.body.appendChild(preview);
    }

    let cData = {};
    try { cData = JSON.parse(dataEl.textContent || '{}'); } catch (e) {}

    const elBadge  = document.getElementById('cfp-badge');
    const elYear   = document.getElementById('cfp-year');
    const elTitle  = document.getElementById('cfp-title');
    const elInst   = document.getElementById('cfp-inst');
    const elDesc   = document.getElementById('cfp-desc');
    const elFooter = document.getElementById('cfp-footer');

    const movePreview = (e) => {
        if (window.innerWidth <= 900) return;
        const pad = 18;
        const pw = preview.offsetWidth || 310;
        const ph = preview.offsetHeight || 160;
        let x = e.clientX + pad;
        let y = e.clientY + pad;
        if (x + pw > window.innerWidth - 12) x = e.clientX - pw - pad;
        if (y + ph > window.innerHeight - 12) y = e.clientY - ph - pad;
        preview.style.left = Math.max(12, x) + 'px';
        preview.style.top  = Math.max(12, y) + 'px';
    };

    rows.forEach(row => {
        row.addEventListener('mouseenter', e => {
            if (window.innerWidth <= 900) return;
            const item = cData[row.dataset.cursoIdx];
            if (!item) return;
            if (elBadge) elBadge.textContent = item.tipo || 'Curso';
            if (elYear)  elYear.textContent  = item.periodo || '';
            if (elTitle) elTitle.textContent = item.titulo || '';
            if (elInst)  elInst.textContent  = item.instituicao || '';
            if (elDesc) {
                elDesc.textContent = item.descricao || '';
                elDesc.hidden = !item.descricao;
            }
            if (elFooter) {
                const nArq = Array.isArray(item.arquivos) ? item.arquivos.length : 0;
                const arqTxt = nArq > 0 ? `${nArq} ${nArq === 1 ? 'anexo' : 'anexos'} • ` : '';
                elFooter.textContent = `${arqTxt}Clique para abrir detalhes`;
            }
            movePreview(e);
            preview.classList.add('is-visible');
        });
        row.addEventListener('mousemove', movePreview);
        row.addEventListener('mouseleave', () => preview.classList.remove('is-visible'));
        row.addEventListener('click', () => preview.classList.remove('is-visible'));
    });
});

// === v3.5.0: Gradientes da transição de página responsivos ao mouse no desktop ===
document.addEventListener('DOMContentLoaded', () => {
    const trans = document.getElementById('fuchs-space-transition');
    if (!trans) return;
    window.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch' || window.innerWidth <= 900) return;
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        trans.style.setProperty('--pt-mx', nx.toFixed(3));
        trans.style.setProperty('--pt-my', ny.toFixed(3));
    }, { passive: true });
});
