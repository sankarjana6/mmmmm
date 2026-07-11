import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { open } from "sqlite";
import sqlite3 from "sqlite3";
import crypto from "crypto";

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "garrison_cinema.db");

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

async function initDatabase() {
  const db = await open({
    filename: DB_FILE,
    driver: sqlite3.Database,
  });

  // Enable foreign keys
  await db.get("PRAGMA foreign_keys = ON");

  // Create tables if not exists
  await db.exec(`
    CREATE TABLE IF NOT EXISTS movies (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        genre TEXT NOT NULL,
        duration INTEGER NOT NULL,
        rating TEXT NOT NULL,
        poster TEXT,
        banner TEXT,
        cast_list TEXT,
        certificate TEXT,
        description TEXT,
        language TEXT NOT NULL,
        release_date TEXT,
        status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS screens (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        total_seats INTEGER NOT NULL,
        capacity INTEGER NOT NULL
    );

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
        status TEXT NOT NULL,
        FOREIGN KEY (movie_id) REFERENCES movies(id),
        FOREIGN KEY (screen_id) REFERENCES screens(id)
    );

    CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        show_id TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_category TEXT NOT NULL,
        seat_id TEXT NOT NULL,
        booking_date TEXT NOT NULL,
        total_amount REAL NOT NULL,
        status TEXT NOT NULL,
        payment_status TEXT NOT NULL,
        checked_in INTEGER DEFAULT 0,
        FOREIGN KEY (show_id) REFERENCES shows(id)
    );

    CREATE TABLE IF NOT EXISTS waiting_list (
        id TEXT PRIMARY KEY,
        show_id TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_category TEXT NOT NULL,
        seats_requested INTEGER NOT NULL,
        joined_at TEXT NOT NULL,
        status TEXT NOT NULL,
        FOREIGN KEY (show_id) REFERENCES shows(id)
    );

    CREATE TABLE IF NOT EXISTS seat_maintenance (
        id TEXT PRIMARY KEY,
        screen_id TEXT NOT NULL,
        seat_id TEXT NOT NULL,
        blocked_by TEXT NOT NULL,
        reason TEXT NOT NULL,
        blocked_at TEXT NOT NULL,
        status TEXT NOT NULL,
        FOREIGN KEY (screen_id) REFERENCES screens(id)
    );

    CREATE TABLE IF NOT EXISTS seat_holds (
        seat_id TEXT NOT NULL,
        show_id TEXT NOT NULL,
        locked_by_session TEXT NOT NULL,
        locked_until TEXT NOT NULL,
        customer_category TEXT NOT NULL,
        PRIMARY KEY (seat_id, show_id)
    );

    CREATE TABLE IF NOT EXISTS system_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        actor TEXT NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        level TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gate_scans (
        id TEXT PRIMARY KEY,
        booking_id TEXT NOT NULL,
        scanned_at TEXT NOT NULL,
        scanned_by TEXT NOT NULL,
        status TEXT NOT NULL,
        FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );

    CREATE TABLE IF NOT EXISTS admin_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS garrison_users (
        id TEXT PRIMARY KEY,
        mobile_number TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        full_name TEXT NOT NULL,
        rank TEXT NOT NULL,
        unit TEXT NOT NULL,
        category TEXT NOT NULL,
        registration_date TEXT NOT NULL,
        last_login TEXT,
        status TEXT NOT NULL,
        is_temp_password INTEGER DEFAULT 0
    );
  `);

  // Seed default admin users if empty (with hashed passwords)
  try {
    await db.exec("ALTER TABLE admin_users ADD COLUMN status TEXT DEFAULT 'Active'");
  } catch (err) {
    // Column status might already exist
  }
  try {
    await db.exec("ALTER TABLE admin_users ADD COLUMN mobile_number TEXT DEFAULT ''");
  } catch (err) {
    // Column mobile_number might already exist
  }
  try {
    await db.exec("ALTER TABLE admin_users ADD COLUMN last_login TEXT DEFAULT ''");
  } catch (err) {
    // Column last_login might already exist
  }
  try {
    await db.exec("ALTER TABLE admin_users ADD COLUMN created_date TEXT DEFAULT ''");
  } catch (err) {
    // Column created_date might already exist
  }

  // Update existing rows to have default values if they are empty
  const nowStr = new Date().toISOString();
  await db.run("UPDATE admin_users SET created_date = ? WHERE created_date IS NULL OR created_date = ''", [nowStr]);
  await db.run("UPDATE admin_users SET mobile_number = '9876543210' WHERE username = 'admin' AND (mobile_number IS NULL OR mobile_number = '')");
  await db.run("UPDATE admin_users SET mobile_number = '9876543211' WHERE username = 'manager' AND (mobile_number IS NULL OR mobile_number = '')");
  await db.run("UPDATE admin_users SET mobile_number = '9876543212' WHERE username = 'operator' AND (mobile_number IS NULL OR mobile_number = '')");

  const adminCount = await db.get("SELECT COUNT(*) as count FROM admin_users");
  const isActivatedSetting = await db.get("SELECT value FROM system_settings WHERE key = 'admin_activated'");
  
  if (adminCount.count === 0 && (!isActivatedSetting || isActivatedSetting.value !== "true")) {
    await db.run(
      "INSERT INTO admin_users (username, password, role, name, status, mobile_number, created_date, last_login) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ["admin", hashPassword("admin"), "ADMIN", "Col. S. K. Verma", "Active", "9876543210", nowStr, ""]
    );
    await db.run(
      "INSERT INTO admin_users (username, password, role, name, status, mobile_number, created_date, last_login) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ["manager", hashPassword("manager"), "MANAGER", "Maj. Rajesh Sen", "Active", "9876543211", nowStr, ""]
    );
    await db.run(
      "INSERT INTO admin_users (username, password, role, name, status, mobile_number, created_date, last_login) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ["operator", hashPassword("operator"), "OPERATOR", "Havildar Amit Kumar", "Active", "9876543212", nowStr, ""]
    );
  }

  // Seed default user if empty
  const userCount = await db.get("SELECT COUNT(*) as count FROM garrison_users");
  if (userCount.count === 0) {
    await db.run(`
      INSERT INTO garrison_users (id, mobile_number, password, full_name, rank, unit, category, registration_date, status, is_temp_password)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active', 0)
    `, [
      "usr-default1",
      "9876543212",
      hashPassword("user"),
      "Sepoy Amit Kumar",
      "SEPOY",
      "21 MTN DIV SIG REGT",
      "OR",
      new Date().toISOString(),
    ]);
  }

  // Alter movies table to add new columns required by the Movie Scheduler
  try { await db.exec("ALTER TABLE movies ADD COLUMN director TEXT DEFAULT ''"); } catch (e) {}
  try { await db.exec("ALTER TABLE movies ADD COLUMN producer TEXT DEFAULT ''"); } catch (e) {}
  try { await db.exec("ALTER TABLE movies ADD COLUMN trailer_url TEXT DEFAULT ''"); } catch (e) {}
  try { await db.exec("ALTER TABLE movies ADD COLUMN show_date TEXT DEFAULT ''"); } catch (e) {}
  try { await db.exec("ALTER TABLE movies ADD COLUMN show_time TEXT DEFAULT ''"); } catch (e) {}
  try { await db.exec("ALTER TABLE movies ADD COLUMN price REAL DEFAULT 150"); } catch (e) {}

  // Seed default movies if empty
  const movieCount = await db.get("SELECT COUNT(*) as count FROM movies");
  if (movieCount.count === 0) {
    await db.run(`
      INSERT INTO movies (id, title, genre, duration, rating, poster, banner, cast_list, certificate, description, language, release_date, status, director, producer, trailer_url, show_date, show_time, price)
      VALUES (
        'm1',
        'Border Command: Ladakh Front',
        'Action / War / Drama',
        142,
        '9.2',
        'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=300&q=80',
        'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80',
        'Sunny Deol, Vicky Kaushal, Pankaj Tripathi',
        'UA',
        'A gripping narrative following elite commandos on the freezing frontlines of eastern Ladakh defending critical communications routes.',
        'Hindi',
        '2026-06-15',
        'NOW_SHOWING',
        'J. P. Dutta',
        'Zee Studios',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        '2026-07-15',
        '18:00',
        150
      )
    `);
    await db.run(`
      INSERT INTO movies (id, title, genre, duration, rating, poster, banner, cast_list, certificate, description, language, release_date, status, director, producer, trailer_url, show_date, show_time, price)
      VALUES (
        'm2',
        'The Regiment: 21 Mountain',
        'Biography / Patriotic',
        128,
        '9.0',
        'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=300&q=80',
        'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80',
        'Sidharth Malhotra, Kiara Advani',
        'U',
        'Chronicles the historical victories and quiet courage of the 21st Mountain Division, filmed across rugged terrains in Kashmir.',
        'Hindi',
        '2026-07-01',
        'NOW_SHOWING',
        'Karan Johar',
        'Dharma Productions',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        '2026-07-16',
        '14:00',
        120
      )
    `);
    await db.run(`
      INSERT INTO movies (id, title, genre, duration, rating, poster, banner, cast_list, certificate, description, language, release_date, status, director, producer, trailer_url, show_date, show_time, price)
      VALUES (
        'm3',
        'Rescue Mission: Sikkim',
        'Thriller / Disaster',
        115,
        '8.7',
        'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=300&q=80',
        'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1200&q=80',
        'Manoj Bajpayee, Kay Kay Menon',
        'UA',
        'Based on real incidents: the breathtaking rescue of stranded tourists in North Sikkim during high altitude landslides.',
        'Hindi & Gorkhali',
        '2026-07-10',
        'NOW_SHOWING',
        'Hansal Mehta',
        'Roy Kapur Films',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        '2026-07-17',
        '16:30',
        130
      )
    `);
  } else {
    // Backwards-compatible migrations for seeded rows
    await db.run("UPDATE movies SET director = 'J. P. Dutta', producer = 'Zee Studios', trailer_url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', show_date = '2026-07-15', show_time = '18:00', price = 150 WHERE id = 'm1' AND (director IS NULL OR director = '')");
    await db.run("UPDATE movies SET director = 'Karan Johar', producer = 'Dharma Productions', trailer_url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', show_date = '2026-07-16', show_time = '14:00', price = 120 WHERE id = 'm2' AND (director IS NULL OR director = '')");
    await db.run("UPDATE movies SET director = 'Hansal Mehta', producer = 'Roy Kapur Films', trailer_url = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', show_date = '2026-07-17', show_time = '16:30', price = 130 WHERE id = 'm3' AND (director IS NULL OR director = '')");
  }

  // Seed default screens if empty
  const screenCount = await db.get("SELECT COUNT(*) as count FROM screens");
  if (screenCount.count === 0) {
    await db.run(
      "INSERT INTO screens (id, name, total_seats, capacity) VALUES (?, ?, ?, ?)",
      ["s1", "Main Auditorium (Screen 1)", 140, 140]
    );
  }

  // Seed default shows if empty
  const showCount = await db.get("SELECT COUNT(*) as count FROM shows");
  if (showCount.count === 0) {
    await db.run(`
      INSERT INTO shows (id, movie_id, screen_id, date, time, price_officer, price_jco, price_or, price_av, status)
      VALUES ('show-1', 'm1', 's1', '2026-07-07', '18:00', 150.0, 100.0, 50.0, 50.0, 'ACTIVE')
    `);
    await db.run(`
      INSERT INTO shows (id, movie_id, screen_id, date, time, price_officer, price_jco, price_or, price_av, status)
      VALUES ('show-2', 'm2', 's1', '2026-07-07', '21:15', 150.0, 100.0, 50.0, 50.0, 'ACTIVE')
    `);
    await db.run(`
      INSERT INTO shows (id, movie_id, screen_id, date, time, price_officer, price_jco, price_or, price_av, status)
      VALUES ('show-3', 'm3', 's1', '2026-07-08', '15:30', 120.0, 80.0, 40.0, 40.0, 'ACTIVE')
    `);
  }

  // Seed default settings if empty
  const settingsCount = await db.get("SELECT COUNT(*) as count FROM system_settings");
  if (settingsCount.count === 0) {
    const defaults = {
      cinemaName: "21 MTN DIV Garrison Cinema",
      location: "Srinagar Cantonment",
      appLogoText: "21",
      appIconName: "film",
      appHeading: "Garrison Ticket Booking Portal",
      appSubheading: "21 MTN DIV SIG REGT • Srinagar Cantt",
      loginHeading: "Garrison Secure Login",
      loginSubheading: "Authorized Defense Personnel Only",
      emergencyNumberAscon: "ASCON-21045",

      // Defaults for new Organization Settings
      orgName: "21 MTN DIV Garrison",
      cinemaHallName: "21 MTN DIV Garrison Cinema",
      cinemaHallSubtitle: "HQ 21 Mountain Division",
      appName: "Garrison Cinema Portal",
      headerTitle: "GARRISON CINEMA",
      footerText: "HQ 21 Mountain Division • Srinagar Cantonment",
      copyrightText: "© 2026 Indian Army Garrison Services. All Rights Reserved.",
      welcomeMessage: "Welcome to the 21 Mountain Division Tactical Booking Portal. Please log in or select showtime slots.",
      contactNumber: "ASCON-21045",
      emailAddress: "garrison.cinema.sgr@indianarmy.nic.in",
      physicalAddress: "HQ 21 MTN DIV, Srinagar Cantonment, J&K - 190001",

      // Logos (empty by default)
      appLogo: "",
      organizationLogo: "",
      splashScreenLogo: "",
      loginScreenLogo: "",
      ticketLogo: "",
      qrTicketLogo: "",
      headerLogo: "",
      footerLogo: "",
      favicon: "",
      adminPanelLogo: "",

      // Theme Settings Defaults
      colorPrimary: "#4f46e5",
      colorSecondary: "#0f172a",
      colorAccent: "#6366f1",
      colorBackground: "#020617",
      colorHeader: "#0b0f19",
      colorFooter: "#070a13",
      colorButton: "#4f46e5",

      // App Icon Default
      appIcon: ""
    };
    for (const [key, val] of Object.entries(defaults)) {
      await db.run("INSERT INTO system_settings (key, value) VALUES (?, ?)", [key, val]);
    }
  }

  // Seed default bookings if empty
  const bookingCount = await db.get("SELECT COUNT(*) as count FROM bookings");
  if (bookingCount.count === 0) {
    await db.run(`
      INSERT INTO bookings (id, show_id, customer_name, customer_phone, customer_category, seat_id, booking_date, total_amount, status, payment_status, checked_in)
      VALUES ('BKG-00109', 'show-1', 'Capt. Rohan Sharma', '9876543210', 'OFFICER', 'A-5', '2026-07-06T15:30:00Z', 150.0, 'CONFIRMED', 'PAID', 0)
    `);
    await db.run(`
      INSERT INTO bookings (id, show_id, customer_name, customer_phone, customer_category, seat_id, booking_date, total_amount, status, payment_status, checked_in)
      VALUES ('BKG-00110', 'show-1', 'Subedar Baldev Singh', '9876543211', 'JCO', 'C-6', '2026-07-06T16:15:00Z', 100.0, 'CONFIRMED', 'PAID', 0)
    `);
    await db.run(`
      INSERT INTO bookings (id, show_id, customer_name, customer_phone, customer_category, seat_id, booking_date, total_amount, status, payment_status, checked_in)
      VALUES ('BKG-00111', 'show-1', 'Sepoy Sunil Dutt', '9876543212', 'OR', 'F-4', '2026-07-06T17:00:00Z', 50.0, 'CONFIRMED', 'PAID', 0)
    `);
  }

  return db;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "200mb" }));
  app.use(express.urlencoded({ limit: "200mb", extended: true }));

  // Serve uploaded files
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use("/uploads", express.static(uploadsDir));

  // Initialize SQLite
  const db = await initDatabase();
  console.log("SQLite database initialized at:", DB_FILE);

  // Base64 upload API
  app.post("/api/upload", async (req, res) => {
    try {
      const { filename, base64 } = req.body;
      if (!filename || !base64) {
        return res.status(400).json({ error: "Missing filename or base64 data" });
      }

      // Strip content-type prefix if present (e.g. "data:image/png;base64,")
      const matches = base64.split(';base64,');
      let dataBuffer: Buffer;
      if (matches.length === 2) {
        dataBuffer = Buffer.from(matches[1], 'base64');
      } else {
        dataBuffer = Buffer.from(base64, 'base64');
      }

      const safeFilename = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const filePath = path.join(uploadsDir, safeFilename);
      fs.writeFileSync(filePath, dataBuffer);

      res.json({ success: true, url: `/uploads/${safeFilename}` });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- API ROUTES ---

  // Get current system settings
  
  // Layout endpoints
  app.get("/api/layout", async (req, res) => {
    try {
      if (fs.existsSync("layout.json")) {
        const data = JSON.parse(fs.readFileSync("layout.json", "utf-8"));
        res.json(data);
      } else {
        res.json(null);
      }
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/layout", async (req, res) => {
    try {
      fs.writeFileSync("layout.json", JSON.stringify(req.body, null, 2));
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

app.get("/api/settings", async (req, res) => {
    try {
      const rows = await db.all("SELECT key, value FROM system_settings");
      const settings: Record<string, string> = {};
      rows.forEach(r => {
        settings[r.key] = r.value;
      });
      res.json(settings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update settings
  app.post("/api/settings", async (req, res) => {
    try {
      const updates = req.body;
      for (const [key, val] of Object.entries(updates)) {
        await db.run(
          "INSERT OR REPLACE INTO system_settings (key, value) VALUES (?, ?)",
          [key, String(val)]
        );
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get movies
  app.get("/api/movies", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM movies");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create or Update movie (automatic dual-handling & showtime sync)
  app.post("/api/movies", async (req, res) => {
    try {
      const {
        id,
        title,
        genre,
        duration,
        language,
        cast_list,
        certificate,
        poster,
        banner,
        description,
        release_date,
        status,
        director,
        producer,
        trailer_url,
        show_date,
        show_time,
        price,
        rating
      } = req.body;

      if (!id || !title) {
        return res.status(400).json({ error: "Missing required fields: id and title" });
      }
      
      const computedDuration = duration || 180;
      let computedStatus = "Upcoming";
      if (show_date && show_time) {
        const showTimeStr = `${show_date}T${show_time}`;
        const showDateObj = new Date(showTimeStr);
        const endTimeObj = new Date(showDateObj.getTime() + computedDuration * 60000);
        const nowObj = new Date();
        
        if (nowObj >= showDateObj && nowObj <= endTimeObj) computedStatus = "Running";
        else if (nowObj > endTimeObj) computedStatus = "Completed";
      }

      // Check if movie already exists
      const existing = await db.get("SELECT id FROM movies WHERE id = ?", [id]);
      if (existing) {
        // Update movie
        await db.run(
          `UPDATE movies SET 
            title = ?, genre = ?, duration = ?, language = ?, cast_list = ?, certificate = ?, 
            poster = ?, banner = ?, description = ?, release_date = ?, status = ?, 
            director = ?, producer = ?, trailer_url = ?, show_date = ?, show_time = ?, price = ?, rating = ?
           WHERE id = ?`,
          [
            title, genre || "Action", duration || 120, language || "Hindi", cast_list || "", certificate || "UA",
            poster || "", banner || "", description || "", release_date || "", computedStatus,
            director || "", producer || "", trailer_url || "", show_date || "", show_time || "", price !== undefined && price !== "" ? price : 150, rating || "9.0",
            id
          ]
        );
      } else {
        // Insert movie
        await db.run(
          `INSERT INTO movies (id, title, genre, duration, language, cast_list, certificate, poster, banner, description, release_date, status, director, producer, trailer_url, show_date, show_time, price, rating)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id, title, genre || "Action", duration || 120, language || "Hindi", cast_list || "", certificate || "UA",
            poster || "", banner || "", description || "", release_date || "", computedStatus,
            director || "", producer || "", trailer_url || "", show_date || "", show_time || "", price !== undefined && price !== "" ? price : 150, rating || "9.0"
          ]
        );
      }

      // Sync/Create corresponding show in shows table
      const showId = "show-" + id;
      const existingShow = await db.get("SELECT id FROM shows WHERE movie_id = ?", [id]);
      const actualShowDate = show_date || "2026-07-15";
      const actualShowTime = show_time || "18:00";
      const actualPrice = price !== undefined && price !== "" ? Number(price) : 150;

      if (!existingShow) {
        await db.run(
          `INSERT INTO shows (id, movie_id, screen_id, date, time, price_officer, price_jco, price_or, price_av, status)
           VALUES (?, ?, 's1', ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
          [showId, id, actualShowDate, actualShowTime, actualPrice, actualPrice * 0.67, actualPrice * 0.33, actualPrice * 0.33]
        );
      } else {
        await db.run(
          `UPDATE shows SET date = ?, time = ?, price_officer = ?, price_jco = ?, price_or = ?, price_av = ? WHERE movie_id = ?`,
          [actualShowDate, actualShowTime, actualPrice, actualPrice * 0.67, actualPrice * 0.33, actualPrice * 0.33, id]
        );
      }

      res.json({ success: true, id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/shows", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM shows");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create show
  app.post("/api/shows", async (req, res) => {
    try {
      const { id, movieId, screenId, date, time, price } = req.body;
      if (!id || !movieId || !screenId || !date || !time) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      await db.run(
        `INSERT INTO shows (id, movie_id, screen_id, date, time, price_officer, price_jco, price_or, price_av, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [id, movieId, screenId, date, time, price, price * 0.67, price * 0.33, price * 0.33]
      );
      res.json({ success: true, id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete show
  app.delete("/api/shows/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await db.run("DELETE FROM bookings WHERE show_id = ?", [id]);
      await db.run("DELETE FROM seat_holds WHERE show_id = ?", [id]);
      await db.run("DELETE FROM waiting_list WHERE show_id = ?", [id]);
      await db.run("DELETE FROM shows WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get bookings
  app.get("/api/bookings", async (req, res) => {
    try {
      const rows = await db.all(`
        SELECT b.*, u.unit AS unit
        FROM bookings b
        LEFT JOIN garrison_users u ON b.customer_phone = u.mobile_number
      `);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get attendance records
  app.get("/api/attendance", async (req, res) => {
    try {
      const rows = await db.all(`
        SELECT 
          b.id AS id,
          b.customer_name AS customerName,
          b.customer_phone AS customerPhone,
          b.customer_category AS customerCategory,
          b.seat_id AS seatId,
          b.checked_in AS checkedIn,
          b.booking_date AS bookingDate,
          u.rank AS rank,
          u.unit AS unit,
          s.date AS showDate,
          s.time AS showTime,
          m.title AS movieTitle,
          gs.scanned_at AS entryTime
        FROM bookings b
        JOIN shows s ON b.show_id = s.id
        JOIN movies m ON s.movie_id = m.id
        LEFT JOIN garrison_users u ON b.customer_phone = u.mobile_number
        LEFT JOIN (
          SELECT booking_id, MAX(scanned_at) AS scanned_at 
          FROM gate_scans 
          WHERE status = 'SUCCESS' 
          GROUP BY booking_id
        ) gs ON b.id = gs.booking_id
        WHERE b.checked_in = 1 AND b.status = 'CONFIRMED'
        ORDER BY gs.scanned_at DESC, b.booking_date DESC
      `);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create booking
  app.post("/api/bookings", async (req, res) => {
    try {
      const {
        id,
        showId,
        customerName,
        customerPhone,
        customerCategory,
        seatId,
        bookingDate,
        totalAmount,
        status,
        paymentStatus
      } = req.body;

      // Check if any of the seats are already booked
      const seatIds = seatId && seatId.includes(",") ? seatId.split(",") : [seatId];
      const rows = await db.all(
        "SELECT seat_id FROM bookings WHERE show_id = ? AND status = 'CONFIRMED'",
        [showId]
      );
      for (const sId of seatIds) {
        const alreadyBooked = rows.some(r => {
          const bookedIds = r.seat_id && r.seat_id.includes(",") ? r.seat_id.split(",") : [r.seat_id];
          return bookedIds.includes(sId);
        });
        if (alreadyBooked) {
          return res.status(400).json({ error: `Seat ${sId} is already booked for this show.` });
        }
      }

      await db.run(`
        INSERT INTO bookings (id, show_id, customer_name, customer_phone, customer_category, seat_id, booking_date, total_amount, status, payment_status, checked_in)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `, [id, showId, customerName, customerPhone, customerCategory, seatId, bookingDate, totalAmount, status, paymentStatus]);

      // Release hold if any for each seat ID
      for (const sId of seatIds) {
        await db.run("DELETE FROM seat_holds WHERE seat_id = ? AND show_id = ?", [sId, showId]);
      }

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'BOOK_SEAT', ?, 'info')
      `, [new Date().toISOString(), customerName, `Booked seats ${seatId} for show ID ${showId}.`]);

      res.json({ success: true, bookingId: id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Cancel booking
  app.post("/api/bookings/:id/cancel", async (req, res) => {
    try {
      const { id } = req.params;
      const b = await db.get("SELECT * FROM bookings WHERE id = ?", [id]);
      if (!b) {
        return res.status(404).json({ error: "Booking not found" });
      }

      await db.run("UPDATE bookings SET status = 'CANCELLED' WHERE id = ?", [id]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'CANCEL_BOOKING', ?, 'warning')
      `, [new Date().toISOString(), b.customer_name, `Cancelled booking ${id} for seat ${b.seat_id}.`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get active seat holds
  app.get("/api/seat-holds", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM seat_holds");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create or remove seat hold
  app.post("/api/seat-holds", async (req, res) => {
    try {
      const { seatId, showId, lockedBySession, lockedUntil, customerCategory, status } = req.body;
      if (status === "AVAILABLE") {
        await db.run("DELETE FROM seat_holds WHERE seat_id = ? AND show_id = ?", [seatId, showId]);
        res.json({ success: true, action: "released" });
      } else {
        await db.run(`
          INSERT OR REPLACE INTO seat_holds (seat_id, show_id, locked_by_session, locked_until, customer_category)
          VALUES (?, ?, ?, ?, ?)
        `, [seatId, showId, lockedBySession, lockedUntil, customerCategory]);
        res.json({ success: true, action: "held" });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get waiting list
  app.get("/api/waiting-list", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM waiting_list");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Join waiting list
  app.post("/api/waiting-list", async (req, res) => {
    try {
      const { id, showId, customerName, customerPhone, customerCategory, seatsRequested, joinedAt, status } = req.body;
      await db.run(`
        INSERT INTO waiting_list (id, show_id, customer_name, customer_phone, customer_category, seats_requested, joined_at, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [id, showId, customerName, customerPhone, customerCategory, seatsRequested, joinedAt, status]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get seat maintenance blocks
  app.get("/api/seat-maintenance", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM seat_maintenance");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Add seat maintenance block
  app.post("/api/seat-maintenance", async (req, res) => {
    try {
      const { id, screenId, seatId, blockedBy, reason, blockedAt, status } = req.body;
      await db.run(`
        INSERT INTO seat_maintenance (id, screen_id, seat_id, blocked_by, reason, blocked_at, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [id, screenId, seatId, blockedBy, reason, blockedAt, status]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update seat maintenance status
  app.post("/api/seat-maintenance/:id/complete", async (req, res) => {
    try {
      const { id } = req.params;
      await db.run("UPDATE seat_maintenance SET status = 'completed' WHERE id = ?", [id]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get audit logs
  app.get("/api/audit-logs", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create audit log
  app.post("/api/audit-logs", async (req, res) => {
    try {
      const { actor, action, detail, level } = req.body;
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, ?, ?, ?)
      `, [new Date().toISOString(), actor, action, detail, level || "info"]);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Authenticate admin or garrison user
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const trimmedUsername = username.trim();

      // Check if trying to log in with default admin/admin
      if (trimmedUsername.toLowerCase() === "admin" && password === "admin") {
        const isActivatedSetting = await db.get(
          "SELECT value FROM system_settings WHERE key = 'admin_activated'"
        );
        if (isActivatedSetting && isActivatedSetting.value === "true") {
          return res.status(401).json({
            error: "Default administrator credentials have been permanently disabled. Please login using the current Super Admin credentials."
          });
        }
      }

      const hashed = hashPassword(password);

      // Check admin_users first
      let user = await db.get(
        "SELECT * FROM admin_users WHERE LOWER(username) = ? AND password = ?",
        [trimmedUsername.toLowerCase(), hashed]
      );
      if (!user) {
        // Fallback to plain text for admin if hashed didn't match (for legacy safety)
        user = await db.get(
          "SELECT * FROM admin_users WHERE LOWER(username) = ? AND password = ?",
          [trimmedUsername.toLowerCase(), password]
        );
      }

      if (user) {
        // Check if admin is disabled
        if (user.status === "Disabled") {
          return res.status(403).json({
            error: "This admin account has been disabled. Please contact the Super Admin."
          });
        }

        // Check if default admin account login for the first setup
        const isActivatedSetting = await db.get(
          "SELECT value FROM system_settings WHERE key = 'admin_activated'"
        );
        const requirePasswordChange =
          trimmedUsername.toLowerCase() === "admin" &&
          (!isActivatedSetting || isActivatedSetting.value !== "true");

        const now = new Date().toISOString();
        await db.run("UPDATE admin_users SET last_login = ? WHERE id = ?", [now, user.id]);

        // Log action
        await db.run(`
          INSERT INTO audit_logs (timestamp, actor, action, detail, level)
          VALUES (?, ?, 'LOGIN_SUCCESS', ?, 'info')
        `, [now, user.name, `Admin user logged in as ${user.role}.`]);

        return res.json({
          success: true,
          role: "admin",
          requirePasswordChange,
          user: {
            id: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            status: user.status,
            mobileNumber: user.mobile_number || "",
            createdDate: user.created_date || "",
            lastLogin: now
          }
        });
      }

      // Check garrison_users (by mobile_number)
      const guser = await db.get(
        "SELECT * FROM garrison_users WHERE mobile_number = ? AND password = ?",
        [username, hashed]
      );

      if (guser) {
        if (guser.status !== "Active") {
          return res.status(403).json({
            error: `Your account is currently ${guser.status.toLowerCase()}. Please contact the System Administrator to activate your account.`
          });
        }

        const now = new Date().toISOString();
        await db.run("UPDATE garrison_users SET last_login = ? WHERE id = ?", [now, guser.id]);

        // Log action
        await db.run(`
          INSERT INTO audit_logs (timestamp, actor, action, detail, level)
          VALUES (?, ?, 'LOGIN_SUCCESS', ?, 'info')
        `, [now, guser.full_name, `User with phone ${guser.mobile_number} logged in.`]);

        return res.json({
          success: true,
          role: "user",
          user: {
            id: guser.id,
            mobileNumber: guser.mobile_number,
            fullName: guser.full_name,
            rank: guser.rank,
            unit: guser.unit,
            category: guser.category,
            isTempPassword: guser.is_temp_password === 1
          }
        });
      }

      return res.status(401).json({ error: "Invalid username/mobile number or password." });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Activate Super Admin account (change username, password, generate recovery key)
  app.post("/api/auth/activate-admin", async (req, res) => {
    try {
      const { newUsername, newPassword } = req.body;
      const trimmedUsername = newUsername ? newUsername.trim().toLowerCase() : "";

      if (!trimmedUsername || trimmedUsername.length < 3) {
        return res.status(400).json({ error: "Username must be at least 3 characters long." });
      }
      if (!newPassword || newPassword.trim().length < 5) {
        return res.status(400).json({ error: "Password must be at least 5 characters long." });
      }

      // Check if username already exists for someone else
      const existing = await db.get("SELECT id FROM admin_users WHERE LOWER(username) = ? AND username != 'admin'", [trimmedUsername]);
      if (existing) {
        return res.status(400).json({ error: "This username is already taken." });
      }

      // Generate a 32-character random secure recovery key (hex)
      const recoveryKey = crypto.randomBytes(16).toString("hex").toUpperCase();
      const hashedRecoveryKey = hashPassword(recoveryKey);
      const hashedPassword = hashPassword(newPassword.trim());
      const nowStr = new Date().toISOString();

      // Update the default admin username, password, created_date, and status
      await db.run(
        "UPDATE admin_users SET username = ?, password = ?, created_date = ?, status = 'Active' WHERE username = 'admin'",
        [trimmedUsername, hashedPassword, nowStr]
      );

      // Record activation state and recovery key hash in the system settings
      await db.run(
        "INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_activated', 'true')"
      );
      await db.run(
        "INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_recovery_key_hash', ?)",
        [hashedRecoveryKey]
      );

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Administrator', 'SUPER_ADMIN_ACTIVATION', 'Super Admin username and password changed, recovery key generated, default credentials disabled.', 'warning')
      `, [nowStr]);

      res.json({ success: true, recoveryKey });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Recover Super Admin password
  app.post("/api/auth/recover-admin", async (req, res) => {
    try {
      const { username, recoveryKey, newPassword } = req.body;
      const trimmedUsername = username ? username.trim().toLowerCase() : "";
      const trimmedKey = recoveryKey ? recoveryKey.trim().toUpperCase() : "";

      // Find the Super Admin user
      const adminUser = await db.get("SELECT * FROM admin_users WHERE LOWER(username) = ? AND role = 'ADMIN'", [trimmedUsername]);
      if (!adminUser) {
        return res.status(400).json({ error: "Invalid Username or Recovery Key." });
      }

      // Retrieve recovery key hash
      const recoveryKeySetting = await db.get("SELECT value FROM system_settings WHERE key = 'admin_recovery_key_hash'");
      if (!recoveryKeySetting) {
        return res.status(400).json({ error: "No recovery key set. Please contact system support." });
      }

      // Hash the entered recovery key and compare
      const inputHash = hashPassword(trimmedKey);
      if (inputHash !== recoveryKeySetting.value) {
        return res.status(400).json({ error: "Invalid Recovery Key." });
      }

      // If newPassword is provided, update password
      if (newPassword) {
        if (newPassword.trim().length < 5) {
          return res.status(400).json({ error: "Password must be at least 5 characters long." });
        }
        const hashedPwd = hashPassword(newPassword.trim());
        await db.run("UPDATE admin_users SET password = ? WHERE id = ?", [hashedPwd, adminUser.id]);

        // Log action
        await db.run(`
          INSERT INTO audit_logs (timestamp, actor, action, detail, level)
          VALUES (?, ?, 'ADMIN_PASSWORD_RECOVERY', 'Super Admin password recovered and reset successfully.', 'warning')
        `, [new Date().toISOString(), adminUser.name]);

        return res.json({ success: true, message: "Password recovered successfully." });
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Recovery Key Management APIs ---
  app.get("/api/admin/recovery-key/status", async (req, res) => {
    try {
      const hashRow = await db.get("SELECT value FROM system_settings WHERE key = 'admin_recovery_key_hash'");
      const downloadedRow = await db.get("SELECT value FROM system_settings WHERE key = 'admin_recovery_key_downloaded'");
      const dateRow = await db.get("SELECT value FROM system_settings WHERE key = 'admin_recovery_key_generated_date'");

      const hasHash = !!(hashRow && hashRow.value && hashRow.value.trim().length === 64); // SHA-256 hash is 64 hex characters
      const downloaded = !!(downloadedRow && downloadedRow.value === "true");
      const lastGeneratedDate = dateRow ? dateRow.value : null;

      res.json({
        success: true,
        hasHash,
        downloaded,
        lastGeneratedDate,
        dbPath: DB_FILE,
        tableName: "system_settings",
        dbKey: "admin_recovery_key_hash"
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/admin/recovery-key/generate", async (req, res) => {
    try {
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({ error: "Password verification is required to generate a new Recovery Key." });
      }

      // Get Super Admin user
      const adminUser = await db.get("SELECT * FROM admin_users WHERE role = 'ADMIN'");
      if (!adminUser) {
        return res.status(404).json({ error: "Super Admin account not found." });
      }

      const inputHash = hashPassword(password.trim());
      if (inputHash !== adminUser.password && password.trim() !== adminUser.password) {
        return res.status(401).json({ error: "Secure identity verification failed. Incorrect password." });
      }

      // Generate a new 32-character random secure recovery key (hex)
      const recoveryKey = crypto.randomBytes(16).toString("hex").toUpperCase();
      const hashedRecoveryKey = hashPassword(recoveryKey);
      const nowStr = new Date().toISOString();

      await db.run("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_recovery_key_hash', ?)", [hashedRecoveryKey]);
      await db.run("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_recovery_key_downloaded', 'false')");
      await db.run("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_recovery_key_generated_date', ?)", [nowStr]);

      // Log the event in audit logs
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'RECOVERY_KEY_GENERATED', 'Super Admin generated a new 32-character recovery key.', 'warning')
      `, [nowStr, adminUser.name]);

      res.json({
        success: true,
        recoveryKey,
        lastGeneratedDate: nowStr
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/admin/recovery-key/mark-downloaded", async (req, res) => {
    try {
      const { actorName } = req.body;
      const nowStr = new Date().toISOString();

      await db.run("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_recovery_key_downloaded', 'true')");

      // Log the download event
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'RECOVERY_KEY_DOWNLOADED', 'Super Admin completed secure download / backup of the Recovery Key.', 'info')
      `, [nowStr, actorName || "Super Admin"]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get all admin users
  app.get("/api/admin-users", async (req, res) => {
    try {
      const rows = await db.all("SELECT id, username, role, name, status, mobile_number as mobileNumber, last_login as lastLogin, created_date as createdDate FROM admin_users");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Create new admin user
  app.post("/api/admin-users", async (req, res) => {
    try {
      const { username, password, role, name, mobileNumber } = req.body;
      const trimmedUsername = username.trim().toLowerCase();

      if (role === "ADMIN") {
        return res.status(400).json({ error: "Only one Super Admin account is allowed." });
      }

      const existing = await db.get("SELECT id FROM admin_users WHERE LOWER(username) = ?", [trimmedUsername]);
      if (existing) {
        return res.status(400).json({ error: "An account with this username already exists." });
      }

      const hashed = hashPassword(password);
      const nowStr = new Date().toISOString();
      await db.run(
        "INSERT INTO admin_users (username, password, role, name, status, mobile_number, created_date, last_login) VALUES (?, ?, ?, ?, 'Active', ?, ?, '')",
        [trimmedUsername, hashed, role, name, mobileNumber || "", nowStr]
      );

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Super Admin', 'CREATE_ADMIN_ACCOUNT', ?, 'info')
      `, [nowStr, `Created administrator account for ${name} with role ${role}.`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update admin user details (Super Admin can edit anyone)
  app.put("/api/admin-users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, username, password, role, mobileNumber, status } = req.body;
      
      const user = await db.get("SELECT * FROM admin_users WHERE id = ?", [id]);
      if (!user) {
        return res.status(404).json({ error: "Admin user not found." });
      }

      const trimmedUsername = username.trim().toLowerCase();

      // Check username conflict with others
      const existing = await db.get("SELECT id FROM admin_users WHERE LOWER(username) = ? AND id != ?", [trimmedUsername, id]);
      if (existing) {
        return res.status(400).json({ error: "Username is already taken by another account." });
      }

      if (user.role === "ADMIN") {
        // Super Admin editing themselves.
        // Super admin cannot change role or status, but can change name, username, mobileNumber, password.
        let updatePasswordSql = "";
        const params = [name.trim(), trimmedUsername];
        if (password && password.trim().length > 0) {
          if (password.trim().length < 5) {
            return res.status(400).json({ error: "Password must be at least 5 characters long." });
          }
          updatePasswordSql = ", password = ?";
          params.push(hashPassword(password.trim()));
        }

        params.push(mobileNumber || "");
        params.push(id);

        await db.run(
          `UPDATE admin_users SET name = ?, username = ?${updatePasswordSql}, mobile_number = ? WHERE id = ?`,
          params
        );

        // Log action
        await db.run(`
          INSERT INTO audit_logs (timestamp, actor, action, detail, level)
          VALUES (?, 'Super Admin', 'ADMIN_EDIT_SELF', 'Super Admin updated their own account details.', 'warning')
        `, [new Date().toISOString()]);

      } else {
        // Super Admin editing a Theatre Manager or Operator
        let updatePasswordSql = "";
        const params = [name.trim(), trimmedUsername, role, mobileNumber || "", status || "Active"];
        if (password && password.trim().length > 0) {
          if (password.trim().length < 5) {
            return res.status(400).json({ error: "Password must be at least 5 characters long." });
          }
          updatePasswordSql = ", password = ?";
          params.push(hashPassword(password.trim()));
        }
        params.push(id);

        if (role === "ADMIN") {
          return res.status(400).json({ error: "Only one Super Admin account is allowed." });
        }

        await db.run(
          `UPDATE admin_users SET name = ?, username = ?, role = ?, mobile_number = ?, status = ?${updatePasswordSql} WHERE id = ?`,
          params
        );

        // Log action
        await db.run(`
          INSERT INTO audit_logs (timestamp, actor, action, detail, level)
          VALUES (?, 'Super Admin', 'ADMIN_EDIT_USER', ?, 'info')
        `, [new Date().toISOString(), `Super Admin updated details for admin user: ${name} (${trimmedUsername}).`]);
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Reset admin password
  app.post("/api/admin-users/:id/reset-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;

      const user = await db.get("SELECT * FROM admin_users WHERE id = ?", [id]);
      if (!user) {
        return res.status(404).json({ error: "Admin user not found." });
      }

      const hashed = hashPassword(newPassword);
      await db.run("UPDATE admin_users SET password = ? WHERE id = ?", [hashed, id]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Super Admin', 'ADMIN_PASSWORD_RESET', ?, 'warning')
      `, [new Date().toISOString(), `Reset password for admin user: ${user.name} (${user.username}).`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update admin status
  app.post("/api/admin-users/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body; // 'Active' or 'Disabled'

      const user = await db.get("SELECT * FROM admin_users WHERE id = ?", [id]);
      if (!user) {
        return res.status(404).json({ error: "Admin user not found." });
      }

      if (user.role === "ADMIN") {
        return res.status(400).json({ error: "Cannot disable the primary root admin account." });
      }

      await db.run("UPDATE admin_users SET status = ? WHERE id = ?", [status, id]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Super Admin', 'ADMIN_STATUS_CHANGE', ?, 'warning')
      `, [new Date().toISOString(), `Changed status of admin user ${user.name} to ${status}.`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete admin user
  app.delete("/api/admin-users/:id", async (req, res) => {
    try {
      const { id } = req.params;

      const user = await db.get("SELECT * FROM admin_users WHERE id = ?", [id]);
      if (!user) {
        return res.status(404).json({ error: "Admin user not found." });
      }

      if (user.role === "ADMIN") {
        return res.status(400).json({ error: "Cannot delete the primary root admin account." });
      }

      await db.run("DELETE FROM admin_users WHERE id = ?", [id]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Super Admin', 'ADMIN_DELETE', ?, 'danger')
      `, [new Date().toISOString(), `Deleted admin user account: ${user.name} (${user.username}).`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // User Registration
  app.post("/api/users/register", async (req, res) => {
    try {
      const { mobileNumber, password, fullName, rank, unit, category } = req.body;

      // Check uniqueness of mobile number
      const existing = await db.get("SELECT id FROM garrison_users WHERE mobile_number = ?", [mobileNumber]);
      if (existing) {
        return res.status(400).json({ error: "An account with this Mobile Number already exists." });
      }

      const id = "usr-" + Math.random().toString(36).substring(2, 11);
      const regDate = new Date().toISOString();

      await db.run(`
        INSERT INTO garrison_users (id, mobile_number, password, full_name, rank, unit, category, registration_date, status, is_temp_password)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Active', 0)
      `, [id, mobileNumber, hashPassword(password), fullName, rank, unit, category, regDate]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'USER_REGISTER', ?, 'info')
      `, [regDate, fullName, `Registered user: ${fullName} (${rank}), phone: ${mobileNumber}, category: ${category}`]);

      res.json({
        success: true,
        user: { id, mobileNumber, fullName, rank, unit, category }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Change Password
  app.post("/api/users/change-password", async (req, res) => {
    try {
      const { userId, currentPassword, newPassword } = req.body;
      const user = await db.get("SELECT * FROM garrison_users WHERE id = ?", [userId]);
      if (!user) {
        return res.status(404).json({ error: "User account not found." });
      }

      const currentHashed = hashPassword(currentPassword);
      if (user.password !== currentHashed) {
        return res.status(400).json({ error: "The Current Password you entered is incorrect." });
      }

      const newHashed = hashPassword(newPassword);
      await db.run("UPDATE garrison_users SET password = ?, is_temp_password = 0 WHERE id = ?", [newHashed, userId]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'PASSWORD_CHANGE', ?, 'info')
      `, [new Date().toISOString(), user.full_name, `Successfully changed password for mobile: ${user.mobile_number}`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Force Password Reset (After Admin Reset)
  app.post("/api/users/change-temp-password", async (req, res) => {
    try {
      const { userId, newPassword } = req.body;
      const user = await db.get("SELECT * FROM garrison_users WHERE id = ?", [userId]);
      if (!user) {
        return res.status(404).json({ error: "User account not found." });
      }

      const newHashed = hashPassword(newPassword);
      await db.run("UPDATE garrison_users SET password = ?, is_temp_password = 0 WHERE id = ?", [newHashed, userId]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, ?, 'PASSWORD_RESET_FORCE_COMPLETE', ?, 'info')
      `, [new Date().toISOString(), user.full_name, `Completed forced password reset for mobile: ${user.mobile_number}`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get All Users (Admin)
  app.get("/api/users", async (req, res) => {
    try {
      const rows = await db.all(`
        SELECT id, mobile_number as mobileNumber, full_name as fullName, rank, unit, category, 
               registration_date as registrationDate, last_login as lastLogin, status, is_temp_password as isTempPassword 
        FROM garrison_users 
        ORDER BY registration_date DESC
      `);
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Edit User Details (Admin)
  app.put("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { fullName, rank, unit, category, status } = req.body;
      await db.run(`
        UPDATE garrison_users 
        SET full_name = ?, rank = ?, unit = ?, category = ?, status = ?
        WHERE id = ?
      `, [fullName, rank, unit, category, status, id]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Administrator', 'USER_EDIT', ?, 'info')
      `, [new Date().toISOString(), `Edited user details for id: ${id}. Name: ${fullName}, Status: ${status}`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Reset User Password (Admin)
  app.post("/api/users/:id/reset-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      const user = await db.get("SELECT * FROM garrison_users WHERE id = ?", [id]);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      await db.run(`
        UPDATE garrison_users 
        SET password = ?, is_temp_password = 1 
        WHERE id = ?
      `, [hashPassword(newPassword), id]);

      // Log action
      await db.run(`
        INSERT INTO audit_logs (timestamp, actor, action, detail, level)
        VALUES (?, 'Administrator', 'USER_PASSWORD_RESET', ?, 'info')
      `, [new Date().toISOString(), `Reset password for user: ${user.full_name} (${user.mobile_number}) to temporary password.`]);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Delete User (Admin)
  app.delete("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const user = await db.get("SELECT * FROM garrison_users WHERE id = ?", [id]);
      if (user) {
        await db.run("DELETE FROM garrison_users WHERE id = ?", [id]);
        
        // Log action
        await db.run(`
          INSERT INTO audit_logs (timestamp, actor, action, detail, level)
          VALUES (?, 'Administrator', 'USER_DELETE', ?, 'info')
        `, [new Date().toISOString(), `Deleted user account: ${user.full_name} (${user.mobile_number})`]);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Register gate scan
  app.post("/api/gate-scans", async (req, res) => {
    try {
      const { id, bookingId, scannedAt, scannedBy, status } = req.body;
      await db.run(`
        INSERT INTO gate_scans (id, booking_id, scanned_at, scanned_by, status)
        VALUES (?, ?, ?, ?, ?)
      `, [id, bookingId, scannedAt, scannedBy, status]);
      if (status === "SUCCESS") {
        await db.run("UPDATE bookings SET checked_in = 1 WHERE id = ?", [bookingId]);
      }
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Get screens list
  app.get("/api/screens", async (req, res) => {
    try {
      const rows = await db.all("SELECT * FROM screens");
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- VITE DEV/PROD MIDDLEWARE ---

  let vite: any;
  if (process.env.NODE_ENV !== "production") {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });

  if (process.env.NODE_ENV !== "production" && vite) {
    server.on("upgrade", (req, socket, head) => {
      if (vite.hot) {
        vite.hot.handleUpgrade(req, socket, head);
      } else if (vite.ws) {
        vite.ws.handleUpgrade(req, socket, head);
      }
    });
  }
}

startServer().catch(err => {
  console.error("Failed to start full-stack server:", err);
  process.exit(1);
});
