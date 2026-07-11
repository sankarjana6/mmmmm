/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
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
import { ShieldAlert, Database, Laptop, Smartphone, Terminal, HelpCircle, LogOut, Lock, Shield, UserCheck, User } from "lucide-react";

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
  const [userFormSubmitted, setUserFormSubmitted] = useState<boolean>(false);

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

  // Render login screen if not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden" id="main-login-screen">
        {/* FROSTED GLASS BACKGROUND GRADIENTS */}
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] pointer-events-none"></div>

        <div className="relative z-10 w-full max-w-md bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-[0_0_50px_rgba(99,102,241,0.15)] space-y-6 mx-4 animate-fadeIn" id="login-card">
          <div className="text-center space-y-2">
            <div className="relative w-16 h-16 mx-auto mb-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-black text-2xl shadow-[0_0_20px_rgba(99,102,241,0.4)] mx-auto relative overflow-hidden">
                <span className="z-10 tracking-tighter">{settings.appLogoText || "21"}</span>
                {React.createElement(getIconComponent(settings.appIconName || "film"), {
                  className: "absolute -right-2 -bottom-2 w-8 h-8 text-white/20 pointer-events-none"
                })}
              </div>
              <div className="absolute -top-1.5 -right-1.5 bg-indigo-600 border border-white/20 p-1.5 rounded-xl text-white shadow-md animate-pulse">
                {React.createElement(getIconComponent(settings.appIconName || "film"), { size: 12 })}
              </div>
            </div>
            <h1 className="text-xl font-black tracking-tight text-white uppercase mt-4">
              {settings.loginHeading || "Garrison Secure Login"}
            </h1>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest leading-relaxed">
              {settings.loginSubheading || "21 MTN DIV SIG REGT • Srinagar Cantt"}
            </p>
          </div>

          {loginError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-pulse" id="login-error-alert">
              <ShieldAlert className="text-red-400 shrink-0" size={16} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={(e) => {
            e.preventDefault();
            const matchedAdmin = adminUsers.find(
              (u) => u.username.trim().toLowerCase() === username.trim().toLowerCase() && (u.password || u.username) === password
            );
            if (matchedAdmin) {
              setIsLoggedIn(true);
              setLoginRole("admin");
              setLoggedInAdmin(matchedAdmin);
              setActiveAdminRole(matchedAdmin.role);
              setViewMode("admin");
              setLoginError("");
              addAuditLog(matchedAdmin.name, "LOGIN_SUCCESS", `Admin role (${matchedAdmin.role}) successfully authenticated.`, "info");
            } else if (username.trim() === "user" && password === "user") {
              setIsLoggedIn(true);
              setLoginRole("user");
              setLoginError("");
              addAuditLog("User", "LOGIN_SUCCESS", "User login credentials validated. Redirecting to registration profile.", "info");
            } else {
              setLoginError("Invalid credentials. Enter authorized username/password.");
              addAuditLog("Unknown Actor", "LOGIN_FAILURE", `Unsuccessful login attempt with username: ${username}`, "warning");
            }
          }} className="space-y-4" id="login-form">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                id="login-username-input"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all font-mono"
                id="login-password-input"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(99,102,241,0.2)] hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] cursor-pointer mt-6"
              id="login-submit-btn"
            >
              Sign In to System
            </button>
          </form>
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
            addAuditLog(combinedName, "USER_REGISTER", `Registered name: ${combinedName}, phone: ${userPhone}, category: ${userRank}`, "info");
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
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans selection:bg-indigo-500 selection:text-white relative overflow-x-hidden" id="user-garrison-portal">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] pointer-events-none"></div>

        {/* CUSTOM USER HEADER */}
        <header className="relative z-10 bg-white/5 backdrop-blur-xl border-b border-white/10 px-6 py-4 flex items-center justify-between gap-4 shrink-0" id="user-tactical-header">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-black tracking-tighter text-sm shadow-[0_0_15px_rgba(99,102,241,0.4)] overflow-hidden relative">
                <span className="z-10">{settings.appLogoText || "21"}</span>
                {React.createElement(getIconComponent(settings.appIconName || "film"), {
                  className: "absolute -right-1 -bottom-1 w-5 h-5 text-white/20 pointer-events-none"
                })}
              </div>
              <div className="absolute -top-1 -right-1 bg-indigo-600 border border-white/20 p-0.5 rounded text-white shadow shadow-indigo-500/25">
                {React.createElement(getIconComponent(settings.appIconName || "film"), { size: 8 })}
              </div>
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-white uppercase">
                {settings.appHeading || "Garrison Ticket booking portal"}
              </h1>
              <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">
                {settings.appSubheading || "Authorized User Booking System"} • {userName} ({userRank})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setIsLoggedIn(false);
                setLoginRole(null);
                setUserFormSubmitted(false);
                setUsername("");
                setPassword("");
              }}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
              id="user-logout-btn"
            >
              <LogOut size={14} />
              Logout Securely
            </button>
          </div>
        </header>

        {/* SMARTPHONE FRAME CONTAINER */}
        <main className="relative z-10 flex-grow p-6 flex flex-col items-center justify-center overflow-y-auto" id="user-portal-canvas">
          <div className="flex flex-col items-center justify-center animate-fadeIn" id="pwa-customer-fullscreen">
            <div className="mb-4 text-center">
              <span className="text-xs text-slate-400 font-mono uppercase block">Active User Smartphone Connection</span>
              <span className="text-[10px] text-emerald-400 font-mono font-bold">● SECURE SSL TUNNEL</span>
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
              isDemoMode={false} // Disable demo switching for logged-in user!
            />
          </div>
        </main>

        <footer className="relative z-10 bg-white/5 backdrop-blur-md border-t border-white/10 py-3 text-center text-[10px] font-mono text-slate-500 shrink-0" id="tactical-footer">
          © 2026 Garrison Tactical Cinemas • 21 MTN DIV SIG REGT • Srinagar Cantt
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans selection:bg-indigo-500 selection:text-white relative overflow-x-hidden" id="main-application-frame">
      {/* FROSTED GLASS BACKGROUND GRADIENTS */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_30%,_#312e81_0%,_transparent_50%),radial-gradient(circle_at_80%_70%,_#1e1b4b_0%,_transparent_50%)] pointer-events-none"></div>
      
      {/* ENTERPRISE MASTER HEADER */}
      <header className="relative z-10 bg-white/5 backdrop-blur-xl border-b border-white/10 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 shrink-0" id="tactical-garrison-header">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-black tracking-tighter text-sm shadow-[0_0_15px_rgba(99,102,241,0.4)] overflow-hidden relative">
              <span className="z-10">{settings.appLogoText || "21"}</span>
              {React.createElement(getIconComponent(settings.appIconName || "film"), {
                className: "absolute -right-1 -bottom-1 w-5 h-5 text-white/20 pointer-events-none"
              })}
            </div>
            <div className="absolute -top-1 -right-1 bg-indigo-600 border border-white/20 p-0.5 rounded text-white shadow shadow-indigo-500/25">
              {React.createElement(getIconComponent(settings.appIconName || "film"), { size: 8 })}
            </div>
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight text-white flex items-center gap-2 uppercase">
              {settings.cinemaName || "Garrison Movie Booking Center"}
            </h1>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">
              {settings.appSubheading || "Garrison Server Console & Workspace"} • Control Panel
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

      {/* VIEW SYSTEM NAVIGATOR BAR */}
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

      {/* MASTER CENTRAL VIEWS */}
      <main className="relative z-10 flex-grow p-6 overflow-y-auto" id="main-content-canvas">
        
        {/* VIEW 1: MASTER REAL-TIME SPLIT WORKSPACE (Shows Admin controls on left, user mobile booking on right, live terminal at bottom!) */}
        {viewMode === "split-view" && (
          <div className="space-y-6" id="split-workspace-view">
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
                  setSettings={setSettings}
                  auditLogs={auditLogs}
                  addAuditLog={addAuditLog}
                  onEmitSocketEvent={addSocketLog}
                  calendarDays={calendarDays}
                  setCalendarDays={setCalendarDays}
                  adminUsers={adminUsers}
                  setAdminUsers={setAdminUsers}
                  activeHolds={activeHolds}
                  setHoldSeat={setHoldSeat}
                />
              </div>

              {/* RIGHT HALF (Col 4): Customer smartphone simulation */}
              <div className="xl:col-span-4 bg-white/[0.03] backdrop-blur-sm border border-white/10 p-5 rounded-2xl flex flex-col items-center">
                <div className="w-full flex justify-between items-center border-b border-white/10 pb-2 mb-4">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">
                    CONSOLE PERSPECTIVE: MovieBookingUserWeb / MobileApp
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
          <div className="animate-fadeIn" id="pwa-admin-fullscreen">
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
              setSettings={setSettings}
              auditLogs={auditLogs}
              addAuditLog={addAuditLog}
              onEmitSocketEvent={addSocketLog}
              calendarDays={calendarDays}
              setCalendarDays={setCalendarDays}
              adminUsers={adminUsers}
              setAdminUsers={setAdminUsers}
              activeHolds={activeHolds}
              setHoldSeat={setHoldSeat}
            />
          </div>
        )}

        {/* VIEW 3: FULL-SCREEN MovieBookingUserWeb (Sleek Phone simulator view) */}
        {viewMode === "customer" && (
          <div className="flex flex-col items-center justify-center animate-fadeIn" id="pwa-customer-fullscreen">
            <div className="mb-4">
              <span className="text-xs text-slate-400 font-mono uppercase">User Smartphone Handset Shell</span>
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
            />
          </div>
        )}

        {/* VIEW 4: FULL-SCREEN MovieBookingServer */}
        {viewMode === "server" && (
          <div className="animate-fadeIn" id="pwa-server-fullscreen">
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
      <footer className="relative z-10 bg-white/5 backdrop-blur-md border-t border-white/10 py-3 text-center text-[10px] font-mono text-slate-500 shrink-0" id="tactical-footer">
        © 2026 Garrison Tactical Cinemas • 21 MTN DIV SIG REGT • Confidential & Restricted Use Only
      </footer>
    </div>
  );
}
