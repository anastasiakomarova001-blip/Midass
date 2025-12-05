// Admin Panel JavaScript
// No authentication required - direct access for staff

// Check if user should see dashboard
function checkAdminAuth() {
    // Always show dashboard - no login required
    showDashboard();
}

// Logout function (just redirects to main page)
function handleLogout() {
    window.location.href = 'index.html';
}

// Show dashboard
function showDashboard() {
    const adminLogin = document.getElementById('adminLogin');
    const adminDashboard = document.getElementById('adminDashboard');
    
    if (adminLogin) adminLogin.style.display = 'none';
    if (adminDashboard) {
        adminDashboard.style.display = 'block';
        const adminUserDisplay = document.getElementById('adminUserDisplay');
        if (adminUserDisplay) adminUserDisplay.textContent = 'Персонал';
        
        loadStats();
        loadPromotions();
        loadOrders();
        loadFeedback();
        loadMenu();
    }
}

// Tab switching
function initTabs() {
    const tabButtons = document.querySelectorAll('.admin-tab-btn');
    const tabContents = document.querySelectorAll('.admin-tab-content');
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;
            
            // Update buttons
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update content
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${targetTab}Tab`) {
                    content.classList.add('active');
                    
                    // Load data when tab is shown
                    if (targetTab === 'stats') loadStats();
                    if (targetTab === 'promotions') loadPromotions();
                    if (targetTab === 'orders') loadOrders();
                    if (targetTab === 'feedback') loadFeedback();
                    if (targetTab === 'menu') loadMenu();
                }
            });
        });
    });
}

// Statistics
function loadStats() {
    const orders = getOrders();
    const promotions = getPromotions();
    
    // Total orders
    document.getElementById('totalOrders').textContent = orders.length;
    
    // Total revenue
    const revenue = orders.reduce((sum, order) => {
        return sum + (parseFloat(order.total) || 0);
    }, 0);
    document.getElementById('totalRevenue').textContent = revenue.toLocaleString('ru-RU') + ' ₽';
    
    // Total visitors (unique customers)
    const uniqueCustomers = new Set(orders.map(o => o.phone || o.email)).size;
    document.getElementById('totalVisitors').textContent = uniqueCustomers;
    
    // Active promotions
    const activePromos = promotions.filter(p => p.status === 'active').length;
    document.getElementById('activePromotions').textContent = activePromos;
    
    // Recent orders
    const recentOrders = orders.slice(-5).reverse();
    const recentOrdersEl = document.getElementById('recentOrders');
    
    if (recentOrders.length === 0) {
        recentOrdersEl.innerHTML = '<p class="empty-state">Заказов пока нет</p>';
    } else {
        recentOrdersEl.innerHTML = recentOrders.map(order => `
            <div class="recent-order-item">
                <div class="recent-order-info">
                    <strong>Заказ #${order.id}</strong>
                    <span>${order.name || 'Не указано'}</span>
                </div>
                <div class="recent-order-amount">${parseFloat(order.total || 0).toLocaleString('ru-RU')} ₽</div>
                <div class="recent-order-status status-${order.status || 'pending'}">${getStatusText(order.status)}</div>
            </div>
        `).join('');
    }
}

function getStatusText(status) {
    const statuses = {
        'pending': 'В обработке',
        'preparing': 'Готовится',
        'delivering': 'Доставляется',
        'completed': 'Завершен',
        'cancelled': 'Отменен'
    };
    return statuses[status] || status;
}

// Promotions Management
function loadPromotions() {
    const promotions = getPromotions();
    const promotionsListEl = document.getElementById('promotionsList');
    
    if (promotions.length === 0) {
        promotionsListEl.innerHTML = '<p class="empty-state">Акций пока нет. Добавьте первую акцию.</p>';
        return;
    }
    
    promotionsListEl.innerHTML = promotions.map(promo => `
        <div class="promotion-card-admin">
            <div class="promotion-card-header">
                <h3>${promo.title}</h3>
                <span class="promotion-badge status-${promo.status}">${promo.status === 'active' ? 'Активна' : 'Неактивна'}</span>
            </div>
            <p class="promotion-description">${promo.description || ''}</p>
            <div class="promotion-details">
                <span class="promotion-discount">Скидка: ${promo.discount}%</span>
                ${promo.featured ? '<span class="promotion-featured">⭐ На главной</span>' : ''}
            </div>
            <div class="promotion-actions">
                <button class="btn btn-small" onclick="editPromotion('${promo.id}')">Редактировать</button>
                <button class="btn btn-small btn-danger" onclick="deletePromotion('${promo.id}')">Удалить</button>
            </div>
        </div>
    `).join('');
}

function getPromotions() {
    const saved = localStorage.getItem('midas_promotions');
    return saved ? JSON.parse(saved) : [];
}

function savePromotions(promotions) {
    localStorage.setItem('midas_promotions', JSON.stringify(promotions));
}

function addPromotion(promotion) {
    const promotions = getPromotions();
    const id = Date.now().toString();
    promotions.push({ ...promotion, id });
    savePromotions(promotions);
    loadPromotions();
    loadStats();
}

function updatePromotion(id, promotion) {
    const promotions = getPromotions();
    const index = promotions.findIndex(p => p.id === id);
    if (index !== -1) {
        promotions[index] = { ...promotions[index], ...promotion };
        savePromotions(promotions);
        loadPromotions();
        loadStats();
    }
}

function deletePromotion(id) {
    if (confirm('Вы уверены, что хотите удалить эту акцию?')) {
        const promotions = getPromotions();
        const filtered = promotions.filter(p => p.id !== id);
        savePromotions(filtered);
        loadPromotions();
        loadStats();
        showToast('Акция удалена', 'success');
    }
}

function editPromotion(id) {
    const promotions = getPromotions();
    const promotion = promotions.find(p => p.id === id);
    if (!promotion) return;
    
    document.getElementById('promotionId').value = id;
    document.getElementById('promotionTitle').value = promotion.title;
    document.getElementById('promotionDescription').value = promotion.description || '';
    document.getElementById('promotionDiscount').value = promotion.discount;
    document.getElementById('promotionStatus').value = promotion.status || 'active';
    document.getElementById('promotionFeatured').checked = promotion.featured || false;
    document.getElementById('promotionModalTitle').textContent = 'Редактировать акцию';
    
    document.getElementById('promotionModal').classList.add('open');
}

function handlePromotionSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('promotionId').value;
    const promotion = {
        title: document.getElementById('promotionTitle').value,
        description: document.getElementById('promotionDescription').value,
        discount: parseInt(document.getElementById('promotionDiscount').value),
        status: document.getElementById('promotionStatus').value,
        featured: document.getElementById('promotionFeatured').checked
    };
    
    if (id) {
        updatePromotion(id, promotion);
        showToast('Акция обновлена', 'success');
    } else {
        addPromotion(promotion);
        showToast('Акция добавлена', 'success');
    }
    
    closePromotionModal();
}

function openPromotionModal() {
    document.getElementById('promotionForm').reset();
    document.getElementById('promotionId').value = '';
    document.getElementById('promotionModalTitle').textContent = 'Добавить акцию';
    document.getElementById('promotionStatus').value = 'active';
    document.getElementById('promotionModal').classList.add('open');
}

function closePromotionModal() {
    document.getElementById('promotionModal').classList.remove('open');
    document.getElementById('promotionForm').reset();
}

// Orders Management
function loadOrders() {
    const orders = getOrders();
    const filterStatus = document.getElementById('orderStatusFilter').value;
    const filteredOrders = filterStatus === 'all' 
        ? orders 
        : orders.filter(o => o.status === filterStatus);
    
    const ordersListEl = document.getElementById('ordersListAdmin');
    
    if (filteredOrders.length === 0) {
        ordersListEl.innerHTML = '<p class="empty-state">Заказов пока нет</p>';
        return;
    }
    
    ordersListEl.innerHTML = filteredOrders.reverse().map(order => `
        <div class="order-card-admin">
            <div class="order-card-header">
                <div class="order-info-admin">
                    <strong>Заказ #${order.id}</strong>
                    <span>${formatDate(order.date)}</span>
                    <span>${order.name} - ${order.phone}</span>
                </div>
                <select class="order-status-select" data-order-id="${order.id}" onchange="updateOrderStatus('${order.id}', this.value)">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>В обработке</option>
                    <option value="preparing" ${order.status === 'preparing' ? 'selected' : ''}>Готовится</option>
                    <option value="delivering" ${order.status === 'delivering' ? 'selected' : ''}>Доставляется</option>
                    <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Завершен</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Отменен</option>
                </select>
            </div>
            <div class="order-items-admin">
                ${order.items ? order.items.map(item => `
                    <div class="order-item-admin">
                        <span>${item.name}</span>
                        <span>x${item.quantity}</span>
                        <span>${parseFloat(item.price * item.quantity).toLocaleString('ru-RU')} ₽</span>
                    </div>
                `).join('') : ''}
            </div>
            <div class="order-footer-admin">
                <div class="order-delivery-info">
                    <strong>Доставка:</strong> ${order.delivery === 'contactless' ? 'Бесконтактная' : 'Самовывоз'}
                    ${order.street ? `<br><strong>Адрес:</strong> ${order.street}, ${order.house}${order.apartment ? ', кв. ' + order.apartment : ''}` : ''}
                    ${order.comment ? `<br><strong>Комментарий:</strong> ${order.comment}` : ''}
                </div>
                <div class="order-total-admin">
                    <strong>Итого: ${parseFloat(order.total || 0).toLocaleString('ru-RU')} ₽</strong>
                </div>
            </div>
        </div>
    `).join('');
}

function getOrders() {
    const saved = localStorage.getItem('midas_orders');
    return saved ? JSON.parse(saved) : [];
}

function saveOrders(orders) {
    localStorage.setItem('midas_orders', JSON.stringify(orders));
}

function updateOrderStatus(orderId, status) {
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (order) {
        order.status = status;
        saveOrders(orders);
        loadOrders();
        loadStats();
        showToast('Статус заказа обновлен', 'success');
    }
}

function formatDate(dateString) {
    if (!dateString) return 'Дата не указана';
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Feedback Management
function loadFeedback() {
    const feedback = getFeedback();
    const feedbackListEl = document.getElementById('feedbackList');
    
    if (feedback.length === 0) {
        feedbackListEl.innerHTML = '<p class="empty-state">Отзывов пока нет</p>';
        return;
    }
    
    feedbackListEl.innerHTML = feedback.reverse().map(item => `
        <div class="feedback-card-admin">
            <div class="feedback-header">
                <strong>${item.email || 'Аноним'}</strong>
                <span class="feedback-date">${formatDate(item.date)}</span>
            </div>
            <p class="feedback-message">${item.message}</p>
            <button class="btn btn-small btn-danger" onclick="deleteFeedback('${item.id}')">Удалить</button>
        </div>
    `).join('');
}

function getFeedback() {
    const saved = localStorage.getItem('midas_feedback');
    return saved ? JSON.parse(saved) : [];
}

function saveFeedback(feedback) {
    localStorage.setItem('midas_feedback', JSON.stringify(feedback));
}

function deleteFeedback(id) {
    if (confirm('Удалить этот отзыв?')) {
        const feedback = getFeedback();
        const filtered = feedback.filter(f => f.id !== id);
        saveFeedback(filtered);
        loadFeedback();
        showToast('Отзыв удален', 'success');
    }
}

// Menu Management
function loadMenu() {
    const menu = getMenu();
    const menuListEl = document.getElementById('menuAdminList');
    
    if (menu.length === 0) {
        menuListEl.innerHTML = '<p class="empty-state">Блюд в меню пока нет. Добавьте первое блюдо.</p>';
        return;
    }
    
    menuListEl.innerHTML = menu.map(dish => `
        <div class="dish-card-admin">
            <div class="dish-card-content">
                <div class="dish-info-admin">
                    <h3>${dish.name}</h3>
                    <p class="dish-description-admin">${dish.description || ''}</p>
                    <div class="dish-details-admin">
                        <span>Цена: ${parseFloat(dish.price).toLocaleString('ru-RU')} ₽</span>
                        ${dish.weight ? `<span>Вес: ${dish.weight} г</span>` : ''}
                        <span>Категория: ${getCategoryName(dish.category)}</span>
                    </div>
                </div>
                <div class="dish-actions-admin">
                    <button class="btn btn-small" onclick="editDish('${dish.id}')">Редактировать</button>
                    <button class="btn btn-small btn-danger" onclick="deleteDish('${dish.id}')">Удалить</button>
                </div>
            </div>
        </div>
    `).join('');
}

function getMenu() {
    const saved = localStorage.getItem('midas_menu');
    if (saved) return JSON.parse(saved);
    
    // If no saved menu, initialize with products from script.js
    return [
        { id: '1', name: 'Хачапури по-аджарски', price: 490, description: 'Хачапури "Лодочка" с начинкой из расплавленного сыра сулугуни, яйца и масла', weight: '430', category: 'bakery', image: 'C:\\Users\\123\\Desktop\\Mask Group.png' },
        { id: '2', name: 'Хинкали традиционные', price: 495, description: 'Пряные хинкали с начинкой из ароматной баранины со специями', weight: '350', category: 'khinkali', image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png' },
        { id: '3', name: 'Стейк из лосося с овощами', price: 1200, description: 'Нежный стейк дикого лосося, пропитанный соком и ароматом слегка обжаренных фермерских овощей', category: 'hot', image: 'C:\\Users\\123\\Desktop\\Mask Group (1).png' }
    ];
}

function saveMenu(menu) {
    localStorage.setItem('midas_menu', JSON.stringify(menu));
}

function getCategoryName(category) {
    const categories = {
        'hot': 'Горячее',
        'soups': 'Супы',
        'khinkali': 'Хинкали',
        'cold': 'Холодное',
        'salads': 'Салаты',
        'bakery': 'Выпечка',
        'desserts': 'Десерты',
        'drinks': 'Напитки'
    };
    return categories[category] || category;
}

function addDish(dish) {
    const menu = getMenu();
    const id = Date.now().toString();
    menu.push({ ...dish, id });
    saveMenu(menu);
    loadMenu();
    showToast('Блюдо добавлено', 'success');
}

function updateDish(id, dish) {
    const menu = getMenu();
    const index = menu.findIndex(d => d.id === id);
    if (index !== -1) {
        menu[index] = { ...menu[index], ...dish };
        saveMenu(menu);
        loadMenu();
        showToast('Блюдо обновлено', 'success');
    }
}

function deleteDish(id) {
    if (confirm('Вы уверены, что хотите удалить это блюдо?')) {
        const menu = getMenu();
        const filtered = menu.filter(d => d.id !== id);
        saveMenu(filtered);
        loadMenu();
        showToast('Блюдо удалено', 'success');
    }
}

function editDish(id) {
    const menu = getMenu();
    const dish = menu.find(d => d.id === id);
    if (!dish) return;
    
    document.getElementById('dishId').value = id;
    document.getElementById('dishName').value = dish.name;
    document.getElementById('dishDescription').value = dish.description || '';
    document.getElementById('dishPrice').value = dish.price;
    document.getElementById('dishWeight').value = dish.weight || '';
    document.getElementById('dishCategory').value = dish.category || 'hot';
    document.getElementById('dishImage').value = dish.image || '';
    document.getElementById('dishModalTitle').textContent = 'Редактировать блюдо';
    
    document.getElementById('dishModal').classList.add('open');
}

function handleDishSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('dishId').value;
    const dish = {
        name: document.getElementById('dishName').value,
        description: document.getElementById('dishDescription').value,
        price: parseFloat(document.getElementById('dishPrice').value),
        weight: document.getElementById('dishWeight').value,
        category: document.getElementById('dishCategory').value,
        image: document.getElementById('dishImage').value
    };
    
    if (id) {
        updateDish(id, dish);
    } else {
        addDish(dish);
    }
    
    closeDishModal();
}

function openDishModal() {
    document.getElementById('dishForm').reset();
    document.getElementById('dishId').value = '';
    document.getElementById('dishModalTitle').textContent = 'Добавить блюдо';
    document.getElementById('dishCategory').value = 'hot';
    document.getElementById('dishModal').classList.add('open');
}

function closeDishModal() {
    document.getElementById('dishModal').classList.remove('open');
    document.getElementById('dishForm').reset();
}

// Toast notifications
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return;
    
    const toast = document.createElement('div');
    toast.className = `toast${type === 'error' ? ' error' : ''}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    
    setTimeout(() => toast.remove(), 3000);
}

// Make functions global
window.editPromotion = editPromotion;
window.deletePromotion = deletePromotion;
window.updateOrderStatus = updateOrderStatus;
window.deleteFeedback = deleteFeedback;
window.editDish = editDish;
window.deleteDish = deleteDish;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    checkAdminAuth();
    initTabs();
    
    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Promotion modal
    document.getElementById('addPromotionBtn').addEventListener('click', openPromotionModal);
    document.getElementById('closePromotionModal').addEventListener('click', closePromotionModal);
    document.getElementById('cancelPromotion').addEventListener('click', closePromotionModal);
    document.getElementById('promotionForm').addEventListener('submit', handlePromotionSubmit);
    document.getElementById('promotionModal').addEventListener('click', (e) => {
        if (e.target.id === 'promotionModal') closePromotionModal();
    });
    
    // Dish modal
    document.getElementById('addDishBtn').addEventListener('click', openDishModal);
    document.getElementById('closeDishModal').addEventListener('click', closeDishModal);
    document.getElementById('cancelDish').addEventListener('click', closeDishModal);
    document.getElementById('dishForm').addEventListener('submit', handleDishSubmit);
    document.getElementById('dishModal').addEventListener('click', (e) => {
        if (e.target.id === 'dishModal') closeDishModal();
    });
    
    // Order filter
    document.getElementById('orderStatusFilter').addEventListener('change', loadOrders);
    
    // Listen for new orders from checkout
    window.addEventListener('storage', (e) => {
        if (e.key === 'midas_orders') {
            loadOrders();
            loadStats();
        }
    });
});

// Hook into checkout to save orders
(function() {
    const originalCheckout = window.initCheckout;
    if (typeof originalCheckout !== 'undefined') {
        // Intercept order creation in checkout
        const checkoutForm = document.getElementById('checkoutForm');
        if (checkoutForm) {
            checkoutForm.addEventListener('submit', function(e) {
                // This will be handled by script.js, but we can also save to admin orders
                setTimeout(() => {
                    const cart = JSON.parse(localStorage.getItem('midas_cart') || '[]');
                    if (cart.length > 0) {
                        const formData = new FormData(this);
                        const orders = getOrders();
                        const newOrder = {
                            id: Date.now().toString(),
                            date: new Date().toISOString(),
                            name: formData.get('name'),
                            phone: formData.get('phone'),
                            email: formData.get('email'),
                            delivery: formData.get('delivery'),
                            street: formData.get('street'),
                            house: formData.get('house'),
                            apartment: formData.get('apartment'),
                            comment: formData.get('comment'),
                            payment: formData.get('payment'),
                            items: cart,
                            total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
                            status: 'pending'
                        };
                        orders.push(newOrder);
                        saveOrders(orders);
                    }
                }, 100);
            });
        }
    }
})();

