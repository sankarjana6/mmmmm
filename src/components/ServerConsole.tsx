/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  AuditLog,
  Booking,
  Show,
  WaitingListEntry,
  SeatMaintenance,
  SystemSettings,
  GateScan,
  SeatStatus
} from "../types";
import { Terminal, Database, Cpu, Activity, Clock, RotateCw, Play, Trash2 } from "lucide-react";

interface ServerConsoleProps {
  auditLogs: AuditLog[];
  bookings: Booking[];
  shows: Show[];
  waitingList: WaitingListEntry[];
  seatMaintenance: SeatMaintenance[];
  gateScans: GateScan[];
  settings: SystemSettings;
  activeHolds: { [seatId: string]: { status: SeatStatus; customerCategory?: any; lockedBySession?: string; lockedUntil?: string } };
  calendarDays: string[];
  socketLogs: string[];
  onTriggerHoldSweep: () => void;
  onTriggerMaintenanceSweep: () => void;
  onClearSocketLogs: () => void;
}

export default function ServerConsole({
  auditLogs,
  bookings,
  shows,
  waitingList,
  seatMaintenance,
  gateScans,
  settings,
  activeHolds,
  calendarDays,
  socketLogs,
  onTriggerHoldSweep,
  onTriggerMaintenanceSweep,
  onClearSocketLogs
}: ServerConsoleProps) {
  const [activeTable, setActiveTable] = useState<string>("bookings");

  const holdCount = Object.keys(activeHolds).filter(
    (k) => activeHolds[k].status === SeatStatus.LOCKED
  ).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white/5 backdrop-blur-md text-slate-100 p-6 rounded-2xl border border-white/10 shadow-md" id="server-console-pane">
      
      {/* LEFT COLUMN: System Metrics & Diagnostics */}
      <div className="lg:col-span-4 space-y-6 flex flex-col justify-between" id="diagnostics-and-logs">
        <div className="bg-white/5 p-5 rounded-xl border border-white/10 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Cpu className="text-indigo-400" size={20} />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-indigo-400">
              GARRISON SERVER DIAGNOSTICS
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs font-mono">
            <div className="bg-white/5 p-3 rounded border border-white/10">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">LIVENESS STATUS</span>
              <span className="text-emerald-400 flex items-center gap-1.5 mt-1 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                ONLINE (PORT 3000)
              </span>
            </div>
            <div className="bg-white/5 p-3 rounded border border-white/10">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">UPTIME</span>
              <span className="text-slate-200 font-bold block mt-1">104 hrs 32 mins</span>
            </div>
            <div className="bg-white/5 p-3 rounded border border-white/10">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">SQLITE DB SIZE</span>
              <span className="text-slate-200 font-bold block mt-1">4.28 MB (Pre-cached)</span>
            </div>
            <div className="bg-white/5 p-3 rounded border border-white/10">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">SOCKETS CONNECTED</span>
              <span className="text-indigo-400 font-bold block mt-1">12 Client Sessions</span>
            </div>
            <div className="bg-white/5 p-3 rounded border border-white/10">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">ACTIVE HOLDS</span>
              <span className="text-amber-400 font-bold block mt-1">{holdCount} Temporary Holds</span>
            </div>
            <div className="bg-white/5 p-3 rounded border border-white/10">
              <span className="text-slate-400 block text-[9px] uppercase font-bold">MAINTENANCE DAYS</span>
              <span className="text-slate-200 font-bold block mt-1">{calendarDays.length} Restricted</span>
            </div>
          </div>

          <div className="pt-2">
            <span className="text-[10px] text-slate-400 block font-mono mb-2 uppercase tracking-wider font-bold">
              SWEEP & DEMO UTILITIES
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onTriggerHoldSweep}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg hover:bg-amber-500/30 hover:text-white transition-all text-xs font-mono"
                id="btn-sweep-holds"
              >
                <RotateCw size={12} className="animate-spin-slow" />
                SWEEP HOLDS
              </button>
              <button
                onClick={onTriggerMaintenanceSweep}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-lg hover:bg-indigo-500/30 hover:text-white transition-all text-xs font-mono"
                id="btn-sweep-maintenance"
              >
                <Clock size={12} />
                RESTORE SEATS
              </button>
            </div>
          </div>
        </div>

        {/* Real-time Socket.IO and System Events Terminal */}
        <div className="bg-white/5 p-5 rounded-xl border border-white/10 flex-grow flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Terminal className="text-amber-400" size={18} />
              <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-amber-400">
                SOCKET.IO EVENT STREAM
              </h3>
            </div>
            <button
              onClick={onClearSocketLogs}
              className="p-1 text-slate-400 hover:text-white rounded transition-all"
              title="Clear Event Stream"
              id="clear-logs-btn"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div className="flex-grow overflow-y-auto font-mono text-[10px] space-y-1.5 max-h-[180px] bg-black/25 p-3 rounded border border-white/10 scrollbar-thin">
            {socketLogs.length === 0 ? (
              <span className="text-slate-500 italic block">Listening for Socket.IO emits...</span>
            ) : (
              socketLogs.map((log, index) => (
                <div key={index} className="border-l-2 border-indigo-500/40 pl-2 py-0.5 leading-relaxed">
                  <span className="text-slate-400">{new Date().toLocaleTimeString()}</span>{" "}
                  <span className="text-indigo-300">{log}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: SQLite Database Table Explorer */}
      <div className="lg:col-span-8 bg-white/5 p-5 rounded-xl border border-white/10 flex flex-col justify-between" id="sqlite-table-explorer">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Database className="text-indigo-400" size={20} />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-indigo-400">
              SQLITE DATABASE INTEGRITY WORKSPACE
            </h3>
          </div>
          <span className="px-2 py-0.5 bg-white/10 border border-white/10 rounded text-[10px] font-mono text-slate-300 uppercase">
            Active Store: movie_booking.sqlite
          </span>
        </div>

        {/* Database Table Selectors */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-thin mb-4 border-b border-white/10">
          {[
            { id: "bookings", label: "bookings" },
            { id: "shows", label: "shows" },
            { id: "waiting_list", label: "waiting_list" },
            { id: "seat_maintenance", label: "seat_maintenance" },
            { id: "settings", label: "settings" },
            { id: "gate_scans", label: "gate_scans" },
            { id: "audit_log", label: "audit_log" }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTable(tab.id)}
              className={`px-3 py-1 text-[11px] font-mono rounded-t-lg border-t border-x transition-all shrink-0 ${
                activeTable === tab.id
                  ? "bg-white/10 border-white/10 text-indigo-400 font-bold"
                  : "bg-transparent border-transparent text-slate-400 hover:text-slate-200"
              }`}
              id={`tab-table-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table Renderers */}
        <div className="flex-grow overflow-auto max-h-[350px] border border-white/10 bg-black/20 rounded-lg p-1">
          {activeTable === "bookings" && (
            <table className="w-full text-[10px] font-mono text-slate-300 text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-slate-300 border-b border-white/10">
                  <th className="p-2">booking_id</th>
                  <th className="p-2">show_id</th>
                  <th className="p-2">customer_name</th>
                  <th className="p-2">mobile_no</th>
                  <th className="p-2">seat_id</th>
                  <th className="p-2">status</th>
                  <th className="p-2">attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/5">
                    <td className="p-2 text-indigo-400 font-semibold">{b.id}</td>
                    <td className="p-2">{b.showId}</td>
                    <td className="p-2">{b.customerName}</td>
                    <td className="p-2">{b.mobileNumber}</td>
                    <td className="p-2 font-bold text-amber-400">{b.seatIds?.join(", ") || b.seatId}</td>
                    <td className="p-2">
                      <span className={`px-1.5 py-0.5 rounded text-[8px] border ${b.status === "CONFIRMED" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-red-500/20 text-red-400 border-red-500/30"}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="p-2">{b.attendanceStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTable === "shows" && (
            <table className="w-full text-[10px] font-mono text-slate-300 text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-slate-300 border-b border-white/10">
                  <th className="p-2">id</th>
                  <th className="p-2">movie_id</th>
                  <th className="p-2">screen_id</th>
                  <th className="p-2">date</th>
                  <th className="p-2">time</th>
                  <th className="p-2">price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {shows.map((s) => (
                  <tr key={s.id} className="hover:bg-white/5">
                    <td className="p-2 text-indigo-400 font-semibold">{s.id}</td>
                    <td className="p-2">{s.movieId}</td>
                    <td className="p-2">{s.screenId}</td>
                    <td className="p-2">{s.date}</td>
                    <td className="p-2 font-bold text-slate-100">{s.time}</td>
                    <td className="p-2">₹{s.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTable === "waiting_list" && (
            <table className="w-full text-[10px] font-mono text-slate-300 text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-slate-300 border-b border-white/10">
                  <th className="p-2">id</th>
                  <th className="p-2">show_id</th>
                  <th className="p-2">customer</th>
                  <th className="p-2">category</th>
                  <th className="p-2">status</th>
                  <th className="p-2">joined_at</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {waitingList.map((wl) => (
                  <tr key={wl.id} className="hover:bg-white/5">
                    <td className="p-2 text-indigo-400 font-semibold">{wl.id}</td>
                    <td className="p-2">{wl.showId}</td>
                    <td className="p-2">{wl.customerName}</td>
                    <td className="p-2">{wl.category}</td>
                    <td className="p-2">
                      <span className={`px-1.5 py-0.5 rounded text-[8px] border ${
                        wl.status === "waiting" ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" :
                        wl.status === "offered" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" : "bg-white/10 text-slate-400 border-white/10"
                      }`}>
                        {wl.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-2 text-[8px]">{new Date(wl.joinedAt).toLocaleTimeString()}</td>
                  </tr>
                ))}
                {waitingList.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500 italic">No waitlist entries in SQLite database.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTable === "seat_maintenance" && (
            <table className="w-full text-[10px] font-mono text-slate-300 text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-slate-300 border-b border-white/10">
                  <th className="p-2">id</th>
                  <th className="p-2">seat_id</th>
                  <th className="p-2">scope</th>
                  <th className="p-2">reason</th>
                  <th className="p-2">start_date</th>
                  <th className="p-2">end_date</th>
                  <th className="p-2">status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {seatMaintenance.map((sm) => (
                  <tr key={sm.id} className="hover:bg-white/5">
                    <td className="p-2 text-indigo-400 font-semibold">{sm.id}</td>
                    <td className="p-2 text-yellow-500 font-bold">{sm.seatId}</td>
                    <td className="p-2 text-slate-400">{sm.showId ? `Show ${sm.showId}` : "Permanent"}</td>
                    <td className="p-2 max-w-[120px] truncate">{sm.reason}</td>
                    <td className="p-2">{sm.startDate}</td>
                    <td className="p-2">{sm.endDate}</td>
                    <td className="p-2">
                      <span className={`px-1.5 py-0.5 rounded text-[8px] border ${sm.status === "active" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" : "bg-white/10 text-slate-400 border-white/10"}`}>
                        {sm.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
                {seatMaintenance.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-slate-500 italic">No active maintenance registers found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTable === "settings" && (
            <div className="p-4 space-y-2 text-xs font-mono">
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">cinema_name:</span>
                <span className="text-indigo-400 font-bold">{settings.cinemaName}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">emergency_civil:</span>
                <span>{settings.emergencyNumberCivil}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">emergency_ascon:</span>
                <span>{settings.emergencyNumberAscon}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">hold_seconds:</span>
                <span>{settings.holdSeconds}s</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">maintenance_mode:</span>
                <span className={settings.maintenanceMode ? "text-red-400 font-bold" : "text-emerald-400"}>
                  {settings.maintenanceMode ? "ON" : "OFF"}
                </span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">feature_dynamic_pricing:</span>
                <span>{settings.dynamicPricingEnabled ? "ACTIVE" : "INACTIVE"}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 py-1">
                <span className="text-slate-400 font-bold">feature_sms_notifications:</span>
                <span>{settings.smsNotificationsEnabled ? "ACTIVE" : "INACTIVE"}</span>
              </div>
            </div>
          )}

          {activeTable === "gate_scans" && (
            <table className="w-full text-[10px] font-mono text-slate-300 text-left border-collapse">
              <thead>
                <tr className="bg-white/5 text-slate-300 border-b border-white/10">
                  <th className="p-2">scan_id</th>
                  <th className="p-2">booking_id</th>
                  <th className="p-2">result</th>
                  <th className="p-2">gate_id</th>
                  <th className="p-2">timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {gateScans.map((g) => (
                  <tr key={g.id} className="hover:bg-white/5">
                    <td className="p-2 text-indigo-400 font-semibold">{g.id}</td>
                    <td className="p-2">{g.bookingId || "NULL"}</td>
                    <td className="p-2 font-bold">
                      <span className={`px-1.5 py-0.5 rounded text-[8px] border ${g.result === "SUCCESS" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-red-500/20 text-red-400 border-red-500/30"}`}>
                        {g.result}
                      </span>
                    </td>
                    <td className="p-2">{g.gateIdentifier}</td>
                    <td className="p-2 text-[8px]">{new Date(g.scannedAt).toLocaleTimeString()}</td>
                  </tr>
                ))}
                {gateScans.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-slate-500 italic">No entry scan attempts logged yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {activeTable === "audit_log" && (
            <div className="space-y-1 p-2">
              {auditLogs.slice().reverse().map((log) => (
                <div key={log.id} className="text-[10px] border-b border-white/5 py-1 font-mono flex items-start gap-2">
                  <span className="text-slate-400 text-[8px] pt-0.5">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className={`px-1 rounded text-[8px] uppercase border ${
                    log.level === "error" ? "bg-red-500/20 text-red-400 border-red-500/30" :
                    log.level === "warning" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" : "bg-white/10 text-slate-300 border-white/10"
                  }`}>
                    {log.action}
                  </span>
                  <span className="text-slate-200 font-bold">{log.actor}:</span>
                  <span className="text-slate-300">{log.detail}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
