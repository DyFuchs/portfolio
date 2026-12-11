/**
 * Custom Glassmorphic Dropdowns Site-Wide (v3.8.2)
 * - Substitui visualmente todos os <select> do frontend por menus suspensos modernos glassmórficos
 * - Portal automático para document.body com position: fixed e z-index: 99999 para NUNCA ser sobreposto por cards ou sessões
 */
(function () {
    'use strict';

    let openMenu = null;

    function positionPortal(entry) {
        if (!entry) return;
        const { trigger, menu, wrap } = entry;
        const r = trigger.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const vw = window.innerWidth || 1200;
        const spaceBelow = vh - r.bottom;
        const openUp = spaceBelow < 260 && r.top > spaceBelow;

        const minW = wrap.classList.contains('is-compact') ? Math.max(112, r.width) : Math.max(190, r.width);
        const w = Math.min(minW, vw - 24);
        let left = wrap.classList.contains('is-compact') ? (r.right - w) : r.left;
        left = Math.max(12, Math.min(vw - w - 12, left));

        menu.style.width = w + 'px';
        menu.style.left = left + 'px';
        if (openUp) {
            menu.style.top = 'auto';
            menu.style.bottom = (vh - r.top + 8) + 'px';
            menu.classList.add('is-up');
        } else {
            menu.style.bottom = 'auto';
            menu.style.top = (r.bottom + 8) + 'px';
            menu.classList.remove('is-up');
        }
    }

    function closeAll() {
        if (!openMenu) return;
        openMenu.wrap.classList.remove('is-open');
        openMenu.trigger.setAttribute('aria-expanded', 'false');
        openMenu.menu.classList.remove('is-open', 'is-up');
        openMenu.menu.setAttribute('aria-hidden', 'true');
        openMenu = null;
    }

    function enhanceSelect(sel) {
        if (!sel || sel.dataset.fuchsCselect === '1' || sel.closest('#wpadminbar')) return;
        sel.dataset.fuchsCselect = '1';

        const wrap = document.createElement('div');
        wrap.className = 'fuchs-cselect';
        if (sel.classList.contains('skills-per-page-select')) {
            wrap.classList.add('is-compact');
        }

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'fuchs-cselect-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        const lblSpan = document.createElement('span');
        lblSpan.className = 'fuchs-cselect-label';

        const arrow = document.createElement('span');
        arrow.className = 'fuchs-cselect-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';

        trigger.appendChild(lblSpan);
        trigger.appendChild(arrow);

        // Menu portado diretamente para document.body (z-index 99999 acima de tudo no site!)
        const menu = document.createElement('div');
        menu.className = 'fuchs-cselect-menu is-portal';
        menu.setAttribute('role', 'listbox');
        menu.setAttribute('aria-hidden', 'true');
        document.body.appendChild(menu);

        function rebuildOptions() {
            menu.innerHTML = '';
            const opts = Array.from(sel.options);
            const cur = sel.value;
            let activeText = opts[0] ? opts[0].textContent : '';

            opts.forEach((opt) => {
                const isSel = opt.value === cur;
                if (isSel) activeText = opt.textContent;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'fuchs-cselect-opt' + (isSel ? ' is-selected' : '');
                btn.setAttribute('role', 'option');
                btn.setAttribute('aria-selected', isSel ? 'true' : 'false');
                btn.dataset.value = opt.value;
                btn.innerHTML =
                    '<span class="fcs-opt-text"></span>' +
                    '<span class="fcs-opt-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>';
                btn.querySelector('.fcs-opt-text').textContent = opt.textContent;

                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (sel.value !== opt.value) {
                        sel.value = opt.value;
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    syncLabel();
                    closeAll();
                    trigger.focus();
                });
                menu.appendChild(btn);
            });
            lblSpan.textContent = activeText;
        }

        function syncLabel() {
            const cur = sel.value;
            const opts = Array.from(sel.options);
            const found = opts.find(o => o.value === cur) || opts[0];
            lblSpan.textContent = found ? found.textContent : '';
            menu.querySelectorAll('.fuchs-cselect-opt').forEach(b => {
                const match = b.dataset.value === cur;
                b.classList.toggle('is-selected', match);
                b.setAttribute('aria-selected', match ? 'true' : 'false');
            });
        }

        sel.parentNode.insertBefore(wrap, sel);
        wrap.appendChild(sel);
        wrap.appendChild(trigger);
        sel.classList.add('fuchs-cselect-native');
        sel.tabIndex = -1;

        rebuildOptions();

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = wrap.classList.contains('is-open');
            closeAll();
            if (!isOpen) {
                wrap.classList.add('is-open');
                trigger.setAttribute('aria-expanded', 'true');
                openMenu = { wrap, trigger, menu };
                positionPortal(openMenu);
                menu.classList.add('is-open');
                menu.setAttribute('aria-hidden', 'false');
                const selBtn = menu.querySelector('.is-selected');
                if (selBtn) selBtn.scrollIntoView({ block: 'nearest' });
            }
        });

        sel.addEventListener('change', syncLabel);
        new MutationObserver(rebuildOptions).observe(sel, { childList: true, subtree: true });
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('main select, .portfolio-filters select, .filter-bar select, .skills-toolbar select').forEach(enhanceSelect);
        document.addEventListener('click', closeAll);
        window.addEventListener('scroll', () => { if (openMenu) positionPortal(openMenu); }, { passive: true });
        window.addEventListener('resize', () => { if (openMenu) positionPortal(openMenu); }, { passive: true });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') closeAll();
        });
    });
})();
