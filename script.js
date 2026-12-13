document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // 1. УПРАВЛЕНИЕ МУЗЫКОЙ (С ХАКОМ ДЛЯ iPHONE)
    // ==========================================
    const music = document.getElementById('bgMusic');
    const btn = document.getElementById('musicBtn');
    const icon = document.getElementById('musicIcon');
    let isPlaying = false;
    let fadeInterval;

    const MAX_VOLUME = 0.3;
    const FADE_STEP = 30; 
    const VOLUME_STEP = MAX_VOLUME / (2000 / FADE_STEP);

    const iconPlay = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`;
    const iconMute = `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`;

    icon.innerHTML = iconMute;

    function fadeIn() {
        clearInterval(fadeInterval);
        music.volume = 0;
        music.play().then(() => {
            fadeInterval = setInterval(() => {
                if (music.volume < MAX_VOLUME - VOLUME_STEP) {
                    music.volume += VOLUME_STEP;
                } else {
                    music.volume = MAX_VOLUME;
                    clearInterval(fadeInterval);
                }
            }, FADE_STEP);
        }).catch(e => console.log("Ошибка запуска:", e));
    }

    function fadeOut() {
        clearInterval(fadeInterval);
        music.pause(); // Хак для iOS: мгновенная пауза
        fadeInterval = setInterval(() => {
            if (music.volume > VOLUME_STEP) {
                music.volume -= VOLUME_STEP;
            } else {
                music.volume = 0;
                clearInterval(fadeInterval);
            }
        }, FADE_STEP);
    }

    btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (isPlaying) {
            fadeOut();
            icon.innerHTML = iconMute;
        } else {
            fadeIn();
            icon.innerHTML = iconPlay;
        }
        isPlaying = !isPlaying;
    });

    // ==========================================
    // 2. ПРОФИЛЬ АВТОРА
    // ==========================================
    const profileModal = document.getElementById('profileModal');
    
    window.openProfile = function() { profileModal.classList.add('active'); }
    profileModal.addEventListener('click', (e) => {
        if (e.target === profileModal) profileModal.classList.remove('active');
    });

    // ==========================================
    // 3. ОТЗЫВЫ (БАЗА ДАННЫХ NEON)
    // ==========================================
    let currentStars = 0;
    let isCustomNick = false;

    const reviewsPage = document.getElementById('reviewsPage');
    const mainContent = document.getElementById('mainContent');
    const topBar = document.getElementById('topBar');
    const reviewForm = document.getElementById('reviewForm');
    const reviewDesc = document.getElementById('reviewDesc');
    const nickInput = document.getElementById('nickInput');
    const submitBtn = document.getElementById('submitBtn');
    const btnAnon = document.getElementById('btnAnon');
    const btnCustom = document.getElementById('btnCustom');
    const reviewsList = document.getElementById('reviewsList');

    async function loadReviews() {
        reviewsList.innerHTML = '<p style="text-align:center; color:#666;">Загрузка отзывов...</p>';
        try {
            const res = await fetch('/api/reviews');
            if (!res.ok) throw new Error('Ошибка загрузки');
            const reviews = await res.json();
            
            reviewsList.innerHTML = '';
            if (reviews.length === 0) {
                reviewsList.innerHTML = '<p style="text-align:center; color:#666;">Пока нет отзывов. Будьте первым!</p>';
                return;
            }
            
            reviews.forEach(r => {
                const starsHtml = '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars);
                reviewsList.innerHTML += `
                    <div class="review-card">
                        <div class="review-header">
                            <span class="review-author">${r.author}</span>
                            <span class="review-stars">${starsHtml}</span>
                        </div>
                        <div class="review-text">${r.text}</div>
                    </div>
                `;
            });
        } catch (e) {
            reviewsList.innerHTML = '<p style="text-align:center; color:#ff4444;">Не удалось загрузить отзывы.</p>';
        }
    }

    window.openReviews = function() {
        profileModal.classList.remove('active');
        mainContent.style.display = 'none';
        topBar.style.display = 'none';
        reviewsPage.classList.add('active');
        window.scrollTo(0, 0);
        loadReviews();
    }

    window.closeReviews = function() {
        reviewsPage.classList.remove('active');
        mainContent.style.display = 'flex';
        topBar.style.display = 'flex';
        window.scrollTo(0, 0);
    }

    window.toggleReviewForm = function() { reviewForm.classList.toggle('active'); }

    window.setStars = function(n) {
        currentStars = n;
        document.querySelectorAll('.star').forEach((s, i) => {
            if (i < n) s.classList.add('active'); else s.classList.remove('active');
        });
        checkForm();
    }

    window.setNickMode = function(mode) {
        if (mode === 'anon') {
            isCustomNick = false;
            btnAnon.classList.add('active'); btnCustom.classList.remove('active');
            nickInput.disabled = true; nickInput.value = '';
        } else {
            isCustomNick = true;
            btnCustom.classList.add('active'); btnAnon.classList.remove('active');
            nickInput.disabled = false; nickInput.focus();
        }
        checkForm();
    }

    window.checkForm = function() {
        const hasStars = currentStars > 0;
        const hasText = reviewDesc.value.trim().length > 0;
        const hasNick = isCustomNick ? nickInput.value.trim().length > 0 : true;
        
        if (hasStars && hasText && hasNick) {
            submitBtn.classList.add('active'); submitBtn.disabled = false;
        } else {
            submitBtn.classList.remove('active'); submitBtn.disabled = true;
        }
    }

    window.submitReview = async function() {
        if (submitBtn.disabled) return;
        submitBtn.innerHTML = 'Отправка...'; submitBtn.disabled = true;

        const author = isCustomNick ? nickInput.value.trim() : "аноним";
        const newReview = { author, stars: currentStars, text: reviewDesc.value.trim(), date: new Date().toLocaleDateString('ru-RU') };

        try {
            const res = await fetch('/api/reviews', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newReview)
            });
            if (!res.ok) throw new Error('Ошибка отправки');

            reviewForm.classList.remove('active');
            currentStars = 0; document.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
            reviewDesc.value = ''; setNickMode('anon');
            await loadReviews(); 
        } catch (e) {
            alert('Не удалось отправить отзыв. Проверьте интернет.');
        } finally {
            submitBtn.innerHTML = 'отправить'; checkForm();
        }
    }
});