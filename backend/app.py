from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import json
import os
from datetime import datetime, timedelta
import secrets

app = Flask(__name__)
CORS(app)

# Configuration
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'smartparkpro-secret-key-2024')

# Data storage paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
os.makedirs(DATA_DIR, exist_ok=True)

USERS_FILE = os.path.join(DATA_DIR, 'users.json')
PARKING_FILE = os.path.join(DATA_DIR, 'parking.json')
BOOKINGS_FILE = os.path.join(DATA_DIR, 'bookings.json')
TRANSACTIONS_FILE = os.path.join(DATA_DIR, 'transactions.json')
VEHICLES_FILE = os.path.join(DATA_DIR, 'vehicles.json')
WALLETS_FILE = os.path.join(DATA_DIR, 'wallets.json')
FAVORITES_FILE = os.path.join(DATA_DIR, 'favorites.json')

# Helper functions
def load_json(filepath):
    if not os.path.exists(filepath):
        return []
    try:
        with open(filepath, 'r') as f:
            return json.load(f)
    except:
        return []

def save_json(filepath, data):
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)

def get_next_id(items):
    if not items:
        return 1
    return max([item.get('id', 0) for item in items]) + 1

# Initialize default parking data
def init_parking_data():
    if os.path.exists(PARKING_FILE) and os.path.getsize(PARKING_FILE) > 2:
        return
    
    default_parking = [
        {
            "id": 1,
            "name": "Central Plaza Parking",
            "location": "Rajpur Road, Dehradun",
            "address": "Pacific Mall, Rajpur Road, Dehradun, Uttarakhand 248001",
            "latitude": 30.3255,
            "longitude": 78.0436,
            "price_per_hour": 50,
            "available_slots": 45,
            "total_slots": 60,
            "rating": 4.8,
            "reviews": 324,
            "features": ["24/7 Security", "CCTV", "EV Charging", "Covered"],
            "peakHours": [9, 10, 11, 17, 18, 19]
        },
        {
            "id": 2,
            "name": "Mall Road Premium Parking",
            "location": "Mall Road, Mussoorie",
            "address": "Near Library Point, Mall Road, Mussoorie, Uttarakhand 248179",
            "latitude": 30.4543,
            "longitude": 78.0736,
            "price_per_hour": 40,
            "available_slots": 28,
            "total_slots": 50,
            "rating": 4.6,
            "reviews": 256,
            "features": ["Security", "CCTV", "Restrooms"],
            "peakHours": [10, 11, 12, 15, 16, 17]
        },
        {
            "id": 3,
            "name": "Station Parking Hub",
            "location": "Railway Station Road, Dehradun",
            "address": "Near Dehradun Railway Station, Dehradun, Uttarakhand 248001",
            "latitude": 30.3165,
            "longitude": 78.0322,
            "price_per_hour": 30,
            "available_slots": 62,
            "total_slots": 80,
            "rating": 4.9,
            "reviews": 412,
            "features": ["24/7 Security", "CCTV", "Wheelchair Access", "Budget"],
            "peakHours": [7, 8, 9, 17, 18, 19]
        },
        {
            "id": 4,
            "name": "Clock Tower Parking",
            "location": "Clock Tower, Dehradun",
            "address": "Paltan Bazaar, Clock Tower, Dehradun, Uttarakhand 248001",
            "latitude": 30.3265,
            "longitude": 78.0345,
            "price_per_hour": 45,
            "available_slots": 35,
            "total_slots": 50,
            "rating": 4.7,
            "reviews": 189,
            "features": ["CCTV", "Covered", "Card Payment"],
            "peakHours": [10, 11, 12, 14, 15, 16]
        },
        {
            "id": 5,
            "name": "IT Park Premium",
            "location": "IT Park, Sahastradhara Road",
            "address": "IT Park, Sahastradhara Road, Dehradun, Uttarakhand 248013",
            "latitude": 30.3555,
            "longitude": 78.0556,
            "price_per_hour": 60,
            "available_slots": 52,
            "total_slots": 70,
            "rating": 4.9,
            "reviews": 445,
            "features": ["24/7 Security", "CCTV", "EV Charging", "Premium", "App Control"],
            "peakHours": [9, 10, 11, 17, 18, 19, 20]
        }
    ]
    save_json(PARKING_FILE, default_parking)

# Initialize data on startup
init_parking_data()

# ================================
# ROUTES
# ================================

@app.route('/')
def home():
    return jsonify({
        'message': 'SmartParkPro API',
        'version': '1.0',
        'endpoints': {
            'auth': ['/api/register', '/api/login'],
            'parking': ['/api/parking', '/api/parking/<id>'],
            'bookings': ['/api/bookings', '/api/bookings/<user_id>'],
            'vehicles': ['/api/vehicles/<user_id>'],
            'wallet': ['/api/wallet/<user_id>'],
            'favorites': ['/api/favorites/<user_id>']
        }
    })

# ================================
# AUTH ROUTES
# ================================

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password', '')
    
    # Validation
    if not name or len(name) < 2:
        return jsonify({'error': 'Name must be at least 2 characters'}), 400
    if not email or '@' not in email:
        return jsonify({'error': 'Valid email required'}), 400
    if not password or len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400
    
    users = load_json(USERS_FILE)
    
    # Check if user exists
    if any(u['email'] == email for u in users):
        return jsonify({'error': 'Email already registered'}), 400
    
    # Create new user
    new_user = {
        'id': get_next_id(users),
        'name': name,
        'email': email,
        'password': generate_password_hash(password),
        'joinDate': datetime.now().isoformat(),
        'role': 'user'
    }
    
    users.append(new_user)
    save_json(USERS_FILE, users)
    
    # Initialize wallet for user
    wallets = load_json(WALLETS_FILE)
    wallets.append({
        'user_id': new_user['id'],
        'balance': 0
    })
    save_json(WALLETS_FILE, wallets)
    
    # Return user without password
    user_response = {k: v for k, v in new_user.items() if k != 'password'}
    
    return jsonify({
        'message': 'Registration successful',
        'user': user_response
    }), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    email = data.get('email', '').strip()
    password = data.get('password', '')
    
    if not email or not password:
        return jsonify({'error': 'Email and password required'}), 400
    
    users = load_json(USERS_FILE)
    user = next((u for u in users if u['email'] == email), None)
    
    if not user or not check_password_hash(user['password'], password):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    # Return user without password
    user_response = {k: v for k, v in user.items() if k != 'password'}
    
    return jsonify({
        'message': 'Login successful',
        'user': user_response
    }), 200

# ================================
# PARKING ROUTES
# ================================

@app.route('/api/parking', methods=['GET'])
def get_parking():
    try:
        parking_data = load_json(PARKING_FILE)
        return jsonify(parking_data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/parking/<int:parking_id>', methods=['GET'])
def get_parking_by_id(parking_id):
    parking_data = load_json(PARKING_FILE)
    parking = next((p for p in parking_data if p['id'] == parking_id), None)
    
    if not parking:
        return jsonify({'error': 'Parking not found'}), 404
    
    return jsonify(parking), 200

@app.route('/api/parking', methods=['POST'])
def add_parking():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    # Validation
    required_fields = ['name', 'location', 'latitude', 'longitude', 'price_per_hour', 'total_slots']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    parking_data = load_json(PARKING_FILE)
    
    new_parking = {
        'id': get_next_id(parking_data),
        'name': data['name'],
        'location': data['location'],
        'address': data.get('address', ''),
        'latitude': float(data['latitude']),
        'longitude': float(data['longitude']),
        'price_per_hour': int(data['price_per_hour']),
        'total_slots': int(data['total_slots']),
        'available_slots': int(data['total_slots']),
        'rating': 4.5,
        'reviews': 0,
        'features': data.get('features', []),
        'peakHours': [9, 10, 11, 17, 18, 19]
    }
    
    parking_data.append(new_parking)
    save_json(PARKING_FILE, parking_data)
    
    return jsonify({
        'message': 'Parking added successfully',
        'parking': new_parking
    }), 201

# ================================
# BOOKING ROUTES
# ================================

@app.route('/api/bookings', methods=['POST'])
def create_booking():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    # Validation
    required_fields = ['userId', 'parkingId', 'vehicleNumber', 'hours', 'total', 'paymentMethod']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    # Load data
    parking_data = load_json(PARKING_FILE)
    bookings = load_json(BOOKINGS_FILE)
    transactions = load_json(TRANSACTIONS_FILE)
    wallets = load_json(WALLETS_FILE)
    
    # Find parking
    parking = next((p for p in parking_data if p['id'] == data['parkingId']), None)
    if not parking:
        return jsonify({'error': 'Parking not found'}), 404
    
    # Check availability
    if parking['available_slots'] <= 0:
        return jsonify({'error': 'No slots available'}), 400
    
    # Handle wallet payment
    if data['paymentMethod'] == 'wallet':
        user_wallet = next((w for w in wallets if w['user_id'] == data['userId']), None)
        if not user_wallet:
            return jsonify({'error': 'Wallet not found'}), 404
        
        if user_wallet['balance'] < data['total']:
            return jsonify({'error': 'Insufficient wallet balance'}), 400
        
        # Deduct from wallet
        user_wallet['balance'] -= data['total']
        save_json(WALLETS_FILE, wallets)
    
    # Create booking
    new_booking = {
        'id': get_next_id(bookings),
        'userId': data['userId'],
        'parkingId': data['parkingId'],
        'parkingName': parking['name'],
        'vehicleNumber': data['vehicleNumber'],
        'vehicleType': data.get('vehicleType', 'car'),
        'hours': data['hours'],
        'total': data['total'],
        'originalTotal': data.get('originalTotal', data['total']),
        'discount': data.get('discount', 0),
        'paymentMethod': data['paymentMethod'],
        'paymentStatus': 'pending' if data['paymentMethod'] == 'cash' else 'paid',
        'status': 'active',
        'date': datetime.now().isoformat()
    }
    
    bookings.append(new_booking)
    save_json(BOOKINGS_FILE, bookings)
    
    # Update parking slots
    parking['available_slots'] -= 1
    save_json(PARKING_FILE, parking_data)
    
    # Create transaction (except for cash)
    if data['paymentMethod'] != 'cash':
        new_transaction = {
            'id': get_next_id(transactions),
            'user_id': data['userId'],
            'type': 'debit',
            'amount': data['total'],
            'description': f"Parking at {parking['name']}",
            'method': data['paymentMethod'],
            'date': datetime.now().isoformat()
        }
        transactions.append(new_transaction)
        save_json(TRANSACTIONS_FILE, transactions)
    
    return jsonify({
        'message': 'Booking created successfully',
        'booking': new_booking
    }), 201

@app.route('/api/bookings/<int:user_id>', methods=['GET'])
def get_user_bookings(user_id):
    bookings = load_json(BOOKINGS_FILE)
    user_bookings = [b for b in bookings if b['userId'] == user_id]
    return jsonify(user_bookings), 200

@app.route('/api/bookings/<int:booking_id>', methods=['DELETE'])
def cancel_booking(booking_id):
    bookings = load_json(BOOKINGS_FILE)
    parking_data = load_json(PARKING_FILE)
    
    booking = next((b for b in bookings if b['id'] == booking_id), None)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404
    
    # Update booking status
    booking['status'] = 'cancelled'
    save_json(BOOKINGS_FILE, bookings)
    
    # Return slot
    parking = next((p for p in parking_data if p['id'] == booking['parkingId']), None)
    if parking:
        parking['available_slots'] += 1
        save_json(PARKING_FILE, parking_data)
    
    return jsonify({
        'message': 'Booking cancelled successfully',
        'booking': booking
    }), 200

# ================================
# VEHICLE ROUTES
# ================================

@app.route('/api/vehicles/<int:user_id>', methods=['GET'])
def get_vehicles(user_id):
    vehicles = load_json(VEHICLES_FILE)
    user_vehicles = [v for v in vehicles if v['user_id'] == user_id]
    return jsonify(user_vehicles), 200

@app.route('/api/vehicles', methods=['POST'])
def add_vehicle():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    required_fields = ['user_id', 'number', 'type']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    vehicles = load_json(VEHICLES_FILE)
    
    # Check if vehicle already exists for user
    if any(v['user_id'] == data['user_id'] and v['number'] == data['number'] for v in vehicles):
        return jsonify({'error': 'Vehicle already added'}), 400
    
    new_vehicle = {
        'id': get_next_id(vehicles),
        'user_id': data['user_id'],
        'number': data['number'],
        'type': data['type'],
        'name': data.get('name', f"My {data['type']}"),
        'isActive': len([v for v in vehicles if v['user_id'] == data['user_id']]) == 0,
        'bookings': 0,
        'totalSpent': 0,
        'totalHours': 0,
        'addedDate': datetime.now().isoformat()
    }
    
    vehicles.append(new_vehicle)
    save_json(VEHICLES_FILE, vehicles)
    
    return jsonify({
        'message': 'Vehicle added successfully',
        'vehicle': new_vehicle
    }), 201

@app.route('/api/vehicles/<int:vehicle_id>', methods=['DELETE'])
def delete_vehicle(vehicle_id):
    vehicles = load_json(VEHICLES_FILE)
    vehicles = [v for v in vehicles if v['id'] != vehicle_id]
    save_json(VEHICLES_FILE, vehicles)
    
    return jsonify({'message': 'Vehicle deleted successfully'}), 200

# ================================
# WALLET ROUTES
# ================================

@app.route('/api/wallet/<int:user_id>', methods=['GET'])
def get_wallet(user_id):
    wallets = load_json(WALLETS_FILE)
    wallet = next((w for w in wallets if w['user_id'] == user_id), None)
    
    if not wallet:
        # Create wallet if doesn't exist
        wallet = {'user_id': user_id, 'balance': 0}
        wallets.append(wallet)
        save_json(WALLETS_FILE, wallets)
    
    return jsonify(wallet), 200

@app.route('/api/wallet/add', methods=['POST'])
def add_money():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    user_id = data.get('user_id')
    amount = data.get('amount')
    
    if not user_id or not amount:
        return jsonify({'error': 'user_id and amount required'}), 400
    
    if amount < 100:
        return jsonify({'error': 'Minimum amount is ₹100'}), 400
    
    wallets = load_json(WALLETS_FILE)
    transactions = load_json(TRANSACTIONS_FILE)
    
    wallet = next((w for w in wallets if w['user_id'] == user_id), None)
    
    if not wallet:
        wallet = {'user_id': user_id, 'balance': 0}
        wallets.append(wallet)
    
    wallet['balance'] += amount
    save_json(WALLETS_FILE, wallets)
    
    # Create transaction
    new_transaction = {
        'id': get_next_id(transactions),
        'user_id': user_id,
        'type': 'credit',
        'amount': amount,
        'description': 'Money added to wallet',
        'method': data.get('method', 'card'),
        'date': datetime.now().isoformat()
    }
    transactions.append(new_transaction)
    save_json(TRANSACTIONS_FILE, transactions)
    
    return jsonify({
        'message': 'Money added successfully',
        'wallet': wallet,
        'transaction': new_transaction
    }), 200

@app.route('/api/transactions/<int:user_id>', methods=['GET'])
def get_transactions(user_id):
    transactions = load_json(TRANSACTIONS_FILE)
    user_transactions = [t for t in transactions if t['user_id'] == user_id]
    return jsonify(user_transactions), 200

# ================================
# FAVORITES ROUTES
# ================================

@app.route('/api/favorites/<int:user_id>', methods=['GET'])
def get_favorites(user_id):
    favorites = load_json(FAVORITES_FILE)
    user_favorites = [f for f in favorites if f['user_id'] == user_id]
    return jsonify(user_favorites), 200

@app.route('/api/favorites', methods=['POST'])
def add_favorite():
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    user_id = data.get('user_id')
    parking_id = data.get('parking_id')
    
    if not user_id or not parking_id:
        return jsonify({'error': 'user_id and parking_id required'}), 400
    
    favorites = load_json(FAVORITES_FILE)
    
    # Check if already favorited
    if any(f['user_id'] == user_id and f['parking_id'] == parking_id for f in favorites):
        return jsonify({'error': 'Already in favorites'}), 400
    
    new_favorite = {
        'id': get_next_id(favorites),
        'user_id': user_id,
        'parking_id': parking_id,
        'date': datetime.now().isoformat()
    }
    
    favorites.append(new_favorite)
    save_json(FAVORITES_FILE, favorites)
    
    return jsonify({
        'message': 'Added to favorites',
        'favorite': new_favorite
    }), 201

@app.route('/api/favorites/<int:favorite_id>', methods=['DELETE'])
def remove_favorite(favorite_id):
    favorites = load_json(FAVORITES_FILE)
    favorites = [f for f in favorites if f['id'] != favorite_id]
    save_json(FAVORITES_FILE, favorites)
    
    return jsonify({'message': 'Removed from favorites'}), 200

# ================================
# ERROR HANDLERS
# ================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

# ================================
# RUN SERVER
# ================================

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=True)