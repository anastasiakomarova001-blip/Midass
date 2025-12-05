// Cart functionality
let cart = [];

// DOM Elements
const cartBtn = document.getElementById('cartBtn');
const cartModal = document.getElementById('cartModal');
const closeCart = document.getElementById('closeCart');
const cartBadge = document.getElementById('cartBadge');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const addToCartBtns = document.querySelectorAll('.add-to-cart');
const toastContainer = document.getElementById('toastContainer');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mainNav = document.getElementById('mainNav');
const header = document.getElementById('header');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
	// Load cart FIRST before anything else
	loadCart();
	
	setupEventListeners();
	setupScrollEffects();
	animateCards();
	initCartPage();
	initCartWithTestData();
	initSearch();
	
	// Load checkout summary after cart is initialized
	initCheckout();
	initFeedback();
	init404();
	
    // If on checkout page, ensure cart summary is loaded multiple times
    const summaryItemsEl = document.getElementById('summaryItems');
    if (summaryItemsEl) {
        // Reload cart to ensure we have latest data
        const saved = localStorage.getItem('midas_cart');
        if (saved) {
            try {
                const loadedCart = JSON.parse(saved);
                if (Array.isArray(loadedCart)) {
                    cart = loadedCart;
                }
            } catch (e) {
                console.error('Error loading cart on checkout page:', e);
            }
        }
        
        // Call immediately after cart is loaded
        loadCartSummary();
        
        // Call again after short delay
        setTimeout(() => {
            loadCartSummary();
        }, 100);
        
        // Call again after cart initialization
        setTimeout(() => {
            loadCartSummary();
        }, 500);
        
        // Final call to ensure everything is loaded
        setTimeout(() => {
            loadCartSummary();
        }, 1000);
    }
});

// Event Listeners
function setupEventListeners() {
    // Cart modal - only if not already a link
    if (cartBtn && cartBtn.tagName === 'BUTTON') {
        cartBtn.addEventListener('click', () => {
            window.location.href = 'cart.html';
        });
    }
	closeCart.addEventListener('click', () => cartModal.classList.remove('open'));
	cartModal.addEventListener('click', (e) => {
		if (e.target === cartModal) cartModal.classList.remove('open');
	});

    // Account button - use event delegation to ensure it works on all pages
    document.addEventListener('click', (e) => {
        const accountBtn = e.target.closest('#accountBtn');
        if (accountBtn) {
            e.preventDefault();
            e.stopPropagation();
            window.location.href = 'account.html';
            return;
        }
    }, true); // Use capture phase for priority

    // Add to cart - use event delegation to handle dynamically added buttons
    // Support both .add-to-cart and .add-btn classes
    // BUT skip search button and its children
    document.addEventListener('click', (e) => {
        // Don't interfere with search button or account button
        if (e.target.closest('#searchBtn') || e.target.closest('#accountBtn')) {
            return;
        }
        
        const addToCartBtn = e.target.closest('.add-to-cart') || e.target.closest('.add-btn');
        if (addToCartBtn) {
            e.preventDefault();
            e.stopPropagation();
            
            const name = addToCartBtn.dataset.name;
            const price = parseInt(addToCartBtn.dataset.price);
            
            if (!name || !price || isNaN(price)) {
                console.warn('Invalid cart item data:', { name, price, element: addToCartBtn });
                return;
            }
            
            addToCart(name, price);
            showToast(`${name} добавлен в корзину`);
        }
    });
    
    // Also attach to existing buttons as backup
    addToCartBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const name = btn.dataset.name;
            const price = parseInt(btn.dataset.price);
            
            if (!name || !price || isNaN(price)) {
                console.warn('Invalid cart item data:', { name, price });
                return;
            }
            
            addToCart(name, price);
            showToast(`${name} добавлен в корзину`);
        });
    });

	// Checkout
	if (checkoutBtn) {
		checkoutBtn.addEventListener('click', () => {
			// Save cart before navigating
			saveCart();
			if (cart.length > 0) {
				window.location.href = 'checkout.html';
			} else {
				showToast('Корзина пуста', 'error');
			}
		});
	}

	// Mobile menu
	if (mobileMenuBtn) {
		mobileMenuBtn.addEventListener('click', () => {
			mobileMenuBtn.classList.toggle('active');
			mainNav.classList.toggle('mobile-open');
		});
	}

	// Account button
	const accountBtn = document.getElementById('accountBtn');
	if (accountBtn) {
		accountBtn.addEventListener('click', () => {
			window.location.href = 'account.html';
		});
	}

	// Smooth scroll
	document.querySelectorAll('a[href^="#"]').forEach(anchor => {
		anchor.addEventListener('click', function (e) {
			e.preventDefault();
			const target = document.querySelector(this.getAttribute('href'));
			if (target) {
				target.scrollIntoView({ behavior: 'smooth', block: 'start' });
				if (mobileMenuBtn.classList.contains('active')) {
					mobileMenuBtn.classList.remove('active');
					mainNav.classList.remove('mobile-open');
				}
			}
		});
	});
}

// Scroll effects
function setupScrollEffects() {
	let lastScroll = 0;
	window.addEventListener('scroll', () => {
		const currentScroll = window.pageYOffset;
		if (currentScroll > 100) {
			header.classList.add('scrolled');
		} else {
			header.classList.remove('scrolled');
		}
		lastScroll = currentScroll;
	});
}

// Animate cards on scroll
function animateCards() {
	const cards = document.querySelectorAll('.card');
	const observer = new IntersectionObserver((entries) => {
		entries.forEach((entry, index) => {
			if (entry.isIntersecting) {
				setTimeout(() => {
					entry.target.style.animationDelay = '0s';
					entry.target.style.opacity = '1';
				}, index * 50);
				observer.unobserve(entry.target);
			}
		});
	}, { threshold: 0.1 });

	cards.forEach(card => {
		card.style.opacity = '0';
		observer.observe(card);
	});
}

// Cart functions
function addToCart(name, price) {
	// Validate inputs
	if (!name || name.trim() === '') {
		console.error('Invalid product name');
		showToast('Ошибка: не указано название товара', 'error');
		return;
	}
	
	if (!price || isNaN(price) || price <= 0) {
		console.error('Invalid product price:', price);
		showToast('Ошибка: неверная цена товара', 'error');
		return;
	}
	
	// Ensure cart is an array
	if (!Array.isArray(cart)) {
		cart = [];
	}
	
	// Find existing item
	const existing = cart.find(item => item.name === name);
	if (existing) {
		existing.quantity++;
	} else {
		cart.push({ name: name.trim(), price: Number(price), quantity: 1 });
	}
	
	// Save cart FIRST before updating display
	saveCart();
	
	// Update display
	updateCart();
	
	// If on cart page, reload it to show new/updated items
	const cartItemsList = document.getElementById('cartItemsList');
	if (cartItemsList) {
		console.log('On cart page, reloading after addToCart...');
		// Small delay to ensure localStorage is saved
		setTimeout(() => {
			loadCartPage();
		}, 50);
	}
	
	console.log('Cart updated:', cart);
	console.log('Cart saved to localStorage:', localStorage.getItem('midas_cart'));
}

function removeFromCart(name) {
	if (!name) {
		console.error('removeFromCart: name is required');
		return;
	}
	
	// Reload cart from localStorage first to ensure sync
	const saved = localStorage.getItem('midas_cart');
	if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '') {
		try {
			const loadedCart = JSON.parse(saved);
			if (Array.isArray(loadedCart)) {
				cart = loadedCart; // Sync with localStorage
			}
		} catch (e) {
			console.error('Error loading cart before removal:', e);
		}
	}
	
	// Remove item from cart
	const beforeLength = cart.length;
	cart = cart.filter(item => item.name !== name);
	const removed = beforeLength !== cart.length;
	
	if (!removed) {
		console.warn('Item not found in cart:', name);
		return;
	}
	
	// Find and animate removal of cart item card if we're on cart page
	const cartItemsList = document.getElementById('cartItemsList');
	if (cartItemsList) {
		const cartItemCards = cartItemsList.querySelectorAll('.cart-item-card');
		cartItemCards.forEach(card => {
			const itemNameEl = card.querySelector('.item-name');
			if (itemNameEl && itemNameEl.textContent.trim() === name) {
				// Add fade-out animation
				card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
				card.style.opacity = '0';
				card.style.transform = 'translateX(-20px)';
				setTimeout(() => {
					card.remove();
				}, 300);
			}
		});
	}
	
	// Save cart immediately
	saveCart();
	
	// Reload the display
	if (cartItemsList) {
		console.log('On cart page, reloading after removeFromCart...');
		// Wait for animation to complete before reloading
		setTimeout(() => {
			loadCartPage();
		}, 350);
	} else {
		updateCart();
	}
	
	// Update cart badge
	const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
	if (cartBadge) {
		cartBadge.textContent = totalItems;
		cartBadge.style.display = totalItems > 0 ? 'block' : 'none';
	}
	
	console.log('Item removed:', name, 'Cart now:', cart);
}

function updateQuantity(name, change) {
	const item = cart.find(item => item.name === name);
	if (item) {
		item.quantity += change;
		if (item.quantity <= 0) {
			removeFromCart(name);
		} else {
			// Save FIRST, then update display
			saveCart();
			updateCart();
			
			// If on cart page, reload it
			const cartItemsList = document.getElementById('cartItemsList');
			if (cartItemsList) {
				loadCartPage();
			}
		}
	}
}

function updateCart() {
	// Ensure cart is an array
	if (!Array.isArray(cart)) {
		cart = [];
	}
	
	// Update badge in header
	const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
	if (cartBadge) {
		cartBadge.textContent = totalItems;
		cartBadge.style.display = totalItems > 0 ? 'block' : 'none';
	}

	// Update cart modal (if exists)
	if (cartItems) {
		if (cart.length === 0) {
			cartItems.innerHTML = '<p class="empty-cart">Корзина пуста</p>';
			if (cartTotal) {
				cartTotal.textContent = '0 ₽';
			}
			return;
		}

		const total = cart.reduce((sum, item) => {
			const price = Number(item.price) || 0;
			const qty = Number(item.quantity) || 0;
			return sum + (price * qty);
		}, 0);
		
		if (cartTotal) {
			cartTotal.textContent = total.toLocaleString('ru-RU') + ' ₽';
		}

		cartItems.innerHTML = cart.map(item => {
			const safeName = item.name.replace(/'/g, "\\'");
			return `
			<div class="cart-item">
				<div class="cart-item-info">
					<h4>${item.name}</h4>
					<p>${item.price.toLocaleString('ru-RU')} ₽</p>
				</div>
				<div class="cart-item-actions">
					<button class="qty-btn" onclick="updateQuantity('${safeName}', -1)">-</button>
					<span>${item.quantity}</span>
					<button class="qty-btn" onclick="updateQuantity('${safeName}', 1)">+</button>
					<button class="remove-item" onclick="removeFromCart('${safeName}')">&times;</button>
				</div>
			</div>`;
		}).join('');
	}
}

function saveCart() {
	localStorage.setItem('midas_cart', JSON.stringify(cart));
}

function loadCart() {
	const saved = localStorage.getItem('midas_cart');
	if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '') {
		try {
			const loadedCart = JSON.parse(saved);
			if (Array.isArray(loadedCart)) {
				cart = loadedCart;
				updateCart();
			}
		} catch (e) {
			console.error('Error loading cart:', e);
			cart = [];
		}
	} else {
		cart = [];
	}
}

// Toast notifications
function showToast(message, type = 'success') {
	const toast = document.createElement('div');
	toast.className = `toast${type === 'error' ? ' error' : ''}`;
	toast.textContent = message;
	toastContainer.appendChild(toast);
	setTimeout(() => toast.remove(), 3000);
}

// Checkout functionality
function initCheckout() {
    const checkoutForm = document.getElementById('checkoutForm');
    const deliveryOptions = document.querySelectorAll('input[name="delivery"]');
    const addressSection = document.querySelector('.address-section');
    
    if (checkoutForm) {
        // Handle delivery option changes
        deliveryOptions.forEach(option => {
            option.addEventListener('change', function() {
                if (this.value === 'pickup') {
                    addressSection.style.display = 'none';
                } else {
                    addressSection.style.display = 'block';
                }
            });
        });
        
        // Handle form submission
        checkoutForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            const orderData = {
                name: formData.get('name'),
                phone: formData.get('phone'),
                email: formData.get('email'),
                persons: formData.get('persons'),
                delivery: formData.get('delivery'),
                street: formData.get('street'),
                house: formData.get('house'),
                apartment: formData.get('apartment'),
                comment: formData.get('comment'),
                payment: formData.get('payment')
            };
            
            // Validate required fields
            if (!orderData.name || !orderData.phone) {
                showToast('Пожалуйста, заполните обязательные поля', 'error');
                return;
            }
            
            if (orderData.delivery === 'contactless' && (!orderData.street || !orderData.house)) {
                showToast('Пожалуйста, укажите адрес доставки', 'error');
                return;
            }
            
            // Save order to admin panel
            const currentCart = cart || [];
            if (currentCart.length > 0) {
                const orders = JSON.parse(localStorage.getItem('midas_orders') || '[]');
                const newOrder = {
                    id: Date.now().toString(),
                    date: new Date().toISOString(),
                    name: orderData.name,
                    phone: orderData.phone,
                    email: orderData.email,
                    delivery: orderData.delivery,
                    street: orderData.street || '',
                    house: orderData.house || '',
                    apartment: orderData.apartment || '',
                    comment: orderData.comment || '',
                    payment: orderData.payment || 'card',
                    items: currentCart.map(item => ({
                        name: item.name,
                        price: item.price,
                        quantity: item.quantity
                    })),
                    total: currentCart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
                    status: 'pending'
                };
                orders.push(newOrder);
                localStorage.setItem('midas_orders', JSON.stringify(orders));
            }
            
            // Simulate order processing
            showToast('Заказ успешно оформлен! Мы свяжемся с вами в ближайшее время.', 'success');
            
            // Clear cart after successful order
            setTimeout(() => {
                cart = [];
                updateCart();
                saveCart();
                window.location.href = 'index.html';
            }, 2000);
        });
    }
    
    // Load cart data for summary (only on checkout page)
    // Check if we're on checkout page by looking for summaryItems element
    const isCheckoutPage = document.getElementById('summaryItems') !== null;
    
    if (isCheckoutPage || checkoutForm) {
        // Load immediately
        loadCartSummary();
        
        // Load after short delay
        setTimeout(() => {
            loadCartSummary();
        }, 200);
        
        // Load after cart initialization
        setTimeout(() => {
            loadCartSummary();
        }, 500);
        
        // Final load to ensure everything is synced
        setTimeout(() => {
            loadCartSummary();
        }, 1500);
        
        // Also update when page becomes visible (in case user navigates back)
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                loadCartSummary();
            }
        });
        
        // Update when window gains focus
        window.addEventListener('focus', () => {
            loadCartSummary();
        });
    }
}

function loadCartSummary() {
    const summaryItems = document.getElementById('summaryItems');
    // Try multiple selectors to find total price element
    const totalElement = document.querySelector('.order-summary .total-price') || 
                         document.querySelector('.summary-total .total-price') ||
                         document.querySelector('.total-price');
    
    if (!summaryItems) {
        // Not on checkout page
        return;
    }
    
    if (!totalElement) {
        console.warn('Total price element not found');
    }
    
    // CRITICAL: Use EXACT same loading logic as loadCartPage() for consistency
    // ALWAYS reload from localStorage - this ensures sync with cart page
    let currentCart = [];
    const saved = localStorage.getItem('midas_cart');
    
    if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '') {
        try {
            const loadedCart = JSON.parse(saved);
            if (Array.isArray(loadedCart)) {
                currentCart = loadedCart;
                cart = loadedCart; // Sync with global variable
            }
        } catch (e) {
            console.error('Error parsing cart from localStorage:', e, saved);
            currentCart = [];
        }
    }
    
    // Fallback: use global cart variable (should already be synced above)
    if ((!currentCart || currentCart.length === 0) && Array.isArray(cart) && cart.length > 0) {
        currentCart = cart;
        // Ensure it's saved to localStorage for consistency
        saveCart();
    }
    
    // Make sure cart is loaded and is an array
    if (!currentCart || !Array.isArray(currentCart) || currentCart.length === 0) {
        if (summaryItems) {
            summaryItems.innerHTML = '<p class="empty-cart">Корзина пуста</p>';
        }
        if (totalElement) {
            totalElement.textContent = '0 Р';
        }
        return;
    }
    
    // Use shared image map (check if function exists)
    let imageMap;
    if (typeof getProductImageMap === 'function') {
        imageMap = getProductImageMap();
    } else {
        // Fallback image map
        imageMap = {
            'Хачапури по-аджарски': 'C:\\Users\\123\\Desktop\\Mask Group.png',
            'Хачапури по аджарски': 'C:\\Users\\123\\Desktop\\Mask Group.png',
            'Ланч низкокалорийный': 'C:\\Users\\123\\Desktop\\Mask Group (5).png',
            'Хинкали жаренные': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
            'Хинкали традиционные': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
            'Оджахури из телятины': 'C:\\Users\\123\\Desktop\\Mask Group (15).png',
            'Долма': 'C:\\Users\\123\\Desktop\\Mask Group (16).png',
            'Наполеон': 'C:\\Users\\123\\Desktop\\Mask Group.png',
            'Медовик': 'C:\\Users\\123\\Desktop\\Mask Group (5).png',
            'Тирамису': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
            'Чизкейк': 'C:\\Users\\123\\Desktop\\Mask Group (15).png',
            'Павлова': 'C:\\Users\\123\\Desktop\\Mask Group (16).png',
            'Шоколадный фондан': 'C:\\Users\\123\\Desktop\\Mask Group (17).png',
            'Крем-брюле': 'C:\\Users\\123\\Desktop\\Mask Group (18).png',
            'Эклер с заварным кремом': 'C:\\Users\\123\\Desktop\\Mask Group (6).png'
        };
    }
    
    // Update summary items - use EXACT data from currentCart
    const itemsHTML = currentCart.map(item => {
        if (!item || !item.name) {
            return '';
        }
        
        // Use EXACT values from cart - no modifications
        const itemPrice = Number(item.price) || 0;
        const itemQuantity = Number(item.quantity) || 0;
        const itemTotal = itemPrice * itemQuantity;
        
        // Get image path - try exact match first, then trimmed
        const imagePath = imageMap[item.name] || imageMap[item.name.trim()] || 'C:\\Users\\123\\Desktop\\Mask Group.png';
        
        // Use EXACT name from cart - display as is
        const displayName = item.name;
        
        return `
        <div class="summary-item">
            <img src="${imagePath}" alt="${displayName}" class="summary-image">
            <div class="summary-info">
                <h4 class="summary-name">${displayName}</h4>
                <span class="summary-quantity">${itemQuantity} шт</span>
            </div>
            <span class="summary-price">${itemTotal.toLocaleString('ru-RU')} Р</span>
        </div>
    `;
    }).filter(html => html !== '').join('');
    
    if (summaryItems) {
        summaryItems.innerHTML = itemsHTML || '<p class="empty-cart">Корзина пуста</p>';
    }
    
    // Update total - use EXACT same calculation as cart page (updateCartCountAndTotal)
    // This ensures checkout total matches cart page total exactly
    let total = currentCart.reduce((sum, item) => {
        if (!item) return sum;
        const price = Number(item.price) || 0;
        const qty = Number(item.quantity) || 0;
        return sum + (price * qty);
    }, 0);
    
    // Update total element
    if (totalElement) {
        totalElement.textContent = total.toLocaleString('ru-RU') + ' Р';
    } else {
        // Try alternative selectors
        const totalEl = document.querySelector('.summary-total .total-price') ||
                       document.querySelector('.order-summary .total-price');
        if (totalEl) {
            totalEl.textContent = total.toLocaleString('ru-RU') + ' Р';
        }
    }
}

// Feedback functionality
function initFeedback() {
    const feedbackForm = document.getElementById('feedbackForm');
    
    if (feedbackForm) {
        feedbackForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            const message = formData.get('message');
            const email = formData.get('email');
            
            // Validate form
            if (!message.trim()) {
                showToast('Пожалуйста, введите ваше сообщение', 'error');
                return;
            }
            
            if (!email.trim()) {
                showToast('Пожалуйста, введите ваш email', 'error');
                return;
            }
            
            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                showToast('Пожалуйста, введите корректный email', 'error');
                return;
            }
            
            // Save feedback to admin panel
            const feedback = JSON.parse(localStorage.getItem('midas_feedback') || '[]');
            const newFeedback = {
                id: Date.now().toString(),
                date: new Date().toISOString(),
                email: email,
                message: message
            };
            feedback.push(newFeedback);
            localStorage.setItem('midas_feedback', JSON.stringify(feedback));
            
            // Simulate form submission
            showToast('Ваше сообщение отправлено! Мы свяжемся с вами в ближайшее время.', 'success');
            
            // Clear form after successful submission
            setTimeout(() => {
                feedbackForm.reset();
            }, 2000);
        });
    }
}

// 404 Page functionality
function init404() {
    // Add some interactive effects for 404 page
    const errorCode = document.querySelector('.error-code');
    const errorActions = document.querySelector('.error-actions');
    
    if (errorCode) {
        // Add subtle animation to error code
        errorCode.style.animation = 'pulse 2s ease-in-out infinite';
    }
    
    if (errorActions) {
        // Add hover effects to buttons
        const buttons = errorActions.querySelectorAll('.error-btn');
        buttons.forEach(btn => {
            btn.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-3px) scale(1.02)';
            });
            btn.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0) scale(1)';
            });
        });
    }
}

// Cart page functionality
function initCartPage() {
    const cartItemsList = document.getElementById('cartItemsList');
    const cartCount = document.querySelector('.cart-count');
    const totalPrice = document.querySelector('.total-price');
    const checkoutBtn = document.querySelector('.checkout-btn');
    const promoField = document.querySelector('.promo-field');
    const promoBtn = document.querySelector('.promo-btn');
    
    if (!cartItemsList) {
        console.log('Not on cart page - cartItemsList not found');
        return; // Not on cart page
    }
    
    console.log('Initializing cart page...');
    
    // Load cart from localStorage FIRST
    const saved = localStorage.getItem('midas_cart');
    if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '') {
        try {
            const loadedCart = JSON.parse(saved);
            if (Array.isArray(loadedCart)) {
                cart = loadedCart;
                console.log('Cart loaded in initCartPage:', cart);
            }
        } catch (e) {
            console.error('Error loading cart in initCartPage:', e);
            cart = [];
        }
    } else {
        cart = [];
    }
    
    // Setup event listeners FIRST (before loading/replacing content)
    // This ensures they work with both existing HTML elements and dynamically created ones
    setupQuantityControls();
    setupRemoveButtons();
    
    // Also attach direct handlers to existing buttons in HTML (as backup)
    attachDirectHandlers();
    
    // Add global click handler for remove buttons as ultimate fallback
    setupGlobalRemoveHandler();
    
    // Load cart data and render
    loadCartPage();
    
    // Listen for storage events to update cart when changed from other tabs
    window.addEventListener('storage', (e) => {
        if (e.key === 'midas_cart') {
            console.log('Storage changed, reloading cart page');
            loadCartPage();
        }
    });
    
    // Poll for changes every second as backup (for same-tab updates)
    let lastCartData = saved;
    setInterval(() => {
        const currentSaved = localStorage.getItem('midas_cart');
        if (currentSaved && currentSaved !== lastCartData) {
            console.log('Cart changed, reloading...');
            lastCartData = currentSaved;
            loadCartPage();
        }
    }, 1000);
    
    // Checkout button
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', (e) => {
            // CRITICAL: Force reload from localStorage to ensure we have latest data
            const saved = localStorage.getItem('midas_cart');
            if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '') {
                try {
                    const loadedCart = JSON.parse(saved);
                    if (Array.isArray(loadedCart)) {
                        cart = loadedCart; // Sync cart before navigation
                    }
                } catch (e) {
                    console.error('Error loading cart before checkout:', e);
                }
            }
            
            // Force save cart before navigating to checkout
            saveCart();
            
            const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
            if (totalItems === 0) {
                e.preventDefault();
                showToast('Корзина пуста', 'error');
                return;
            }
            
            // Double save to ensure data is persisted
            const cartToSave = JSON.stringify(cart);
            localStorage.setItem('midas_cart', cartToSave);
            
            // Small delay to ensure save completes
            setTimeout(() => {
                window.location.href = 'checkout.html';
            }, 50);
        });
    }
    
    // Promo code functionality
    if (promoBtn && promoField) {
        promoBtn.addEventListener('click', () => {
            const code = promoField.value.trim();
            if (!code) {
                showToast('Введите промокод', 'error');
                return;
            }
            // Simulate promo code validation
            if (code.toLowerCase() === 'welcome' || code.toLowerCase() === 'midas') {
                showToast('Промокод применен! Скидка 10%', 'success');
                // Apply 10% discount
                applyDiscount(0.1);
            } else {
                showToast('Неверный промокод', 'error');
            }
        });
    }
}

function attachDirectHandlers() {
    const cartItemsList = document.getElementById('cartItemsList');
    if (!cartItemsList) return;
    
    // Attach handlers to all existing remove buttons
    const removeButtons = cartItemsList.querySelectorAll('.remove-btn');
    console.log('attachDirectHandlers: Found', removeButtons.length, 'remove buttons');
    
    removeButtons.forEach((btn, index) => {
        // Remove existing listeners by cloning
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Direct handler clicked, button:', this);
            
            const cartItem = this.closest('.cart-item-card');
            if (!cartItem) {
                console.warn('Direct handler: Could not find cart item card');
                return;
            }
            
            const itemNameEl = cartItem.querySelector('.item-name');
            if (!itemNameEl) {
                console.warn('Direct handler: Could not find item name element');
                return;
            }
            
            const itemName = itemNameEl.textContent.trim();
            if (!itemName) {
                console.warn('Direct handler: Item name is empty');
                return;
            }
            
            console.log('Direct handler: Removing item:', itemName);
            removeFromCart(itemName);
            showToast(`${itemName} удален из корзины`);
        });
        
        console.log('Direct handler attached to button', index);
    });
    
    // DON'T attach direct handlers for quantity buttons here
    // setupQuantityControls already handles this with event delegation
    // Direct handlers would cause double triggers
}

function loadCartPage() {
    const cartItemsList = document.getElementById('cartItemsList');
    
    if (!cartItemsList) {
        console.log('cartItemsList not found - not on cart page');
        return;
    }
    
    console.log('=== LOADING CART PAGE ===');
    
    // CRITICAL: ALWAYS reload cart from localStorage to ensure sync with checkout page
    const saved = localStorage.getItem('midas_cart');
    console.log('localStorage data:', saved);
    
    if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '' && saved !== '[]') {
        try {
            const loadedCart = JSON.parse(saved);
            if (Array.isArray(loadedCart) && loadedCart.length > 0) {
                cart = loadedCart; // Sync with localStorage
                console.log('Cart loaded from localStorage:', cart);
            } else {
                cart = [];
                console.log('Cart is empty array');
            }
        } catch (e) {
            console.error('Error parsing cart:', e);
            cart = [];
        }
    } else {
        cart = [];
        console.log('No cart data in localStorage');
    }
    
    // Update badge in header
    const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
    if (cartBadge) {
        cartBadge.textContent = totalItems;
        cartBadge.style.display = totalItems > 0 ? 'block' : 'none';
    }
    
    // Clear any existing content FIRST
    cartItemsList.innerHTML = '';
    
    if (!cart || !Array.isArray(cart) || cart.length === 0) {
        cartItemsList.innerHTML = `
            <div class="cart-empty">
                <h3>Корзина пуста</h3>
                <p>Добавьте блюда из нашего меню</p>
                <a href="index.html" class="btn">Перейти к меню</a>
            </div>
        `;
        updateCartCountAndTotal();
        console.log('Cart is empty, showing empty message');
        return;
    }
    
    // Render cart items from cart data
    console.log('Rendering', cart.length, 'cart items:', cart);
    renderCartItems();
    updateCartCountAndTotal();
    
    // CRITICAL: Re-setup all handlers after rendering
    setTimeout(() => {
        setupRemoveButtons();
        setupQuantityControls();
        attachDirectHandlers();
        console.log('Handlers re-setup completed');
    }, 50);
}

// Shared image map for cart items
function getProductImageMap() {
    return {
        // Хачапури - все варианты
        'Хачапури по-аджарски': 'C:\\Users\\123\\Desktop\\Mask Group.png',
        'Хачапури по аджарски': 'C:\\Users\\123\\Desktop\\Mask Group.png',
        'Хачапури по-мегрельски': 'C:\\Users\\123\\Desktop\\Mask Group (4).png',
        'Хачапури': 'C:\\Users\\123\\Desktop\\Mask Group.png',
        // Хинкали - все варианты
        'Хинкали жаренные': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
        'Хинкали традиционные': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
        'Хинкали': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
        'Хинкали с сыром': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
        'Хинкали из баранины': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
        // Другие блюда
        'Ланч низкокалорийный': 'C:\\Users\\123\\Desktop\\Mask Group (5).png',
        'Ланч': 'C:\\Users\\123\\Desktop\\Mask Group (5).png',
        'Оджахури из телятины': 'C:\\Users\\123\\Desktop\\Mask Group (15).png',
        'Долма': 'C:\\Users\\123\\Desktop\\Mask Group (16).png',
        'Котлета с картофелем по-деревенски': 'C:\\Users\\123\\Desktop\\Mask Group (6).png',
        'Чихохбили': 'C:\\Users\\123\\Desktop\\Mask Group (17).png',
        'Лобио по-имеретински': 'C:\\Users\\123\\Desktop\\Mask Group (18).png',
        'Стейк из лосося с овощами': 'C:\\Users\\123\\Desktop\\Mask Group (5).png',
        // Десерты
        'Наполеон': 'C:\\Users\\123\\Desktop\\Mask Group.png',
        'Медовик': 'C:\\Users\\123\\Desktop\\Mask Group (5).png',
        'Тирамису': 'C:\\Users\\123\\Desktop\\Mask Group (2).png',
        'Чизкейк': 'C:\\Users\\123\\Desktop\\Mask Group (15).png',
        'Павлова': 'C:\\Users\\123\\Desktop\\Mask Group (16).png',
        'Шоколадный фондан': 'C:\\Users\\123\\Desktop\\Mask Group (17).png',
        'Крем-брюле': 'C:\\Users\\123\\Desktop\\Mask Group (18).png',
        'Эклер с заварным кремом': 'C:\\Users\\123\\Desktop\\Mask Group (6).png',
        // Обработка ошибок в названиях (если есть в корзине)
        'В корзину': 'C:\\Users\\123\\Desktop\\Mask Group.png'
    };
}

function renderCartItems() {
    const cartItemsList = document.getElementById('cartItemsList');
    if (!cartItemsList) {
        console.error('renderCartItems: cartItemsList not found!');
        return;
    }
    
    console.log('renderCartItems: Starting, cart has', cart.length, 'items');
    
    const imageMap = getProductImageMap();
    
    // Map of product names to weight descriptions
    const weightMap = {
        'Хачапури по-аджарски': '80 г',
        'Хачапури по аджарски': '80 г',
        'Хачапури по-мегрельски': '80 г',
        'Хачапури': '80 г',
        'Ланч низкокалорийный': '80 г',
        'Ланч': '80 г',
        'Хинкали жаренные': 'Из баранины с таркуном, 50 г',
        'Хинкали традиционные': '50 г',
        'Хинкали': '50 г',
        'Хинкали с сыром': '50 г',
        'Хинкали из баранины': '50 г',
        'Оджахури из телятины': '80 г',
        'Долма': 'С бараниной, 80 г',
        'Котлета с картофелем по-деревенски': '80 г',
        'Чихохбили': '80 г',
        'Лобио по-имеретински': '80 г',
        'Стейк из лосося с овощами': '80 г',
        // Десерты
        'Наполеон': '150 г',
        'Медовик': '150 г',
        'Тирамису': '120 г',
        'Чизкейк': '150 г',
        'Павлова': '120 г',
        'Шоколадный фондан': '100 г',
        'Крем-брюле': '120 г',
        'Эклер с заварным кремом': '60 г'
    };
    
    // Generate HTML for all cart items
    const itemsHTML = cart.map((item, index) => {
        if (!item || !item.name || !item.price || !item.quantity) {
            console.warn('Invalid cart item at index', index, item);
            return '';
        }
        
        const itemTotal = Number(item.price) * Number(item.quantity);
        const imagePath = imageMap[item.name] || imageMap[item.name.trim()] || 'C:\\Users\\123\\Desktop\\Mask Group.png';
        const weight = weightMap[item.name] || weightMap[item.name.trim()] || '80 г';
        const safeName = String(item.name).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        
        return `
            <div class="cart-item-card" data-item-name="${safeName}">
                <div class="item-image">
                    <img src="${imagePath}" alt="${item.name}" />
                </div>
                <div class="item-info">
                    <h3 class="item-name">${item.name}</h3>
                    <span class="item-weight">${weight}</span>
                </div>
                <div class="item-price">${Number(item.price).toLocaleString('ru-RU')} Р</div>
                <div class="item-quantity">
                    <div class="qty-controls">
                        <button class="qty-btn minus" data-item-name="${safeName}">-</button>
                        <span class="qty-value">${item.quantity} шт</span>
                        <button class="qty-btn plus" data-item-name="${safeName}">+</button>
                    </div>
                </div>
                <div class="item-total">${itemTotal.toLocaleString('ru-RU')} Р</div>
                <button class="remove-btn" data-item-name="${safeName}">&times;</button>
            </div>
        `;
    }).filter(html => html !== '').join('');
    
    // Replace ALL content in cartItemsList
    cartItemsList.innerHTML = itemsHTML;
    console.log('renderCartItems: HTML generated,', cart.length, 'items rendered');
    
    // Attach click handlers immediately after rendering - SIMPLE and DIRECT approach
    const removeButtons = cartItemsList.querySelectorAll('.remove-btn');
    console.log('renderCartItems: Found', removeButtons.length, 'remove buttons');
    
    removeButtons.forEach((btn, index) => {
        // Use data attribute from button
        const itemName = btn.dataset.itemName || btn.getAttribute('data-item-name');
        
        if (!itemName) {
            console.warn('No item name in button', index);
            return;
        }
        
        // Remove any existing listeners by cloning
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        // Add simple direct click handler
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const name = this.dataset.itemName || this.getAttribute('data-item-name');
            if (name) {
                console.log('Remove clicked, item:', name);
                removeFromCart(name);
            } else {
                console.error('Cannot get item name from button');
            }
        });
    });
    
    // DON'T attach direct handlers here - setupQuantityControls uses delegation
    // Direct handlers would cause double triggers
    console.log('renderCartItems: Handlers will be attached by setupQuantityControls (event delegation)');
}

function updateCartItemsDisplay() {
    const cartItems = document.querySelectorAll('.cart-item-card');
    let total = 0;
    
    cartItems.forEach((item, index) => {
        const itemName = item.querySelector('.item-name').textContent;
        const cartData = cart.find(cartItem => cartItem.name === itemName);
        
        if (cartData) {
            // Update quantity display
            const qtyValue = item.querySelector('.qty-value');
            if (qtyValue) {
                qtyValue.textContent = `${cartData.quantity} шт`;
            }
            
            // Update total for this item
            const itemTotal = cartData.price * cartData.quantity;
            const itemTotalElement = item.querySelector('.item-total');
            if (itemTotalElement) {
                itemTotalElement.textContent = `${itemTotal.toLocaleString('ru-RU')} Р`;
            }
            
            total += itemTotal;
        } else {
            // Item not in cart, remove from display
            item.remove();
        }
    });
    
    // Update overall total
    updateCartCountAndTotal();
}

function updateCartCountAndTotal() {
    // Ensure cart is an array
    if (!Array.isArray(cart) || cart.length === 0) {
        const totalPriceElement = document.querySelector('.total-price');
        if (totalPriceElement) {
            totalPriceElement.textContent = '0 Р';
        }
        const cartCount = document.querySelector('.cart-count');
        if (cartCount) {
            cartCount.textContent = '0 шт';
        }
        return;
    }
    
    const totalItems = cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const totalPrice = cart.reduce((sum, item) => {
        const price = Number(item.price) || 0;
        const qty = Number(item.quantity) || 0;
        return sum + (price * qty);
    }, 0);
    
    console.log('updateCartCountAndTotal: totalItems=', totalItems, 'totalPrice=', totalPrice);
    
    // Update cart count in header (cart page)
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
        cartCount.textContent = `${totalItems} шт`;
    }
    
    // Update total price - try multiple selectors
    const totalPriceElement = document.querySelector('.total-price') || 
                              document.querySelector('.total-section .total-price') ||
                              document.querySelector('.total-amount .total-price');
    if (totalPriceElement) {
        totalPriceElement.textContent = `${totalPrice.toLocaleString('ru-RU')} Р`;
        console.log('Total price updated to:', totalPriceElement.textContent);
    } else {
        console.warn('Total price element not found, trying to find manually...');
        // Try to find it manually
        const totalAmount = document.querySelector('.total-amount');
        if (totalAmount) {
            const span = totalAmount.querySelector('span');
            if (span) {
                span.textContent = `${totalPrice.toLocaleString('ru-RU')} Р`;
                console.log('Found total amount span, updated');
            }
        }
    }
    
    // Also update checkout page total if we're on checkout page
    const checkoutTotal = document.querySelector('.summary-total .total-price') || 
                          document.querySelector('.order-summary .total-price');
    if (checkoutTotal) {
        checkoutTotal.textContent = `${totalPrice.toLocaleString('ru-RU')} Р`;
    }
}

function updateCartQuantity(name, change) {
	if (!name || !change) {
		console.error('updateCartQuantity: invalid parameters', { name, change });
		return;
	}
	
	// Prevent double execution with a simple guard
	if (window._updatingQuantity) {
		console.warn('updateCartQuantity: Already updating, ignoring duplicate call');
		return;
	}
	window._updatingQuantity = true;
	
	// Ensure cart is loaded from localStorage first
	const saved = localStorage.getItem('midas_cart');
	if (saved && saved !== 'null' && saved !== 'undefined' && saved !== '') {
		try {
			const loadedCart = JSON.parse(saved);
			if (Array.isArray(loadedCart)) {
				cart = loadedCart; // Sync with localStorage
			}
		} catch (e) {
			console.error('Error loading cart in updateCartQuantity:', e);
			window._updatingQuantity = false;
			return;
		}
	}
	
	const item = cart.find(item => item.name === name);
	if (!item) {
		console.warn('Item not found in cart:', name);
		window._updatingQuantity = false;
		return;
	}
	
	const oldQuantity = item.quantity;
	item.quantity += change;
	
	console.log('updateCartQuantity: Updated', name, 'from', oldQuantity, 'to', item.quantity);
	
	if (item.quantity <= 0) {
		removeFromCart(name);
		window._updatingQuantity = false;
		return;
	}
	
	// Save FIRST, then reload display
	saveCart();
	
	// Reload cart page to ensure sync
	const cartItemsList = document.getElementById('cartItemsList');
	if (cartItemsList) {
		loadCartPage(); // Full reload for sync
	} else {
		updateCartItemsDisplay();
		updateCartCountAndTotal();
	}
	
	// Update cart badge
	const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 0), 0);
	if (cartBadge) {
		cartBadge.textContent = totalItems;
		cartBadge.style.display = totalItems > 0 ? 'block' : 'none';
	}
	
	// Reset guard after a short delay
	setTimeout(() => {
		window._updatingQuantity = false;
	}, 100);
}

function applyDiscount(percentage) {
    // This would be implemented with a discount system
    // For now, just show the discount was applied
    console.log(`Discount applied: ${percentage * 100}%`);
}

// Store handlers to avoid duplicate listeners
let quantityHandler = null;
let removeHandler = null;

function setupQuantityControls() {
    const cartItemsList = document.getElementById('cartItemsList');
    if (!cartItemsList) return;
    
    // Remove existing handler if present
    if (quantityHandler) {
        cartItemsList.removeEventListener('click', quantityHandler);
        quantityHandler = null;
    }
    
    // Use event delegation for dynamically added elements
    // But check if click is directly on button (not on nested element)
    quantityHandler = (e) => {
        const btn = e.target.closest('.qty-btn');
        if (!btn) return;
        
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation(); // Prevent other handlers
        
        const cartItem = btn.closest('.cart-item-card');
        if (!cartItem) return;
        
        // Try data attribute first
        let itemName = btn.dataset.itemName || btn.getAttribute('data-item-name');
        
        // Fallback to DOM
        if (!itemName) {
            const itemNameEl = cartItem.querySelector('.item-name');
            if (itemNameEl) {
                itemName = itemNameEl.textContent.trim();
            }
        }
        
        if (!itemName) return;
        
        const isPlus = btn.classList.contains('plus');
        const change = isPlus ? 1 : -1;
        
        console.log('Quantity button clicked (delegation):', itemName, change);
        updateCartQuantity(itemName, change);
    };
    
    cartItemsList.addEventListener('click', quantityHandler);
}

function setupRemoveButtons() {
    const cartItemsList = document.getElementById('cartItemsList');
    if (!cartItemsList) return;
    
    // Remove existing handler if present
    if (removeHandler) {
        cartItemsList.removeEventListener('click', removeHandler);
    }
    
    // Use event delegation for dynamically added elements
    removeHandler = (e) => {
        // Check multiple ways to detect remove button click
        const removeBtn = e.target.closest('.remove-btn');
        const isRemoveButton = removeBtn || 
                               e.target.classList.contains('remove-btn') || 
                               e.target.textContent === '×' ||
                               e.target.textContent.trim() === '×';
        
        if (isRemoveButton) {
            e.preventDefault();
            e.stopPropagation();
            
            const cartItem = (removeBtn || e.target).closest('.cart-item-card');
            if (!cartItem) {
                console.warn('setupRemoveButtons: Could not find cart item card');
                return;
            }
            
            const itemNameEl = cartItem.querySelector('.item-name');
            if (!itemNameEl) {
                console.warn('setupRemoveButtons: Could not find item name element');
                return;
            }
            
            const itemName = itemNameEl.textContent.trim();
            if (!itemName) {
                console.warn('setupRemoveButtons: Item name is empty');
                return;
            }
            
            console.log('setupRemoveButtons: Removing item:', itemName);
            removeFromCart(itemName);
            showToast(`${itemName} удален из корзины`);
        }
    };
    
    cartItemsList.addEventListener('click', removeHandler);
}

// Global remove handler as ultimate fallback
function setupGlobalRemoveHandler() {
    // Remove existing global handler if present
    if (window.globalRemoveHandler) {
        document.removeEventListener('click', window.globalRemoveHandler);
    }
    
    window.globalRemoveHandler = (e) => {
        // Check if click is on remove button
        const removeBtn = e.target.closest('.remove-btn');
        const isRemoveButton = removeBtn || 
                              (e.target.classList.contains('remove-btn')) ||
                              (e.target.textContent === '×' && e.target.closest('.cart-item-card'));
        
        if (isRemoveButton && document.getElementById('cartItemsList')) {
            e.preventDefault();
            e.stopPropagation();
            
            const cartItem = (removeBtn || e.target).closest('.cart-item-card');
            if (!cartItem) return;
            
            const itemNameEl = cartItem.querySelector('.item-name');
            if (!itemNameEl) return;
            
            const itemName = itemNameEl.textContent.trim();
            if (!itemName) return;
            
            console.log('Global handler: Removing item:', itemName);
            removeFromCart(itemName);
            showToast(`${itemName} удален из корзины`);
        }
    };
    
    document.addEventListener('click', window.globalRemoveHandler, true);
}

function initCartWithTestData() {
    // DON'T initialize with test data - use real cart from localStorage
    // This function is kept for backward compatibility but doesn't interfere
    const saved = localStorage.getItem('midas_cart');
    if (!saved || saved === 'null' || saved === 'undefined' || saved === '' || saved === '[]') {
        // Only initialize if cart is truly empty in localStorage
        if (cart.length === 0) {
            console.log('Cart is empty, but not initializing test data - user should add items manually');
            // Don't add test data - let user add items themselves
        }
    }
}

// Search functionality
// Database of all products
const productsDatabase = [
    // Из index.html
    { name: 'Стейк из лосося с овощами', price: 1200, image: 'C:\\Users\\123\\Desktop\\Mask Group (1).png' },
    { name: 'Хачапури по-аджарски', price: 490, image: 'C:\\Users\\123\\Desktop\\Mask Group.png' },
    { name: 'Хачапури по-аджарски', price: 470, image: 'C:\\Users\\123\\Desktop\\Mask Group.png' },
    { name: 'Хинкали традиционные', price: 495, image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png' },
    { name: 'Хачапури по-мегрельски', price: 490, image: 'C:\\Users\\123\\Desktop\\Mask Group (4).png' },
    { name: 'Ланч низкокалорийный', price: 1148, image: 'C:\\Users\\123\\Desktop\\Mask Group (5).png' },
    { name: 'Котлета с картофелем по-деревенски', price: 430, image: 'C:\\Users\\123\\Desktop\\Mask Group (6).png' },
    // Из hot.html
    { name: 'Оджахури из телятины', price: 490, image: 'C:\\Users\\123\\Desktop\\Mask Group (15).png' },
    { name: 'Долма', price: 430, image: 'C:\\Users\\123\\Desktop\\Mask Group (16).png' },
    { name: 'Чихохбили', price: 495, image: 'C:\\Users\\123\\Desktop\\Mask Group (17).png' },
    { name: 'Лобио по-имеретински', price: 490, image: 'C:\\Users\\123\\Desktop\\Mask Group (18).png' },
    { name: 'Стейк из лосося с овощами', price: 1200, image: 'C:\\Users\\123\\Desktop\\Mask Group (5).png' },
    // Из khinkali.html
    { name: 'Хинкали с сыром', price: 125, image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png' },
    { name: 'Хинкали из баранины', price: 125, image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png' },
    // Из desserts.html
    { name: 'Наполеон', price: 320, image: 'C:\\Users\\123\\Desktop\\Mask Group.png' },
    { name: 'Медовик', price: 350, image: 'C:\\Users\\123\\Desktop\\Mask Group (5).png' },
    { name: 'Тирамису', price: 420, image: 'C:\\Users\\123\\Desktop\\Mask Group (2).png' },
    { name: 'Чизкейк', price: 380, image: 'C:\\Users\\123\\Desktop\\Mask Group (15).png' },
    { name: 'Павлова', price: 290, image: 'C:\\Users\\123\\Desktop\\Mask Group (16).png' },
    { name: 'Шоколадный фондан', price: 340, image: 'C:\\Users\\123\\Desktop\\Mask Group (17).png' },
    { name: 'Крем-брюле', price: 310, image: 'C:\\Users\\123\\Desktop\\Mask Group (18).png' },
    { name: 'Эклер с заварным кремом', price: 180, image: 'C:\\Users\\123\\Desktop\\Mask Group (6).png' }
];

// Remove duplicates - keep first occurrence
const uniqueProducts = [];
const seenNames = new Set();
productsDatabase.forEach(product => {
    if (!seenNames.has(product.name)) {
        seenNames.add(product.name);
        uniqueProducts.push(product);
    }
});

// Search functionality
function initSearch() {
    // Wait a bit to ensure DOM is ready
    setTimeout(() => {
        const searchBtn = document.getElementById('searchBtn');
        const searchModal = document.getElementById('searchModal');
        const closeSearch = document.getElementById('closeSearch');
        const searchInput = document.getElementById('searchInput');
        const searchResults = document.getElementById('searchResults');
        
        console.log('Initializing search...', {
            searchBtn: !!searchBtn,
            searchModal: !!searchModal,
            closeSearch: !!closeSearch,
            searchInput: !!searchInput,
            searchResults: !!searchResults
        });
        
        if (!searchBtn) {
            console.error('Search button not found! ID: searchBtn');
            return;
        }
        if (!searchModal) {
            console.error('Search modal not found! ID: searchModal');
            return;
        }
        
        console.log('Search elements found!', { searchBtn, searchModal });
        
        // Remove any existing listeners first
        const newSearchBtn = searchBtn.cloneNode(true);
        searchBtn.parentNode.replaceChild(newSearchBtn, searchBtn);
        
        // Open search modal - handle clicks on button or its children
        const handleSearchClick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            console.log('=== SEARCH BUTTON CLICKED ===', e.target);
            
            if (searchModal) {
                console.log('Opening search modal...');
                searchModal.classList.add('open');
                document.body.style.overflow = 'hidden';
                setTimeout(() => {
                    if (searchInput) {
                        searchInput.focus();
                        console.log('Search input focused');
                    }
                }, 100);
            } else {
                console.error('Search modal not found when trying to open!');
            }
        };
        
        // Attach to button using capture phase to catch it early
        const btn = document.getElementById('searchBtn');
        if (btn) {
            btn.addEventListener('click', handleSearchClick, true); // Use capture phase
            console.log('Search button listener attached');
        }
        
        // Also attach to child elements
        const searchIcon = btn?.querySelector('.i-search');
        if (searchIcon) {
            searchIcon.addEventListener('click', handleSearchClick, true);
            console.log('Search icon listener attached');
        }
        
        // Fallback: also use event delegation at document level with high priority
        document.addEventListener('click', (e) => {
            if (e.target.closest('#searchBtn')) {
                console.log('Search button clicked (document level)');
                handleSearchClick(e);
            }
        }, true); // Capture phase
        
        // Close search modal
        const closeSearchModal = () => {
            if (searchModal) {
                searchModal.classList.remove('open');
                document.body.style.overflow = ''; // Restore body scroll
                if (searchInput) searchInput.value = '';
                if (searchResults) searchResults.innerHTML = '<p class="search-placeholder">Начните вводить название блюда для поиска</p>';
            }
        };
        
        if (closeSearch) {
            closeSearch.addEventListener('click', closeSearchModal);
        }
        
        // Close on background click
        searchModal.addEventListener('click', (e) => {
            if (e.target === searchModal) {
                closeSearchModal();
            }
        });
        
        // Search on input
        if (searchInput && searchResults) {
            searchInput.addEventListener('input', (e) => {
                const query = e.target.value.trim().toLowerCase();
                
                if (query.length === 0) {
                    searchResults.innerHTML = '<p class="search-placeholder">Начните вводить название блюда для поиска</p>';
                    return;
                }
                
                // Search in products
                const matches = uniqueProducts.filter(product => 
                    product.name.toLowerCase().includes(query)
                );
                
                if (matches.length === 0) {
                    searchResults.innerHTML = '<p class="search-empty">Блюд не найдено</p>';
                    return;
                }
                
                // Render results
                const resultsHTML = matches.map(product => {
                    return `
                        <div class="search-result-item">
                            <img src="${product.image}" alt="${product.name}" class="search-result-image">
                            <div class="search-result-info">
                                <h4 class="search-result-name">${product.name}</h4>
                                <span class="search-result-price">${product.price.toLocaleString('ru-RU')} Р</span>
                            </div>
                            <button class="btn btn-small add-to-cart search-add-btn" data-name="${product.name}" data-price="${product.price}">В корзину</button>
                        </div>
                    `;
                }).join('');
                
                searchResults.innerHTML = resultsHTML;
                
                // Re-attach event listeners to "Add to Cart" buttons in search results
                // This ensures buttons added dynamically work correctly
                const searchAddButtons = searchResults.querySelectorAll('.add-to-cart');
                searchAddButtons.forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const name = btn.dataset.name;
                        const price = parseInt(btn.dataset.price);
                        if (name && price && !isNaN(price)) {
                            addToCart(name, price);
                            showToast(`${name} добавлен в корзину`);
                        }
                    });
                });
            });
            
            // Close on Escape key
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    closeSearchModal();
                }
            });
            
            // Also close modal when clicking outside on document
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && searchModal.classList.contains('open')) {
                    closeSearchModal();
                }
            });
        }
    }, 100); // Small delay to ensure DOM is ready
}

// Make functions global for inline onclick handlers
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;
