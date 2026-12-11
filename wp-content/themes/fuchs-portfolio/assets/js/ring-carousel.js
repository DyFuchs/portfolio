document.addEventListener('DOMContentLoaded', () => {
    const stage = document.getElementById('project-ring-carousel');
    if (!stage) return;

    const ring = stage.querySelector('.ring-carousel-ring');
    const slides = Array.from(stage.querySelectorAll('.ring-slide'));
    const dots = Array.from(document.querySelectorAll('#ring-dots .ring-dot'));
    const prevBtn = document.querySelector('.js-ring-prev');
    const nextBtn = document.querySelector('.js-ring-next');
    const count = slides.length;

    let currentIndex = 0;
    let currentStep = 0;

    function computeRadius() {
        const w = ring.clientWidth || 680;
        if (count <= 1) return 0;
        if (count === 2) return Math.round(w * 0.56);
        const raw = Math.round((w / 2) / Math.tan(Math.PI / count)) + 36;
        // Limita o raio máximo para que carrosséis com muitos itens não cortem laterais/base
        return Math.min(raw, Math.round(w * 1.35));
    }

    function layoutRing() {
        if (count <= 1) return;
        const w = ring.clientWidth || 680;

        // Item 2: Quando houver poucos itens (2 ou 3), posiciona laterais visíveis ao lado do destaque
        if (count <= 3) {
            ring.style.transform = 'none';
            slides.forEach((slide, i) => {
                let rel = (i - currentIndex + count) % count;
                if (rel === 0) {
                    slide.style.transform = 'translateX(0) translateZ(0) rotateY(0deg) scale(1)';
                    slide.style.zIndex = '100';
                } else if (rel === 1) {
                    slide.style.transform = `translateX(${Math.round(w * 0.52)}px) translateZ(-220px) rotateY(-34deg) scale(0.68)`;
                    slide.style.zIndex = '50';
                } else {
                    slide.style.transform = `translateX(${-Math.round(w * 0.52)}px) translateZ(-220px) rotateY(34deg) scale(0.68)`;
                    slide.style.zIndex = '50';
                }
            });
            return;
        }

        const stepAngle = 360 / count;
        const radius = computeRadius();

        slides.forEach((slide, i) => {
            const deg = i * stepAngle;
            let dist = Math.abs(i - currentIndex);
            dist = Math.min(dist, count - dist);

            let scale = 1;
            if (dist === 1) scale = 0.66;
            else if (dist === 2) scale = 0.48;
            else if (dist >= 3) scale = 0.36;

            slide.style.transform = `rotateY(${deg}deg) translateZ(${radius}px) scale(${scale})`;
            slide.style.zIndex = String(100 - dist * 10);
        });

        ring.style.transform = `translateZ(-${radius}px) rotateX(-5deg) rotateY(${-currentStep * stepAngle}deg)`;
    }

    function pauseInactiveVideos() {
        slides.forEach((slide, i) => {
            if (i === currentIndex) return;
            slide.classList.remove('show-overlay');
            const vid = slide.querySelector('video');
            if (vid && !vid.paused) vid.pause();
            const iframe = slide.querySelector('iframe');
            if (iframe) iframe.src = iframe.src;
        });
    }

    function goTo(stepDelta) {
        if (count <= 1) return;
        currentStep += stepDelta;
        currentIndex = ((currentStep % count) + count) % count;
        slides.forEach((s, i) => s.classList.toggle('is-active', i === currentIndex));
        dots.forEach((d, i) => d.classList.toggle('is-active', i === currentIndex));
        layoutRing();
        pauseInactiveVideos();
    }

    function goToIndex(targetIdx) {
        if (count <= 1 || targetIdx === currentIndex) return;
        let diff = targetIdx - currentIndex;
        if (diff > count / 2) diff -= count;
        if (diff < -count / 2) diff += count;
        goTo(diff);
    }

    layoutRing();
    window.addEventListener('resize', layoutRing);
    if (prevBtn) prevBtn.addEventListener('click', () => goTo(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(1));
    dots.forEach(dot => dot.addEventListener('click', () => goToIndex(parseInt(dot.dataset.index, 10))));
    slides.forEach(slide => {
        slide.addEventListener('click', () => {
            const idx = parseInt(slide.dataset.index, 10);
            if (idx !== currentIndex) goToIndex(idx);
            else slide.classList.toggle('show-overlay');
        });
    });

    let touchStartX = 0;
    stage.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) goTo(dx < 0 ? 1 : -1);
    }, { passive: true });

    const lightbox = document.getElementById('project-media-lightbox');
    const lbSlot = document.getElementById('project-lightbox-slot');
    const lbPrev = lightbox ? lightbox.querySelector('.js-lb-prev') : null;
    const lbNext = lightbox ? lightbox.querySelector('.js-lb-next') : null;
    const lbCounter = document.getElementById('project-lightbox-counter');
    if (lightbox && lbSlot) {
        let lbIdx = 0;

        function renderLbSlide(idx, dir) {
            lbIdx = ((idx % count) + count) % count;
            const slide = slides[lbIdx];
            if (!slide) return;
            const mediaEl = slide.querySelector('.ring-slide-media');
            const html = mediaEl ? (mediaEl.dataset.rawHtml || mediaEl.innerHTML) : '';

            if (dir) {
                lbSlot.classList.remove('lb-anim-next', 'lb-anim-prev');
                void lbSlot.offsetWidth;
                lbSlot.innerHTML = html;
                lbSlot.classList.add(dir > 0 ? 'lb-anim-next' : 'lb-anim-prev');
            } else {
                lbSlot.innerHTML = html;
            }
            if (lbCounter) lbCounter.textContent = `${lbIdx + 1} / ${count}`;
            // Sincroniza o carrossel de fundo também
            if (lbIdx !== currentIndex) goToIndex(lbIdx);
        }

        document.querySelectorAll('.js-ring-fullscreen').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                renderLbSlide(parseInt(btn.dataset.index, 10) || 0, 0);
                lightbox.classList.add('is-open');
                lightbox.setAttribute('aria-hidden', 'false');
            });
        });

        if (lbPrev) lbPrev.addEventListener('click', e => { e.stopPropagation(); renderLbSlide(lbIdx - 1, -1); });
        if (lbNext) lbNext.addEventListener('click', e => { e.stopPropagation(); renderLbSlide(lbIdx + 1, 1); });

        const closeLb = () => {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            lbSlot.innerHTML = '';
        };
        lightbox.querySelectorAll('.js-close-lightbox').forEach(b => b.addEventListener('click', closeLb));
        document.addEventListener('keydown', e => {
            if (!lightbox.classList.contains('is-open')) return;
            if (e.key === 'Escape') closeLb();
            else if (e.key === 'ArrowLeft' && count > 1) renderLbSlide(lbIdx - 1, -1);
            else if (e.key === 'ArrowRight' && count > 1) renderLbSlide(lbIdx + 1, 1);
        });
    }
});

// === v3.8.0: Ajuste automático de proporção (1:1 / vertical / original) nos slides do Carrossel de Mídia ===
document.addEventListener('DOMContentLoaded', () => {
    const slides = document.querySelectorAll('#project-ring-carousel .ring-slide');
    if (!slides.length) return;

    function applyRatio(slide, w, h) {
        if (!w || !h) return;
        const inner = slide.querySelector('.ring-slide-inner');
        if (!inner) return;
        const ratio = w / h;
        // Se for 1:1 (quadrado) ou vertical/quase quadrado, ajusta o frame exato sem barras pretas laterais!
        if (ratio >= 0.85 && ratio <= 1.15) {
            inner.classList.add('is-ratio-fitted', 'is-ratio-square');
            inner.style.setProperty('--slide-ratio', '1 / 1');
        } else if (ratio < 0.85 || ratio > 1.85) {
            inner.classList.add('is-ratio-fitted');
            inner.style.setProperty('--slide-ratio', `${w} / ${h}`);
        }
    }

    slides.forEach(slide => {
        const img = slide.querySelector('.ring-slide-media img');
        if (img) {
            if (img.complete && img.naturalWidth) {
                applyRatio(slide, img.naturalWidth, img.naturalHeight);
            } else {
                img.addEventListener('load', () => applyRatio(slide, img.naturalWidth, img.naturalHeight), { once: true });
            }
        }
        const vid = slide.querySelector('.ring-slide-media video');
        if (vid) {
            if (vid.videoWidth) applyRatio(slide, vid.videoWidth, vid.videoHeight);
            else vid.addEventListener('loadedmetadata', () => applyRatio(slide, vid.videoWidth, vid.videoHeight), { once: true });
        }
    });
});
