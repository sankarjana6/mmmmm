import React, { useEffect, useState, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Booking, Show } from "../types";
import { 
  Camera, 
  ChevronLeft, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  QrCode, 
  RefreshCw, 
  Search, 
  User, 
  Armchair, 
  Check, 
  Play, 
  Square 
} from "lucide-react";

interface GateScannerProps {
  bookings: Booking[];
  shows: Show[];
  onScanSuccess: (bookingId: string) => void;
  onBack: () => void;
  addAuditLog: (actor: string, action: string, detail: string, level?: "info" | "warning" | "error") => void;
  currentUserName: string;
}

export default function GateScanner({
  bookings,
  shows,
  onScanSuccess,
  onBack,
  addAuditLog,
  currentUserName,
}: GateScannerProps) {
  const [cameraPermissionStatus, setCameraPermissionStatus] = useState<"unknown" | "granted" | "denied" | "unavailable">("unknown");
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  
  // Feedback States for last scanned booking
  const [lastScannedResult, setLastScannedResult] = useState<{
    status: "success" | "already_checked_in" | "cancelled" | "not_found";
    bookingId: string;
    bookingDetails?: Booking;
    showDetails?: Show;
    message: string;
  } | null>(null);

  // Manual/Simulator simulation states
  const [manualInputId, setManualInputId] = useState<string>("");
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = "gate-qr-viewfinder";

  // Stop scanning
  const stopScanning = async () => {
    if (qrScannerRef.current && qrScannerRef.current.isScanning) {
      try {
        await qrScannerRef.current.stop();
        setIsScanning(false);
      } catch (err) {
        console.error("Error stopping scanner:", err);
      }
    }
  };

  // Start scanning
  const startScanning = async () => {
    setScannerError(null);
    setLastScannedResult(null);

    try {
      // 1. Check if camera is available
      const devices = await Html5Qrcode.getCameras().catch(() => []);
      if (devices.length === 0) {
        setCameraPermissionStatus("unavailable");
        setScannerError("No camera devices found on this device.");
        return;
      }

      // 2. Initialize scanner if not already created
      if (!qrScannerRef.current) {
        qrScannerRef.current = new Html5Qrcode(scannerContainerId);
      }

      setCameraPermissionStatus("granted");
      setIsScanning(true);

      // 3. Start scanning with environment/back camera preferred
      await qrScannerRef.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.min(width, height) * 0.7;
            return { width: size, height: size };
          }
        },
        (decodedText) => {
          // Success callback
          handleQrDecoded(decodedText.trim());
        },
        (errorMessage) => {
          // Verbose error from scanning frames - ignore to prevent log spam
        }
      );
    } catch (err: any) {
      console.error("Failed to start camera scan:", err);
      setCameraPermissionStatus("denied");
      setScannerError("Camera access denied or blocked by iframe permissions.");
      setIsScanning(false);
    }
  };

  // Handle scanned QR code
  const handleQrDecoded = (bookingId: string) => {
    // Look up the booking
    const targetBooking = bookings.find(b => b.id === bookingId);
    if (!targetBooking) {
      setLastScannedResult({
        status: "not_found",
        bookingId,
        message: "Invalid ticket QR. This Pass ID does not exist in our active roster."
      });
      addAuditLog(currentUserName, "SCAN_FAILED", `Scanned invalid Ticket ID: ${bookingId}`, "warning");
      return;
    }

    const matchedShow = shows.find(s => s.id === targetBooking.showId);

    if (targetBooking.status === "CANCELLED") {
      setLastScannedResult({
        status: "cancelled",
        bookingId,
        bookingDetails: targetBooking,
        showDetails: matchedShow,
        message: "SEC_BREACH: Entry Denied. This booking was previously CANCELLED."
      });
      addAuditLog(currentUserName, "SCAN_FAILED", `Denied entry for CANCELLED ticket ${bookingId} (${targetBooking.customerName})`, "error");
    } else if (targetBooking.attendanceStatus === "CHECKED_IN") {
      setLastScannedResult({
        status: "already_checked_in",
        bookingId,
        bookingDetails: targetBooking,
        showDetails: matchedShow,
        message: "PASS RE-USE DETECTED: Already checked in. Verify double-entry attempt."
      });
      addAuditLog(currentUserName, "SCAN_DUPLICATE", `Re-scan warning for ticket ${bookingId} (${targetBooking.customerName})`, "warning");
    } else {
      // Valid confirmation!
      onScanSuccess(bookingId); // Updates state to CHECKED_IN
      setLastScannedResult({
        status: "success",
        bookingId,
        bookingDetails: { ...targetBooking, attendanceStatus: "CHECKED_IN" },
        showDetails: matchedShow,
        message: `VALID BOARDING PASS: Verified for ${targetBooking.customerName}`
      });
      addAuditLog(currentUserName, "SCAN_SUCCESS", `Checked in ticket ${bookingId} for Seat ${targetBooking.seatIds?.join(", ") || targetBooking.seatId} (Show: ${matchedShow?.title || targetBooking.showId})`, "info");
    }

    // Automatically stop scanning on any code to let user inspect the result
    stopScanning();
  };

  // Clean up on unmount
  useEffect(() => {
    // Attempt starting scanner automatically
    startScanning();

    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.stop().catch(err => console.debug("Scanner stopped on cleanup", err));
      }
    };
  }, []);

  return (
    <div className="space-y-4 text-white" id="gate-scanner-wrapper">
      {/* Header */}
      <div className="flex items-center justify-between" id="gate-scanner-header">
        <button 
          onClick={() => {
            stopScanning();
            onBack();
          }} 
          className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition-all py-1 cursor-pointer"
        >
          <ChevronLeft size={16} /> Exit Scanner
        </button>
        <span className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" /> GATE MONITOR
        </span>
      </div>

      {/* Main Scanner Stage */}
      <div className="relative bg-slate-950 rounded-2xl border border-white/10 overflow-hidden shadow-2xl p-4" id="scanner-viewport-card">
        {/* Decorative Sci-Fi Border corners */}
        <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-indigo-500 rounded-tl" />
        <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-indigo-500 rounded-tr" />
        <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-indigo-500 rounded-bl" />
        <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-indigo-500 rounded-br" />

        <div className="text-center mb-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-200">DEVICE CAMERA READOUT</h3>
          <p className="text-[8px] font-mono text-slate-500 mt-0.5">SECURE REAL-TIME QR AUTHENTICATOR</p>
        </div>

        {/* Camera HTML5 Video Target */}
        <div className="relative w-full aspect-square max-w-[280px] mx-auto rounded-xl border border-white/5 overflow-hidden bg-slate-900/60" id="camera-frame-wrapper">
          {/* Real-time Video Stream Container */}
          <div id={scannerContainerId} className="w-full h-full object-cover [&_video]:object-cover [&_video]:w-full [&_video]:h-full" />

          {/* Laser Guide HUD Animation (visible only while scanning) */}
          {isScanning && (
            <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-[1.5px] bg-red-500 shadow-[0_0_10px_#ef4444] animate-bounce z-20 pointer-events-none" />
          )}

          {/* Scanning Grid Overlays */}
          {isScanning && (
            <div className="absolute inset-0 border border-indigo-500/10 bg-[linear-gradient(rgba(99,102,241,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.03)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none z-10" />
          )}

          {/* Stopped/Error Overlay */}
          {!isScanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 text-center z-30 space-y-3">
              <div className="p-3 rounded-full bg-slate-900 border border-white/10 text-slate-400">
                <Camera size={24} />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block">Camera Feed Stopped</span>
                <span className="text-[8px] text-slate-500 font-mono leading-tight block max-w-[180px] mx-auto">
                  {scannerError || "Press button below to activate webcam stream"}
                </span>
              </div>
              <button 
                onClick={startScanning} 
                className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[9px] rounded-lg cursor-pointer flex items-center gap-1 transition-all"
              >
                <Play size={10} /> RE-ENABLE WEBCAM
              </button>
            </div>
          )}
        </div>

        {/* Scan Status / Controls */}
        <div className="mt-4 flex justify-between items-center bg-white/[0.02] border border-white/5 p-2 rounded-xl" id="scanner-controls-bar">
          <div className="flex flex-col">
            <span className="text-[9px] font-mono text-slate-400">STATUS:</span>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isScanning ? "text-emerald-400" : "text-amber-400"}`}>
              {isScanning ? "ACTIVE SCANNING" : "STANDBY / IDLE"}
            </span>
          </div>

          {isScanning && (
            <button 
              onClick={stopScanning}
              className="py-1.5 px-3 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-300 font-bold text-[9px] rounded-lg cursor-pointer flex items-center gap-1 transition-all"
            >
              <Square size={10} /> STOP CAMERA
            </button>
          )}
        </div>
      </div>

      {/* FEEDBACK OVERLAYS (Scan results) */}
      {lastScannedResult && (
        <div 
          className={`p-3.5 rounded-2xl border animate-slideUp space-y-3 ${
            lastScannedResult.status === "success" 
              ? "bg-emerald-950/90 border-emerald-500/30 text-emerald-100"
              : lastScannedResult.status === "already_checked_in"
              ? "bg-amber-950/90 border-amber-500/30 text-amber-100"
              : "bg-red-950/90 border-red-500/30 text-red-100"
          }`}
          id="scanner-feedback-card"
        >
          <div className="flex gap-2.5 items-start">
            <div className="mt-0.5">
              {lastScannedResult.status === "success" && <CheckCircle size={18} className="text-emerald-400" />}
              {lastScannedResult.status === "already_checked_in" && <AlertTriangle size={18} className="text-amber-400" />}
              {lastScannedResult.status === "cancelled" && <XCircle size={18} className="text-red-400" />}
              {lastScannedResult.status === "not_found" && <XCircle size={18} className="text-red-400" />}
            </div>
            
            <div className="flex-1 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider block">
                {lastScannedResult.status === "success" && "PASS VERIFICATION OK"}
                {lastScannedResult.status === "already_checked_in" && "WARNING: ALREADY BOARDED"}
                {lastScannedResult.status === "cancelled" && "CRITICAL SECURITY ERROR"}
                {lastScannedResult.status === "not_found" && "INVALID BOARDING CODE"}
              </span>
              <p className="text-[9px] font-mono leading-tight opacity-90">
                {lastScannedResult.message}
              </p>
            </div>
          </div>

          {/* Details if available */}
          {lastScannedResult.bookingDetails && (
            <div className="bg-black/25 p-2.5 rounded-xl text-[9px] font-mono space-y-1 border border-white/5">
              <div className="flex justify-between">
                <span className="opacity-60">PASS ID:</span>
                <span className="font-bold">{lastScannedResult.bookingId}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">HOLDER:</span>
                <span className="font-bold text-white uppercase">{lastScannedResult.bookingDetails.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">SHOW TIME:</span>
                <span className="font-bold text-white">{lastScannedResult.showDetails?.title || "Unknown Show"} ({lastScannedResult.showDetails?.time || "N/A"})</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-60">SEATS ALLOCATED:</span>
                <span className="font-bold text-indigo-400">{lastScannedResult.bookingDetails.seatIds?.join(", ") || lastScannedResult.bookingDetails.seatId}</span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-1.5">
            <button
              onClick={() => setLastScannedResult(null)}
              className="px-2.5 py-1 text-[8px] uppercase tracking-wider font-bold bg-white/10 hover:bg-white/20 rounded-md cursor-pointer"
            >
              Clear Feedback
            </button>
            <button
              onClick={() => {
                setLastScannedResult(null);
                startScanning();
              }}
              className="px-3 py-1 text-[8px] uppercase tracking-wider font-black bg-indigo-600 hover:bg-indigo-500 text-white rounded-md flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={8} /> SCAN NEXT
            </button>
          </div>
        </div>
      )}

      {/* SCANNING SIMULATION / TESTING SANDBOX */}
      <div className="bg-slate-900/60 backdrop-blur-md p-4 rounded-2xl border border-white/10 space-y-3" id="scanner-simulation-sandbox">
        <div>
          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">TESTING & SIMULATION SANDBOX</span>
          <p className="text-[8px] text-slate-400 font-medium leading-relaxed mt-0.5">
            Since browsers inside iframe environments often block actual camera feeds, use these simulated controls to test live ticket check-in and database updates instantly.
          </p>
        </div>

        {/* Option A: Manual Entry Input */}
        <div className="space-y-1.5">
          <label className="block text-[9px] font-bold text-slate-300 uppercase tracking-wider">Option 1: Manual Pass ID Lookup</label>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="e.g. 17134981109" 
              value={manualInputId}
              onChange={(e) => setManualInputId(e.target.value)}
              className="flex-grow bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={() => {
                if (!manualInputId.trim()) {
                  alert("Please enter a Ticket/Pass ID.");
                  return;
                }
                handleQrDecoded(manualInputId.trim());
              }}
              className="px-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-[10px] font-bold uppercase cursor-pointer flex items-center gap-1.5 transition-all text-white"
            >
              <Search size={12} /> Scan
            </button>
          </div>
        </div>

        {/* Option B: Click to Simulate from Current Roster */}
        <div className="space-y-1.5 pt-1">
          <label className="block text-[9px] font-bold text-slate-300 uppercase tracking-wider">
            Option 2: Simulated QR Scan from Active Bookings ({bookings.length})
          </label>
          
          <div className="grid grid-cols-1 gap-1.5 max-h-[160px] overflow-y-auto pr-1 text-[9px] font-mono scrollbar-thin">
            {bookings.map((b) => {
              const bShow = shows.find(s => s.id === b.showId);
              return (
                <button
                  key={b.id}
                  onClick={() => {
                    handleQrDecoded(b.id);
                  }}
                  className={`w-full text-left p-2 rounded-lg border transition-all flex items-center justify-between cursor-pointer ${
                    b.status === "CANCELLED"
                      ? "bg-red-500/5 border-red-500/20 text-red-300 hover:bg-red-500/10"
                      : b.attendanceStatus === "CHECKED_IN"
                      ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/10"
                      : "bg-white/[0.02] border-white/10 text-slate-200 hover:bg-white/5 hover:border-white/20"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold">{b.customerName}</span>
                      <span className="text-[7px] px-1 py-0.2 bg-white/10 rounded text-slate-400 uppercase font-sans">
                        Seats {b.seatIds?.join(", ") || b.seatId}
                      </span>
                    </div>
                    <p className="text-[8px] text-slate-500">
                      ID: {b.id} • {bShow?.title || "Unknown Event"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {b.status === "CANCELLED" && (
                      <span className="text-[7px] text-red-400 uppercase font-black tracking-wide border border-red-500/30 px-1 py-0.2 rounded bg-red-500/10">
                        Cancelled
                      </span>
                    )}
                    {b.status === "CONFIRMED" && b.attendanceStatus === "CHECKED_IN" && (
                      <span className="text-[7px] text-emerald-400 uppercase font-black tracking-wide border border-emerald-500/30 px-1 py-0.2 rounded bg-emerald-500/10 flex items-center gap-0.5">
                        <Check size={8} /> Boarded
                      </span>
                    )}
                    {b.status === "CONFIRMED" && b.attendanceStatus !== "CHECKED_IN" && (
                      <span className="text-[7px] text-indigo-400 uppercase font-black tracking-wide border border-indigo-500/30 px-1 py-0.2 rounded bg-indigo-500/10 animate-pulse">
                        Simulate Scan
                      </span>
                    )}
                  </div>
                </button>
              );
            })}

            {bookings.length === 0 && (
              <p className="text-slate-500 text-center py-4 italic">No active bookings available to simulate scanning.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
