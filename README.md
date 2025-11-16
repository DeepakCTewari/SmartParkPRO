# SmartParkPro

A lightweight full‑stack parking management system with a **Python backend** and **HTML/CSS/JS frontend**.

---

## 📁 Project Structure (From Your Screenshot)

```
SmartParkPro/
│
├── backend/
│   ├── data/
│   │   ├── bookings.json
│   │   ├── favorites.json
│   │   ├── parking.json
│   │   ├── transactions.json
│   │   ├── users.json
│   │   ├── vehicles.json
│   │   └── wallets.json
│   │
│   ├── app.py
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── smartpark.js
│   └── style.css
│
├── .gitignore
└── README.md
```

---

## 🚀 Overview

SmartParkPro provides a minimal setup for handling parking data using a JSON‑based backend and a simple frontend interface.

---

## 🔥 Features

### **Backend (Python)**

* JSON‑based mock database
* Bookings, Users, Parking, Wallets, Transactions, Vehicles, Favorites
* Flask‑style or custom Python API (based on `app.py`)
* Easy to extend into a real backend

### **Frontend (HTML/CSS/JS)**

* User interface in `index.html`
* Logic handled by `smartpark.js`
* Basic styling in `style.css`

---

## 🛠️ Installation & Setup

### **1. Install Backend Requirements**

```
pip install -r backend/requirements.txt
```

### **2. Run Backend Server**

```
python backend/app.py
```

### **3. Run Frontend**

Simply open:

```
frontend/index.html
```

Or use VS Code Live Server.

---

## 📦 Backend Data Files Explained

| File              | Purpose                         |
| ----------------- | ------------------------------- |
| bookings.json     | Stores user bookings            |
| favorites.json    | Saved favorite parking spots    |
| parking.json      | Parking slot details            |
| transactions.json | Wallet and booking transactions |
| users.json        | Registered user data            |
| vehicles.json     | User vehicles                   |
| wallets.json      | Wallet balance & logs           |

---

## 🤝 Contributing

PRs are welcome.

---

