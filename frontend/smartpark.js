/* ================================
   SMARTPARKPRO - BACKEND INTEGRATED JAVASCRIPT (FIXED)
   ================================ */

//const API = "http://localhost:5001/api";
const API = window.location.hostname === "localhost"
  ? "http://127.0.0.1:5001/api"
  : "https://smartparkpro.onrender.com/api";



let MAP = null;
let MARKERS = [];
let SELECTED = null;
let ALL_PARKING_DATA = [];
let CURRENT_USER = null;
let AUTH_MODE = 'login';
let BOOKINGS = [];
let FAVORITES = [];
let USER_LOCATION = null;
let VEHICLES = [];
let WALLET_BALANCE = 0;
let TRANSACTIONS = [];
let LOYALTY_POINTS = 0;
let MEMBERSHIP_TIER = 'free';
let SELECTED_PAYMENT_METHOD = null;
let SELECTED_BOOKING_PAYMENT_METHOD = null;
let PENDING_BOOKING = null;

// ================================
// INITIALIZATION
// ================================

window.onload = () => {
  initMap();
  loadUserData();
  checkAuth();
  
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        performSearch();
      }
    });
  }
  
  document.addEventListener('click', (e) => {
    const userDropdown = document.getElementById('userDropdown');
    if (userDropdown && !e.target.closest('.user-menu')) {
      userDropdown.classList.remove('show');
    }
  });
};

// ================================
// API HELPER FUNCTIONS
// ================================

async function apiRequest(endpoint, options = {}) {
  try {
    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }
    
    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// ================================
// AUTH SYSTEM WITH BACKEND
// ================================

function checkAuth() {
  const user = localStorage.getItem('smartpark_user');
  if (user) {
    try {
      CURRENT_USER = JSON.parse(user);
      updateUIForLoggedIn();
      loadUserDataFromBackend();
    } catch (e) {
      console.error('Error parsing user data:', e);
      localStorage.removeItem('smartpark_user');
    }
  }
}

async function handleAuth(e) {
  if (e && e.preventDefault) e.preventDefault();
  
  const emailField = document.getElementById('authEmail');
  const passwordField = document.getElementById('authPassword');
  const nameField = document.getElementById('authName');
  
  if (!emailField || !passwordField) {
    showNotification('Error', 'Form fields not found', 'error');
    return;
  }
  
  const email = emailField.value.trim();
  const password = passwordField.value;
  const name = nameField ? nameField.value.trim() : '';
  
  if (!email || !password) {
    showNotification('Error', 'Please fill all fields', 'error');
    return;
  }
  
  if (AUTH_MODE === 'signup' && !name) {
    showNotification('Error', 'Please enter your name', 'error');
    return;
  }
  
  showLoading();
  
  try {
    if (AUTH_MODE === 'signup') {
      const data = await apiRequest('/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      });
      
      CURRENT_USER = data.user;
      localStorage.setItem('smartpark_user', JSON.stringify(data.user));
      showNotification('Success!', 'Account created successfully', 'success');
    } else {
      const data = await apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      
      CURRENT_USER = data.user;
      localStorage.setItem('smartpark_user', JSON.stringify(data.user));
      showNotification('Welcome Back!', `Hi ${data.user.name}`, 'success');
    }
    
    updateUIForLoggedIn();
    closeAuthModal();
    await loadUserDataFromBackend();
  } catch (error) {
    showNotification('Error', error.message, 'error');
  } finally {
    hideLoading();
  }
}

async function loadUserDataFromBackend() {
  if (!CURRENT_USER) return;
  
  try {
    // Load bookings
    const bookingsData = await apiRequest(`/bookings/${CURRENT_USER.id}`);
    BOOKINGS = bookingsData || [];
    
    // Load vehicles
    const vehiclesData = await apiRequest(`/vehicles/${CURRENT_USER.id}`);
    VEHICLES = vehiclesData || [];
    
    // Load wallet
    const walletData = await apiRequest(`/wallet/${CURRENT_USER.id}`);
    WALLET_BALANCE = walletData.balance || 0;
    
    // Load transactions
    const transactionsData = await apiRequest(`/transactions/${CURRENT_USER.id}`);
    TRANSACTIONS = transactionsData || [];
    
    // Load favorites
    const favoritesData = await apiRequest(`/favorites/${CURRENT_USER.id}`);
    const favoriteIds = favoritesData.map(f => f.parking_id);
    FAVORITES = ALL_PARKING_DATA.filter(p => favoriteIds.includes(p.id));
    
    // Load from localStorage as fallback
    LOYALTY_POINTS = parseInt(localStorage.getItem('smartpark_loyalty_points') || '0');
    MEMBERSHIP_TIER = localStorage.getItem('smartpark_membership_tier') || 'free';
  } catch (error) {
    console.error('Error loading user data:', error);
    loadUserData();
  }
}

function loadUserData() {
  if (!CURRENT_USER) return;
  
  BOOKINGS = JSON.parse(localStorage.getItem('smartpark_bookings') || '[]');
  FAVORITES = JSON.parse(localStorage.getItem('smartpark_favorites') || '[]');
  VEHICLES = JSON.parse(localStorage.getItem('smartpark_vehicles') || '[]');
  WALLET_BALANCE = parseFloat(localStorage.getItem('smartpark_wallet_balance') || '0');
  TRANSACTIONS = JSON.parse(localStorage.getItem('smartpark_transactions') || '[]');
  LOYALTY_POINTS = parseInt(localStorage.getItem('smartpark_loyalty_points') || '0');
  MEMBERSHIP_TIER = localStorage.getItem('smartpark_membership_tier') || 'free';
}

function updateUIForLoggedIn() {
  const loginBtn = document.getElementById('loginBtn');
  const userMenu = document.getElementById('userMenu');
  const userAvatar = document.getElementById('userAvatar');
  
  if (loginBtn) loginBtn.style.display = 'none';
  if (userMenu) userMenu.style.display = 'block';
  if (userAvatar) {
    const initials = CURRENT_USER.name.split(' ').map(n => n[0]).join('').toUpperCase();
    userAvatar.textContent = initials;
  }
}

function updateUIForLoggedOut() {
  const loginBtn = document.getElementById('loginBtn');
  const userMenu = document.getElementById('userMenu');
  
  if (loginBtn) loginBtn.style.display = 'block';
  if (userMenu) userMenu.style.display = 'none';
  CURRENT_USER = null;
}

function logout() {
  localStorage.removeItem('smartpark_user');
  CURRENT_USER = null;
  BOOKINGS = [];
  FAVORITES = [];
  VEHICLES = [];
  WALLET_BALANCE = 0;
  TRANSACTIONS = [];
  updateUIForLoggedOut();
  showNotification('Logged Out', 'Come back soon!', 'success');
  const userDropdown = document.getElementById('userDropdown');
  if (userDropdown) userDropdown.classList.remove('show');
}

// ================================
// PARKING DATA FROM BACKEND
// ================================

async function startSearch() {
  const searchInput = document.getElementById("searchInput");
  if (!searchInput) return;
  
  const q = searchInput.value.trim().toLowerCase();
  
  showLoading();
  
  try {
    const data = await apiRequest('/parking');
    
    let filtered = data;
    if (q) {
      filtered = data.filter(p => 
        p.location.toLowerCase().includes(q) || 
        p.name.toLowerCase().includes(q) ||
        (p.address && p.address.toLowerCase().includes(q))
      );
    }
    
    ALL_PARKING_DATA = filtered.length > 0 ? filtered : data;
    
    if (filtered.length === 0 && q) {
      showNotification('No Results', `No parking found for "${q}". Showing all locations.`, 'warning');
    } else if (q && filtered.length > 0) {
      showNotification('Search Results', `Found ${filtered.length} parking spot${filtered.length > 1 ? 's' : ''}`, 'success');
    }
    
    renderCards(ALL_PARKING_DATA);
    setMarkers(ALL_PARKING_DATA);
  } catch (error) {
    console.error('Error fetching parking data:', error);
    showNotification('Error', 'Failed to load parking data', 'error');
  } finally {
    hideLoading();
  }
  
  if (q) {
    setTimeout(() => {
      const mapSection = document.getElementById('mapSection');
      if (mapSection) {
        mapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 300);
  }
}

// ================================
// BOOKING WITH BACKEND
// ================================

async function processBookingPayment() {
  const method = SELECTED_BOOKING_PAYMENT_METHOD;
  if (!method) {
    showNotification('Select Payment Method', 'Please choose how you want to pay', 'warning');
    return;
  }

  const booking = PENDING_BOOKING;
  if (!booking) {
    showNotification('Error', 'Booking details not found', 'error');
    return;
  }

  if (method === 'wallet') {
    if (WALLET_BALANCE < booking.total) {
      showNotification('Insufficient Balance', 'Please add money to your wallet', 'warning');
      return;
    }
  }
  
  if (method === 'card') {
    const cardNumber = document.getElementById('cardNumber');
    const cardExpiry = document.getElementById('cardExpiry');
    const cardCvv = document.getElementById('cardCvv');
    
    if (!cardNumber || !cardExpiry || !cardCvv) {
      showNotification('Error', 'Card form not found', 'error');
      return;
    }
    
    if (!cardNumber.value.trim() || !cardExpiry.value.trim() || !cardCvv.value.trim()) {
      showNotification('Invalid Card', 'Please fill all card details', 'warning');
      return;
    }
  }
  
  showLoading();
  
  try {
    const bookingData = {
      userId: CURRENT_USER.id,
      parkingId: booking.parkingId,
      vehicleNumber: booking.vehicleNumber,
      vehicleType: booking.vehicleType,
      hours: booking.hours,
      total: booking.total,
      originalTotal: booking.originalTotal,
      discount: booking.discount,
      paymentMethod: method
    };
    
    const response = await apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingData)
    });
    
    let pointsMultiplier = 1;
    if (MEMBERSHIP_TIER === 'silver') pointsMultiplier = 2;
    else if (MEMBERSHIP_TIER === 'gold') pointsMultiplier = 3;
    
    const pointsEarned = Math.floor((booking.total / 10) * pointsMultiplier);
    LOYALTY_POINTS += pointsEarned;
    localStorage.setItem('smartpark_loyalty_points', LOYALTY_POINTS);
    
    await loadUserDataFromBackend();
    
    const parking = ALL_PARKING_DATA.find(p => p.id === booking.parkingId);
    if (parking && parking.available_slots > 0) {
      parking.available_slots -= 1;
    }
    
    hideLoading();
    closePaymentModal();
    closePanel();
    
    const paymentMethodText = method === 'wallet' ? 'Wallet' : method === 'upi' ? 'UPI' : method === 'card' ? 'Card' : 'Cash';
    showNotification('Booking Confirmed!', `Payment via ${paymentMethodText}. Earned ${pointsEarned} points!`, 'success');
    
    setTimeout(() => {
      if (response.booking) {
        showQRCode(response.booking.id);
      }
    }, 500);
    
    const vehicleNumberField = document.getElementById("vehicleNumber");
    const bookingHoursField = document.getElementById("bookingHours");
    if (vehicleNumberField) vehicleNumberField.value = "";
    if (bookingHoursField) bookingHoursField.value = "1";
    PENDING_BOOKING = null;
    
    renderCards(ALL_PARKING_DATA);
  } catch (error) {
    hideLoading();
    showNotification('Booking Failed', error.message, 'error');
  }
}

// ================================
// WALLET WITH BACKEND
// ================================

async function processAddMoney() {
  const amountField = document.getElementById('addMoneyAmount');
  if (!amountField) {
    showNotification('Error', 'Amount field not found', 'error');
    return;
  }
  
  const amount = parseFloat(amountField.value);
  
  if (!amount || amount < 100) {
    showNotification('Invalid Amount', 'Minimum amount is ₹100', 'warning');
    return;
  }
  
  if (!SELECTED_PAYMENT_METHOD) {
    showNotification('Payment Method Required', 'Please select a payment method', 'warning');
    return;
  }
  
  showLoading();
  
  try {
    const data = await apiRequest('/wallet/add', {
      method: 'POST',
      body: JSON.stringify({
        user_id: CURRENT_USER.id,
        amount: amount,
        method: SELECTED_PAYMENT_METHOD
      })
    });
    
    WALLET_BALANCE = data.wallet.balance;
    
    const pointsEarned = Math.floor(amount / 10);
    LOYALTY_POINTS += pointsEarned;
    localStorage.setItem('smartpark_loyalty_points', LOYALTY_POINTS);
    
    await loadUserDataFromBackend();
    
    hideLoading();
    showNotification('Money Added!', `₹${amount} added successfully. Earned ${pointsEarned} points!`, 'success');
    
    const walletBalanceField = document.getElementById('walletBalance');
    if (walletBalanceField) {
      walletBalanceField.textContent = WALLET_BALANCE.toFixed(2);
    }
    
    if (amountField) amountField.value = '';
    hideAddMoney();
    loadTransactions();
  } catch (error) {
    hideLoading();
    showNotification('Failed', error.message, 'error');
  }
}

// ================================
// VEHICLES WITH BACKEND
// ================================

async function addNewVehicle() {
  const numberField = document.getElementById('newVehicleNumber');
  const typeField = document.getElementById('newVehicleType');
  const nameField = document.getElementById('newVehicleName');
  
  if (!numberField || !typeField) {
    showNotification('Error', 'Form fields not found', 'error');
    return;
  }
  
  const number = numberField.value.trim().toUpperCase();
  const type = typeField.value;
  const name = nameField ? nameField.value.trim() : '';
  
  if (!number || number.length < 6) {
    showNotification('Invalid Number', 'Please enter a valid vehicle number', 'warning');
    return;
  }
  
  showLoading();
  
  try {
    await apiRequest('/vehicles', {
      method: 'POST',
      body: JSON.stringify({
        user_id: CURRENT_USER.id,
        number: number,
        type: type,
        name: name || `My ${type}`
      })
    });
    
    await loadUserDataFromBackend();
    
    hideLoading();
    showNotification('Vehicle Added!', `${number} added successfully`, 'success');
    hideAddVehicle();
    loadVehiclesList();
  } catch (error) {
    hideLoading();
    showNotification('Failed', error.message, 'error');
  }
}

async function deleteVehicle(id) {
  if (!confirm('Are you sure you want to remove this vehicle?')) return;
  
  showLoading();
  
  try {
    await apiRequest(`/vehicles/${id}`, {
      method: 'DELETE'
    });
    
    await loadUserDataFromBackend();
    
    hideLoading();
    showNotification('Vehicle Removed', 'Vehicle removed successfully', 'success');
    loadVehiclesList();
  } catch (error) {
    hideLoading();
    showNotification('Failed', error.message, 'error');
  }
}

// ================================
// ADD PARKING WITH BACKEND
// ================================

async function submitNewParking(e) {
  if (e && e.preventDefault) e.preventDefault();
  
  const nameField = document.getElementById('newParkingName');
  const locationField = document.getElementById('newParkingLocation');
  const addressField = document.getElementById('newParkingAddress');
  const latField = document.getElementById('newParkingLat');
  const lngField = document.getElementById('newParkingLng');
  const priceField = document.getElementById('newParkingPrice');
  const slotsField = document.getElementById('newParkingSlots');
  const featuresField = document.getElementById('newParkingFeatures');
  
  if (!nameField || !locationField || !latField || !lngField || !priceField || !slotsField) {
    showNotification('Error', 'Form fields not found', 'error');
    return;
  }
  
  const parkingData = {
    name: nameField.value.trim(),
    location: locationField.value.trim(),
    address: addressField ? addressField.value.trim() : '',
    latitude: parseFloat(latField.value),
    longitude: parseFloat(lngField.value),
    price_per_hour: parseInt(priceField.value),
    total_slots: parseInt(slotsField.value),
    features: featuresField ? featuresField.value.split(',').map(f => f.trim()).filter(f => f) : []
  };
  
  if (!parkingData.name || !parkingData.location || isNaN(parkingData.latitude) || isNaN(parkingData.longitude)) {
    showNotification('Error', 'Please fill all required fields', 'error');
    return;
  }
  
  showLoading();
  
  try {
    await apiRequest('/parking', {
      method: 'POST',
      body: JSON.stringify(parkingData)
    });
    
    await startSearch();
    
    hideLoading();
    showNotification('Parking Added!', `${parkingData.name} has been added successfully`, 'success');
    closeAddParkingPanel();
    
    const mapSection = document.getElementById('mapSection');
    if (mapSection) {
      mapSection.scrollIntoView({ behavior: 'smooth' });
    }
  } catch (error) {
    hideLoading();
    showNotification('Failed', error.message, 'error');
  }
}

// ================================
// CANCEL BOOKING WITH BACKEND
// ================================

async function cancelBooking(bookingId) {
  if (!confirm('Are you sure you want to cancel this booking?')) return;
  
  showLoading();
  
  try {
    await apiRequest(`/bookings/${bookingId}`, {
      method: 'DELETE'
    });
    
    const booking = BOOKINGS.find(b => b.id === bookingId);
    const parking = ALL_PARKING_DATA.find(p => p.id === booking?.parkingId);
    if (parking) {
      parking.available_slots += 1;
    }
    
    await loadUserDataFromBackend();
    
    hideLoading();
    showNotification('Booking Cancelled', 'Your booking has been cancelled', 'success');
    showBookings();
  } catch (error) {
    hideLoading();
    showNotification('Failed', error.message, 'error');
  }
}

// ================================
// FAVORITES WITH BACKEND
// ================================

async function toggleFavorite(parkingId, event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  
  if (!CURRENT_USER) {
    showAuthModal('login');
    showNotification('Login Required', 'Please login to save favorites', 'warning');
    return;
  }
  
  const isFav = FAVORITES.some(f => f.id === parkingId);
  
  try {
    if (isFav) {
      const favoritesData = await apiRequest(`/favorites/${CURRENT_USER.id}`);
      const favoriteToDelete = favoritesData.find(f => f.parking_id === parkingId);
      
      if (favoriteToDelete) {
        await apiRequest(`/favorites/${favoriteToDelete.id}`, {
          method: 'DELETE'
        });
      }
      
      showNotification('Removed', 'Removed from favorites', 'success');
    } else {
      await apiRequest('/favorites', {
        method: 'POST',
        body: JSON.stringify({
          user_id: CURRENT_USER.id,
          parking_id: parkingId
        })
      });
      
      showNotification('Added', 'Added to favorites', 'success');
    }
    
    await loadUserDataFromBackend();
    renderCards(ALL_PARKING_DATA);
    
    const favoritesPanel = document.getElementById('favoritesPanel');
    if (favoritesPanel && favoritesPanel.classList.contains('show')) {
      showFavorites();
    }
  } catch (error) {
    showNotification('Failed', error.message, 'error');
  }
}

function isFavorite(parkingId) {
  return FAVORITES.some(f => f.id === parkingId);
}

// ================================
// UI FUNCTIONS
// ================================

function performSearch() {
  const searchInput = document.getElementById('searchInput');
  if (!searchInput) return;
  
  const query = searchInput.value.trim();
  
  if (!query) {
    showNotification('Empty Search', 'Please enter a location to search', 'warning');
    return;
  }
  
  showLoading();
  startSearch();
}

function initMap() {
  const mapElement = document.getElementById('map');
  if (!mapElement) {
    console.error('Map element not found');
    return;
  }
  
  MAP = L.map('map').setView([30.3165, 78.0322], 13);
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(MAP);
  
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        
        USER_LOCATION = {
          latitude: userLat,
          longitude: userLng
        };
        
        const userIcon = L.divIcon({
          className: 'user-location-marker',
          html: `<div style="background: #10b981; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
          iconSize: [20, 20]
        });
        
        L.marker([userLat, userLng], { icon: userIcon })
          .addTo(MAP)
          .bindPopup('📍 Your Location');
        
        MAP.setView([userLat, userLng], 13);
        
        showNotification('Location Found', 'Showing parking near you', 'success');
      },
      (error) => {
        console.log('Location access denied or unavailable');
        USER_LOCATION = {
          latitude: 30.3165,
          longitude: 78.0322
        };
      }
    );
  } else {
    USER_LOCATION = {
      latitude: 30.3165,
      longitude: 78.0322
    };
  }
  
  setTimeout(() => {
    showLoading();
    startSearch();
  }, 800);
}

function showAuthModal(mode) {
  AUTH_MODE = mode;
  const modal = document.getElementById('authModal');
  const nameGroup = document.getElementById('nameGroup');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const authBtnText = document.getElementById('authBtnText');
  const toggleText = document.getElementById('toggleText');
  const authName = document.getElementById('authName');
  
  if (!modal) return;
  
  if (mode === 'signup') {
    if (authTitle) authTitle.textContent = 'Create Account';
    if (authSubtitle) authSubtitle.textContent = 'Join SmartParkPro today';
    if (authBtnText) authBtnText.textContent = 'Sign Up';
    if (toggleText) toggleText.textContent = 'Already have an account?';
    if (nameGroup) nameGroup.style.display = 'block';
    if (authName) authName.required = true;
  } else {
    if (authTitle) authTitle.textContent = 'Welcome Back';
    if (authSubtitle) authSubtitle.textContent = 'Login to access your bookings';
    if (authBtnText) authBtnText.textContent = 'Login';
    if (toggleText) toggleText.textContent = "Don't have an account?";
    if (nameGroup) nameGroup.style.display = 'none';
    if (authName) authName.required = false;
  }
  
  modal.classList.add('show');
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  const form = document.getElementById('authForm');
  if (modal) modal.classList.remove('show');
  if (form) form.reset();
}

function toggleAuthMode() {
  showAuthModal(AUTH_MODE === 'login' ? 'signup' : 'login');
}

function toggleDropdown() {
  const dropdown = document.getElementById('userDropdown');
  if (dropdown) dropdown.classList.toggle('show');
}

function toggleTheme() {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('smartpark_theme', isDark ? 'dark' : 'light');
  const themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) themeToggle.textContent = isDark ? '☀️' : '🌙';
  showNotification('Theme Changed', `Switched to ${isDark ? 'dark' : 'light'} mode`, 'success');
}

const savedTheme = localStorage.getItem('smartpark_theme');
if (savedTheme === 'dark') {
  document.body.classList.add('dark-mode');
  const themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) themeToggle.textContent = '☀️';
}

function showLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) overlay.classList.add('show');
}

function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) overlay.classList.remove('show');
}

function showNotification(title, message, type = 'success') {
  const notif = document.getElementById('notification');
  if (!notif) return;
  
  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠'
  };
  
  const iconEl = notif.querySelector('.notification-icon');
  const titleEl = notif.querySelector('.notification-title');
  const messageEl = notif.querySelector('.notification-message');
  
  if (iconEl) iconEl.textContent = icons[type];
  if (titleEl) titleEl.textContent = title;
  if (messageEl) messageEl.textContent = message;
  
  notif.className = `notification ${type}`;
  notif.classList.add('show');
  
  setTimeout(() => {
    notif.classList.remove('show');
  }, 4000);
}

function renderCards(list) {
  const box = document.getElementById("cardsContainer");
  if (!box) return;
  
  box.innerHTML = "";
  
  if (!list || list.length === 0) {
    box.innerHTML = '<div style="color: white; text-align: center; width: 100%; padding: 20px; background: rgba(0,0,0,0.5); border-radius: 16px;">No parking found. Try a different location.</div>';
    return;
  }
  
  list.forEach((p, i) => {
    const card = document.createElement("div");
    card.className = "card";
    card.style.animationDelay = `${i * 0.1}s`;
    card.style.position = 'relative';
    card.onclick = () => openDetail(p);

    const img = p.images && p.images.length ? p.images[0] : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cdefs%3E%3ClinearGradient id='g1' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' style='stop-color:%234ab0ff'/%3E%3Cstop offset='100%25' style='stop-color:%230b6ef6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect fill='url(%23g1)' width='400' height='300'/%3E%3Crect x='50' y='80' width='300' height='140' rx='15' fill='%23fff' opacity='0.2'/%3E%3Ctext x='200' y='170' font-size='80' fill='%23fff' text-anchor='middle' font-weight='bold'%3EP%3C/text%3E%3C/svg%3E";
    const isFav = isFavorite(p.id);

    card.innerHTML = `
      <button class="favorite-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorite(${p.id}, event)">
        ${isFav ? '❤️' : '🤍'}
      </button>
      <img src="${img}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p class="muted">${p.location}</p>
      <div class="card-rating">
        <span class="stars">⭐</span>
        <span>${p.rating || '4.7'}</span>
        <span style="color: var(--text-muted);">(${p.reviews || '200'})</span>
      </div>
      <div class="card-info">
        <div class="price-tag">₹${p.price_per_hour}/hr</div>
        <div class="slots-tag">${p.available_slots} slots</div>
      </div>
    `;

    box.appendChild(card);
  });
}

function setMarkers(list) {
  if (!MAP) return;
  
  MARKERS.forEach(m => MAP.removeLayer(m));
  MARKERS = [];

  if (!list || list.length === 0) return;

  list.forEach(p => {
    if (!p.latitude || !p.longitude) return;
    
    const customIcon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="background: linear-gradient(135deg, #0b6ef6, #4ab0ff); color: white; width: 40px; height: 40px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.3); border: 3px solid white;"><span style="transform: rotate(45deg); font-weight: bold;">P</span></div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 40]
    });
    
    const m = L.marker([p.latitude, p.longitude], { icon: customIcon }).addTo(MAP);
    m.bindPopup(`<strong>${p.name}</strong><br>₹${p.price_per_hour}/hr<br>${p.available_slots} slots available`);
    m.on("click", () => openDetail(p));
    MARKERS.push(m);
  });
  
  if (list.length > 0) {
    const bounds = L.latLngBounds(list.map(p => [p.latitude, p.longitude]));
    MAP.fitBounds(bounds, { padding: [80, 80] });
  }
}

function filterParking(type) {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  
  let filtered = [...ALL_PARKING_DATA];
  
  switch(type) {
    case 'available':
      filtered = filtered.filter(p => p.available_slots > 10);
      break;
    case 'cheap':
      filtered = filtered.filter(p => p.price_per_hour <= 40);
      break;
    case 'premium':
      filtered = filtered.filter(p => p.price_per_hour >= 50);
      break;
  }
  
  renderCards(filtered);
  setMarkers(filtered);
}

function openDetail(p) {
  SELECTED = p;
  
  const detailName = document.getElementById("detailName");
  const detailLocation = document.getElementById("detailLocation");
  const detailPrice = document.getElementById("detailPrice");
  const detailGallery = document.getElementById("detailGallery");
  
  if (detailName) detailName.innerText = p.name;
  if (detailLocation) detailLocation.innerText = p.location;
  if (detailPrice) detailPrice.innerText = p.price_per_hour;
  
  const img = p.images && p.images.length ? p.images[0] : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cdefs%3E%3ClinearGradient id='g1' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' style='stop-color:%234ab0ff'/%3E%3Cstop offset='100%25' style='stop-color:%230b6ef6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect fill='url(%23g1)' width='400' height='300'/%3E%3Crect x='50' y='80' width='300' height='140' rx='15' fill='%23fff' opacity='0.2'/%3E%3Ctext x='200' y='170' font-size='80' fill='%23fff' text-anchor='middle' font-weight='bold'%3EP%3C/text%3E%3C/svg%3E";
  const isFav = isFavorite(p.id);
  
  if (detailGallery) {
    detailGallery.innerHTML = `
      <button class="favorite-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite(${p.id}, event)">
        ${isFav ? '❤️' : '🤍'}
      </button>
      <div class="gallery-badge">✓ ${p.available_slots} Available</div>
      <img src="${img}" alt="${p.name}">
    `;
  }
  
  const ratingStars = document.querySelector('.rating-stars span');
  const ratingNumber = document.querySelector('.rating-number');
  const ratingCount = document.querySelector('.rating-count');
  
  if (ratingStars) {
    const stars = '⭐'.repeat(Math.floor(p.rating || 4.7));
    ratingStars.textContent = stars;
  }
  if (ratingNumber) ratingNumber.textContent = p.rating || '4.7';
  if (ratingCount) ratingCount.textContent = `(${p.reviews || 200} reviews)`;
  
  const detailFeatures = document.getElementById('detailFeatures');
  if (p.peakHours && p.peakHours.length > 0 && detailFeatures) {
    const existingPeakHours = document.querySelector('.peak-hours');
    if (existingPeakHours) existingPeakHours.remove();
    
    const currentHour = new Date().getHours();
    const peakHoursHTML = `
      <div class="peak-hours">
        <h4>📊 Peak Hours Prediction</h4>
        <p>AI-predicted busy times to help you plan better</p>
        <div class="hours-bar">
          ${Array.from({length: 24}, (_, i) => {
            let level = 'low';
            if (p.peakHours.includes(i)) level = 'high';
            else if (p.peakHours.includes(i-1) || p.peakHours.includes(i+1)) level = 'medium';
            const isCurrent = i === currentHour;
            return `<div class="hour-slot ${level}" style="${isCurrent ? 'border: 2px solid #1f2937;' : ''}" title="${i}:00 - ${level} traffic">${i}</div>`;
          }).join('')}
        </div>
      </div>
    `;
    detailFeatures.insertAdjacentHTML('afterend', peakHoursHTML);
  }
  
  updateTotal();
  
  const detailPanel = document.getElementById("detailPanel");
  const panelOverlay = document.getElementById("panelOverlay");
  if (detailPanel) detailPanel.classList.add("show");
  if (panelOverlay) panelOverlay.classList.add("show");
  document.body.style.overflow = 'hidden';
}

function closePanel() {
  const detailPanel = document.getElementById("detailPanel");
  const panelOverlay = document.getElementById("panelOverlay");
  if (detailPanel) detailPanel.classList.remove("show");
  if (panelOverlay) panelOverlay.classList.remove("show");
  document.body.style.overflow = 'auto';
  
  const peakHours = document.querySelector('.peak-hours');
  if (peakHours) peakHours.remove();
}

function updateTotal() {
  if (!SELECTED) return;
  
  const hoursField = document.getElementById("bookingHours");
  const vehicleTypeField = document.getElementById("vehicleType");
  const totalAmountField = document.getElementById("totalAmount");
  
  if (!hoursField || !vehicleTypeField || !totalAmountField) return;
  
  const hours = Number(hoursField.value) || 1;
  const vehicleType = vehicleTypeField.value;
  
  let priceMultiplier = 1;
  if (vehicleType === 'bike') priceMultiplier = 0.5;
  if (vehicleType === 'suv') priceMultiplier = 1.5;
  
  const total = Math.round(SELECTED.price_per_hour * hours * priceMultiplier);
  totalAmountField.innerText = total;
}

function bookNow() {
  if (!CURRENT_USER) {
    closePanel();
    showAuthModal('login');
    showNotification("Login Required", "Please login to book parking", "warning");
    return;
  }
  
  const hoursField = document.getElementById("bookingHours");
  const vehicleTypeField = document.getElementById("vehicleType");
  const vehicleNumberField = document.getElementById("vehicleNumber");
  const totalAmountField = document.getElementById("totalAmount");
  
  if (!hoursField || !vehicleTypeField || !vehicleNumberField || !totalAmountField) {
    showNotification("Error", "Form fields not found", "error");
    return;
  }
  
  const hours = Number(hoursField.value);
  const vehicle = vehicleTypeField.value;
  const vno = vehicleNumberField.value.trim().toUpperCase();
  
  if (!vno) {
    showNotification("Required Field", "Please enter vehicle number", "warning");
    vehicleNumberField.focus();
    return;
  }
  
  if (vno.length < 6) {
    showNotification("Invalid Input", "Vehicle number seems too short", "warning");
    return;
  }
  
  if (hours < 1 || hours > 24) {
    showNotification("Invalid Duration", "Please select 1-24 hours", "warning");
    return;
  }

  const total = parseInt(totalAmountField.textContent);
  
  let discount = 0;
  if (MEMBERSHIP_TIER === 'silver') discount = total * 0.15;
  else if (MEMBERSHIP_TIER === 'gold') discount = total * 0.25;
  
  const finalTotal = Math.round(total - discount);

  PENDING_BOOKING = {
    parkingId: SELECTED.id,
    parkingName: SELECTED.name,
    vehicleNumber: vno,
    vehicleType: vehicle,
    hours: hours,
    total: finalTotal,
    originalTotal: total,
    discount: discount
  };
  
  showPaymentModalForBooking(finalTotal, hours, vehicle, discount);
}

function showPaymentModalForBooking(total, hours, vehicleType, discount = 0) {
  const paymentTotal = document.getElementById('paymentTotal');
  const paymentDetails = document.getElementById('paymentDetails');
  const paymentWalletBalance = document.getElementById('paymentWalletBalance');
  const confirmPaymentBtn = document.getElementById('confirmPaymentBtn');
  const paymentModal = document.getElementById('paymentModal');
  
  if (paymentTotal) paymentTotal.textContent = total;
  if (paymentDetails) paymentDetails.textContent = `${hours} hour(s) • ${vehicleType}${discount > 0 ? ` • Saved ₹${Math.round(discount)}` : ''}`;
  if (paymentWalletBalance) paymentWalletBalance.textContent = WALLET_BALANCE.toFixed(2);
  
  SELECTED_BOOKING_PAYMENT_METHOD = null;
  document.querySelectorAll('.payment-option-card').forEach(card => card.classList.remove('selected'));
  if (confirmPaymentBtn) confirmPaymentBtn.style.display = 'none';
  
  const upiSection = document.getElementById('upiSection');
  const cardSection = document.getElementById('cardSection');
  const cashSection = document.getElementById('cashSection');
  if (upiSection) upiSection.style.display = 'none';
  if (cardSection) cardSection.style.display = 'none';
  if (cashSection) cashSection.style.display = 'none';
  
  if (paymentModal) paymentModal.classList.add('show');
}

function selectBookingPaymentMethod(method) {
  SELECTED_BOOKING_PAYMENT_METHOD = method;
  
  document.querySelectorAll('.payment-option-card').forEach(card => card.classList.remove('selected'));
  
  const upiSection = document.getElementById('upiSection');
  const cardSection = document.getElementById('cardSection');
  const cashSection = document.getElementById('cashSection');
  const confirmPaymentBtn = document.getElementById('confirmPaymentBtn');
  
  if (upiSection) upiSection.style.display = 'none';
  if (cardSection) cardSection.style.display = 'none';
  if (cashSection) cashSection.style.display = 'none';
  
  const methodCard = document.getElementById(`${method}PaymentCard`);
  if (methodCard) methodCard.classList.add('selected');
  
  if (confirmPaymentBtn) confirmPaymentBtn.style.display = 'block';
  
  if (method === 'upi' && upiSection) {
    upiSection.style.display = 'block';
    generateUPIQR();
    if (confirmPaymentBtn) confirmPaymentBtn.style.display = 'block'; 
  } else if (method === 'card' && cardSection) {
    cardSection.style.display = 'block';
  } else if (method === 'cash' && cashSection) {
    cashSection.style.display = 'block';
  }
}

function generateUPIQR() {
  const paymentTotal = document.getElementById('paymentTotal');
  const qrContainer = document.getElementById('upiQrCode');
  
  if (!qrContainer) return;
  
  const total = paymentTotal ? parseInt(paymentTotal.textContent) : 0;
  qrContainer.innerHTML = '';
  
  if (typeof QRCode !== 'undefined') {
    new QRCode(qrContainer, {
      text: `upi://pay?pa=smartparkpro@upi&pn=SmartParkPro&am=${total}&cu=INR`,
      width: 200,
      height: 200
    });
  } else {
    qrContainer.innerHTML = '<div style="width: 200px; height: 200px; background: #f3f4f6; display: flex; align-items: center; justify-content: center; border-radius: 8px;">QR Code</div>';
  }
}

function closePaymentModal() {
  const paymentModal = document.getElementById('paymentModal');
  const cardNumber = document.getElementById('cardNumber');
  const cardExpiry = document.getElementById('cardExpiry');
  const cardCvv = document.getElementById('cardCvv');
  
  if (paymentModal) paymentModal.classList.remove('show');
  SELECTED_BOOKING_PAYMENT_METHOD = null;
  if (cardNumber) cardNumber.value = '';
  if (cardExpiry) cardExpiry.value = '';
  if (cardCvv) cardCvv.value = '';
}

function showBookings() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  const panel = document.getElementById('bookingsPanel');
  const overlay = document.getElementById('bookingsOverlay');
  const list = document.getElementById('bookingsList');
  
  if (!panel || !overlay || !list) return;
  
  if (BOOKINGS.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <h3>No Bookings Yet</h3>
        <p>Book your first parking spot to get started!</p>
      </div>
    `;
  } else {
    list.innerHTML = BOOKINGS.map(b => {
      return `
        <div class="booking-card">
          <span class="booking-status ${b.status}">${b.status.toUpperCase()}</span>
          <h3>${b.parkingName}</h3>
          <div class="booking-detail">🚗 ${b.vehicleNumber}</div>
          <div class="booking-detail">⏱️ ${b.hours} hour(s)</div>
          <div class="booking-detail">💰 ₹${b.total}${b.discount > 0 ? ` (Saved ₹${Math.round(b.discount)})` : ''}</div>
          <div class="booking-detail">💳 ${b.paymentMethod || 'wallet'}</div>
          <div class="booking-detail">📅 ${new Date(b.date).toLocaleDateString()}</div>
          ${b.status === 'active' ? `
            <div class="booking-actions">
              <button class="btn-small primary" onclick="showQRCode(${b.id})">🎫 Show QR</button>
              <button class="btn-small danger" onclick="cancelBooking(${b.id})">✕ Cancel</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }
  
  panel.classList.add('show');
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeBookingsPanel() {
  const panel = document.getElementById('bookingsPanel');
  const overlay = document.getElementById('bookingsOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
}

function showQRCode(bookingId) {
  const booking = BOOKINGS.find(b => b.id === bookingId);
  if (!booking) return;
  
  const qrParkingName = document.getElementById('qrParkingName');
  const qrBookingDetails = document.getElementById('qrBookingDetails');
  const qrCodeImage = document.getElementById('qrCodeImage');
  const qrModal = document.getElementById('qrModal');
  
  if (qrParkingName) qrParkingName.textContent = booking.parkingName;
  if (qrBookingDetails) qrBookingDetails.textContent = `${booking.vehicleNumber} • ${booking.hours}hr • ₹${booking.total}`;
  
  if (qrCodeImage) {
    qrCodeImage.innerHTML = '';
    
    if (typeof QRCode !== 'undefined') {
      new QRCode(qrCodeImage, {
        text: `SMARTPARK-${booking.id}-${booking.vehicleNumber}`,
        width: 170,
        height: 170
      });
    } else {
      qrCodeImage.innerHTML = '<div style="width: 170px; height: 170px; background: #f3f4f6; display: flex; align-items: center; justify-content: center; border-radius: 8px; font-size: 0.9rem; text-align: center; padding: 1rem;">QR Code<br/>ID: ' + booking.id + '</div>';
    }
  }
  
  if (qrModal) qrModal.classList.add('show');
}

function closeQRModal() {
  const qrModal = document.getElementById('qrModal');
  if (qrModal) qrModal.classList.remove('show');
}

function downloadQR() {
  const canvas = document.querySelector('#qrCodeImage canvas');
  if (canvas) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `parking-ticket-${Date.now()}.png`;
    a.click();
    showNotification('Downloaded', 'QR code saved to downloads', 'success');
  } else {
    showNotification('Error', 'QR code not available for download', 'error');
  }
}

function showProfile() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  const panel = document.getElementById('profilePanel');
  const overlay = document.getElementById('profileOverlay');
  
  if (!panel || !overlay) return;
  
  const profileAvatar = document.getElementById('profileAvatar');
  const profileName = document.getElementById('profileName');
  const profileEmail = document.getElementById('profileEmail');
  const totalBookings = document.getElementById('totalBookings');
  const activeBookings = document.getElementById('activeBookings');
  const favCount = document.getElementById('favCount');
  const memberSince = document.getElementById('memberSince');
  
  const initials = CURRENT_USER.name.split(' ').map(n => n[0]).join('').toUpperCase();
  if (profileAvatar) profileAvatar.textContent = initials;
  if (profileName) profileName.textContent = CURRENT_USER.name;
  if (profileEmail) profileEmail.textContent = CURRENT_USER.email;
  if (totalBookings) totalBookings.textContent = BOOKINGS.length;
  if (activeBookings) activeBookings.textContent = BOOKINGS.filter(b => b.status === 'active').length;
  if (favCount) favCount.textContent = FAVORITES.length;
  if (memberSince) memberSince.textContent = new Date(CURRENT_USER.joinDate).getFullYear();
  
  panel.classList.add('show');
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeProfilePanel() {
  const panel = document.getElementById('profilePanel');
  const overlay = document.getElementById('profileOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
}

function showAddParking() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  const panel = document.getElementById('addParkingPanel');
  const overlay = document.getElementById('addParkingOverlay');
  
  if (!panel || !overlay) return;
  
  panel.classList.add('show');
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeAddParkingPanel() {
  const panel = document.getElementById('addParkingPanel');
  const overlay = document.getElementById('addParkingOverlay');
  const form = document.getElementById('addParkingForm');
  
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
  if (form) form.reset();
}

function navigateNow() {
  if (!SELECTED) return;
  
  // Immediately try to get location and open maps
  if (navigator.geolocation) {
    // Show brief loading indicator
    showLoading();
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        
        // Destination coordinates
        const destLat = SELECTED.latitude;
        const destLng = SELECTED.longitude;
        
        // Build Google Maps URL with your location as origin
        const url = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${destLat},${destLng}&travelmode=driving`;
        
        // Immediately open Google Maps
        window.open(url, "_blank");
        
        hideLoading();
        
        // Optional: Show brief success message
        showNotification("Opening Maps", `Navigating to ${SELECTED.name}`, "success");
      },
      (error) => {
        hideLoading();
        
        // If location fails, just open destination in maps
        const url = `https://www.google.com/maps/search/?api=1&query=${SELECTED.latitude},${SELECTED.longitude}`;
        window.open(url, "_blank");
        
        // Show brief error but still open maps
        showNotification("Location Unavailable", "Opening destination in maps", "warning");
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,      // Quick timeout - 5 seconds
        maximumAge: 30000   // Allow cached location up to 30 seconds old for faster response
      }
    );
  } else {
    // Browser doesn't support geolocation - just open destination
    const url = `https://www.google.com/maps/search/?api=1&query=${SELECTED.latitude},${SELECTED.longitude}`;
    window.open(url, "_blank");
    showNotification("Opening Maps", `Showing ${SELECTED.name}`, "success");
  }
}

function scrollToMap() {
  const mapSection = document.getElementById('mapSection');
  if (mapSection) mapSection.scrollIntoView({ behavior: 'smooth' });
}

function showWallet() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  const walletBalance = document.getElementById('walletBalance');
  if (walletBalance) walletBalance.textContent = WALLET_BALANCE.toFixed(2);
  loadTransactions();
  
  const panel = document.getElementById('walletPanel');
  const overlay = document.getElementById('walletOverlay');
  if (panel) panel.classList.add('show');
  if (overlay) overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeWalletPanel() {
  const panel = document.getElementById('walletPanel');
  const overlay = document.getElementById('walletOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
  hideAddMoney();
}

function showAddMoney() {
  const addMoneySection = document.getElementById('addMoneySection');
  const transactionsSection = document.getElementById('transactionsSection');
  if (addMoneySection) addMoneySection.style.display = 'block';
  if (transactionsSection) transactionsSection.style.display = 'none';
}

function hideAddMoney() {
  const addMoneySection = document.getElementById('addMoneySection');
  const transactionsSection = document.getElementById('transactionsSection');
  if (addMoneySection) addMoneySection.style.display = 'none';
  if (transactionsSection) transactionsSection.style.display = 'block';
  SELECTED_PAYMENT_METHOD = null;
  document.querySelectorAll('.payment-method').forEach(pm => pm.classList.remove('selected'));
}

function showTransactions() {
  hideAddMoney();
}

function selectPaymentMethod(method) {
  SELECTED_PAYMENT_METHOD = method;
  document.querySelectorAll('.payment-method').forEach(pm => pm.classList.remove('selected'));
  if (event && event.target) {
    const paymentMethod = event.target.closest('.payment-method');
    if (paymentMethod) paymentMethod.classList.add('selected');
  }
}

function loadTransactions() {
  const list = document.getElementById('transactionsList');
  if (!list) return;
  
  if (TRANSACTIONS.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding: 2rem;">
        <div class="empty-state-icon">💳</div>
        <h3>No Transactions Yet</h3>
        <p>Your transaction history will appear here</p>
      </div>
    `;
    return;
  }
  
  list.innerHTML = TRANSACTIONS.map(t => `
    <div class="transaction-item" style="display: flex; align-items: center; gap: 1rem; padding: 1rem; border-bottom: 1px solid var(--border);">
      <div class="transaction-icon ${t.type}" style="width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; background: ${t.type === 'credit' ? '#dcfce7' : '#fee2e2'}; color: ${t.type === 'credit' ? '#166534' : '#991b1b'};">
        ${t.type === 'credit' ? '⬇️' : '⬆️'}
      </div>
      <div class="transaction-details" style="flex: 1;">
        <div class="transaction-title" style="font-weight: 600; color: var(--text);">${t.description}</div>
        <div class="transaction-date" style="font-size: 0.85rem; color: var(--text-muted);">${new Date(t.date).toLocaleDateString()} • ${new Date(t.date).toLocaleTimeString()}</div>
      </div>
      <div class="transaction-amount ${t.type}" style="font-weight: 700; font-size: 1.1rem; color: ${t.type === 'credit' ? '#166534' : '#991b1b'};">
        ${t.type === 'credit' ? '+' : '-'}₹${t.amount}
      </div>
    </div>
  `).join('');
}

function showVehicles() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  loadVehiclesList();
  
  const panel = document.getElementById('vehiclesPanel');
  const overlay = document.getElementById('vehiclesOverlay');
  if (panel) panel.classList.add('show');
  if (overlay) overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeVehiclesPanel() {
  const panel = document.getElementById('vehiclesPanel');
  const overlay = document.getElementById('vehiclesOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
  hideAddVehicle();
}

function showAddVehicle() {
  const addVehicleSection = document.getElementById('addVehicleSection');
  if (addVehicleSection) addVehicleSection.style.display = 'block';
}

function hideAddVehicle() {
  const addVehicleSection = document.getElementById('addVehicleSection');
  const newVehicleNumber = document.getElementById('newVehicleNumber');
  const newVehicleName = document.getElementById('newVehicleName');
  
  if (addVehicleSection) addVehicleSection.style.display = 'none';
  if (newVehicleNumber) newVehicleNumber.value = '';
  if (newVehicleName) newVehicleName.value = '';
}

function loadVehiclesList() {
  const list = document.getElementById('vehiclesList');
  if (!list) return;
  
  if (VEHICLES.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🚗</div>
        <h3>No Vehicles Added</h3>
        <p>Add your vehicles for quick booking</p>
      </div>
    `;
    return;
  }
  
  list.innerHTML = VEHICLES.map(v => `
    <div class="vehicle-card ${v.isActive ? 'active' : ''}" style="padding: 1.5rem; background: white; border-radius: var(--radius); border: 2px solid ${v.isActive ? 'var(--primary)' : 'var(--border)'}; margin-bottom: 1rem;">
      <div class="vehicle-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <div class="vehicle-icon" style="font-size: 2rem;">${v.type === 'bike' ? '🏍️' : v.type === 'suv' ? '🚙' : '🚗'}</div>
        <div class="vehicle-actions" style="display: flex; gap: 0.5rem; align-items: center;">
          ${v.isActive ? '<span class="vehicle-badge" style="background: #dcfce7; color: #166534; padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">Active</span>' : `<button class="btn-small primary" onclick="setActiveVehicle(${v.id})">Set Active</button>`}
          <button class="btn-small danger" onclick="deleteVehicle(${v.id})">✕</button>
        </div>
      </div>
      <div class="vehicle-number" style="font-size: 1.3rem; font-weight: 700; color: var(--text); margin-bottom: 0.25rem;">${v.number}</div>
      <div class="vehicle-type" style="color: var(--text-muted); margin-bottom: 1rem;">${v.name}</div>
      <div class="vehicle-stats" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; padding-top: 1rem; border-top: 1px solid var(--border);">
        <div class="vehicle-stat" style="text-align: center;">
          <div class="vehicle-stat-value" style="font-size: 1.2rem; font-weight: 700; color: var(--text);">${v.bookings || 0}</div>
          <div class="vehicle-stat-label" style="font-size: 0.8rem; color: var(--text-muted);">Bookings</div>
        </div>
        <div class="vehicle-stat" style="text-align: center;">
          <div class="vehicle-stat-value" style="font-size: 1.2rem; font-weight: 700; color: var(--text);">₹${v.totalSpent || 0}</div>
          <div class="vehicle-stat-label" style="font-size: 0.8rem; color: var(--text-muted);">Spent</div>
        </div>
        <div class="vehicle-stat" style="text-align: center;">
          <div class="vehicle-stat-value" style="font-size: 1.2rem; font-weight: 700; color: var(--text);">${v.totalHours || 0}h</div>
          <div class="vehicle-stat-label" style="font-size: 0.8rem; color: var(--text-muted);">Hours</div>
        </div>
      </div>
    </div>
  `).join('');
}

function setActiveVehicle(id) {
  VEHICLES.forEach(v => v.isActive = v.id === id);
  localStorage.setItem('smartpark_vehicles', JSON.stringify(VEHICLES));
  showNotification('Vehicle Updated', 'Active vehicle changed', 'success');
  loadVehiclesList();
}

function showAnalytics() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  calculateAnalytics();
  
  const panel = document.getElementById('analyticsPanel');
  const overlay = document.getElementById('analyticsOverlay');
  if (panel) panel.classList.add('show');
  if (overlay) overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeAnalyticsPanel() {
  const panel = document.getElementById('analyticsPanel');
  const overlay = document.getElementById('analyticsOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
}

function calculateAnalytics() {
  const totalSpent = BOOKINGS.reduce((sum, b) => sum + (b.status !== 'cancelled' ? b.total : 0), 0);
  const totalHours = BOOKINGS.reduce((sum, b) => sum + (b.status !== 'cancelled' ? b.hours : 0), 0);
  const carbonSaved = Math.round(totalHours * 0.5);
  
  const totalSpentEl = document.getElementById('totalSpent');
  const totalBookingsCountEl = document.getElementById('totalBookingsCount');
  const totalHoursEl = document.getElementById('totalHours');
  const carbonSavedEl = document.getElementById('carbonSaved');
  
  if (totalSpentEl) totalSpentEl.textContent = totalSpent;
  if (totalBookingsCountEl) totalBookingsCountEl.textContent = BOOKINGS.length;
  if (totalHoursEl) totalHoursEl.textContent = totalHours;
  if (carbonSavedEl) carbonSavedEl.textContent = carbonSaved;
}

function showMembership() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  updateMembershipUI();
  
  const panel = document.getElementById('membershipPanel');
  const overlay = document.getElementById('membershipOverlay');
  if (panel) panel.classList.add('show');
  if (overlay) overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeMembershipPanel() {
  const panel = document.getElementById('membershipPanel');
  const overlay = document.getElementById('membershipOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
}

function updateMembershipUI() {
  const loyaltyPointsEl = document.getElementById('loyaltyPoints');
  const pointsToNextEl = document.getElementById('pointsToNext');
  const pointsBarFillEl = document.getElementById('pointsBarFill');
  
  if (loyaltyPointsEl) loyaltyPointsEl.textContent = LOYALTY_POINTS;
  
  const nextReward = Math.ceil((LOYALTY_POINTS + 1) / 100) * 100;
  const pointsToNext = nextReward - LOYALTY_POINTS;
  const progress = ((LOYALTY_POINTS % 100) / 100) * 100;
  
  if (pointsToNextEl) pointsToNextEl.textContent = pointsToNext;
  if (pointsBarFillEl) pointsBarFillEl.style.width = progress + '%';
}

function upgradeMembership(tier) {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  const prices = { silver: 499, gold: 999 };
  const price = prices[tier];
  
  if (WALLET_BALANCE < price) {
    showNotification('Insufficient Balance', `You need ₹${price} in your wallet. Current balance: ₹${WALLET_BALANCE.toFixed(2)}`, 'warning');
    closeMembershipPanel();
    showWallet();
    return;
  }
  
  if (!confirm(`Upgrade to ${tier.toUpperCase()} membership for ₹${price}/month?`)) return;
  
  showLoading();
  
  setTimeout(() => {
    WALLET_BALANCE -= price;
    localStorage.setItem('smartpark_wallet_balance', WALLET_BALANCE);
    
    MEMBERSHIP_TIER = tier;
    localStorage.setItem('smartpark_membership_tier', tier);
    
    const bonusPoints = tier === 'silver' ? 500 : 1000;
    LOYALTY_POINTS += bonusPoints;
    localStorage.setItem('smartpark_loyalty_points', LOYALTY_POINTS);
    
    hideLoading();
    showNotification('Membership Upgraded!', `Welcome to ${tier.toUpperCase()}! You earned ${bonusPoints} bonus points!`, 'success');
    closeMembershipPanel();
  }, 1500);
}

function showFavorites() {
  if (!CURRENT_USER) {
    showAuthModal('login');
    return;
  }
  
  const panel = document.getElementById('favoritesPanel');
  const overlay = document.getElementById('favoritesOverlay');
  const list = document.getElementById('favoritesList');
  
  if (!panel || !overlay || !list) return;
  
  if (FAVORITES.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">❤️</div>
        <h3>No Favorites Yet</h3>
        <p>Start adding your favorite parking locations!</p>
      </div>
    `;
  } else {
    list.innerHTML = '<div class="bookings-grid">' + FAVORITES.map(p => `
      <div class="card" onclick="openDetail(${JSON.stringify(p).replace(/"/g, '&quot;')})">
        <button class="favorite-btn active" onclick="event.stopPropagation(); toggleFavorite(${p.id}, event)">❤️</button>
        <img src="${p.images ? p.images[0] : 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 400 300\'%3E%3Crect fill=\'%234ab0ff\' width=\'400\' height=\'300\'/%3E%3C/svg%3E'}" alt="${p.name}">
        <h3>${p.name}</h3>
        <p class="muted">${p.location}</p>
        <div class="card-info">
          <div class="price-tag">₹${p.price_per_hour}/hr</div>
          <div class="slots-tag">${p.available_slots} slots</div>
        </div>
      </div>
    `).join('') + '</div>';
  }
  
  panel.classList.add('show');
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeFavoritesPanel() {
  const panel = document.getElementById('favoritesPanel');
  const overlay = document.getElementById('favoritesOverlay');
  if (panel) panel.classList.remove('show');
  if (overlay) overlay.classList.remove('show');
  document.body.style.overflow = 'auto';
}

// ================================
// EVENT LISTENERS
// ================================

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closePanel();
    closeBookingsPanel();
    closeProfilePanel();
    closeFavoritesPanel();
    closeQRModal();
    closeAuthModal();
    closeAddParkingPanel();
    closeWalletPanel();
    closeVehiclesPanel();
    closeAnalyticsPanel();
    closeMembershipPanel();
    closePaymentModal();
  }
});

// Vehicle number auto-uppercase
setTimeout(() => {
  const vehicleNumberField = document.getElementById('vehicleNumber');
  if (vehicleNumberField) {
    vehicleNumberField.addEventListener('input', function(e) {
      this.value = this.value.toUpperCase();
    });
  }

  const newVehicleNumberField = document.getElementById('newVehicleNumber');
  if (newVehicleNumberField) {
    newVehicleNumberField.addEventListener('input', function(e) {
      this.value = this.value.toUpperCase();
    });
  }
}, 1000);

// Swipe-to-close for panels
let touchStartY = 0;
let touchEndY = 0;

function handleSwipe(panelId) {
  const panel = document.getElementById(panelId);
  
  if (!panel) return;
  
  panel.addEventListener('touchstart', (e) => {
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });
  
  panel.addEventListener('touchend', (e) => {
    touchEndY = e.changedTouches[0].screenY;
    handleSwipeGesture(panelId);
  }, { passive: true });
}

function handleSwipeGesture(panelId) {
  const swipeDistance = touchEndY - touchStartY;
  
  if (swipeDistance > 100) {
    if (panelId === 'detailPanel') closePanel();
    else if (panelId === 'bookingsPanel') closeBookingsPanel();
    else if (panelId === 'profilePanel') closeProfilePanel();
    else if (panelId === 'favoritesPanel') closeFavoritesPanel();
    else if (panelId === 'addParkingPanel') closeAddParkingPanel();
    else if (panelId === 'walletPanel') closeWalletPanel();
    else if (panelId === 'vehiclesPanel') closeVehiclesPanel();
    else if (panelId === 'analyticsPanel') closeAnalyticsPanel();
    else if (panelId === 'membershipPanel') closeMembershipPanel();
  }
}

// Initialize swipe handlers
setTimeout(() => {
  handleSwipe('detailPanel');
  handleSwipe('bookingsPanel');
  handleSwipe('profilePanel');
  handleSwipe('favoritesPanel');
  handleSwipe('addParkingPanel');
  handleSwipe('walletPanel');
  handleSwipe('vehiclesPanel');
  handleSwipe('analyticsPanel');
  handleSwipe('membershipPanel');
}, 1000);