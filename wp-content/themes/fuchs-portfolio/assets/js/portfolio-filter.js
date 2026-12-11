document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('portfolio-grid');
    if (!grid) return;

    const searchInput = document.getElementById('portfolio-search');
    const yearSelect  = document.getElementById('portfolio-year');
    const sortSelect  = document.getElementById('portfolio-sort');
    const tagSelect   = document.getElementById('portfolio-tag-select');
    const tagButtons  = document.querySelectorAll('.tag-pill');
    const emptyBox    = document.getElementById('portfolio-empty');
    const resetBtn    = document.getElementById('portfolio-reset');

    let activeTag = '';
    const urlPtag = new URLSearchParams(window.location.search).get('ptag');

    function setTag(slug) {
        activeTag = slug || '';
        tagButtons.forEach(b => b.classList.toggle('is-active', (b.dataset.tag || '') === activeTag));
        if (tagSelect) tagSelect.value = activeTag;
        applyFilters();
    }

    function applyFilters() {
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const year = yearSelect ? yearSelect.value : '';
        const sortDir = sortSelect ? sortSelect.value : 'desc';
        const cards = Array.from(grid.querySelectorAll('.project-card'));

        cards.sort((a, b) => {
            const da = parseInt(a.dataset.date || '0', 10);
            const db = parseInt(b.dataset.date || '0', 10);
            return sortDir === 'asc' ? da - db : db - da;
        });
        cards.forEach(c => grid.appendChild(c));

        let visibleCount = 0;
        cards.forEach(card => {
            const matchSearch = !query || (card.dataset.search || '').includes(query);
            const matchYear = !year || (card.dataset.year || '') === year;
            const matchTag = !activeTag || (card.dataset.tags || '').split(',').includes(activeTag);
            const show = matchSearch && matchYear && matchTag;
            card.hidden = !show;
            if (show) visibleCount++;
        });
        if (emptyBox) emptyBox.hidden = visibleCount > 0;
    }

    searchInput?.addEventListener('input', applyFilters);
    yearSelect?.addEventListener('change', applyFilters);
    sortSelect?.addEventListener('change', applyFilters);
    tagSelect?.addEventListener('change', () => setTag(tagSelect.value));
    tagButtons.forEach(btn => {
        btn.addEventListener('click', () => setTag(btn.dataset.tag || ''));
    });

    if (urlPtag) {
        setTag(urlPtag);
    }

    resetBtn?.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (yearSelect) yearSelect.value = '';
        if (sortSelect) sortSelect.value = 'desc';
        setTag('');
    });
});
