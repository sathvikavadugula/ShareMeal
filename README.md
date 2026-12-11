# ShareMeal — Food Donation & Distribution Platform

ShareMeal is a full-stack web platform connecting surplus food donors, verified NGOs, and administrators to rescue wholesome food, minimize waste, and nourish local communities.

## Tech Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router, Vite, Lucide Icons, Recharts
- **Backend**: Node.js, Express.js
- **Database**: SQLite (`sql.js`)
- **Authentication**: JWT (`jsonwebtoken`) & `bcryptjs` with role-based access control (`donor`, `ngo`, `admin`)

## Key Features
- **Donor Portal**: Upload surplus food with expiry timestamps, edit or delete active listings, track approval & reservation status, and view NGO ratings/feedback.
- **NGO Portal**: Configure operating base location with a 40–60 km proximity radar, filter donations by category/city/distance, view color-coded expiry countdown badges, reserve and collect batches, open pickup directions in Google Maps, and submit 5-star donor reviews.
- **Admin Control Center**: Moderate pending food donations, approve or reject NGO verification requests, manage platform users, and monitor live analytics.
- **Live System Dashboard**: Auto-refreshing (5s) operational telemetry with Recharts pipeline distribution charts, platform KPIs, and real-time activity feed.
- **Notifications & History**: Role-scoped donation history table with search/status/category filters and real-time read/unread notifications.

## Project Structure
```text
├── frontend/             # React + TypeScript + Vite + Tailwind source code
│   └── src/
│       ├── components/   # Layout shell, modals, badges, protected routes
│       ├── context/      # AuthContext & ToastContext
│       ├── pages/        # Landing, Login, Register, Donor, NGO, Admin, Dashboard, History, Notifications
│       ├── services/     # Typed REST API client (src/services/api.ts)
│       ├── types/        # TypeScript interfaces
│       └── utils/        # Geo proximity & formatting helpers
├── routes/               # Express API routes (auth, donations, users, notifications)
├── db/                   # SQLite database initialization & schema
├── middleware/           # JWT verification & role guards
├── server.js             # Express server (serves API + built React app)
├── index.html & assets/  # Production Vite build served by server.js
└── package.json
```

## Running Locally

### 1. Start the Application
```bash
npm install
npm start
```
Open **`http://localhost:3000/`** in your browser.

### 2. Frontend Development Mode (Optional)
If you want to edit the React UI inside `frontend/` with live hot-reload:
```bash
# Terminal 1 (project root)
npm start

# Terminal 2 (frontend/)
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173/`** (Vite proxies `/api` requests to `http://localhost:3000`).

To rebuild the production bundle served by `npm start`:
```bash
cd frontend
npm run build
```

## Default Admin Login
- **Email**: `admin123@gmail.com`
- **Password**: `admin123`

## Deployment (Render / Railway)
- **Build Command**: `npm install && cd frontend && npm install && npm run build`
- **Start Command**: `npm start`
- **Environment Variable**: `JWT_SECRET=<your-secret-key>`
