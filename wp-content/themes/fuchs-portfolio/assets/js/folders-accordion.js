document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.js-folders-stack').forEach(stack => {
        stack.querySelectorAll('.folder-item').forEach(item => {
            const tab = item.querySelector('.folder-tab');
            item.addEventListener('click', e => {
                // Não alternar se o clique for em um link ou botão de tag interno
                if (e.target.closest('a, .js-jump-skill, .meta-badge-btn')) return;
                const isOpen = item.classList.toggle('is-open');
                if (tab) tab.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });
        });
    });
});
