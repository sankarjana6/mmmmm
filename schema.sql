-- Database Schema for Garrison Movie Booking System (SQLite)

-- 1. Movies Table
CREATE TABLE IF NOT EXISTS movies (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    genre TEXT NOT NULL,
    duration INTEGER NOT NULL, -- in minutes
    rating TEXT NOT NULL,
    poster TEXT,
    description TEXT,
    language TEXT NOT NULL,
    release_date TEXT,
    status TEXT NOT NULL -- e.g. "NOW_SHOWING", "COMING_SOON"
);

-- 2. Screens Table
CREATE TABLE IF NOT EXISTS screens (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    total_seats INTEGER NOT NULL,
    capacity INTEGER NOT NULL
);

-- 3. Shows Table
CREATE TABLE IF NOT EXISTS shows (
    id TEXT PRIMARY KEY,
    movie_id TEXT NOT NULL,
    screen_id TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    price_officer REAL NOT NULL,
    price_jco REAL NOT NULL,
    price_or REAL NOT NULL,
    price_av REAL NOT NULL,
    status TEXT NOT NULL, -- e.g. "ACTIVE", "CANCELLED", "COMPLETED"
    FOREIGN KEY (movie_id) REFERENCES movies(id),
    FOREIGN KEY (screen_id) REFERENCES screens(id)
);

-- 4. Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    show_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_category TEXT NOT NULL, -- e.g. "OFFICER", "JCO", "OR", "AV"
    seat_id TEXT NOT NULL, -- comma-separated if multiple, or single seat
    booking_date TEXT NOT NULL,
    total_amount REAL NOT NULL,
    status TEXT NOT NULL, -- e.g. "CONFIRMED", "CANCELLED"
    payment_status TEXT NOT NULL, -- e.g. "PAID", "PENDING"
    checked_in INTEGER DEFAULT 0, -- 0 for false, 1 for true
    FOREIGN KEY (show_id) REFERENCES shows(id)
);

-- 5. Waiting List Table
CREATE TABLE IF NOT EXISTS waiting_list (
    id TEXT PRIMARY KEY,
    show_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_category TEXT NOT NULL,
    seats_requested INTEGER NOT NULL,
    joined_at TEXT NOT NULL,
    status TEXT NOT NULL, -- e.g. "WAITING", "PROMOTED", "EXPIRED"
    FOREIGN KEY (show_id) REFERENCES shows(id)
);

-- 6. Seat Maintenance Table
CREATE TABLE IF NOT EXISTS seat_maintenance (
    id TEXT PRIMARY KEY,
    screen_id TEXT NOT NULL,
    seat_id TEXT NOT NULL,
    blocked_by TEXT NOT NULL,
    reason TEXT NOT NULL,
    blocked_at TEXT NOT NULL,
    status TEXT NOT NULL, -- e.g. "active", "completed"
    FOREIGN KEY (screen_id) REFERENCES screens(id)
);

-- 7. Seat Holds (Locks) Table
CREATE TABLE IF NOT EXISTS seat_holds (
    seat_id TEXT NOT NULL,
    show_id TEXT NOT NULL,
    locked_by_session TEXT NOT NULL,
    locked_until TEXT NOT NULL,
    customer_category TEXT NOT NULL,
    PRIMARY KEY (seat_id, show_id)
);

-- 8. System Settings Table
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- 9. Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    detail TEXT NOT NULL,
    level TEXT NOT NULL -- e.g. "info", "warning", "error"
);

-- 10. Gate Scans Table
CREATE TABLE IF NOT EXISTS gate_scans (
    id TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL,
    scanned_at TEXT NOT NULL,
    scanned_by TEXT NOT NULL,
    status TEXT NOT NULL, -- e.g. "SUCCESS", "DUPLICATE", "INVALID"
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

-- 11. Admin Users Table
CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL, -- e.g. "ADMIN", "MANAGER", "OPERATOR"
    name TEXT NOT NULL
);
