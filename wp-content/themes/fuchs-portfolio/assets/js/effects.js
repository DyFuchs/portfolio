document.addEventListener('DOMContentLoaded', () => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = document.getElementById('fuchs-starfield');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let stars = [], w = 0, h = 0;

        function initStars() {
            w = canvas.width = window.innerWidth;
            h = canvas.height = window.innerHeight;
            stars = [];
            const total = Math.min(130, Math.max(65, Math.floor((w * h) / 14000)));
            const clusters = Array.from({ length: 4 }, () => ({ x: Math.random() * w, y: Math.random() * h }));

            for (let i = 0; i < total; i++) {
                let x, y;
                if (i < total * 0.45) {
                    const c = clusters[i % clusters.length];
                    x = (c.x + (Math.random() - 0.5) * w * 0.28 + w) % w;
                    y = (c.y + (Math.random() - 0.5) * h * 0.28 + h) % h;
                } else {
                    x = Math.random() * w;
                    y = Math.random() * h;
                }
                const isBright = Math.random() < 0.16;
                stars.push({
                    x, y,
                    r: isBright ? (1.4 + Math.random() * 1.1) : (0.55 + Math.random() * 0.85),
                    baseAlpha: isBright ? 0.55 : 0.28,
                    phase: Math.random() * Math.PI * 2,
                    speed: 0.0004 + Math.random() * 0.0011
                });
            }
        }

        function drawStars(now) {
            ctx.clearRect(0, 0, w, h);
            for (let i = 0; i < stars.length; i++) {
                const s = stars[i];
                const twinkle = prefersReduced ? 0.7 : (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase)));
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(240, 244, 255, ${(s.baseAlpha * twinkle).toFixed(3)})`;
                ctx.fill();
            }
            if (!prefersReduced) requestAnimationFrame(drawStars);
        }

        initStars();
        requestAnimationFrame(drawStars);
        window.addEventListener('resize', () => { if (window.innerWidth !== w || window.innerHeight !== h) initStars(); });
    }

    if (prefersReduced) return;

    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (isFinePointer) {
        document.querySelectorAll('.js-tilt-card').forEach(card => {
            let rafId = null;
            card.addEventListener('mousemove', e => {
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                if (rafId) cancelAnimationFrame(rafId);
                rafId = requestAnimationFrame(() => {
                    card.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
                });
            });
            card.addEventListener('mouseleave', () => {
                if (rafId) cancelAnimationFrame(rafId);
                card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
            });
        });
    }

    const heroBg = document.querySelector('.js-hero-parallax');
    const parallaxShapes = document.querySelectorAll('.js-parallax-shape');

    function updateParallax() {
        const y = window.scrollY;
        const vh = window.innerHeight;
        if (heroBg && y < vh * 1.4) {
            heroBg.style.transform = `translate3d(0, ${(y * 0.35).toFixed(1)}px, 0)`;
        }
        parallaxShapes.forEach((el, idx) => {
            const parent = el.parentElement;
            if (!parent) return;
            const rect = parent.getBoundingClientRect();
            const centerDelta = (rect.top + rect.height / 2) - (vh / 2);
            const speed = parseFloat(el.dataset.parallaxSpeed) || (idx % 2 === 0 ? 0.24 : -0.22);
            const offsetY = Math.max(-140, Math.min(140, centerDelta * speed));
            const rot = (offsetY * 0.08).toFixed(2);
            el.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0) rotate(${rot}deg)`;
        });
    }

    if (heroBg || parallaxShapes.length) {
        let ticking = false;
        updateParallax();
        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(() => { updateParallax(); ticking = false; });
                ticking = true;
            }
        }, { passive: true });
    }
});
