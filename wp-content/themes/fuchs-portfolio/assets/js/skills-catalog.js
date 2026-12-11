/**
 * Ferramentas & Habilidades — Catálogo com Anel de %, Busca, Filtro e Paginação (v3.1.0)
 */
(function () {
    'use strict';

    const CIRCUMFERENCE = 2 * Math.PI * 26; // r=26 -> 163.3628

    document.addEventListener('DOMContentLoaded', function () {
        const section = document.getElementById('ferramentas-habilidades');
        const grid    = document.getElementById('tools-grid');
        if (!section || !grid) return;

        const allCards   = Array.from(grid.querySelectorAll('.js-skill-ring-card'));
        const filterBtns = Array.from(section.querySelectorAll('.js-skills-filter'));
        const searchIn   = document.getElementById('skills-search');
        const perPageSel = document.getElementById('skills-per-page');
        const emptyMsg   = document.getElementById('skills-empty-msg');
        const pagWrap    = document.getElementById('skills-pagination-wrap');
        const pagNav     = document.getElementById('skills-pagination');
        const pageStatus = document.getElementById('skills-page-status');

        if (!allCards.length) return;

        const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let currentFilter  = 'all';
        let currentQuery   = '';
        let currentPerPage = parseInt(perPageSel ? perPageSel.value : '6', 10) || 6;
        let currentPage    = 1;
        let sectionEntered = false;

        function animateRing(card) {
            const fg    = card.querySelector('.js-ring-fg');
            const pctEl = card.querySelector('.js-ring-pct');
            const pct   = Math.min(100, Math.max(0, parseInt(card.dataset.skillPct || '0', 10) || 0));
            const targetOffset = CIRCUMFERENCE * (1 - pct / 100);

            if (reducedMotion || !fg) {
                if (fg) fg.style.strokeDashoffset = targetOffset.toFixed(2);
                if (pctEl) pctEl.textContent = pct + '%';
                return;
            }

            fg.style.transition = 'none';
            fg.style.strokeDashoffset = CIRCUMFERENCE.toFixed(2);
            if (pctEl) pctEl.textContent = '0%';

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    fg.style.transition = '';
                    fg.style.strokeDashoffset = targetOffset.toFixed(2);

                    if (!pctEl) return;
                    const dur = 1100;
                    const start = performance.now();
                    const easeOut = t => 1 - Math.pow(1 - t, 3);
                    function tick(now) {
                        const p = Math.min(1, (now - start) / dur);
                        pctEl.textContent = Math.round(easeOut(p) * pct) + '%';
                        if (p < 1) requestAnimationFrame(tick);
                        else pctEl.textContent = pct + '%';
                    }
                    requestAnimationFrame(tick);
                });
            });
        }

        function getFilteredCards() {
            const q = currentQuery.trim().toLowerCase();
            return allCards.filter(card => {
                const matchType = currentFilter === 'all' || card.dataset.skillType === currentFilter;
                if (!matchType) return false;
                if (!q) return true;
                const hay = (card.dataset.skillSearch || '').toLowerCase();
                return hay.indexOf(q) !== -1;
            });
        }

        function renderPagination(totalItems, totalPages, startIdx, endIdx) {
            if (!pagWrap || !pagNav) return;

            if (totalItems === 0 || totalPages <= 1) {
                pagWrap.hidden = true;
                pagNav.innerHTML = '';
                return;
            }

            pagWrap.hidden = false;
            if (pageStatus) {
                pageStatus.textContent = `Mostrando ${startIdx + 1}–${endIdx} de ${totalItems}`;
            }

            pagNav.innerHTML = '';

            const prevBtn = document.createElement('button');
            prevBtn.type = 'button';
            prevBtn.className = 'skills-page-btn';
            prevBtn.textContent = '‹';
            prevBtn.setAttribute('aria-label', 'Página anterior');
            prevBtn.disabled = currentPage <= 1;
            prevBtn.addEventListener('click', () => {
                if (currentPage > 1) { currentPage--; render(true); }
            });
            pagNav.appendChild(prevBtn);

            for (let p = 1; p <= totalPages; p++) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'skills-page-btn' + (p === currentPage ? ' is-active' : '');
                b.textContent = String(p);
                b.setAttribute('aria-label', `Página ${p}`);
                if (p === currentPage) b.setAttribute('aria-current', 'page');
                b.addEventListener('click', () => {
                    if (currentPage !== p) { currentPage = p; render(true); }
                });
                pagNav.appendChild(b);
            }

            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'skills-page-btn';
            nextBtn.textContent = '›';
            nextBtn.setAttribute('aria-label', 'Próxima página');
            nextBtn.disabled = currentPage >= totalPages;
            nextBtn.addEventListener('click', () => {
                if (currentPage < totalPages) { currentPage++; render(true); }
            });
            pagNav.appendChild(nextBtn);
        }

        function render(shouldAnimate) {
            const filtered = getFilteredCards();
            const total    = filtered.length;
            const perPage  = currentPerPage > 0 ? currentPerPage : Math.max(1, total);
            const totalPages = Math.max(1, Math.ceil(total / perPage));
            if (currentPage > totalPages) currentPage = totalPages;

            const startIdx = (currentPage - 1) * perPage;
            const endIdx   = Math.min(total, startIdx + perPage);
            const visibleSet = new Set(filtered.slice(startIdx, endIdx));

            if (emptyMsg) emptyMsg.hidden = total > 0;

            let stagger = 0;
            allCards.forEach(card => {
                const show = visibleSet.has(card);
                card.hidden = !show;
                if (show) {
                    if (shouldAnimate && !reducedMotion) {
                        card.classList.add('is-entering');
                        const delay = stagger * 45;
                        stagger++;
                        setTimeout(() => {
                            card.classList.remove('is-entering');
                            animateRing(card);
                        }, 20 + delay);
                    } else if (sectionEntered || reducedMotion) {
                        card.classList.remove('is-entering');
                        animateRing(card);
                    }
                }
            });

            renderPagination(total, totalPages, startIdx, endIdx);
        }

        // Eventos de filtro, busca e itens por página
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                currentFilter = btn.dataset.filter || 'all';
                currentPage = 1;
                filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
                render(true);
            });
        });

        if (searchIn) {
            searchIn.addEventListener('input', () => {
                currentQuery = searchIn.value || '';
                currentPage = 1;
                render(true);
            });
        }

        if (perPageSel) {
            perPageSel.addEventListener('change', () => {
                currentPerPage = parseInt(perPageSel.value, 10) || 0;
                currentPage = 1;
                render(true);
            });
        }

        // Suporte a .js-jump-skill (Experiências, Formações e ?skill=slug) com paginação
        function jumpToPagedSkill(slug) {
            if (!slug) return;
            currentFilter = 'all';
            currentQuery = '';
            filterBtns.forEach(b => b.classList.toggle('is-active', b.dataset.filter === 'all'));
            if (searchIn) searchIn.value = '';

            const filtered = getFilteredCards();
            const idx = filtered.findIndex(c => c.dataset.skillSlug === slug);
            if (idx !== -1) {
                const perPage = currentPerPage > 0 ? currentPerPage : Math.max(1, filtered.length);
                currentPage = Math.floor(idx / perPage) + 1;
                sectionEntered = true;
                render(true);
                const target = filtered[idx];
                setTimeout(() => {
                    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    target.classList.remove('is-highlighted');
                    void target.offsetWidth;
                    target.classList.add('is-highlighted');
                    setTimeout(() => target.classList.remove('is-highlighted'), 2400);
                }, 140);
            } else {
                section.scrollIntoView({ behavior: 'smooth' });
            }
        }

        document.querySelectorAll('.js-jump-skill').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopImmediatePropagation();
                jumpToPagedSkill(btn.dataset.skillSlug);
            }, true);
        });

        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('skill')) {
            setTimeout(() => jumpToPagedSkill(urlParams.get('skill')), 420);
        }

        // Render inicial + dispara animação dos anéis quando a seção entra na tela
        render(false);
        if ('IntersectionObserver' in window && !reducedMotion) {
            const obs = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && !sectionEntered) {
                        sectionEntered = true;
                        render(true);
                        obs.disconnect();
                    }
                });
            }, { threshold: 0.15 });
            obs.observe(section);
        } else {
            sectionEntered = true;
            render(false);
        }
    });
})();

    // Deck 3D interativo com parallax no mouse + filtro de categorias (Equipamentos)
    document.addEventListener('DOMContentLoaded', function () {
        const eqSection = document.getElementById('sobre-equipamentos');
        if (!eqSection) return;

        const cards = Array.from(eqSection.querySelectorAll('.js-eq-card'));
        const filterBtns = Array.from(eqSection.querySelectorAll('.js-eq-filter'));
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const cat = btn.dataset.eqCat || 'all';
                filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
                cards.forEach(c => {
                    c.hidden = (cat !== 'all' && c.dataset.eqCat !== cat);
                });
            });
        });

        if (!reduced) {
            cards.forEach(card => {
                card.addEventListener('pointermove', e => {
                    if (e.pointerType === 'touch') return;
                    const r = card.getBoundingClientRect();
                    const px = (e.clientX - r.left) / Math.max(1, r.width);
                    const py = (e.clientY - r.top) / Math.max(1, r.height);
                    const ry = (px - 0.5) * 14;
                    const rx = (0.5 - py) * 12;
                    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
                    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
                    card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
                    card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
                });
                card.addEventListener('pointerleave', () => {
                    card.style.setProperty('--rx', '0deg');
                    card.style.setProperty('--ry', '0deg');
                    card.style.setProperty('--mx', '50%');
                    card.style.setProperty('--my', '50%');
                });
            });
        }
    });
