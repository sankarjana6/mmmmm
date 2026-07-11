# Garrison Cinema System - Project Export Documentation

## 1. Current Project Status
The Garrison Cinema System is a stable, locally-deployable full-stack application (React frontend + Express/SQLite backend). It supports dynamic branding, user authentication roles, live movie management, advanced seat booking (with hold timers), waitlisting, admin analytics, PDF ticket generation, and a fully functional UI. It has been successfully frozen per request, ready to be packaged and continued on another system.

## 2. Implemented Features
- **Authentication & User Management:**
  - Secure login system with distinct panels for Users and Admins.
  - Multi-category support (OFFRS, JCOs, ORs, AV) determining pricing rules.
  - Profile view with avatar, user details, and password change utility.
- **Movie & Show Management (Admin):**
  - Add, edit, remove movies, posters, banners, and trailers.
  - Schedule shows with distinct screening times, dynamic capacities, and distinct status toggles (Running, Upcoming).
- **Seat Booking & Holding System:**
  - Interactive grid-based seat map with color-coded seat statuses.
  - Dynamic pricing calculation based on user category.
  - 5-minute concurrency hold timer protecting seats during checkout.
- **User Booking Experience:**
  - "Now Showing" dashboard with responsive horizontal scrolling for upcoming movies.
  - My Bookings section structured via Current, Upcoming, and Previous tabs.
  - Digital Ticket (E-Ticket) simulation with QR codes and simulated PDF generation capabilities (`jsPDF` and `html2canvas`).
- **Full Backend Engine:**
  - Persistent SQLite database handling movies, shows, holds, maintenance logs, and bookings.
  - Express.js API proxy for all functional database transactions.
- **Branding Engine:**
  - Centralized branding configuration loading dynamic cinema names and logos without hardcoded values.

## 3. Partially Implemented Features
- QR Code live scanning logic (the UI accommodates scanners, but hardware integration is currently mocked).
- Comprehensive PDF formatting (currently uses canvas screenshots which function, but native text rendering in jsPDF is mocked for simplicity).

## 4. Features Not Implemented
- Live third-party payment gateway integration (Stripe/Razorpay) — currently simulates successful checkout natively.
- SMS/Email notifications — database captures alerts, but no real-world external SMS API (like Twilio) is bound yet.

## 5. Current Database Structure (SQLite)
The database operates via `garrison_cinema.db`, initialized via `schema.sql`:
- **movies**: Core directory of films (id, title, duration, poster, etc.).
- **screens**: Hall definitions (id, capacity).
- **shows**: Mapping movies to screens with date/time and category pricing.
- **bookings**: Authorized tickets purchased with seat relations.
- **waiting_list**: Logs users requesting full shows.
- **seat_maintenance**: Tracks blocked or damaged seats.
- **seat_holds**: Short-term locks preventing double-booking during checkout.
- **system_settings**: Key-value pairs for branding, emergency numbers, etc.
- **audit_logs**: Server-side administrative logs.
- **gate_scans**: Tracks physical entries into the hall.
- **admin_users**: Secure admin credentials.

## 6. API Endpoints
The Express backend proxy handles all client interaction over `/api/*`:
- `GET /api/health` - Server vitality check
- `GET /api/movies`, `POST /api/movies`, `PUT /api/movies/:id`, `DELETE /api/movies/:id`
- `GET /api/shows`, `POST /api/shows`, `PUT /api/shows/:id`
- `GET /api/bookings`, `POST /api/bookings`, `DELETE /api/bookings/:id`
- `GET /api/seat-holds`, `POST /api/seat-holds/lock`, `POST /api/seat-holds/release`
- `GET /api/settings`, `PUT /api/settings`
- `GET /api/waiting-list`, `POST /api/waiting-list`
- *(All endpoints operate as standard RESTful JSON interfaces.)*

## 7. Folder Structure
```
.
├── assets/                  # Uploaded or downloaded visual assets
├── dist/                    # Production build files (generated after build)
├── node_modules/            # Installed NPM dependencies
├── public/                  # Static web resources
├── src/                     # React Frontend Source Code
│   ├── components/          # Reusable UI & Page views (UserApp, AdminApp, etc.)
│   ├── main.tsx             # Frontend entry
│   ├── App.tsx              # Core Router
│   └── types.ts             # Global TypeScript interfaces
├── .env.example             # Environment template
├── package.json             # NPM package configurations
├── server.ts                # Express.js Backend Application & API
├── schema.sql               # SQLite DDL Definitions
├── vite.config.ts           # Vite Build engine configuration
├── tsconfig.json            # TypeScript directives
├── garrison_cinema.db       # Current runtime SQLite database
└── PROJECT_DOCUMENTATION.md # This file
```

## 8. Required Dependencies
**Core Engine:**
- `react`, `react-dom` (v19)
- `express` (v4)
- `sqlite`, `sqlite3` (v5)
- `vite` (v6)
- `tailwindcss` (v4)
**Utilities:**
- `lucide-react` (Icons)
- `motion` (Animations)
- `html5-qrcode`, `jsqr` (Gate logic)
- `jspdf` (Ticket generation)

## 9. Build Instructions
To compile the system into a production-ready package:
1. Ensure all dependencies are installed: `npm install`
2. Run the build script: `npm run build`
3. This generates the standalone ESM frontend in `dist/` and compiles the Node backend into `dist/server.cjs`.

## 10. Local Development Instructions
1. Install Node.js (v20+ recommended).
2. Unzip this package.
3. Run `npm install` in the root directory.
4. Copy `.env.example` to `.env` if custom environment variables are necessary (by default, the app uses standard configurations).
5. Run `npm run dev` to start the application.
6. The application will be accessible at `http://localhost:3000` (or `http://0.0.0.0:3000`).
