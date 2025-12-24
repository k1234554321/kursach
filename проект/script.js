document.addEventListener('DOMContentLoaded', async function() {
    initWaterAnimation();
    initNavigation();
    initForms();
    initModals();
    initFilters();
    initTimer();
    initRatingSystem();
    initAuthTabs();
    initPasswordStrength();
    initSmoothScrolling();
    checkAuth();
    
    if (window.location.pathname.includes('reviews.html')) {
        loadReviews();
    }
    
    if (window.location.pathname.includes('catalog.html')) {
        loadProducts();
    }
    
    if (window.location.pathname.includes('index.html') || window.location.pathname.endsWith('/')) {
        loadHomeProducts();
    }
});

async function loadHomeProducts() {
    // Загружаем продукты из БД для главной страницы
    try {
        const response = await fetch('api/get_products.php');
        const result = await response.json();

        if (result.success) {
            const productsGrid = document.querySelector('.products-grid');
            if (productsGrid) {
                productsGrid.innerHTML = '';

                result.products.slice(0, 4).forEach(product => {
                    const productCard = document.createElement('div');
                    productCard.className = 'product-card';
                    productCard.setAttribute('data-product-id', product.id);

                    productCard.innerHTML = `
                        <div class="product-image">
                            <img src="${product.image || 'images/placeholder.jpg'}" alt="${product.name}">
                        </div>
                        <h3>${product.name}</h3>
                        <p class="price">${product.price} ₽</p>
                        <button class="btn btn-secondary add-to-cart" data-product-id="${product.id}">В корзину</button>
                    `;

                    productsGrid.appendChild(productCard);
                });
            }
        }
    } catch (error) {
        console.error('Ошибка загрузки продуктов:', error);
    }
}

function initWaterAnimation() {
    const canvas = document.getElementById('waterCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationId;
    let time = 0;

    function resizeCanvas() {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const waves = [
        { amplitude: 12, frequency: 0.02, speed: 0.03, opacity: 0.4, yOffset: 0 },
        { amplitude: 8, frequency: 0.025, speed: 0.04, opacity: 0.3, yOffset: 15 },
        { amplitude: 15, frequency: 0.018, speed: 0.025, opacity: 0.5, yOffset: 25 }
    ];

    function drawWaves() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        waves.forEach((wave, index) => {
            ctx.beginPath();
            ctx.moveTo(0, canvas.height);

            for (let x = 0; x <= canvas.width; x += 2) {
                const y = canvas.height - wave.yOffset - 
                         wave.amplitude * Math.sin(x * wave.frequency + time * wave.speed);
                ctx.lineTo(x, y);
            }

            ctx.lineTo(canvas.width, canvas.height);
            ctx.closePath();

            const gradient = ctx.createLinearGradient(0, canvas.height - 40, 0, canvas.height);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${wave.opacity})`);
            gradient.addColorStop(0.5, `rgba(255, 255, 255, ${wave.opacity * 0.6})`);
            gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.beginPath();
            for (let x = 0; x <= canvas.width; x += 3) {
                const y = canvas.height - wave.yOffset - 2 - 
                         wave.amplitude * 0.7 * Math.sin(x * wave.frequency + time * wave.speed);
                ctx.lineTo(x, y);
            }
            
            ctx.strokeStyle = `rgba(255, 255, 255, ${wave.opacity * 0.8})`;
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        time += 0.4;
        animationId = requestAnimationFrame(drawWaves);
    }

    drawWaves();

    window.addEventListener('beforeunload', () => {
        if (animationId) {
            cancelAnimationFrame(animationId);
        }
    });
}

function initNavigation() {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-list a');
    navLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });
}

function initForms() {
    const orderForm = document.querySelector('.order-form');
    if (orderForm) {
        orderForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleOrderSubmit(this);
        });
    }

    const contactForm = document.querySelector('.contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleContactSubmit(this);
        });
    }

    const reviewForm = document.querySelector('.review-form');
    if (reviewForm) {
        reviewForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleReviewSubmit(this);
        });
    }

    const loginForm = document.querySelector('.login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLoginSubmit(this);
        });
    }

    const registerForm = document.querySelector('.register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleRegisterSubmit(this);
        });
    }

    const recoveryForm = document.querySelector('.recovery-form');
    if (recoveryForm) {
        recoveryForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleRecoverySubmit(this);
        });
    }
}

async function handleOrderSubmit(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);

    if (!data.address) {
        showNotification('Пожалуйста, заполните адрес доставки', 'error');
        return;
    }

    const currentUserStr = sessionStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    if (!currentUser) {
        showNotification('Пожалуйста, войдите в систему для оформления заказа', 'warning');
        setTimeout(() => {
            window.location.href = 'auth.html';
        }, 2000);
        return;
    }

    // Маппинг значений select к product_id
    const productMapping = {
        'water19': 1, // Вода минеральная 18.9л
        'water5': 2,  // Вода Дистиллированная 5л
        'bottle19': 5, // Бутыль 19л
        'cooler': 6   // Кулер
    };

    const productId = productMapping[data.product];
    if (!productId) {
        showNotification('Пожалуйста, выберите товар', 'error');
        return;
    }

    const quantity = parseInt(data.quantity) || 1;

    try {
        const response = await fetch('api/add_order.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_id: currentUser.id,
                items: [{
                    product_id: productId,
                    quantity: quantity
                }],
                delivery_address: data.address
            })
        });

        const result = await response.json();

        if (result.success) {
            showNotification('Заказ успешно оформлен! Мы свяжемся с вами в ближайшее время.', 'success');
            form.reset();
        } else {
            showNotification(result.message || 'Ошибка при оформлении заказа', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка при оформлении заказа', 'error');
    }
}

function handleContactSubmit(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    if (!data.name || !data.email || !data.message) {
        showNotification('Пожалуйста, заполните все обязательные поля', 'error');
        return;
    }

    showNotification('Сообщение отправлено! Мы ответим вам в течение 2 часов.', 'success');
    form.reset();
}

async function handleReviewSubmit(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);

    if (!data.name || !data.email || !data.rating || !data.text) {
        showNotification('Пожалуйста, заполните все обязательные поля', 'error');
        return;
    }

    const currentUserStr = sessionStorage.getItem('currentUser');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

    if (!currentUser) {
        showNotification('Пожалуйста, войдите в систему для добавления отзыва', 'warning');
        setTimeout(() => {
            window.location.href = 'auth.html';
        }, 2000);
        return;
    }

    try {
        const response = await fetch('api/add_review.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_id: currentUser.id,
                rating: parseInt(data.rating),
                title: data.title || '',
                comment: data.text
            })
        });

        const result = await response.json();

        if (result.success) {
            showNotification('Отзыв опубликован! Спасибо за ваш отзыв.', 'success');
            form.reset();
            // Перезагружаем отзывы, если находимся на странице отзывов
            if (window.location.pathname.includes('reviews.html')) {
                loadReviews();
            }
        } else {
            showNotification(result.message || 'Ошибка при публикации отзыва', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка при публикации отзыва', 'error');
    }
}

async function handleLoginSubmit(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    if (!data.email || !data.password) {
        showNotification('Пожалуйста, заполните все поля', 'error');
        return;
    }

    try {
        const response = await fetch('api/login.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: data.email,
                password: data.password
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            sessionStorage.setItem('currentUser', JSON.stringify(result.user));
            showNotification('Вход выполнен успешно!', 'success');
            
            updateAuthButton(result.user);
            
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            showNotification(result.message || 'Ошибка входа', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка при входе в систему', 'error');
    }
}


async function handleRegisterSubmit(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    if (!data.name || !data.surname || !data.email || !data.phone || !data.password || !data.password_confirm) {
        showNotification('Пожалуйста, заполните все обязательные поля', 'error');
        return;
    }

    if (data.password !== data.password_confirm) {
        showNotification('Пароли не совпадают', 'error');
        return;
    }

    if (!data.agreement) {
        showNotification('Необходимо согласиться с условиями использования', 'error');
        return;
    }

    try {
        console.log('Отправка запроса регистрации...', data);
        
        const response = await fetch('api/register.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: data.name,
                surname: data.surname,
                email: data.email,
                phone: data.phone,
                password: data.password,
                address: data.address || '',
                newsletter: data.newsletter === 'on'
            })
        });
        
        console.log('Ответ получен, статус:', response.status);
        
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Ответ не в формате JSON:', text);
            showNotification('Ошибка сервера: ' + text.substring(0, 100), 'error');
            return;
        }
        
        const result = await response.json();
        console.log('Результат регистрации:', result);
        
        if (result.success) {
            sessionStorage.setItem('currentUser', JSON.stringify(result.user));
            showNotification('Регистрация завершена! Добро пожаловать!', 'success');
            
            updateAuthButton(result.user);
            
            form.reset();
            
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            showNotification(result.message || 'Ошибка регистрации', 'error');
        }
    } catch (error) {
        console.error('Ошибка при регистрации:', error);
        showNotification('Ошибка при регистрации: ' + error.message, 'error');
    }
}

// Обработка восстановления пароля
function handleRecoverySubmit(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    if (!data.email) {
        showNotification('Пожалуйста, введите email', 'error');
        return;
    }

    showNotification('Инструкции по восстановлению пароля отправлены на ваш email', 'success');
    form.reset();
}

function initModals() {
    const quickViewButtons = document.querySelectorAll('.quick-view');
    const modal = document.getElementById('quick-view-modal');
    const closeBtn = modal?.querySelector('.close');

    quickViewButtons.forEach(button => {
        button.addEventListener('click', function() {
            const productCard = this.closest('.product-card');
            const productName = productCard.querySelector('h3').textContent;
            const productPrice = productCard.querySelector('.price').textContent;
            const productDescription = productCard.querySelector('.description')?.textContent || '';

            const modalContent = document.getElementById('modal-product-info');
            modalContent.innerHTML = `
                <h3>${productName}</h3>
                <p class="modal-price">${productPrice}</p>
                <p>${productDescription}</p>
                <div class="modal-actions">
                    <button class="btn btn-primary">Добавить в корзину</button>
                    <button class="btn btn-outline">Перейти к товару</button>
                </div>
            `;

            modal.style.display = 'block';
        });
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            modal.style.display = 'none';
        });
    }

    if (modal) {
        window.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
}

function initFilters() {
    const typeFilter = document.getElementById('type-filter');
    const volumeFilter = document.getElementById('volume-filter');
    const priceFilter = document.getElementById('price-filter');
    const resetFiltersBtn = document.getElementById('reset-filters');
    const productsGrid = document.getElementById('products-grid');

    if (typeFilter && productsGrid) {
        [typeFilter, volumeFilter, priceFilter].forEach(filter => {
            if (filter) {
                filter.addEventListener('change', filterProducts);
            }
        });

        if (resetFiltersBtn) {
            resetFiltersBtn.addEventListener('click', resetFilters);
        }
    }

    const ratingFilter = document.getElementById('rating-filter');
    const reviewsResetBtn = document.getElementById('reset-filters');
    const reviewsContainer = document.getElementById('reviews-container');

    if (ratingFilter && reviewsContainer) {
        if (ratingFilter) {
            ratingFilter.addEventListener('change', filterReviews);
        }
        
        if (reviewsResetBtn) {
            reviewsResetBtn.addEventListener('click', resetReviewFilters);
        }
    }
}

async function loadProducts() {
}

async function filterProducts() {
    const typeFilter = document.getElementById('type-filter');
    const volumeFilter = document.getElementById('volume-filter');
    const priceFilter = document.getElementById('price-filter');
    
    if (!typeFilter || !volumeFilter || !priceFilter) return;
    
    const products = Array.from(document.querySelectorAll('.product-card'));

    let filteredProducts = products.filter(product => {
        let show = true;

        if (typeFilter.value && product.dataset.type !== typeFilter.value) {
            show = false;
        }

        if (volumeFilter.value && product.dataset.volume !== volumeFilter.value) {
            show = false;
        }

        if (priceFilter.value) {
            const price = parseInt(product.dataset.price);
            const [min, max] = priceFilter.value.split('-').map(p => p === '+' ? Infinity : parseInt(p));
            
            if (price < min || (max !== Infinity && price > max)) {
                show = false;
            }
        }

        return show;
    });

    products.forEach(product => {
        product.style.display = filteredProducts.includes(product) ? 'block' : 'none';
    });

    updateProductsCount(filteredProducts.length);
}

function updateProductsCount(count) {
    const countElement = document.getElementById('count-number');
    if (countElement) {
        countElement.textContent = count;
    }
}

async function resetFilters() {
    const filters = document.querySelectorAll('select');
    filters.forEach(filter => {
        filter.value = '';
    });

    if (window.location.pathname.includes('catalog.html')) {
        await loadProducts();
    } else {
        const products = document.querySelectorAll('.product-card');
        products.forEach(product => {
            product.style.display = 'block';
        });
        updateProductsCount(products.length);
    }
}

function filterReviews() {
    const ratingFilter = document.getElementById('rating-filter');
    const reviews = Array.from(document.querySelectorAll('.review-card'));

    let filteredReviews = reviews;

    if (ratingFilter.value) {
        filteredReviews = filteredReviews.filter(review => 
            review.dataset.rating === ratingFilter.value
        );
    }

    reviews.forEach(review => {
        review.style.display = filteredReviews.includes(review) ? 'block' : 'none';
    });
}

function resetReviewFilters() {
    const ratingFilter = document.getElementById('rating-filter');
    if (ratingFilter) {
        ratingFilter.value = '';
    }

    const reviews = document.querySelectorAll('.review-card');
    reviews.forEach(review => {
        review.style.display = 'block';
    });
}

function initTimer() {
    const timer = document.getElementById('main-timer');
    if (!timer) return;

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 7);

    function updateTimer() {
        const now = new Date().getTime();
        const distance = endDate.getTime() - now;

        if (distance < 0) {
            timer.innerHTML = '<span class="timer-item"><span class="timer-number">00</span><span class="timer-label">дней</span></span>' +
                            '<span class="timer-item"><span class="timer-number">00</span><span class="timer-label">часов</span></span>' +
                            '<span class="timer-item"><span class="timer-number">00</span><span class="timer-label">минут</span></span>' +
                            '<span class="timer-item"><span class="timer-number">00</span><span class="timer-label">секунд</span></span>';
            return;
        }

        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        document.getElementById('days').textContent = days.toString().padStart(2, '0');
        document.getElementById('hours').textContent = hours.toString().padStart(2, '0');
        document.getElementById('minutes').textContent = minutes.toString().padStart(2, '0');
        document.getElementById('seconds').textContent = seconds.toString().padStart(2, '0');
    }

    updateTimer();
    setInterval(updateTimer, 1000);
}

function initRatingSystem() {
    const helpfulButtons = document.querySelectorAll('.helpful-btn');
    helpfulButtons.forEach(button => {
        button.addEventListener('click', async function() {
            const reviewId = parseInt(this.dataset.reviewId);
            if (!reviewId) return;
            
            const currentCount = parseInt(this.textContent.match(/\d+/)?.[0] || 0);
            this.textContent = `👍 Полезно (${currentCount + 1})`;
            this.style.pointerEvents = 'none';
            this.style.opacity = '0.7';
        });
    });

    const replyButtons = document.querySelectorAll('.reply-btn');
    replyButtons.forEach(button => {
        button.addEventListener('click', function() {
            showNotification('Функция ответов на отзывы будет доступна в ближайшее время', 'info');
        });
    });
}

async function loadReviews() {
    try {
        const response = await fetch('api/get_reviews.php');
        const result = await response.json();

        if (result.success) {
            const reviewsContainer = document.getElementById('reviews-container');
            if (reviewsContainer) {
                reviewsContainer.innerHTML = '';

                result.reviews.forEach(review => {
                    const reviewCard = document.createElement('div');
                    reviewCard.className = 'review-card';
                    reviewCard.setAttribute('data-rating', review.rating);

                    const stars = '⭐'.repeat(review.rating);

                    reviewCard.innerHTML = `
                        <div class="review-header">
                            <div class="reviewer-info">
                                <h3>${review.name} ${review.surname}</h3>
                                <div class="review-date">${new Date(review.created_at).toLocaleDateString('ru-RU')}</div>
                            </div>
                            <div class="review-rating">${stars}</div>
                        </div>
                        ${review.title ? `<h4 class="review-title">${review.title}</h4>` : ''}
                        <p class="review-text">${review.comment}</p>
                        <div class="review-footer">
                            <button class="helpful-btn" data-review-id="${review.id}" data-helpful="${review.helpful_votes}">
                                👍 Полезно (${review.helpful_votes})
                            </button>
                            <button class="reply-btn">Ответить</button>
                        </div>
                    `;

                    reviewsContainer.appendChild(reviewCard);
                });

                // Обновляем статистику
                updateReviewStats(result.stats);
            }
        } else {
            console.error('Ошибка загрузки отзывов:', result.message);
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

function updateReviewStats(stats) {
    const ratingNumber = document.querySelector('.rating-number');
    const totalReviews = document.querySelector('.total-reviews');

    if (ratingNumber) ratingNumber.textContent = stats.average;
    if (totalReviews) totalReviews.textContent = `на основе ${stats.total} отзывов`;

    // Обновляем breakdown
    const ratingBars = document.querySelectorAll('.rating-bar');
    ratingBars.forEach((bar, index) => {
        const rating = 5 - index;
        const count = stats.rating_breakdown[rating] || 0;
        const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;

        bar.querySelector('.bar-fill').style.width = `${percentage}%`;
        bar.querySelector('span:last-child').textContent = count;
    });
}

function updateAuthButton(user) {
    const authButtons = document.querySelectorAll('.auth-btn');
    const profileIcons = document.querySelectorAll('.profile-icon');
    
    if (user) {
        authButtons.forEach(btn => {
            btn.textContent = user.name + ' ' + user.surname;
            btn.href = '#';
            btn.onclick = function(e) {
                e.preventDefault();
                window.location.href = 'profile.html';
            };
        });
        
        profileIcons.forEach(icon => {
            icon.style.display = 'inline-block';
        });
    } else {
        profileIcons.forEach(icon => {
            icon.style.display = 'none';
        });
        
        authButtons.forEach(btn => {
            btn.textContent = 'Войти';
            btn.href = 'auth.html';
            btn.onclick = null;
        });
    }
}

function checkAuth() {
    const currentUserStr = sessionStorage.getItem('currentUser');
    if (currentUserStr) {
        const user = JSON.parse(currentUserStr);
        updateAuthButton(user);
    }
}

// Авторизация - переключение табов
function initAuthTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const authForms = document.querySelectorAll('.auth-form');

    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const targetTab = this.dataset.tab;

            // Убираем активный класс со всех кнопок и форм
            tabButtons.forEach(btn => btn.classList.remove('active'));
            authForms.forEach(form => form.classList.remove('active'));

            // Добавляем активный класс к выбранной кнопке и форме
            this.classList.add('active');
            document.getElementById(`${targetTab}-form`).classList.add('active');
        });
    });

    // Ссылка "Забыли пароль"
    const forgotPasswordLink = document.querySelector('.forgot-password');
    const passwordRecovery = document.getElementById('password-recovery');
    const authSection = document.querySelector('.auth-section');

    if (forgotPasswordLink && passwordRecovery && authSection) {
        forgotPasswordLink.addEventListener('click', function(e) {
            e.preventDefault();
            authSection.style.display = 'none';
            passwordRecovery.style.display = 'block';
        });

        const backToLoginBtn = document.querySelector('.back-to-login');
        if (backToLoginBtn) {
            backToLoginBtn.addEventListener('click', function() {
                passwordRecovery.style.display = 'none';
                authSection.style.display = 'block';
            });
        }
    }
}

// Проверка силы пароля
function initPasswordStrength() {
    const passwordInput = document.getElementById('register-password');
    const strengthBar = document.getElementById('password-strength');
    const strengthText = document.getElementById('strength-text');

    if (passwordInput && strengthBar && strengthText) {
        passwordInput.addEventListener('input', function() {
            const password = this.value;
            let strength = 0;
            let text = '';

            if (password.length >= 8) strength++;
            if (password.match(/[a-z]/)) strength++;
            if (password.match(/[A-Z]/)) strength++;
            if (password.match(/[0-9]/)) strength++;
            if (password.match(/[^a-zA-Z0-9]/)) strength++;

            switch (strength) {
                case 0:
                case 1:
                    text = 'Очень слабый';
                    strengthBar.style.width = '20%';
                    strengthBar.style.backgroundColor = '#ef4444';
                    break;
                case 2:
                    text = 'Слабый';
                    strengthBar.style.width = '40%';
                    strengthBar.style.backgroundColor = '#f59e0b';
                    break;
                case 3:
                    text = 'Средний';
                    strengthBar.style.width = '60%';
                    strengthBar.style.backgroundColor = '#f59e0b';
                    break;
                case 4:
                    text = 'Хороший';
                    strengthBar.style.width = '80%';
                    strengthBar.style.backgroundColor = '#10b981';
                    break;
                case 5:
                    text = 'Отличный';
                    strengthBar.style.width = '100%';
                    strengthBar.style.backgroundColor = '#10b981';
                    break;
            }

            strengthText.textContent = text;
        });
    }
}

// Плавная прокрутка
function initSmoothScrolling() {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Система уведомлений
function showNotification(message, type = 'info') {
    // Создаем элемент уведомления
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-message">${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;

    // Добавляем стили
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 400px;
    `;

    // Добавляем в DOM
    document.body.appendChild(notification);

    // Показываем уведомление
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);

    // Обработчик закрытия
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        hideNotification(notification);
    });

    // Автоматическое скрытие через 5 секунд
    setTimeout(() => {
        hideNotification(notification);
    }, 5000);
}

function hideNotification(notification) {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 300);
}

// Добавление товаров в корзину
document.addEventListener('click', async function(e) {
    if (e.target.classList.contains('add-to-cart')) {
        const productCard = e.target.closest('.product-card');
        const productName = productCard.querySelector('h3').textContent;
        const productPrice = productCard.querySelector('.price').textContent;
        const productId = productCard.dataset.productId || 'temp_' + Date.now(); // Временный ID для демо

        // Получаем текущего пользователя
        const currentUserStr = sessionStorage.getItem('currentUser');
        const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

        if (!currentUser) {
            showNotification('Пожалуйста, войдите в систему для добавления товаров в корзину', 'warning');
            setTimeout(() => {
                window.location.href = 'auth.html';
            }, 2000);
            return;
        }

        // Получаем текущую корзину
        let cartItems = JSON.parse(localStorage.getItem('cart') || '[]');

        // Ищем товар в корзине
        const existingItem = cartItems.find(item => item.product_id === productId);

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cartItems.push({
                product_id: productId,
                quantity: 1
            });
        }

        // Сохраняем корзину
        localStorage.setItem('cart', JSON.stringify(cartItems));

        showNotification(`Товар "${productName}" добавлен в корзину!`, 'success');

        // Анимация кнопки
        e.target.textContent = 'Добавлено ✓';
        e.target.style.backgroundColor = '#10b981';
        setTimeout(() => {
            e.target.textContent = 'В корзину';
            e.target.style.backgroundColor = '';
        }, 2000);

        // Обновляем счетчик корзины
        updateCartCount();
    }
});

// Функция для обновления счетчика корзины
function updateCartCount() {
    const cartItems = JSON.parse(localStorage.getItem('cart') || '[]');
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

    // Ищем элемент счетчика корзины (если есть)
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'inline' : 'none';
    }
}

// Пагинация
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('page-btn')) {
        const pageButtons = document.querySelectorAll('.page-btn');
        pageButtons.forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        
        // Здесь можно добавить логику загрузки страниц
        showNotification('Загрузка страницы...', 'info');
    }
});

// Социальные кнопки
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('btn-social')) {
        showNotification('Функция входа через социальные сети будет доступна в ближайшее время', 'info');
    }
});

// Обработка форм на всех страницах
document.addEventListener('submit', function(e) {
    if (e.target.classList.contains('order-form') || 
        e.target.classList.contains('contact-form') || 
        e.target.classList.contains('review-form') ||
        e.target.classList.contains('login-form') ||
        e.target.classList.contains('register-form') ||
        e.target.classList.contains('recovery-form')) {
        e.preventDefault();
        
        // Показываем индикатор загрузки
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Отправка...';
        submitBtn.disabled = true;
        
        // Имитируем отправку
        setTimeout(() => {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            showNotification('Форма отправлена успешно!', 'success');
        }, 2000);
    }
});

// Анимации при скролле
window.addEventListener('scroll', function() {
    const elements = document.querySelectorAll('.product-card, .review-card, .promotion-card, .benefit-card');
    
    elements.forEach(element => {
        const elementTop = element.getBoundingClientRect().top;
        const elementVisible = 150;
        
        if (elementTop < window.innerHeight - elementVisible) {
            element.classList.add('animate-in');
        }
    });
});

// Добавляем CSS для анимаций
const style = document.createElement('style');
style.textContent = `
    .product-card, .review-card, .promotion-card, .benefit-card {
        opacity: 0;
        transform: translateY(30px);
        transition: opacity 0.6s ease, transform 0.6s ease;
    }
    
    .product-card.animate-in, .review-card.animate-in, .promotion-card.animate-in, .benefit-card.animate-in {
        opacity: 1;
        transform: translateY(0);
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    
    .notification-close {
        background: none;
        border: none;
        color: white;
        font-size: 20px;
        cursor: pointer;
        margin-left: 15px;
    }
`;
document.head.appendChild(style);
