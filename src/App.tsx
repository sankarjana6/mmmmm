import React, { useState, useEffect } from "react";
import {
  UserRole,
  Movie,
  Cinema,
  Screen,
  Show,
  SeatLayoutVersion,
  Booking,
  WaitingListEntry,
  SeatMaintenance,
  SystemSettings,
  AuditLog,
  GateScan,
  SeatStatus,
  UserCategory,
  AdminUser
} from "./types";
import {
  mockAdminUsers,
  mockUsers,
  mockMovies,
  mockCinemas,
  mockScreens,
  mockLayoutVersions,
  mockShows,
  mockBookings,
  mockWaitingList,
  defaultSettings,
  mockAuditLogs
} from "./mockData";
import AdminDashboard from "./components/AdminDashboard";
import UserApp from "./components/UserApp";
import ServerConsole from "./components/ServerConsole";
import { getIconComponent } from "./components/BrandingHelper";
import { ShieldAlert, Database, Laptop, Smartphone, Terminal, HelpCircle, LogOut, Lock, Shield, UserCheck, User, Eye, EyeOff, Copy, Download, Printer } from "lucide-react";

export default function App() {
  // Shared unified database states
  const [movies, setMovies] = useState<Movie[]>(mockMovies);
  const [cinemas] = useState<Cinema[]>(mockCinemas);
  const [screens, setScreens] = useState<Screen[]>(mockScreens);
  const [shows, setShows] = useState<Show[]>(mockShows);
  const [bookings, setBookings] = useState<Booking[]>(mockBookings);
  const [waitingList, setWaitingList] = useState<WaitingListEntry[]>(mockWaitingList);
  const [seatMaintenance, setSeatMaintenance] = useState<SeatMaintenance[]>([]);
  const [layoutVersions, setLayoutVersions] = useState<SeatLayoutVersion[]>(mockLayoutVersions);
  const [settings, setSettings] = useState<SystemSettings>(defaultSettings);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(mockAuditLogs);
  const [gateScans, setGateScans] = useState<GateScan[]>([]);
  const [calendarDays, setCalendarDays] = useState<string[]>([]);

  // Active Seat Holds (Locks) State
  const [activeHolds, setActiveHolds] = useState<{
    [seatId: string]: { status: SeatStatus; customerCategory?: any; lockedBySession?: string; lockedUntil?: string };
  }>({});

  // Socket.IO simulated event logger state
  const [socketLogs, setSocketLogs] = useState<string[]>([]);

  // View modes: "admin" | "customer" | "server" | "split-view"
  const [viewMode, setViewMode] = useState<"admin" | "customer" | "server" | "split-view">("admin");
  const [activeAdminRole, setActiveAdminRole] = useState<UserRole>(UserRole.ADMIN);

  // Admin users state (with passwords initialized from mock data / custom defaults)
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>(() => {
    return [
      { id: 1, username: "admin", role: UserRole.ADMIN, name: "Col. S. K. Verma", password: "admin" },
      { id: 2, username: "manager", role: UserRole.MANAGER, name: "Maj. Rajesh Sen", password: "manager" },
      { id: 3, username: "operator", role: UserRole.OPERATOR, name: "Havildar Amit Kumar", password: "operator" }
    ];
  });
  const [loggedInAdmin, setLoggedInAdmin] = useState<AdminUser | null>(null);

  // Secure login flow states
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [loginRole, setLoginRole] = useState<"admin" | "user" | null>(null);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");

  // User Onboarding Profile Setup states
  const [userRank, setUserRank] = useState<UserCategory>(UserCategory.OR);
  const [userRankPrefix, setUserRankPrefix] = useState<string>("SEPOY");
  const [userOnlyName, setUserOnlyName] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const [userPhone, setUserPhone] = useState<string>("");
  const [userUnit, setUserUnit] = useState<string>("21 MTN DIV SIG REGT");
  const [userFormSubmitted, setUserFormSubmitted] = useState<boolean>(false);

  // New Authentication & User Management states
  const [loggedUser, setLoggedUser] = useState<any>(null);
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);
  const [forgotPasswordSelected, setForgotPasswordSelected] = useState<boolean>(false);
  const [mustChangeTempPassword, setMustChangeTempPassword] = useState<boolean>(false);
  const [mustChangeDefaultPassword, setMustChangeDefaultPassword] = useState<boolean>(false);
  const [tempAdminUser, setTempAdminUser] = useState<AdminUser | null>(null);
  const [activationNewUsername, setActivationNewUsername] = useState<string>("");
  const [activationNewPassword, setActivationNewPassword] = useState<string>("");
  const [activationConfirmPassword, setActivationConfirmPassword] = useState<string>("");
  const [activationError, setActivationError] = useState<string>("");
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState<string>("");
  const [showRecoveryKeyScreen, setShowRecoveryKeyScreen] = useState<boolean>(false);
  const [tempPasswordUserId, setTempPasswordUserId] = useState<string>("");

  // Admin recovery states
  const [showAdminRecoveryMode, setShowAdminRecoveryMode] = useState<boolean>(false);
  const [recoveryUsername, setRecoveryUsername] = useState<string>("");
  const [recoveryKeyInput, setRecoveryKeyInput] = useState<string>("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState<string>("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState<string>("");
  const [recoveryError, setRecoveryError] = useState<string>("");
  const [recoverySuccess, setRecoverySuccess] = useState<boolean>(false);
  const [isRecoveryKeyValidated, setIsRecoveryKeyValidated] = useState<boolean>(false);

  // Password visibility states
  const [showActivationNewPassword, setShowActivationNewPassword] = useState<boolean>(false);
  const [showActivationConfirmPassword, setShowActivationConfirmPassword] = useState<boolean>(false);
  const [showTempNewPassword, setShowTempNewPassword] = useState<boolean>(false);
  const [showTempConfirmPassword, setShowTempConfirmPassword] = useState<boolean>(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState<boolean>(false);
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);

  // Append a structured audit log entry
  const addAuditLog = (actor: string, action: string, detail: string, level: "info" | "warning" | "error" = "info") => {
    const nextId = auditLogs.length + 1;
    const newLog: AuditLog = {
      id: nextId,
      timestamp: new Date().toISOString(),
      actor,
      action,
      detail,
      level
    };
    setAuditLogs((prev) => [...prev, newLog]);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setLoginRole(null);
    setUserFormSubmitted(false);
    setLoggedUser(null);
    setUsername("");
    setPassword("");
    addAuditLog(userName || "User", "LOGOUT", "User securely logged out.", "info");
  };

  // Helper to append a simulated Socket.IO log
  const addSocketLog = (message: string) => {
    setSocketLogs((prev) => [...prev, message]);
  };

  // Setup a custom seat hold handler
  const setHoldSeat = (seatId: string, status: SeatStatus, category?: any, session?: string, until?: string) => {
    setActiveHolds((prev) => {
      const copy = { ...prev };
      if (status === SeatStatus.AVAILABLE) {
        delete copy[seatId];
        addSocketLog(`[Socket.IO] broadcast('seatUpdate') -> seat ${seatId} Released/Unlocked`);
      } else {
        copy[seatId] = { status, customerCategory: category, lockedBySession: session, lockedUntil: until };
        addSocketLog(`[Socket.IO] broadcast('seatUpdate') -> seat ${seatId} Locked (Hold state)`);
      }
      return copy;
    });
  };

  // Sweep expired 5-minute holds (Simulated Sweep)
  const handleTriggerHoldSweep = () => {
    const holdIds = Object.keys(activeHolds).filter(k => activeHolds[k].status === SeatStatus.LOCKED);
    if (holdIds.length === 0) {
      addSocketLog("[Background Sweep] Hold release sweep completed: 0 holds expired.");
      addAuditLog("System Daemon", "SWEEP_HOLDS", "Expired seat hold sweep ran: 0 seats cleared.", "info");
      return;
    }

    // Release all active temporary holds for demo
    setActiveHolds({});
    addSocketLog(`[Background Sweep] Expired holds sweep completed. Releasing: ${holdIds.join(", ")}`);
    addAuditLog("System Daemon", "SWEEP_HOLDS", `Released ${holdIds.length} expired seat checkout holds: (${holdIds.join(", ")})`, "info");
    addSocketLog("[Socket.IO] broadcast('seatUpdate') -> All hold seats updated to Available");
  };

  // Sweep and restore seats whose maintenance dates have passed
  const handleTriggerMaintenanceSweep = () => {
    const activeMaint = seatMaintenance.filter(m => m.status === "active");
    if (activeMaint.length === 0) {
      addSocketLog("[Background Sweep] Seat maintenance sweep completed: 0 active blocks.");
      addAuditLog("System Daemon", "SWEEP_MAINTENANCE", "Automated maintenance restoration check: 0 seats to restore.", "info");
      return;
    }

    // Set status to completed
    const updated = seatMaintenance.map(m => ({ ...m, status: "completed" as const }));
    setSeatMaintenance(updated);
    addSocketLog(`[Background Sweep] Restored ${activeMaint.length} seats back to Available status.`);
    addAuditLog("System Daemon", "SWEEP_MAINTENANCE", `Automatically restored ${activeMaint.length} seats from maintenance back to tactical Available lists.`, "info");
    addSocketLog("[Socket.IO] broadcast('seatUpdate') -> Restored seats updated to Available");
  };

  // Clear Socket Stream
  const handleClearSocketLogs = () => {
    setSocketLogs([]);
  };

  const [showSplash, setShowSplash] = useState<boolean>(true);

  const loadGlobalDatabase = async () => {
    try {
      // 1. Fetch settings
      const settingsRes = await fetch("/api/settings");
      if (settingsRes.ok) {
        const data = await settingsRes.json();
        const mergedSettings: SystemSettings = { ...defaultSettings };
        for (const [k, v] of Object.entries(data)) {
          let parsedVal: any = v;
          if (v === "true") parsedVal = true;
          if (v === "false") parsedVal = false;
          if (k === "holdSeconds") parsedVal = Number(v);
          (mergedSettings as any)[k] = parsedVal;
        }
        setSettings(mergedSettings);
      }

      // 2. Fetch movies
      const moviesRes = await fetch("/api/movies");
      let mappedMovies = mockMovies;
      if (moviesRes.ok) {
        const dbMovies = await moviesRes.json();
        mappedMovies = dbMovies.map((row: any) => ({
          id: row.id,
          title: row.title,
          poster: row.poster,
          banner: row.banner,
          duration: row.duration,
          genre: row.genre,
          language: row.language,
          cast: row.cast_list || "",
          certificate: row.certificate,
          description: row.description || "",
          release_date: row.release_date || "",
          status: row.status || "",
          director: row.director || "",
          producer: row.producer || "",
          trailerUrl: row.trailer_url || "",
          show_date: row.show_date || "",
          show_time: row.show_time || "",
          price: row.price !== undefined ? row.price : 150,
          rating: row.rating || "9.0"
        }));
        setMovies(mappedMovies);
      }

      // 3. Fetch shows
      const showsRes = await fetch("/api/shows");
      if (showsRes.ok) {
        const dbShows = await showsRes.json();
        const mappedShows = dbShows.map((row: any) => {
          const m = mappedMovies.find((movie: any) => movie.id === row.movie_id);
          return {
            id: row.id,
            title: m?.title || row.movie_id,
            date: m?.show_date || row.date,
            time: m?.show_time || row.time,
            price: (m && m.price !== undefined) ? m.price : (row.price_officer !== undefined ? row.price_officer : 150),
            movieId: row.movie_id,
            screenId: row.screen_id,
            layoutVersionId: "layout-s1-v1"
          };
        });
        setShows(mappedShows);
      }

      // 4. Fetch bookings
      const bookingsRes = await fetch("/api/bookings");
      if (bookingsRes.ok) {
        const dbBookings = await bookingsRes.json();
        const mappedBookings = dbBookings.map((row: any) => {
          const seatIds = row.seat_id && row.seat_id.includes(",") ? row.seat_id.split(",") : [row.seat_id];
          return {
            id: row.id,
            showId: row.show_id,
            seatId: seatIds[0],
            seatIds: seatIds,
            customerName: row.customer_name,
            customerCategory: row.customer_category,
            rankPrefix: row.customer_category,
            phone: row.customer_phone,
            mobileNumber: row.customer_phone,
            status: row.status,
            bookedAt: row.booking_date,
            ticketCode: row.id,
            unit: row.unit
          };
        });
        setBookings(mappedBookings);
      }

      // 5. Fetch seat maintenance
      const maintRes = await fetch("/api/seat-maintenance");
      if (maintRes.ok) {
        const dbMaint = await maintRes.json();
        const mappedMaint = dbMaint.map((row: any) => ({
          id: row.id,
          seatId: row.seat_id,
          reason: row.reason,
          blockedBy: row.blocked_by,
          endDate: row.end_date,
          createdAt: row.created_at
        }));
        setSeatMaintenance(mappedMaint);
      }
    } catch (err) {
      console.error("Global database synchronization failed:", err);
    }
  };

  React.  // Fetch permanent layout
  useEffect(() => {
    fetch('/api/layout')
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data) && data.length > 0) {
          setLayoutVersions(data);
        }
      })
      .catch(console.error);
  }, []);

useEffect(() => {
    loadGlobalDatabase();

    // Periodically sync global state from SQLite database every 4 seconds
    const interval = setInterval(() => {
      loadGlobalDatabase();
    }, 4000);

    // Splash Screen Timeout
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 1800);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, []);

  // Save settings both to state and SQLite database
  const saveSettings = async (updatedValueOrFunc: SystemSettings | ((prev: SystemSettings) => SystemSettings)) => {
    let next: SystemSettings;
    if (typeof updatedValueOrFunc === "function") {
      next = updatedValueOrFunc(settings);
    } else {
      next = updatedValueOrFunc;
    }
    setSettings(next);

    try {
      await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next)
      });
    } catch (e) {
      console.error("Failed to persist settings:", e);
    }
  };

  const fetchAdminUsers = async () => {
    try {
      const res = await fetch("/api/admin-users");
      if (res.ok) {
        const data = await res.json();
        setAdminUsers(data);
      }
    } catch (e) {
      console.error("Failed to fetch admin users:", e);
    }
  };

  React.useEffect(() => {
    if (isLoggedIn && loginRole === "admin") {
      fetchAdminUsers();
    }
  }, [isLoggedIn, loginRole]);

  // Render Splash Screen
  if (showSplash) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center font-sans relative overflow-hidden" style={{ backgroundColor: settings.colorBackground || "#020617", color: "#e2e8f0" }} id="splash-screen">
        {/* FROSTED GLASS BACKGROUND GRADIENTS */}
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] opacity-30 pointer-events-none"></div>
        <style>{`
          @keyframes progress-slide {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>

        <div className="relative z-10 text-center space-y-6 max-w-md px-6 animate-fadeIn" id="splash-container">
          {settings.splashScreenLogo ? (
            <img 
              src={settings.splashScreenLogo} 
              alt="Splash Logo" 
              className="max-h-24 mx-auto object-contain animate-pulse rounded-2xl shadow-xl border border-white/10 p-2 bg-white/5" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center text-white font-black text-3xl shadow-lg mx-auto relative overflow-hidden animate-bounce" style={{ backgroundColor: settings.colorPrimary || "#4f46e5" }}>
              <span className="z-10 tracking-tighter">{settings.appLogoText || "21"}</span>
              {React.createElement(getIconComponent(settings.appIconName || "film"), {
                className: "absolute -right-2 -bottom-2 w-10 h-10 text-white/20 pointer-events-none"
              })}
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-2xl font-black tracking-widest text-white uppercase">
              {settings.orgName || "21 MTN DIV GARRISON"}
            </h1>
            <h2 className="text-xs font-mono uppercase tracking-widest leading-relaxed" style={{ color: settings.colorAccent || "#6366f1" }}>
              {settings.appName || "TACTICAL MOVIE BOOKING PORTAL"}
            </h2>
            {settings.welcomeMessage && (
              <p className="text-[11px] text-slate-400/80 max-w-xs mx-auto italic leading-relaxed mt-2">
                "{settings.welcomeMessage}"
              </p>
            )}
          </div>

          <div className="w-48 h-1.5 bg-white/5 border border-white/10 rounded-full mx-auto overflow-hidden relative">
            <div 
              className="absolute top-0 left-0 bottom-0 rounded-full" 
              style={{ 
                width: "100%", 
                backgroundColor: settings.colorAccent || "#6366f1",
                animation: "progress-slide 1.5s ease-in-out infinite" 
              }}
            ></div>
          </div>
          
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block">
            CLASSIFIED // GARRISON SECURE AREA
          </span>
        </div>
      </div>
    );
  }

  // Download secure recovery key as .txt file helper
  const downloadRecoveryKeyFile = (key: string) => {
    const content = `====================================================
GARRISON CINEMA ENTERPRISE SECURITY RECOVERY KEY
====================================================

Your 32-character secure Recovery Key is:
${key}

Store this Recovery Key in a safe place.
It will be required if the Super Admin password is forgotten.

Generated: ${new Date().toLocaleDateString()}
====================================================`;
    const element = document.createElement("a");
    const file = new Blob([content], { type: "text/plain;charset=utf-8" });
    element.href = URL.createObjectURL(file);
    element.download = `Garrison_Cinema_Admin_Recovery_Key_${key.slice(0, 8)}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Render forced Super Admin default password activation change screen
  if (mustChangeDefaultPassword) {
    if (showRecoveryKeyScreen) {
      return (
        <div className="min-h-screen text-slate-200 flex items-center justify-center font-sans relative overflow-hidden transition-all duration-300 animate-fadeIn" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="admin-recovery-key-display-screen">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#1e1b4b_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#311c1c_0%,_transparent_50%)] opacity-40 pointer-events-none"></div>

          <div className="relative z-10 w-full max-w-lg bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(239,68,68,0.25)] space-y-6 mx-4" id="recovery-key-card">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black shadow-lg mx-auto bg-amber-500/20 border border-amber-500/30">
                <ShieldAlert size={32} className="text-amber-500 animate-bounce" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-white uppercase mt-4">
                SECURE RECOVERY KEY GENERATED
              </h1>
              <p className="text-[10px] font-mono text-amber-400 uppercase tracking-widest leading-relaxed">
                Displaying Only Once • Complete Backup Setup
              </p>
            </div>

            <div className="bg-red-500/15 border border-red-500/30 text-red-200 text-xs p-5 rounded-2xl space-y-2 text-center" id="recovery-warning-block">
              <p className="font-extrabold text-red-400 uppercase tracking-wide">⚠️ CRITICAL WARNING</p>
              <p className="text-[11px] text-slate-300 leading-relaxed font-semibold">
                "Store this Recovery Key in a safe place. It will be required if the Super Admin password is forgotten."
              </p>
              <p className="text-[10px] text-slate-400 leading-relaxed font-mono italic">
                Never display this key again after setup. For security, only a cryptographic hash is stored in the database.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold text-center">Your 32-Character Recovery Key</label>
              <div className="bg-black/50 border border-white/10 px-5 py-4 rounded-xl font-mono text-center text-lg font-black tracking-wider text-green-400 select-all shadow-inner relative group">
                {generatedRecoveryKey}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(generatedRecoveryKey);
                  alert("Recovery Key copied to clipboard!");
                }}
                className="py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md shadow-indigo-600/25 flex items-center justify-center gap-1.5"
                id="btn-copy-recovery-key"
              >
                <Copy size={12} /> Copy Key
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadRecoveryKeyFile(generatedRecoveryKey);
                }}
                className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md shadow-emerald-600/25 flex items-center justify-center gap-1.5"
                id="btn-pdf-recovery-key"
              >
                <Download size={12} /> Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
                id="btn-print-recovery-key"
              >
                <Printer size={12} /> Print It
              </button>
            </div>

            <div className="pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  // Finish flow, login immediately
                  setIsLoggedIn(true);
                  setLoginRole("admin");
                  setLoggedInAdmin({ ...tempAdminUser!, username: activationNewUsername, name: "Col. S. K. Verma", role: UserRole.ADMIN, status: "Active" });
                  setActiveAdminRole(UserRole.ADMIN);
                  setViewMode("admin");
                  setMustChangeDefaultPassword(false);
                  setShowRecoveryKeyScreen(false);
                  setActivationNewUsername("");
                  setActivationNewPassword("");
                  setActivationConfirmPassword("");
                  setActivationError("");
                  addAuditLog("Col. S. K. Verma", "ACTIVATION_SUCCESS", "Super Admin successfully completed First Setup and saved Recovery Key.", "warning");
                }}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-red-600/25 text-center"
                id="btn-finish-activation"
              >
                I Have Safely Backed Up My Recovery Key • Continue
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen text-slate-200 flex items-center justify-center font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden transition-all duration-300 animate-fadeIn" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="admin-activation-screen">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] opacity-40 pointer-events-none"></div>

        <div className="relative z-10 w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(239,68,68,0.15)] space-y-6 mx-4" id="activation-card">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg mx-auto bg-red-500/20 border border-red-500/30">
              <ShieldAlert size={32} className="text-red-500" />
            </div>
            <h1 className="text-xl font-black tracking-tight text-white uppercase mt-4">
              SUPER ADMIN ACTIVATION
            </h1>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest leading-relaxed">
              MANDATORY ENTERPRISE SECURITY SETUP
            </p>
          </div>

          <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs p-4 rounded-2xl space-y-2">
            <p className="font-bold text-red-400">First Setup Required</p>
            <p className="text-[10.5px] text-slate-300 leading-relaxed font-semibold">
              The default setup credentials are ONLY valid for this login. You must change BOTH your username and password to secure the console. Default credentials will be disabled permanently.
            </p>
          </div>

          <form onSubmit={async (e) => {
            e.preventDefault();
            setActivationError("");

            if (activationNewUsername.trim().length < 3) {
              setActivationError("Username must be at least 3 characters long.");
              return;
            }

            if (activationNewPassword.trim().length < 5) {
              setActivationError("Password must be at least 5 characters long.");
              return;
            }

            if (activationNewPassword !== activationConfirmPassword) {
              setActivationError("Passwords do not match.");
              return;
            }

            try {
              const res = await fetch("/api/auth/activate-admin", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                  newUsername: activationNewUsername.trim(), 
                  newPassword: activationNewPassword.trim() 
                })
              });

              if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Failed to activate Admin account.");
              }

              const data = await res.json();
              if (data.success) {
                setGeneratedRecoveryKey(data.recoveryKey);
                setShowRecoveryKeyScreen(true);
              }
            } catch (err: any) {
              setActivationError(err.message);
            }
          }} className="space-y-4" id="activation-form">
            {activationError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-pulse" id="activation-error-alert">
                <ShieldAlert className="text-red-400 shrink-0" size={16} />
                <span>{activationError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">New Username</label>
              <input
                type="text"
                required
                value={activationNewUsername}
                onChange={(e) => setActivationNewUsername(e.target.value)}
                placeholder="Enter new secure username"
                className="w-full bg-white/5 border border-white/10 focus:border-red-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                id="activation-new-username"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">New Secure Password</label>
              <div className="relative">
                <input
                  type={showActivationNewPassword ? "text" : "password"}
                  required
                  value={activationNewPassword}
                  onChange={(e) => setActivationNewPassword(e.target.value)}
                  placeholder="Enter new secure password"
                  className="w-full bg-white/5 border border-white/10 focus:border-red-500 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  id="activation-new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowActivationNewPassword(!showActivationNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  id="btn-toggle-activation-new-pwd"
                >
                  {showActivationNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showActivationConfirmPassword ? "text" : "password"}
                  required
                  value={activationConfirmPassword}
                  onChange={(e) => setActivationConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full bg-white/5 border border-white/10 focus:border-red-500 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  id="activation-confirm-password"
                />
                <button
                  type="button"
                  onClick={() => setShowActivationConfirmPassword(!showActivationConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  id="btn-toggle-activation-confirm-pwd"
                >
                  {showActivationConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setMustChangeDefaultPassword(false);
                  setActivationNewUsername("");
                  setActivationNewPassword("");
                  setActivationConfirmPassword("");
                  setActivationError("");
                }}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-red-600/25"
                id="activation-submit-btn"
              >
                Activate System
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Render forced password reset if temporary password was used
  if (mustChangeTempPassword) {
    return (
      <div className="min-h-screen text-slate-200 flex items-center justify-center font-sans relative transition-all duration-300" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="force-password-reset-screen">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] opacity-40 pointer-events-none"></div>
        <div className="relative z-10 w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(99,102,241,0.15)] space-y-6 mx-4 animate-fadeIn" id="force-password-card">
          <div className="text-center space-y-2">
            <Lock className="text-amber-400 mx-auto animate-bounce" size={32} />
            <h1 className="text-lg font-black uppercase tracking-tight text-white">Forced Password Update</h1>
            <p className="text-xs text-slate-400">
              Your password was reset by the System Administrator. For security, you must create a new password to activate your account.
            </p>
          </div>

          {loginError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2" id="reset-error-alert">
              <ShieldAlert className="text-red-400 shrink-0" size={16} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={async (e) => {
            e.preventDefault();
            const newPwd = (e.currentTarget.elements.namedItem("newPassword") as HTMLInputElement).value;
            const confirmPwd = (e.currentTarget.elements.namedItem("confirmPassword") as HTMLInputElement).value;

            if (newPwd.length < 4) {
              setLoginError("Password must be at least 4 characters.");
              return;
            }
            if (newPwd !== confirmPwd) {
              setLoginError("New passwords do not match.");
              return;
            }

            try {
              const res = await fetch("/api/users/change-temp-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: tempPasswordUserId, newPassword: newPwd })
              });
              if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Failed to update password.");
              }
              const data = await res.json();
              if (data.success) {
                setMustChangeTempPassword(false);
                setLoginError("");
                setUsername("");
                setPassword("");
                alert("Password updated successfully! Please log in with your new password.");
              }
            } catch (err: any) {
              setLoginError(err.message);
            }
          }} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">New Password</label>
              <div className="relative">
                <input
                  type={showTempNewPassword ? "text" : "password"}
                  name="newPassword"
                  required
                  placeholder="Enter new password"
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowTempNewPassword(!showTempNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  id="btn-toggle-temp-new-pwd"
                >
                  {showTempNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showTempConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  required
                  placeholder="Confirm new password"
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowTempConfirmPassword(!showTempConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  id="btn-toggle-temp-confirm-pwd"
                >
                  {showTempConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 dynamic-bg-button text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer mt-4"
              style={{ backgroundColor: settings.colorButton || "#4f46e5" }}
            >
              Update Password & Continue
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Render login screen if not logged in
  if (!isLoggedIn) {
    if (showAdminRecoveryMode) {
      return (
        <div className="min-h-screen text-slate-200 flex items-center justify-center font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden transition-all duration-300 animate-fadeIn" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="admin-recovery-screen">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] opacity-40 pointer-events-none"></div>

          <div className="relative z-10 w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(239,68,68,0.15)] space-y-6 mx-4 animate-fadeIn" id="recovery-card">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg mx-auto bg-indigo-600/20 border border-indigo-600/30">
                <Lock size={32} className="text-indigo-400" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-white uppercase mt-4">
                RECOVER SUPER ADMIN
              </h1>
              <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest leading-relaxed">
                ENTERPRISE ACCOUNT PASSWORD RECOVERY
              </p>
            </div>

            {recoverySuccess ? (
              <div className="space-y-4 animate-fadeIn">
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs p-4 rounded-xl text-center space-y-2">
                  <p className="font-bold text-emerald-400">Password Reset Successful</p>
                  <p className="text-[11px] text-slate-300">
                    Your Super Admin password has been updated and the old credentials have been permanently invalidated.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminRecoveryMode(false);
                    setRecoverySuccess(false);
                    setIsRecoveryKeyValidated(false);
                  }}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-md shadow-indigo-600/20"
                >
                  Return to Sign In
                </button>
              </div>
            ) : isRecoveryKeyValidated ? (
              <form onSubmit={async (e) => {
                e.preventDefault();
                setRecoveryError("");

                if (recoveryNewPassword.trim().length < 5) {
                  setRecoveryError("Password must be at least 5 characters long.");
                  return;
                }

                if (recoveryNewPassword !== recoveryConfirmPassword) {
                  setRecoveryError("Passwords do not match.");
                  return;
                }

                try {
                  const res = await fetch("/api/auth/recover-admin", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      username: recoveryUsername.trim(),
                      recoveryKey: recoveryKeyInput.trim(),
                      newPassword: recoveryNewPassword.trim()
                    })
                  });

                  if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.error || "Failed to update password.");
                  }

                  const data = await res.json();
                  if (data.success) {
                    setRecoverySuccess(true);
                    addAuditLog(recoveryUsername, "PASSWORD_RECOVERY_COMPLETE", "Super Admin successfully reset their password using the Recovery Key.", "warning");
                  }
                } catch (err: any) {
                  setRecoveryError(err.message);
                }
              }} className="space-y-4" id="recovery-reset-form">
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-[11px] px-4 py-3 rounded-xl text-center">
                  ✓ Recovery Key Verified. Please create your new secure password.
                </div>

                {recoveryError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2" id="recovery-error-alert">
                    <ShieldAlert className="text-red-400 shrink-0" size={16} />
                    <span>{recoveryError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">New Password</label>
                  <input
                    type="password"
                    required
                    value={recoveryNewPassword}
                    onChange={(e) => setRecoveryNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={recoveryConfirmPassword}
                    onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecoveryKeyValidated(false);
                      setRecoveryNewPassword("");
                      setRecoveryConfirmPassword("");
                    }}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Reset Password
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={async (e) => {
                e.preventDefault();
                setRecoveryError("");

                if (!recoveryUsername.trim() || !recoveryKeyInput.trim()) {
                  setRecoveryError("Please enter both Username and Recovery Key.");
                  return;
                }

                try {
                  const res = await fetch("/api/auth/recover-admin", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      username: recoveryUsername.trim(),
                      recoveryKey: recoveryKeyInput.trim()
                    })
                  });

                  if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.error || "Invalid Recovery Key.");
                  }

                  const data = await res.json();
                  if (data.success) {
                    setIsRecoveryKeyValidated(true);
                  }
                } catch (err: any) {
                  setRecoveryError("Invalid Recovery Key.");
                }
              }} className="space-y-4" id="recovery-verify-form">
                {recoveryError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-pulse" id="recovery-error-alert">
                    <ShieldAlert className="text-red-400 shrink-0" size={16} />
                    <span>{recoveryError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Super Admin Username</label>
                  <input
                    type="text"
                    required
                    value={recoveryUsername}
                    onChange={(e) => setRecoveryUsername(e.target.value)}
                    placeholder="Enter your current username"
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">32-Character Recovery Key</label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={recoveryKeyInput}
                    onChange={(e) => setRecoveryKeyInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                    placeholder="XXXX-XXXX-XXXX-XXXX..."
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono tracking-widest text-center"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminRecoveryMode(false);
                    }}
                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Verify Key
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      );
    }

    const isOfficer = userRank === UserCategory.OFFICER;
    const isJco = userRank === UserCategory.JCO;
    const isOr = userRank === UserCategory.OR;

    return (
      <div className="min-h-screen text-slate-200 flex items-center justify-center font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden transition-all duration-300 animate-fadeIn" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="main-login-screen">
        {/* FROSTED GLASS BACKGROUND GRADIENTS */}
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] opacity-40 pointer-events-none"></div>

        {/* Dynamic theme style block */}
        <style>{`
          :root {
            --color-primary: ${settings.colorPrimary || '#4f46e5'};
            --color-secondary: ${settings.colorSecondary || '#0f172a'};
            --color-accent: ${settings.colorAccent || '#6366f1'};
            --color-background: ${settings.colorBackground || '#020617'};
            --color-header: ${settings.colorHeader || '#0b0f19'};
            --color-footer: ${settings.colorFooter || '#070a13'};
            --color-button: ${settings.colorButton || '#4f46e5'};
          }
          .dynamic-bg-button { background-color: var(--color-button) !important; }
          .dynamic-bg-button:hover { background-color: var(--color-accent) !important; opacity: 0.9; }
          .dynamic-border-accent { border-color: var(--color-accent) !important; }
        `}</style>

        <div className="relative z-10 w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(99,102,241,0.15)] space-y-6 mx-4 animate-fadeIn" id="login-card">
          <div className="text-center space-y-2">
            <div className="relative w-16 h-16 mx-auto mb-4">
              {settings.loginScreenLogo ? (
                <img 
                  src={settings.loginScreenLogo} 
                  alt="Login Logo" 
                  className="w-16 h-16 rounded-2xl object-contain border border-white/15 p-1 bg-white/5 mx-auto shadow-md" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <>
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg mx-auto relative overflow-hidden" style={{ backgroundColor: settings.colorPrimary || "#4f46e5" }}>
                    <span className="z-10 tracking-tighter">{settings.appLogoText || "21"}</span>
                    {React.createElement(getIconComponent(settings.appIconName || "film"), {
                      className: "absolute -right-2 -bottom-2 w-8 h-8 text-white/20 pointer-events-none"
                    })}
                  </div>
                  <div className="absolute -top-1.5 -right-1.5 border border-white/20 p-1.5 rounded-xl text-white shadow-md" style={{ backgroundColor: settings.colorAccent || "#6366f1" }}>
                    {React.createElement(getIconComponent(settings.appIconName || "film"), { size: 12 })}
                  </div>
                </>
              )}
            </div>
            <h1 className="text-xl font-black tracking-tight text-white uppercase mt-4">
              {isRegisterMode ? "Create Account" : (settings.loginHeading || "Garrison Secure Login")}
            </h1>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest leading-relaxed">
              {isRegisterMode ? "Garrison Clearance & Self-Registration Portal" : (settings.loginSubheading || "21 MTN DIV SIG REGT • Srinagar Cantt")}
            </p>
          </div>

          {forgotPasswordSelected ? (
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs p-5 rounded-2xl space-y-4 animate-fadeIn" id="forgot-password-modal">
              <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider text-xs">
                <HelpCircle size={16} />
                <span>Forgot Password?</span>
              </div>
              <p className="leading-relaxed text-slate-300">
                Please contact the System Administrator to reset your password.
              </p>
              <button 
                onClick={() => setForgotPasswordSelected(false)}
                className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-bold text-slate-300 transition-all cursor-pointer"
              >
                Back to Login
              </button>
            </div>
          ) : isRegisterMode ? (
            /* REGISTRATION FORM */
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!userOnlyName.trim() || !userPhone.trim() || !password.trim()) {
                setLoginError("Please fill in all details.");
                return;
              }
              if (!/^\d{10}$/.test(userPhone.trim())) {
                setLoginError("Please enter a valid 10-digit mobile number.");
                return;
              }

              const cleanRank = userRank === UserCategory.AV ? "AV" : userRankPrefix.trim();
              const combinedName = cleanRank ? `${cleanRank} ${userOnlyName.trim()}` : userOnlyName.trim();

              try {
                const res = await fetch("/api/users/register", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    mobileNumber: userPhone.trim(),
                    password: password.trim(),
                    fullName: combinedName,
                    rank: cleanRank,
                    unit: userUnit.trim(),
                    category: userRank
                  })
                });

                if (!res.ok) {
                  const errData = await res.json();
                  throw new Error(errData.error || "Registration failed.");
                }

                const data = await res.json();
                if (data.success) {
                  // Registration success, automatically login
                  setIsLoggedIn(true);
                  setLoginRole("user");
                  setLoggedUser(data.user);
                  setUserName(combinedName);
                  setUserFormSubmitted(true);
                  setViewMode("customer");
                  setLoginError("");
                  setIsRegisterMode(false);
                  addAuditLog(combinedName, "LOGIN_SUCCESS", `User successfully registered and authenticated. Mobile: ${userPhone}`, "info");
                }
              } catch (err: any) {
                setLoginError(err.message);
              }
            }} className="space-y-4" id="registration-form">
              {loginError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-pulse">
                  <ShieldAlert className="text-red-400 shrink-0" size={16} />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Category</label>
                  <select
                    value={userRank}
                    onChange={(e) => {
                      const cat = e.target.value as UserCategory;
                      setUserRank(cat);
                      if (cat === UserCategory.AV) {
                        setUserRankPrefix("AV");
                      } else if (cat === UserCategory.OFFICER) {
                        setUserRankPrefix("LT");
                      } else if (cat === UserCategory.JCO) {
                        setUserRankPrefix("NB SUB");
                      } else {
                        setUserRankPrefix("SEPOY");
                      }
                    }}
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
                  >
                    <option value={UserCategory.OFFICER} className="bg-slate-900 text-white font-bold">Officer</option>
                    <option value={UserCategory.JCO} className="bg-slate-900 text-white font-bold">JCO</option>
                    <option value={UserCategory.OR} className="bg-slate-900 text-white font-bold">OR</option>
                    <option value={UserCategory.AV} className="bg-slate-900 text-white font-bold">AV</option>
                  </select>
                </div>

                {userRank !== UserCategory.AV ? (
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Rank</label>
                    <select
                      value={userRankPrefix}
                      onChange={(e) => setUserRankPrefix(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none cursor-pointer"
                    >
                      {isOfficer && (
                        <>
                          <option value="LT" className="bg-slate-900">LT</option>
                          <option value="CAPT" className="bg-slate-900">CAPT</option>
                          <option value="MAJ" className="bg-slate-900">MAJ</option>
                          <option value="LT COL" className="bg-slate-900">LT COL</option>
                          <option value="COL" className="bg-slate-900">COL</option>
                          <option value="BRIG" className="bg-slate-900">BRIG</option>
                          <option value="MAJ GEN" className="bg-slate-900">MAJ GEN</option>
                        </>
                      )}
                      {isJco && (
                        <>
                          <option value="NB SUB" className="bg-slate-900">NB SUB</option>
                          <option value="SUB" className="bg-slate-900">SUB</option>
                          <option value="SUB MAJ" className="bg-slate-900">SUB MAJ</option>
                        </>
                      )}
                      {isOr && (
                        <>
                          <option value="SEPOY" className="bg-slate-900">SEPOY</option>
                          <option value="LNK" className="bg-slate-900">LNK</option>
                          <option value="NK" className="bg-slate-900">NK</option>
                          <option value="HAV" className="bg-slate-900">HAV</option>
                        </>
                      )}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Type</label>
                    <input
                      type="text"
                      disabled
                      value="Civilian Guest"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-400 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Full Name (Do not include rank prefix)</label>
                <input
                  type="text"
                  required
                  value={userOnlyName}
                  onChange={(e) => setUserOnlyName(e.target.value)}
                  placeholder="Enter name"
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">10-Digit Mobile Number (Username)</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter mobile number"
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Unit / Department</label>
                <input
                  type="text"
                  required
                  value={userUnit}
                  onChange={(e) => setUserUnit(e.target.value)}
                  placeholder="Enter military unit"
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Security Password</label>
                <div className="relative">
                  <input
                    type={showRegisterPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter secure password"
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl pl-4 pr-10 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    id="btn-toggle-register-pwd"
                  >
                    {showRegisterPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 dynamic-bg-button text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer mt-4"
                style={{ backgroundColor: settings.colorButton || "#4f46e5" }}
              >
                Register & Sign In
              </button>

              <p className="text-center text-[10px] text-slate-400 mt-2">
                Already registered?{" "}
                <button 
                  type="button" 
                  onClick={() => {
                    setIsRegisterMode(false);
                    setLoginError("");
                    setPassword("");
                  }} 
                  className="text-indigo-400 font-bold hover:underline"
                >
                  Sign In Here
                </button>
              </p>
            </form>
          ) : (
            /* STANDARD LOGIN FORM */
            <form onSubmit={async (e) => {
              e.preventDefault();
              setLoginError("");

              try {
                const res = await fetch("/api/auth/login", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ username: username.trim(), password })
                });

                if (!res.ok) {
                  const errData = await res.json();
                  throw new Error(errData.error || "Invalid username/mobile number or password.");
                }

                const data = await res.json();
                if (data.success) {
                  if (data.role === "admin") {
                    if (data.requirePasswordChange) {
                      setMustChangeDefaultPassword(true);
                      setTempAdminUser(data.user);
                      setLoginError("");
                      setPassword("");
                    } else {
                      setIsLoggedIn(true);
                      setLoginRole("admin");
                      setLoggedInAdmin(data.user);
                      setActiveAdminRole(data.user.role);
                      setViewMode("admin");
                      setLoginError("");
                      addAuditLog(data.user.name, "LOGIN_SUCCESS", `Admin role (${data.user.role}) successfully authenticated.`, "info");
                    }
                  } else if (data.role === "user") {
                    if (data.user.isTempPassword) {
                      setMustChangeTempPassword(true);
                      setTempPasswordUserId(data.user.id);
                      setLoginError("");
                    } else {
                      setIsLoggedIn(true);
                      setLoginRole("user");
                      setLoggedUser(data.user);
                      
                      // Match user details
                      setUserName(data.user.fullName);
                      setUserPhone(data.user.mobileNumber);
                      setUserRank(data.user.category);
                      setUserUnit(data.user.unit);
                      setUserFormSubmitted(true);
                      setLoginError("");
                      setViewMode("customer");
                      addAuditLog(data.user.fullName, "LOGIN_SUCCESS", `User successfully logged in. Mobile: ${data.user.mobileNumber}`, "info");
                    }
                  }
                }
              } catch (err: any) {
                setLoginError(err.message);
                addAuditLog("Unknown Actor", "LOGIN_FAILURE", `Unsuccessful login attempt with credentials: ${username}. Reason: ${err.message}`, "warning");
              }
            }} className="space-y-4" id="login-form">
              {loginError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-pulse" id="login-error-alert">
                  <ShieldAlert className="text-red-400 shrink-0" size={16} />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Username / Mobile Number</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username or 10-digit phone"
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                  id="login-username-input"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Password</label>
                  <button 
                    type="button" 
                    onClick={() => setForgotPasswordSelected(true)}
                    className="text-[10px] text-indigo-400 font-bold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl pl-4 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                    id="login-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    id="btn-toggle-login-pwd"
                  >
                    {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 dynamic-bg-button text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer mt-6 animate-pulse"
                style={{ backgroundColor: settings.colorButton || "#4f46e5" }}
                id="login-submit-btn"
              >
                Sign In to System
              </button>

              <p className="text-center text-[10px] text-slate-400 mt-4">
                Authorized Personnel only.{" "}
                <button 
                  type="button" 
                  onClick={() => {
                    setIsRegisterMode(true);
                    setLoginError("");
                  }} 
                  className="text-indigo-400 font-bold hover:underline font-mono"
                >
                  Register Account
                </button>
              </p>

              <div className="pt-4 border-t border-white/5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminRecoveryMode(true);
                    setRecoveryError("");
                    setRecoverySuccess(false);
                    setIsRecoveryKeyValidated(false);
                    setRecoveryUsername("");
                    setRecoveryKeyInput("");
                    setRecoveryNewPassword("");
                    setRecoveryConfirmPassword("");
                  }}
                  className="text-[10px] text-red-400 hover:text-red-300 font-bold hover:underline font-mono uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  id="btn-recover-admin-link"
                >
                  🔒 Recover Super Admin Account
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Render User Onboarding Profile Setup Screen if logged in as user but form not completed
  if (isLoggedIn && loginRole === "user" && !userFormSubmitted) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden" id="user-profile-setup-screen">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] pointer-events-none"></div>

        <div className="relative z-10 w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(99,102,241,0.15)] space-y-6 mx-4 animate-fadeIn" id="user-profile-card">
          <div className="text-center space-y-2">
            <h1 className="text-xl font-black tracking-tight text-white uppercase flex items-center justify-center gap-2">
              <User className="text-indigo-400" size={24} /> INITIAL REGISTRATION
            </h1>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
              Garrison Clearance & Booking Profile Setup
            </p>
          </div>

          <form onSubmit={(e) => {
            e.preventDefault();
            if (!userOnlyName.trim() || !userPhone.trim()) {
              alert("Please fill in all details.");
              return;
            }
            if (!/^\d{10}$/.test(userPhone.trim())) {
              alert("Please enter a valid 10-digit mobile number.");
              return;
            }
            
            // Build combined name from rank prefix and name
            const cleanRank = userRank === UserCategory.AV ? "AV" : userRankPrefix.trim();
            const combinedName = cleanRank ? `${cleanRank} ${userOnlyName.trim()}` : userOnlyName.trim();
            
            setUserName(combinedName);
            setUserFormSubmitted(true);
            setViewMode("customer");
            addAuditLog(combinedName, "USER_REGISTER", `Registered name: ${combinedName}, phone: ${userPhone}, category: ${userRank}, unit: ${userUnit}`, "info");
          }} className="space-y-4" id="registration-form">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Select Category</label>
              <select
                value={userRank}
                onChange={(e) => {
                  const cat = e.target.value as UserCategory;
                  setUserRank(cat);
                  if (cat === UserCategory.AV) {
                    setUserRankPrefix("AV");
                  } else if (cat === UserCategory.OFFICER) {
                    setUserRankPrefix("LT");
                  } else if (cat === UserCategory.JCO) {
                    setUserRankPrefix("NB SUB");
                  } else {
                    setUserRankPrefix("SEPOY");
                  }
                }}
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-all font-bold cursor-pointer"
                id="registration-rank-select"
              >
                <option value={UserCategory.OFFICER} className="bg-slate-900 text-white font-bold">Offrs</option>
                <option value={UserCategory.JCO} className="bg-slate-900 text-white font-bold">JCOs</option>
                <option value={UserCategory.OR} className="bg-slate-900 text-white font-bold">ORs</option>
                <option value={UserCategory.AV} className="bg-slate-900 text-white font-bold">AV</option>
              </select>
              <p className="text-[9px] text-slate-400 italic">Determines auditorium row access rules (e.g., Officers in Row A/B, JCOs in Row C/D/E, ORs & AV in F-K)</p>
            </div>

            {userRank !== UserCategory.AV && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Rank</label>
                <select
                  value={userRankPrefix}
                  onChange={(e) => setUserRankPrefix(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-all font-bold cursor-pointer font-mono"
                  id="registration-rank-prefix-select"
                >
                  {userRank === UserCategory.OFFICER && (
                    <>
                      <option value="LT" className="bg-slate-900 text-white font-bold">LT</option>
                      <option value="CAPT" className="bg-slate-900 text-white font-bold">CAPT</option>
                      <option value="MAJ" className="bg-slate-900 text-white font-bold">MAJ</option>
                      <option value="LT COL" className="bg-slate-900 text-white font-bold">LT COL</option>
                      <option value="COL" className="bg-slate-900 text-white font-bold">COL</option>
                      <option value="BRIG" className="bg-slate-900 text-white font-bold">BRIG</option>
                      <option value="MAJ GEN" className="bg-slate-900 text-white font-bold">MAJ GEN</option>
                      <option value="LT GEN" className="bg-slate-900 text-white font-bold">LT GEN</option>
                      <option value="GENERAL" className="bg-slate-900 text-white font-bold">GENERAL</option>
                    </>
                  )}
                  {userRank === UserCategory.JCO && (
                    <>
                      <option value="NB SUB" className="bg-slate-900 text-white font-bold">NB SUB</option>
                      <option value="SUB" className="bg-slate-900 text-white font-bold">SUB</option>
                      <option value="SUB MAJ" className="bg-slate-900 text-white font-bold">SUB MAJ</option>
                      <option value="HONY LT" className="bg-slate-900 text-white font-bold">HONY LT</option>
                      <option value="HONY CAPT" className="bg-slate-900 text-white font-bold">HONY CAPT</option>
                    </>
                  )}
                  {userRank === UserCategory.OR && (
                    <>
                      <option value="SEPOY" className="bg-slate-900 text-white font-bold">SEPOY</option>
                      <option value="LNK" className="bg-slate-900 text-white font-bold">LNK</option>
                      <option value="NK" className="bg-slate-900 text-white font-bold">NK</option>
                      <option value="HAV" className="bg-slate-900 text-white font-bold">HAV</option>
                      <option value="CHM" className="bg-slate-900 text-white font-bold">CHM</option>
                    </>
                  )}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Name (Do not include Rank prefix like COL/SEPOY)</label>
              <input
                type="text"
                required
                value={userOnlyName}
                onChange={(e) => setUserOnlyName(e.target.value)}
                placeholder="e.g., Amit Kumar"
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all"
                id="registration-name-only-input"
              />
              <p className="text-[9px] text-slate-400 italic">Enter only your name. Do not show or type rank prefix here.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Mobile Number (10 Digits)</label>
              <input
                type="tel"
                required
                pattern="[0-9]{10}"
                maxLength={10}
                value={userPhone}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setUserPhone(val);
                }}
                placeholder="e.g., 9876543212"
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                id="registration-phone-input"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Unit / Regt / Department</label>
              <input
                type="text"
                required
                value={userUnit}
                onChange={(e) => setUserUnit(e.target.value)}
                placeholder="e.g., 21 MTN DIV SIG REGT"
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all"
                id="registration-unit-input"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setIsLoggedIn(false);
                  setLoginRole(null);
                }}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
                id="registration-cancel-btn"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(99,102,241,0.2)] hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] cursor-pointer"
                id="registration-submit-btn"
              >
                Access System
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Render main application for normal user
  if (isLoggedIn && loginRole === "user" && userFormSubmitted) {
    return (
      <div className="h-screen overflow-hidden text-slate-200 flex flex-col font-sans selection:bg-indigo-500 selection:text-white relative duration-300" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="user-garrison-portal">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] opacity-40 pointer-events-none"></div>

        {/* Dynamic theme style block */}
        <style>{`
          :root {
            --color-primary: ${settings.colorPrimary || '#4f46e5'};
            --color-secondary: ${settings.colorSecondary || '#0f172a'};
            --color-accent: ${settings.colorAccent || '#6366f1'};
            --color-background: ${settings.colorBackground || '#020617'};
            --color-header: ${settings.colorHeader || '#0b0f19'};
            --color-footer: ${settings.colorFooter || '#070a13'};
            --color-button: ${settings.colorButton || '#4f46e5'};
          }
          .dynamic-bg-button { background-color: var(--color-button) !important; }
          .dynamic-bg-button:hover { background-color: var(--color-accent) !important; opacity: 0.9; }
        `}</style>

        {/* USER PORTAL CONTAINER */}
        <main className="relative z-10 flex-grow overflow-hidden flex flex-col w-full h-full" id="user-portal-canvas">
          <div className="w-full h-full flex flex-col animate-fadeIn" id="pwa-customer-fullscreen">
            <UserApp
              movies={movies}
              shows={shows}
              bookings={bookings}
              setBookings={setBookings}
              waitingList={waitingList}
              setWaitingList={setWaitingList}
              settings={settings}
              activeHolds={activeHolds}
              setHoldSeat={setHoldSeat}
              onEmitSocketEvent={addSocketLog}
              addAuditLog={addAuditLog}
              calendarDays={calendarDays}
              layoutVersions={layoutVersions}
              overrideUserCategory={userRank}
              overrideUserName={userName}
              overrideUserPhone={userPhone}
              overrideUserUnit={userUnit}
              isDemoMode={false} // Disable demo switching for logged-in user!
              onLogout={handleLogout}
            />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden text-slate-200 flex flex-col font-sans selection:bg-indigo-500 selection:text-white relative duration-300" style={{ backgroundColor: settings.colorBackground || "#020617" }} id="main-application-frame">
      {/* FROSTED GLASS BACKGROUND GRADIENTS */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] pointer-events-none"></div>

      {/* Dynamic theme style block */}
      <style>{`
        :root {
          --color-primary: ${settings.colorPrimary || '#4f46e5'};
          --color-secondary: ${settings.colorSecondary || '#0f172a'};
          --color-accent: ${settings.colorAccent || '#6366f1'};
          --color-background: ${settings.colorBackground || '#020617'};
          --color-header: ${settings.colorHeader || '#0b0f19'};
          --color-footer: ${settings.colorFooter || '#070a13'};
          --color-button: ${settings.colorButton || '#4f46e5'};
        }
        .dynamic-bg-button { background-color: var(--color-button) !important; }
        .dynamic-bg-button:hover { background-color: var(--color-accent) !important; opacity: 0.9; }
      `}</style>
      
      {/* ENTERPRISE MASTER HEADER */}
      {viewMode !== "admin" && viewMode !== "customer" && (
        <header className="relative z-10 border-b border-white/10 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 shrink-0" style={{ backgroundColor: settings.colorHeader || "#0b0f19" }} id="tactical-garrison-header">
        <div className="flex items-center gap-3">
          <div className="relative">
            {settings.headerLogo ? (
              <img 
                src={settings.headerLogo} 
                alt="Header Logo" 
                className="w-10 h-10 rounded-xl object-contain border border-white/10 p-0.5 bg-white/5" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black tracking-tighter text-sm shadow-md overflow-hidden relative" style={{ backgroundColor: settings.colorPrimary || "#4f46e5" }}>
                  <span className="z-10">{settings.appLogoText || "21"}</span>
                  {React.createElement(getIconComponent(settings.appIconName || "film"), {
                    className: "absolute -right-1 -bottom-1 w-5 h-5 text-white/20 pointer-events-none"
                  })}
                </div>
                <div className="absolute -top-1 -right-1 border border-white/20 p-0.5 rounded text-white shadow shadow-indigo-500/25" style={{ backgroundColor: settings.colorAccent || "#6366f1" }}>
                  {React.createElement(getIconComponent(settings.appIconName || "film"), { size: 8 })}
                </div>
              </>
            )}
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight text-white flex items-center gap-2 uppercase">
              {settings.headerTitle || settings.cinemaName || "Garrison Movie Booking Center"}
            </h1>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">
              {settings.appName || "Garrison Cinema Portal"} • {settings.appSubheading || "Garrison Server Console & Workspace"} • Control Panel
            </p>
          </div>
        </div>

        {/* Tactical status feed ticker */}
        <div className="hidden lg:flex items-center gap-6 text-[10px] font-mono border-l border-white/10 pl-6">
          <div className="space-y-0.5">
            <span className="text-slate-500 block uppercase">SQLITE STORE</span>
            <span className="text-emerald-400 font-bold">CONNECTED (HEALTHY)</span>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-500 block uppercase">SOCKET HOST</span>
            <span className="text-emerald-400 font-bold">LISTENING (PORT 3000)</span>
          </div>
          <div className="space-y-0.5">
            <span className="text-slate-500 block uppercase">GARRISON EMERGENCIES</span>
            <span className="text-red-400 font-bold">{settings.emergencyNumberAscon}</span>
          </div>
        </div>

        {/* Admin controls (Role selector and logout) */}
        <div className="flex items-center gap-3" id="admin-header-controls">
          <div className="flex items-center gap-2" id="admin-user-selector-control">
            <span className="text-[10px] font-mono text-slate-400 uppercase shrink-0">Admin Role:</span>
            <select
              value={activeAdminRole}
              onChange={(e) => {
                const role = e.target.value as UserRole;
                setActiveAdminRole(role);
                addAuditLog("System", "ROLE_SWITCH", `Switched active administrator view scope to role: ${role}`, "info");
              }}
              className="bg-white/10 backdrop-blur-md border border-white/10 text-xs px-2.5 py-1.5 rounded-lg text-indigo-400 font-bold focus:outline-none cursor-pointer"
              id="role-select-box"
            >
              <option value={UserRole.ADMIN} className="bg-slate-900">ADMIN (Col. Verma)</option>
              <option value={UserRole.MANAGER} className="bg-slate-900">MANAGER (Maj. Sen)</option>
              <option value={UserRole.OPERATOR} className="bg-slate-900">OPERATOR (Havildar Amit)</option>
            </select>
          </div>

          <button
            onClick={() => {
              setIsLoggedIn(false);
              setLoginRole(null);
              setLoggedInAdmin(null);
              setUsername("");
              setPassword("");
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
            id="admin-logout-btn"
          >
            <LogOut size={13} />
            <span>Logout</span>
          </button>
        </div>
      </header>
      )}

      {/* VIEW SYSTEM NAVIGATOR BAR */}
      {viewMode !== "admin" && viewMode !== "customer" && (
        <div className="relative z-10 bg-white/5 backdrop-blur-lg border-b border-white/10 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0" id="view-mode-bar">
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
          {[
            { id: "admin", label: "MovieBookingAdminWeb", icon: Laptop },
            { id: "server", label: "MovieBookingServer Console", icon: Terminal }
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                onClick={() => setViewMode(v.id as any)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === v.id
                    ? "bg-indigo-500 text-white shadow shadow-indigo-500/20"
                    : "text-slate-300 hover:text-white"
                }`}
                id={`btn-view-${v.id}`}
              >
                <Icon size={14} />
                {v.label}
              </button>
            );
          })}
        </div>

        <span className="text-[10px] text-slate-400 font-mono">
          {new Date().toLocaleDateString("en-IN")} • Jammu & Kashmir
        </span>
      </div>
      )}

      {/* MASTER CENTRAL VIEWS */}
      <main className="relative z-10 flex-grow overflow-hidden flex flex-col" id="main-content-canvas">
        
        {/* VIEW 1: MASTER REAL-TIME SPLIT WORKSPACE (Shows Admin controls on left, user mobile booking on right, live terminal at bottom!) */}
        {viewMode === "split-view" && (
          <div className="space-y-6 h-full overflow-y-auto p-6" id="split-workspace-view">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              
              {/* LEFT HALF (Col 8): Admin web management screen */}
              <div className="xl:col-span-8 bg-white/[0.03] backdrop-blur-sm border border-white/10 p-5 rounded-2xl space-y-4">
                <div className="flex justify-between items-center border-b border-white/10 pb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                    CONSOLE PERSPECTIVE: MovieBookingAdminWeb
                  </span>
                  <span className="text-[10px] text-slate-400 italic">Simulated dual viewport syncing</span>
                </div>
                <AdminDashboard
                  currentRole={activeAdminRole}
                  currentUser={loggedInAdmin ? loggedInAdmin.name : (activeAdminRole === UserRole.ADMIN ? "Col. S. K. Verma" : activeAdminRole === UserRole.MANAGER ? "Maj. Rajesh Sen" : "Havildar Amit")}
                  movies={movies}
                  setMovies={setMovies}
                  cinemas={cinemas}
                  screens={screens}
                  setScreens={setScreens}
                  shows={shows}
                  setShows={setShows}
                  bookings={bookings}
                  setBookings={setBookings}
                  waitingList={waitingList}
                  setWaitingList={setWaitingList}
                  seatMaintenance={seatMaintenance}
                  setSeatMaintenance={setSeatMaintenance}
                  layoutVersions={layoutVersions}
                  setLayoutVersions={setLayoutVersions}
                  settings={settings}
                  setSettings={saveSettings}
                  auditLogs={auditLogs}
                  addAuditLog={addAuditLog}
                  onEmitSocketEvent={addSocketLog}
                  calendarDays={calendarDays}
                  setCalendarDays={setCalendarDays}
                  adminUsers={adminUsers}
                  setAdminUsers={setAdminUsers}
                  activeHolds={activeHolds}
                  setHoldSeat={setHoldSeat}
                  loggedInAdmin={loggedInAdmin}
                  setLoggedInAdmin={setLoggedInAdmin}
                  refreshGlobalData={loadGlobalDatabase}
                />
              </div>

              {/* RIGHT HALF (Col 4): Customer view perspective */}
              <div className="xl:col-span-4 bg-white/[0.03] backdrop-blur-sm border border-white/10 p-5 rounded-2xl flex flex-col">
                <div className="w-full flex justify-between items-center border-b border-white/10 pb-2 mb-4">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                    CONSOLE PERSPECTIVE: MovieBookingUserWeb (Responsive View)
                  </span>
                  <span className="text-emerald-400 text-[10px] font-bold">SOCKET LIVE</span>
                </div>
                <UserApp
                  movies={movies}
                  shows={shows}
                  bookings={bookings}
                  setBookings={setBookings}
                  waitingList={waitingList}
                  setWaitingList={setWaitingList}
                  settings={settings}
                  activeHolds={activeHolds}
                  setHoldSeat={setHoldSeat}
                  onEmitSocketEvent={addSocketLog}
                  addAuditLog={addAuditLog}
                  calendarDays={calendarDays}
                  layoutVersions={layoutVersions}
                  overrideUserCategory={userRank}
                  overrideUserName={userName}
                  overrideUserPhone={userPhone}
                  overrideUserUnit={userUnit}
                />
              </div>
            </div>

            {/* BOTTOM STREAM: Live SQLite & Socket Server Inspector */}
            <div className="border-t border-white/10 pt-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                  MovieBookingServer Live Logs & SQLite Explorer
                </span>
                <span className="text-[10px] text-slate-400">Dual socket listeners linked instantly</span>
              </div>
              <ServerConsole
                auditLogs={auditLogs}
                bookings={bookings}
                shows={shows}
                waitingList={waitingList}
                seatMaintenance={seatMaintenance}
                gateScans={gateScans}
                settings={settings}
                activeHolds={activeHolds}
                calendarDays={calendarDays}
                socketLogs={socketLogs}
                onTriggerHoldSweep={handleTriggerHoldSweep}
                onTriggerMaintenanceSweep={handleTriggerMaintenanceSweep}
                onClearSocketLogs={handleClearSocketLogs}
              />
            </div>
          </div>
        )}

        {/* VIEW 2: FULL-SCREEN MovieBookingAdminWeb */}
        {viewMode === "admin" && (
          <div className="animate-fadeIn w-full h-full flex flex-col overflow-hidden" id="pwa-admin-fullscreen">
            <AdminDashboard
              currentRole={activeAdminRole}
              currentUser={loggedInAdmin ? loggedInAdmin.name : (activeAdminRole === UserRole.ADMIN ? "Col. S. K. Verma" : activeAdminRole === UserRole.MANAGER ? "Maj. Rajesh Sen" : "Havildar Amit")}
              movies={movies}
              setMovies={setMovies}
              cinemas={cinemas}
              screens={screens}
              setScreens={setScreens}
              shows={shows}
              setShows={setShows}
              bookings={bookings}
              setBookings={setBookings}
              waitingList={waitingList}
              setWaitingList={setWaitingList}
              seatMaintenance={seatMaintenance}
              setSeatMaintenance={setSeatMaintenance}
              layoutVersions={layoutVersions}
              setLayoutVersions={setLayoutVersions}
              settings={settings}
              setSettings={saveSettings}
              auditLogs={auditLogs}
              addAuditLog={addAuditLog}
              onEmitSocketEvent={addSocketLog}
              calendarDays={calendarDays}
              setCalendarDays={setCalendarDays}
              adminUsers={adminUsers}
              setAdminUsers={setAdminUsers}
              activeHolds={activeHolds}
              setHoldSeat={setHoldSeat}
              loggedInAdmin={loggedInAdmin}
              setLoggedInAdmin={setLoggedInAdmin}
              viewMode={viewMode}
              setViewMode={setViewMode}
              onLogout={handleLogout}
              refreshGlobalData={loadGlobalDatabase}
            />
          </div>
        )}

        {/* VIEW 3: FULL-SCREEN MovieBookingUserWeb */}
        {viewMode === "customer" && (
          <div className="w-full h-full flex flex-col overflow-hidden animate-fadeIn" id="pwa-customer-fullscreen">
            <UserApp
              movies={movies}
              shows={shows}
              bookings={bookings}
              setBookings={setBookings}
              waitingList={waitingList}
              setWaitingList={setWaitingList}
              settings={settings}
              activeHolds={activeHolds}
              setHoldSeat={setHoldSeat}
              onEmitSocketEvent={addSocketLog}
              addAuditLog={addAuditLog}
              calendarDays={calendarDays}
              layoutVersions={layoutVersions}
              overrideUserCategory={userRank}
              overrideUserName={userName}
              overrideUserPhone={userPhone}
              overrideUserUnit={userUnit}
              viewMode={viewMode}
              setViewMode={setViewMode}
              onLogout={handleLogout}
            />
          </div>
        )}

        {/* VIEW 4: FULL-SCREEN MovieBookingServer */}
        {viewMode === "server" && (
          <div className="animate-fadeIn h-full overflow-y-auto p-6" id="pwa-server-fullscreen">
            <ServerConsole
              auditLogs={auditLogs}
              bookings={bookings}
              shows={shows}
              waitingList={waitingList}
              seatMaintenance={seatMaintenance}
              gateScans={gateScans}
              settings={settings}
              activeHolds={activeHolds}
              calendarDays={calendarDays}
              socketLogs={socketLogs}
              onTriggerHoldSweep={handleTriggerHoldSweep}
              onTriggerMaintenanceSweep={handleTriggerMaintenanceSweep}
              onClearSocketLogs={handleClearSocketLogs}
            />
          </div>
        )}

      </main>

      {/* FOOTER */}
      {viewMode !== "admin" && viewMode !== "customer" && (
        <footer className="relative z-10 border-t border-white/10 py-3 text-center text-[10px] font-mono text-slate-500 shrink-0 flex items-center justify-center gap-2" style={{ backgroundColor: settings.colorFooter || "#070a13" }} id="tactical-footer">
          {settings.footerLogo && <img src={settings.footerLogo} alt="Footer Logo" className="h-4 object-contain" referrerPolicy="no-referrer" />}
          <span>{settings.footerText || "21 MTN DIV SIG REGT • Srinagar Cantt"} • {settings.copyrightText || "© 2026 Garrison Tactical Cinemas • Confidential & Restricted Use Only"}</span>
        </footer>
      )}
    </div>
  );
}
