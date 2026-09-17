# 🏠 Room Expense Tracker & Settlement App

A modern, fullstack shared room expense tracking and debt settlement application designed for 3 members staying together in one flat. Supports real-time updates via Socket.IO, JWT user authentication, MongoDB Atlas database storage, room code sharing, Progressive Web App (PWA) installation, and pairwise debt settlement calculations.

---

## ✨ Features

- **🔐 User Accounts & Room System**: Register, Login, JWT auth, and 6-character room codes (e.g., `HDF482`) so 3 members share the same live dashboard.
- **⚡ Real-Time Live Sync**: Uses Socket.IO so when any member adds, edits, or deletes an expense, all connected roommates immediately see updated totals without manual refresh.
- **📊 Interactive Dashboard**:
  - Total current month expense banner + comparison with previous month.
  - 4 KPI summary cards (Total Month, Expense Count, Daily Average, Highest Single Expense).
  - **"Who Paid"** breakdown cards for each member.
  - **Monthly Budget Status** with visual progress bar and warning alerts if budget is exceeded.
- **🤝 Member Debt Settlement**:
  - Automatically calculates equal split ($S_{total} / 3$).
  - Computes each member's net balance (Creditors receive, Debtors owe).
  - Calculates simplified pairwise transfers (e.g. `Member 2 → Member 1: ₹1,000`, `Member 3 → Member 1: ₹2,000`).
  - Separates **Shared** expenses from **Personal** expenses (personal expenses are recorded for tracking but omitted from shared debt split).
- **📅 Monthly History & Trends**: Compare current month with previous months (June, July, August, September 2026) with difference highlights (`-₹2,850 less`).
- **📈 Category Analytics**: Visual Donut and Bar charts of spending per category (Rent, Groceries, Electricity, Water, Internet, Food, Travel, Weekend Chill, Shopping, Medicine, Household, Other).
- **🔔 Bill Reminders & Recurring Expenses**: In-app bill due date tracker (Rent due 5th, Wi-Fi 10th, Electricity 15th) with 1-click **"Mark as Paid"** to instantly convert reminders into expense entries.
- **⚙️ Room Settings**: Custom categories manager, currency selector (default ₹ INR), default budget editor, CSV/JSON data export, JSON backup restore, and dark mode.
- **📱 PWA Mobile Installation**: Web App Manifest & Service Worker enabled. Works seamlessly on desktop and mobile with **Add to Home Screen**.

---

## 📁 Repository Structure

```text
room-expense-tracker/
│
├── client/                     # Frontend React + Vite + Tailwind CSS + PWA
│   ├── public/                 # Web App Manifest, Service Worker, App Icons
│   ├── src/
│   │   ├── components/         # UI Components (Dashboard, ExpenseList, Settlement, Analytics, Reminders, Settings, Auth, RoomModal)
│   │   ├── context/            # AuthContext & ExpenseContext
│   │   ├── services/           # Axios API Client & Socket.IO Helper
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Backend Node.js + Express + MongoDB Mongoose + Socket.IO
│   ├── config/                 # Database connection & MongoMemoryServer fallback
│   ├── controllers/            # Auth, Room, Expense, Dashboard, Budget, Category, Reminder controllers
│   ├── middleware/             # JWT Auth protection
│   ├── models/                 # Mongoose Schemas (User, Room, Expense, Category, Budget, Reminder)
│   ├── routes/                 # Express API routes
│   ├── utils/                  # Seed sample data generator
│   └── server.js
│
├── .env.example                # Sample environment configuration
└── README.md
```

---

## 🚀 Quick Start Guide (Local Setup)

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Step 1: Clone & Environment Setup

Copy `.env.example` to `server/.env`:

```bash
# In server/.env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/room_expense_tracker?retryWrites=true&w=majority
JWT_SECRET=super_secret_jwt_key_room_expense_tracker_2026
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

> 💡 **Note**: If `MONGODB_URI` is left blank, the server will automatically launch an **in-memory MongoDB fallback server** (`mongodb-memory-server`) so you can test locally right away without setting up a live database!

### Step 2: Install & Run Backend Server

```bash
cd server
npm install
npm run dev
```

The server will start on `http://localhost:5000`.

### Step 3: Install & Run Frontend Application

In a new terminal window:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🧪 Testing Multi-User Live Sync

1. Open `http://localhost:5173` in Browser Window 1.
2. Sign in or click **Member 1** demo preset button (`member1@room.com`).
3. Click **Create Room** with room name `"Hyderabad Flat"`. Copy the generated **Room Code** (e.g. `HDF482`).
4. Open an Incognito / Second Browser Window to `http://localhost:5173`.
5. Sign in as **Member 2** demo preset button (`member2@room.com`).
6. Click **Join Room** and paste the Room Code (`HDF482`).
7. Now, add an expense in Window 1. Notice how Window 2 immediately updates live via Socket.IO without refreshing!

---

## 🌐 Deployment Instructions

### Deploy Backend (Render / Railway / Heroku)
1. Push your repository to GitHub.
2. Create a Web Service on [Render](https://render.com) or [Railway](https://railway.app).
3. Set root directory to `server`.
4. Build Command: `npm install`
5. Start Command: `node server.js`
6. Add Environment Variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `PORT=5000`.

### Deploy Frontend (Vercel / Netlify)
1. Deploy `client/` folder to Vercel or Netlify.
2. Set Environment Variable `VITE_API_URL` pointing to your deployed backend URL.

---

## 📱 Mobile PWA Installation ("Add to Home Screen")

1. Open your deployed website URL in Mobile Chrome (Android) or Safari (iOS).
2. Tap the browser menu (3 dots or Share icon).
3. Tap **Add to Home Screen** / **Install App**.
4. The application will be saved on your phone home screen with native app icon and standalone fullscreen experience!
