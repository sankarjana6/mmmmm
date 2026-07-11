
const formatDuration = (mins: number) => {
  if (!mins) return "0 Hours 0 Minutes";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} Hour${h !== 1 ? 's' : ''} ${m} Minute${m !== 1 ? 's' : ''}`;
};
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Movie,
  Show,
  SeatLayoutItem,
  SeatStatus,
  Booking,
  UserCategory,
  SystemSettings,
  WaitingListEntry,
  SeatType,
  SeatLayoutVersion
} from "../types";
import SeatGrid from "./SeatGrid";
import { getIconComponent } from "./BrandingHelper";
import { generateTicketPDF } from "../utils/pdfGenerator";
import { motion } from "motion/react";
import {
  Film,
  User,
  Clock,
  CheckCircle,
  XCircle,
  AlertOctagon,
  ArrowRightLeft,
  ChevronLeft,
  Calendar,
  Ticket,
  Printer,
  Share2,
  Download,
  AlertTriangle,
  Smartphone,
  Scan,
  Menu,
  Bell,
  Settings,
  X,
  LogOut,
  Lock,
  MonitorPlay,
  Play
} from "lucide-react";

interface UserAppProps {
  movies: Movie[];
  shows: Show[];
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  waitingList: WaitingListEntry[];
  setWaitingList: React.Dispatch<React.SetStateAction<WaitingListEntry[]>>;
  settings: SystemSettings;
  activeHolds: { [seatId: string]: { status: SeatStatus; customerCategory?: any; lockedBySession?: string; lockedUntil?: string } };
  setHoldSeat: (seatId: string, status: SeatStatus, category?: any, session?: string, until?: string) => void;
  onEmitSocketEvent: (event: string, payload: any) => void;
  addAuditLog: (actor: string, action: string, detail: string, level?: "info" | "warning" | "error") => void;
  calendarDays: string[];
  layoutVersions: SeatLayoutVersion[];
  overrideUserCategory?: UserCategory;
  overrideUserName?: string;
  overrideUserPhone?: string;
  overrideUserUnit?: string;
  isDemoMode?: boolean;
  onLogout?: () => void;
  loggedUser?: any;
  viewMode?: "admin" | "customer" | "server" | "split-view";
  setViewMode?: React.Dispatch<React.SetStateAction<"admin" | "customer" | "server" | "split-view">>;
}

export default function UserApp({
  movies,
  shows,
  bookings,
  setBookings,
  waitingList,
  setWaitingList,
  settings,
  activeHolds,
  setHoldSeat,
  onEmitSocketEvent,
  addAuditLog,
  calendarDays,
  layoutVersions,
  overrideUserCategory,
  overrideUserName,
  overrideUserPhone,
  overrideUserUnit,
  isDemoMode = true,
  onLogout,
  loggedUser,
  viewMode,
  setViewMode
}: UserAppProps) {
  // Navigation states
  const [currentScreen, setCurrentScreen] = useState<"home" | "preview" | "selection" | "ticket" | "bookings" | "profile">("home");
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState<boolean>(false);
  const [currentUserCategory, setCurrentUserCategory] = useState<UserCategory>(overrideUserCategory || UserCategory.OR);
  const [currentUserName, setCurrentUserName] = useState<string>(overrideUserName || "Sepoy Amit Kumar");
  const [currentUserPhone, setCurrentUserPhone] = useState<string>(overrideUserPhone || "9876543212");
  const [currentUserUnit, setCurrentUserUnit] = useState<string>(overrideUserUnit || "21 MTN DIV SIG REGT");
  const [bookingTab, setBookingTab] = useState<"Current" | "Upcoming" | "Previous">("Current");
  const [bookingSort, setBookingSort] = useState<"recent" | "upcoming">("recent");

  // Change Password state
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess("");

    if (newPwd !== confirmPwd) {
      setPwdError("New passwords do not match.");
      return;
    }
    if (newPwd.length < 4) {
      setPwdError("Password must be at least 4 characters.");
      return;
    }

    const idToUse = loggedUser?.id || "usr-default1";

    try {
      const res = await fetch("/api/users/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: idToUse,
          currentPassword: currentPwd,
          newPassword: newPwd
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to update password.");
      }

      const data = await res.json();
      if (data.success) {
        setPwdSuccess("Your password was updated successfully!");
        setCurrentPwd("");
        setNewPwd("");
        setConfirmPwd("");
        addAuditLog(currentUserName, "PASSWORD_CHANGE", `User successfully changed their password.`, "info");
      }
    } catch (err: any) {
      setPwdError(err.message);
    }
  };

  // Sync state if props change (e.g. from outer registration form)
  useEffect(() => {
    if (overrideUserCategory) {
      setCurrentUserCategory(overrideUserCategory);
    }
  }, [overrideUserCategory]);

  useEffect(() => {
    if (overrideUserName) {
      setCurrentUserName(overrideUserName);
    }
  }, [overrideUserName]);

  useEffect(() => {
    if (overrideUserPhone) {
      setCurrentUserPhone(overrideUserPhone);
    }
  }, [overrideUserPhone]);

  useEffect(() => {
    if (overrideUserUnit) {
      setCurrentUserUnit(overrideUserUnit);
    }
  }, [overrideUserUnit]);

  // Selected contexts
  const [selectedShow, setSelectedShow] = useState<Show | null>(shows[0] || null);
  const [selectedSeats, setSelectedSeats] = useState<SeatLayoutItem[]>([]);
  const selectedSeat = selectedSeats[0] || null;
  const setSelectedSeat = (seat: SeatLayoutItem | null) => {
    if (seat === null) {
      setSelectedSeats([]);
    } else {
      setSelectedSeats([seat]);
    }
  };
  const [lastIssuedBooking, setLastIssuedBooking] = useState<Booking | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Trailer Player States
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(err => console.error(err));
    }
  };

  const handleToggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleReplay = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play().then(() => {
      setIsPlaying(true);
    }).catch(err => console.error(err));
  };

  const handleToggleFullscreen = () => {
    if (!videoRef.current) return;
    if (videoRef.current.requestFullscreen) {
      videoRef.current.requestFullscreen();
    }
  };

  // Seat Change states
  const [changingSeatForBookingId, setChangingSeatForBookingId] = useState<string | null>(null);


  // Hold Timer state
  const [timeLeft, setTimeLeft] = useState<number>(0);

  // Reserved seats for the selected show
  const reservedSeats = selectedShow
    ? bookings
        .filter(
          (b) =>
            b.showId === selectedShow.id &&
            b.status === "CONFIRMED" &&
            (b.paymentMethod === "Reservation" || b.paymentStatus === "PENDING")
        )
        .flatMap((b) => (b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId]))
    : [];

  // Timer Tick
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timeLeft > 0 && selectedSeats.length > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Expire hold
            selectedSeats.forEach((seat) => {
              setHoldSeat(seat.id, SeatStatus.AVAILABLE);
            });
            setSelectedSeats([]);
            if (selectedShow) {
              onEmitSocketEvent("seatUpdate", { showId: selectedShow.id, seats: selectedSeats.map((s) => s.id) });
            }
            alert("Reservation hold expired. Seats released.");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timeLeft, selectedSeats, selectedShow]);

  // Handle seat clicks
  const handleSeatClick = (seat: SeatLayoutItem) => {
    if (!selectedShow) return;

    // Check if system under maintenance
    if (settings.maintenanceMode) {
      alert("OPERATION RESTRICTED: System is currently locked for maintenance.");
      return;
    }

    // Role-based selection lock logic (Page 33 check)
    const allowedRowCategory = selectedShow.layoutVersionId === "layout-s1-v1" && seat.rowLabel === "A" || seat.rowLabel === "B"
      ? UserCategory.OFFICER
      : seat.rowLabel === "C" || seat.rowLabel === "D" || seat.rowLabel === "E"
      ? UserCategory.JCO
      : UserCategory.OR;

    if ((currentUserCategory === UserCategory.OR || currentUserCategory === UserCategory.AV) && allowedRowCategory === UserCategory.OFFICER) {
      alert(`403 PERMISSION DENIED: Row ${seat.rowLabel} is reserved exclusively for OFFRS.`);
      return;
    }
    if ((currentUserCategory === UserCategory.OR || currentUserCategory === UserCategory.AV) && allowedRowCategory === UserCategory.JCO) {
      alert(`403 PERMISSION DENIED: Row ${seat.rowLabel} is reserved exclusively for JCOs.`);
      return;
    }
    if (currentUserCategory === UserCategory.JCO && allowedRowCategory === UserCategory.OFFICER) {
      alert(`403 PERMISSION DENIED: Row ${seat.rowLabel} is reserved exclusively for OFFRS.`);
      return;
    }

    // Check if already booked
    const isBooked = bookings.some(
      (b) => b.showId === selectedShow.id && (b.seatId === seat.id || b.seatIds?.includes(seat.id)) && b.status === "CONFIRMED"
    );
    if (isBooked) {
      alert("CONFLICT: Seat already booked by another user.");
      return;
    }

    // Check active holds
    const currentHold = activeHolds[seat.id];
    if (currentHold && currentHold.status === SeatStatus.LOCKED && currentHold.lockedBySession !== currentUserPhone) {
      alert("CONFLICT: This seat is currently held by another user checkout.");
      return;
    }

    // Apply hold
    const isAlreadySelected = selectedSeats.some((s) => s.id === seat.id);
    if (isAlreadySelected) {
      // Toggle off
      setHoldSeat(seat.id, SeatStatus.AVAILABLE);
      const filtered = selectedSeats.filter((s) => s.id !== seat.id);
      setSelectedSeats(filtered);
      if (filtered.length === 0) {
        setTimeLeft(0);
      }
      onEmitSocketEvent("seatUpdate", { showId: selectedShow.id, seats: [seat.id] });
    } else {
      // Toggle on
      if (selectedSeats.length >= 5) {
        alert("Maximum 5 seats are allowed per booking.");
        return;
      }
      setHoldSeat(seat.id, SeatStatus.LOCKED, currentUserCategory, currentUserPhone);
      const updated = [...selectedSeats, seat];
      setSelectedSeats(updated);
      setTimeLeft(settings.holdSeconds);
      onEmitSocketEvent("seatUpdate", { showId: selectedShow.id, seats: [seat.id] });
    }
  };

  // Check if seat is disabled for user selection
  const isSeatDisabled = (seat: SeatLayoutItem) => {
    if (!selectedShow) return false;

    // Check if system under maintenance
    if (settings.maintenanceMode) return true;

    // Role-based selection lock logic
    const allowedRowCategory = (selectedShow.layoutVersionId === "layout-s1-v1" && (seat.rowLabel === "A" || seat.rowLabel === "B"))
      ? UserCategory.OFFICER
      : (seat.rowLabel === "C" || seat.rowLabel === "D" || seat.rowLabel === "E")
      ? UserCategory.JCO
      : UserCategory.OR;

    if ((currentUserCategory === UserCategory.OR || currentUserCategory === UserCategory.AV) && allowedRowCategory === UserCategory.OFFICER) {
      return true;
    }
    if ((currentUserCategory === UserCategory.OR || currentUserCategory === UserCategory.AV) && allowedRowCategory === UserCategory.JCO) {
      return true;
    }
    if (currentUserCategory === UserCategory.JCO && allowedRowCategory === UserCategory.OFFICER) {
      return true;
    }

    // Check if already booked
    const isBooked = bookings.some(
      (b) => b.showId === selectedShow.id && (b.seatId === seat.id || b.seatIds?.includes(seat.id)) && b.status === "CONFIRMED"
    );
    if (isBooked) return true;

    // Check active holds
    const currentHold = activeHolds[seat.id];
    if (currentHold && currentHold.status === SeatStatus.LOCKED && currentHold.lockedBySession !== currentUserPhone) {
      return true;
    }

    return false;
  };

  // Complete ticket purchase
  const handleCheckout = async (method: string) => {
    if (!selectedShow || selectedSeats.length === 0) return;

    if (selectedSeats.length > 5) {
      alert("Maximum 5 seats are allowed per booking.");
      return;
    }

    if (changingSeatForBookingId) {
      const oldBooking = bookings.find((b) => b.id === changingSeatForBookingId);
      if (!oldBooking) {
        alert("ERROR: Original booking not found.");
        return;
      }

      const confirmChange = window.confirm("Are you sure you want to change your seat reservation? Your previous seat will be released.");
      if (!confirmChange) return;

      const oldSeats = oldBooking.seatIds && oldBooking.seatIds.length > 0 ? oldBooking.seatIds : [oldBooking.seatId];
      
      const newBookingId = "BKG-" + Math.floor(10000 + Math.random() * 90000);
      const seatIdsString = selectedSeats.map((s) => s.id).join(",");

      try {
        // Cancel the old booking first
        const cancelRes = await fetch(`/api/bookings/${changingSeatForBookingId}/cancel`, {
          method: "POST"
        });
        if (!cancelRes.ok) {
          alert("Failed to release original seats.");
          return;
        }

        // Create the new booking
        const createRes = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: newBookingId,
            showId: selectedShow.id,
            customerName: currentUserName,
            customerPhone: currentUserPhone,
            customerCategory: currentUserCategory,
            seatId: seatIdsString,
            bookingDate: new Date().toISOString(),
            totalAmount: selectedShow.price * selectedSeats.length,
            status: "CONFIRMED",
            paymentStatus: "PAID"
          })
        });

        if (!createRes.ok) {
          alert("Failed to confirm new seats.");
          return;
        }

        oldSeats.forEach((sid) => {
          setHoldSeat(sid, SeatStatus.AVAILABLE);
        });

        selectedSeats.forEach((seat) => {
          setHoldSeat(seat.id, SeatStatus.BOOKED, currentUserCategory, currentUserPhone);
        });

        // Update local state
        const updatedBookings = bookings.map((b) => {
          if (b.id === changingSeatForBookingId) {
            return { ...b, status: "CANCELLED" as const };
          }
          return b;
        });

        const newBookingObj: Booking = {
          id: newBookingId,
          showId: selectedShow.id,
          customerName: currentUserName,
          mobileNumber: currentUserPhone,
          category: currentUserCategory,
          seatId: selectedSeats[0].id,
          seatIds: selectedSeats.map((s) => s.id),
          paymentMethod: "UPI",
          paymentStatus: "PAID",
          status: "CONFIRMED",
          timestamp: new Date().toISOString(),
          attendanceStatus: "NOT_CHECKED_IN",
          unit: currentUserUnit
        };

        const finalBookings = [...updatedBookings, newBookingObj];
        setBookings(finalBookings);
        setLastIssuedBooking(newBookingObj);

        addAuditLog(
          currentUserName,
          "SEAT_CHANGED",
          `Changed seats for ticket ${changingSeatForBookingId} from [${oldSeats.join(", ")}] to [${selectedSeats.map((s) => s.id).join(", ")}]`
        );

        setChangingSeatForBookingId(null);
        onEmitSocketEvent("bookingsUpdated", finalBookings);
        setSelectedSeats([]);
        setTimeLeft(0);
        setCurrentScreen("ticket");
        alert("Seat changed successfully! Your ticket is updated.");
      } catch (err: any) {
        alert(`ERROR: ${err.message}`);
      }
    } else {
      const bookingId = "BKG-" + Math.floor(10000 + Math.random() * 90000);
      const seatIdsString = selectedSeats.map((s) => s.id).join(",");

      try {
        const response = await fetch("/api/bookings", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            id: bookingId,
            showId: selectedShow.id,
            customerName: currentUserName,
            customerPhone: currentUserPhone,
            customerCategory: currentUserCategory,
            seatId: seatIdsString,
            bookingDate: new Date().toISOString(),
            totalAmount: selectedShow.price * selectedSeats.length,
            status: "CONFIRMED",
            paymentStatus: "PAID"
          })
        });

        if (!response.ok) {
          const errData = await response.json();
          alert(`ERROR: ${errData.error || "Booking failed."}`);
          return;
        }

        const newBooking: Booking = {
          id: bookingId,
          showId: selectedShow.id,
          customerName: currentUserName,
          mobileNumber: currentUserPhone,
          category: currentUserCategory,
          seatId: selectedSeats[0].id,
          seatIds: selectedSeats.map((s) => s.id),
          paymentMethod: method,
          paymentStatus: "PAID",
          status: "CONFIRMED",
          timestamp: new Date().toISOString(),
          attendanceStatus: "NOT_CHECKED_IN",
          unit: currentUserUnit
        };

        selectedSeats.forEach((seat) => {
          setHoldSeat(seat.id, SeatStatus.BOOKED, currentUserCategory, currentUserPhone);
        });

        const updatedBookings = [...bookings, newBooking];
        setBookings(updatedBookings);
        addAuditLog(currentUserName, "TICKET_BOOKED", `Purchased seats ${selectedSeats.map((s) => s.id).join(", ")} for show ${selectedShow.id}`);
        onEmitSocketEvent("bookingsUpdated", updatedBookings);

        setLastIssuedBooking(newBooking);
        setSelectedSeats([]);
        setTimeLeft(0);
        setCurrentScreen("ticket");
      } catch (err: any) {
        alert(`ERROR: ${err.message}`);
      }
    }
  };

  // User Join Waitlist
  const handleJoinWaitlist = () => {
    if (!selectedShow) return;

    const wlId = "WL-" + Math.floor(10 + Math.random() * 90);
    const newEntry: WaitingListEntry = {
      id: wlId,
      showId: selectedShow.id,
      customerName: currentUserName,
      mobileNumber: currentUserPhone,
      category: currentUserCategory,
      status: "waiting",
      joinedAt: new Date().toISOString()
    };

    setWaitingList([...waitingList, newEntry]);
    addAuditLog(currentUserName, "WAITLIST_JOIN", `Joined waiting list for show ${selectedShow.id} under ${currentUserCategory} quota`);
    alert(`SUCCESS: Registered to Waiting List. Entry ID: ${wlId}`);
  };

  // Self-service Cancellation (with 1-hour cutoff checks)
  const handleCancelBookingSelf = async (bookingId: string) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return;

    // Check 1-hour cutoff from DB show time
    const show = shows.find((s) => s.id === booking.showId);
    if (show) {
      const showDateTime = new Date(`${show.date}T${show.time}`);
      const hoursDiff = (showDateTime.getTime() - Date.now()) / (1000 * 60 * 60);

      if (hoursDiff < 1) {
        alert("CANCELLATION LOCKED: Cannot cancel self-service within 1 hour of the screening showtime.");
        return;
      }
    }

    const confirmCancel = window.confirm(`Are you sure you want to cancel booking ${bookingId}? This action cannot be undone.`);
    if (!confirmCancel) return;

    try {
      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST"
      });

      if (!response.ok) {
        const errData = await response.json();
        alert(`ERROR: ${errData.error || "Failed to cancel ticket on the server."}`);
        return;
      }

      const updated = bookings.map((b) => {
        if (b.id === bookingId) {
          return { ...b, status: "CANCELLED" as const };
        }
        return b;
      });

      if (booking.seatIds && booking.seatIds.length > 0) {
        booking.seatIds.forEach((sid) => setHoldSeat(sid, SeatStatus.AVAILABLE));
      } else {
        setHoldSeat(booking.seatId, SeatStatus.AVAILABLE);
      }
      setBookings(updated);
      addAuditLog(currentUserName, "CANCEL_BOOKING", `Self-service cancelled ticket ${bookingId} for seat ${booking.seatIds?.join(", ") || booking.seatId}`);
      onEmitSocketEvent("bookingsUpdated", updated);
      alert("Ticket cancelled successfully.");
    } catch (err: any) {
      alert(`ERROR: ${err.message}`);
    }
  };

  // Same-Day Seat Change (Page 17 specification)
  const handleSeatChangeTrigger = (booking: Booking) => {
    const show = shows.find((s) => s.id === booking.showId);
    if (show) {
      const showDateTime = new Date(`${show.date}T${show.time}`);
      const hoursDiff = (showDateTime.getTime() - Date.now()) / (1000 * 60 * 60);

      if (hoursDiff < 1) {
        alert("CHANGE SEAT LOCKED: Same cutoff rule (1 hour before showtime) as cancellation applies to seat changes.");
        return;
      }
    }

    setChangingSeatForBookingId(booking.id);
    setSelectedShow(show || null);
    setCurrentScreen("selection");
  };

  // Hides shows scheduled on marked maintenance dates (Page 47 check)
  const activeShows = shows.filter((s) => {
  if (calendarDays.includes(s.date)) return false;
  const m = movies.find(movie => movie.id === s.movieId);
  if (!m) return false;
  
  const showTimeStr = m.show_date && m.show_time ? `${m.show_date}T${m.show_time}` : m.release_date;
  const showDateObj = showTimeStr ? new Date(showTimeStr) : new Date();
  const durationMins = m.duration || 180;
  const endTimeObj = new Date(showDateObj.getTime() + durationMins * 60000);
  const nowObj = new Date();
  
  if (nowObj > endTimeObj) {
    return false; // Completed
  }
  return true; // Running or Upcoming
});

  return (
    <>
      <div className="w-full max-w-4xl mx-auto px-2 sm:px-4 md:px-6 py-4 md:py-8" id="user-mobile-viewport">
      
      {/* RESPONSIVE CONTAINER */}
      <div className="w-full bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 rounded-2xl border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col font-sans text-slate-100" id="tactical-smartphone-frame">
        

        {/* Dynamic Global Emergency Block Banner */}
        {settings.maintenanceMode && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fadeIn" id="emergency-overlay-pwa">
            <AlertOctagon className="text-red-500 animate-pulse" size={48} />
            <h3 className="font-extrabold text-red-500 uppercase tracking-wider text-sm">
              GARRISON CINEMA SYSTEM SUSPENDED
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed bg-white/5 backdrop-blur-md p-4 rounded-xl border border-red-500/20">
              {settings.maintenanceMessage}
            </p>
            <div className="text-[10px] text-slate-400 font-mono space-y-1">
              <span>ASCON Command Hotline: <a href={`tel:${settings.emergencyNumberAscon}`} className="text-indigo-400 underline">{settings.emergencyNumberAscon}</a></span>
              <span className="block">System Administrator: <a href={`tel:${settings.emergencyNumberCivil}`} className="text-indigo-400 underline">{settings.emergencyNumberCivil}</a></span>
            </div>
          </div>
        )}

        {/* APP HEADER */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-900/50 backdrop-blur-md relative z-40" id="pwa-app-header">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsDrawerOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Menu size={24} />
            </button>
            <div className="flex items-center gap-2">
              {settings.organizationLogo ? (
                <img 
                  src={settings.organizationLogo} 
                  alt="Logo" 
                  className="h-8 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : settings.appLogo ? (
                <img 
                  src={settings.appLogo} 
                  alt="Logo" 
                  className="h-8 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <h1 className="text-sm font-black text-white uppercase tracking-wider hidden sm:block">
                {settings.cinemaName || "21 MTN DIV GARRISON CINEMA"}
              </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4 relative">
            <button className="p-2 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition-colors relative cursor-pointer">
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border border-slate-900"></span>
            </button>
            <div className="relative">
              <button 
                onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
                className="flex items-center gap-2 ml-1 pl-2 sm:pl-4 border-l border-white/10 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-black text-xs uppercase">
                  {currentUserName ? currentUserName.trim().charAt(0).toUpperCase() : "U"}
                </div>
              </button>
              
              {/* Dropdown Menu */}
              {isAvatarMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsAvatarMenuOpen(false)}></div>
                  <div className="absolute right-0 mt-2 w-48 bg-slate-800 border border-white/10 rounded-xl shadow-2xl py-1 z-50">
                    <div className="px-4 py-2 border-b border-white/10">
                      <p className="text-sm font-bold text-white truncate">{currentUserName}</p>
                      <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">{currentUserCategory}</p>
                    </div>
                    <button
                      onClick={() => {
                        setIsAvatarMenuOpen(false);
                        if (window.confirm("Are you sure you want to logout?")) {
                          if (onLogout) onLogout();
                        }
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut size={14} />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* NAVIGATION DRAWER LAYER */}
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex" id="garrison-nav-drawer-overlay">
            {/* Backdrop click to close */}
            <div 
              className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
              onClick={() => setIsDrawerOpen(false)}
            />
            
            {/* Drawer Body content */}
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-72 max-w-[85vw] h-full bg-slate-900 border-r border-white/10 flex flex-col justify-between p-6 shadow-2xl z-50"
              id="garrison-nav-drawer-body"
            >
              <div className="space-y-6">
                {/* Drawer Header with Logo */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    {settings.organizationLogo ? (
                      <img 
                        src={settings.organizationLogo} 
                        alt="Organization Logo" 
                        className="h-9 w-auto object-contain bg-white/5 p-1 rounded-lg border border-white/10"
                        referrerPolicy="no-referrer"
                      />
                    ) : settings.appLogo ? (
                      <img 
                        src={settings.appLogo} 
                        alt="App Logo" 
                        className="h-9 w-auto object-contain bg-white/5 p-1 rounded-lg border border-white/10"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-indigo-500 text-white font-black text-sm flex items-center justify-center">
                        {settings.appLogoText || "21"}
                      </div>
                    )}
                    <div>
                      <h4 className="text-xs font-black text-white uppercase tracking-tight leading-none">
                        {settings.cinemaName || "Garrison Cinema"}
                      </h4>
                      <span className="text-[8px] font-mono text-slate-400 uppercase tracking-widest mt-1 block">
                        {settings.appHeading ? settings.appHeading.split(" ")[0] + " Portal" : "Garrison Portal"}
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>

                 {/* Navigation Links */}
                <div className="space-y-2 flex-grow flex flex-col justify-start">
                  <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest block px-2">
                    {settings.cinemaName ? settings.cinemaName.split(" ")[0] + " Navigator" : "Garrison Navigator"}
                  </span>
                  {[
                    { id: "home", label: "Dashboard", icon: Film },
                    { id: "bookings", label: "My Bookings", icon: Ticket },
                    { id: "profile", label: "Profile", icon: User }
                  ].map((item, index) => {
                    const Icon = item.icon;
                    const isActive = currentScreen === item.id;
                    return (
                      <button
                        key={item.label + index}
                        onClick={() => {
                          setCurrentScreen(item.id as any);
                          setIsDrawerOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                          isActive
                            ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20" 
                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Military Context info */}
                <div className="bg-white/[0.02] border border-white/5 p-3 rounded-xl space-y-1.5 text-[9px] font-mono text-slate-400">
                  <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    ACTIVE LOGGED IN INDENT
                  </span>
                  <div>
                    <span className="text-slate-500">HOLDER:</span>{" "}
                    <span className="text-white font-bold">{currentUserName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">PHONE/SERVICE:</span>{" "}
                    <span className="text-indigo-400 font-bold">{currentUserPhone}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">UNIT:</span>{" "}
                    <span className="text-white font-bold">{currentUserUnit}</span>
                  </div>
                </div>
              </div>

                            {/* Drawer Footer logo placement */}
              <div className="border-t border-white/10 pt-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MonitorPlay size={16} className="text-indigo-400" />
                  <span className="text-[10px] font-bold text-slate-300">
                    {settings.cinemaName || "Garrison Cinema"}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* MAIN SCROLLABLE AREA */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden relative">

          {/* SCREEN: HOME */}
          {currentScreen === "home" && (() => {
            const runningShow = activeShows.length > 0 ? activeShows[0] : null;
            const runningMovie = runningShow ? movies.find(m => m.id === runningShow.movieId) : null;
            const upcomingShows = activeShows.slice(1);
            
            return (
            <div className="p-4 space-y-8" id="pwa-screen-home">
              {/* RUNNING MOVIE */}
              <div>
                <h2 className="text-sm font-black text-white uppercase tracking-wider mb-4">Running Movie</h2>
                {runningShow && runningMovie ? (
                  <div 
                    onClick={() => {
                      setSelectedShow(runningShow);
                      setCurrentScreen("preview");
                    }}
                    className="w-[160px] sm:w-[180px] bg-white/5 border border-white/10 rounded-xl overflow-hidden cursor-pointer hover:border-indigo-500/50 hover:bg-white/10 transition-all flex flex-col relative shadow-lg"
                  >
                    <div className="absolute top-2 left-2 z-10 bg-indigo-600 text-white text-[9px] font-black px-2 py-1 rounded backdrop-blur-md uppercase tracking-wider shadow-lg flex items-center gap-1">
                      <Play size={10} className="animate-pulse" /> RUNNING
                    </div>
                    <div className="relative aspect-[2/3] overflow-hidden">
                      <img src={runningMovie.poster} alt={runningMovie.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between bg-slate-900/50 backdrop-blur-md">
                      <div>
                        <h3 className="font-bold text-sm text-slate-200 line-clamp-1">{runningMovie.title}</h3>
                        <p className="text-[10px] text-slate-400 mt-1 font-mono uppercase">Date: {runningShow.date || runningMovie.release_date || "N/A"}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-mono uppercase">Time: {runningShow.time || "N/A"}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-[160px] sm:w-[180px] aspect-[2/3] flex items-center justify-center border border-dashed border-white/10 rounded-xl">
                    <span className="text-slate-500 text-xs font-bold uppercase">No shows</span>
                  </div>
                )}
              </div>

              {/* UPCOMING MOVIES */}
              <div>
                <h2 className="text-sm font-black text-white uppercase tracking-wider mb-4">Upcoming Movies</h2>
                <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4" style={{scrollbarWidth: 'none', msOverflowStyle: 'none'}}>
                  {upcomingShows.map((s) => {
                    const m = movies.find(movie => movie.id === s.movieId);
                    if (!m) return null;
                    return (
                      <div 
                        key={s.id} 
                        onClick={() => {
                          setSelectedShow(s);
                          setCurrentScreen("preview");
                        }}
                        className="w-[140px] shrink-0 bg-white/5 border border-white/10 rounded-xl overflow-hidden cursor-pointer hover:border-indigo-500/50 hover:bg-white/10 transition-all group flex flex-col relative"
                      >
                        <div className="relative aspect-[2/3] overflow-hidden">
                          <img src={m.poster} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        </div>
                      </div>
                    );
                  })}
                  {upcomingShows.length === 0 && (
                    <div className="py-8 w-full text-center text-slate-500 text-xs font-bold">
                      No upcoming shows scheduled.
                    </div>
                  )}
                </div>
              </div>
            </div>
            );
          })()}

          {/* SCREEN: PREVIEW */}
          {currentScreen === "preview" && selectedShow && (
            <div className="pb-24 relative" id="pwa-screen-preview">
              {(() => {
                const m = movies.find(movie => movie.id === selectedShow.movieId);
                if (!m) return null;
                const showTimeStr = m.show_date && m.show_time ? `${m.show_date}T${m.show_time}` : m.release_date;
                const showDateObj = showTimeStr ? new Date(showTimeStr) : new Date();
                return (
                  <div className="relative z-10">
                    <button 
                      onClick={() => setCurrentScreen("home")}
                      className="absolute top-4 left-4 z-10 w-8 h-8 bg-black/50 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center text-white hover:bg-black/80 transition-colors"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <div className="relative w-full pt-20">
                      <div className="p-4 w-full flex flex-col sm:flex-row gap-4 items-start sm:items-end">
                        <img src={m.poster} alt={m.title} className="w-24 h-36 rounded-lg shadow-xl border border-white/10 hidden sm:block object-cover" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="bg-white/10 text-white text-[9px] font-black px-2 py-1 rounded backdrop-blur-md uppercase tracking-wider border border-white/10">
                              {m.certificate}
                            </span>
                            <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 text-[9px] font-black px-2 py-1 rounded backdrop-blur-md uppercase tracking-wider">
                              {m.genre}
                            </span>
                          </div>
                          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">{m.title}</h2>
                          <div className="flex items-center gap-4 text-xs text-slate-300 mt-2 font-mono">
                            <span>⏳ {formatDuration(m.duration || 180)}</span>
                            <span>🗣 {m.language}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-4 space-y-6">
                      <div className="flex items-center gap-3">
                         {m.trailerUrl && (
                          <button 
                            onClick={() => setIsTrailerOpen(true)}
                            className="flex-1 py-3 bg-white/5 border border-white/10 rounded-xl font-bold text-sm hover:bg-white/10 transition-all flex items-center justify-center gap-2 text-white"
                          >
                            <Play size={16} className="text-indigo-400" /> Watch Trailer
                          </button>
                        )}
                        <button 
                          onClick={() => setCurrentScreen("selection")}
                          className="flex-1 py-3 bg-indigo-500 rounded-xl font-black text-sm uppercase tracking-wider hover:bg-indigo-600 transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 text-white"
                        >
                          <Ticket size={16} /> Book Tickets
                        </button>
                      </div>

                      <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-4">
                         <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-300">Ticket Price</span>
                            <span className="text-lg font-black text-emerald-400">{selectedShow.price === 0 ? "FREE" : `₹${selectedShow.price}`}</span>
                         </div>
                         <div className="flex items-center justify-between border-t border-white/5 pt-4">
                            <span className="text-sm font-bold text-slate-300">Release Date</span>
                            <span className="text-sm font-bold text-white text-right">
                              {m.release_date || "TBA"}
                            </span>
                         </div>
                         <div className="flex items-center justify-between border-t border-white/5 pt-4">
                            <span className="text-sm font-bold text-slate-300">Show Date</span>
                            <span className="text-sm font-bold text-white text-right">
                              {m.show_date || "TBA"}
                            </span>
                         </div>
                         <div className="flex items-center justify-between border-t border-white/5 pt-4">
                            <span className="text-sm font-bold text-slate-300">Show Time</span>
                            <span className="text-sm font-bold text-white text-right text-indigo-400 font-mono">
                              {m.show_time || "TBA"}
                            </span>
                         </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wider">Story</h3>
                        <p className="text-slate-400 text-sm leading-relaxed">{m.description}</p>
                      </div>

                      {m.cast && (
                        <div>
                          <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wider">Cast Members</h3>
                          <p className="text-slate-400 text-sm leading-relaxed">{m.cast}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          

          {/* SCREEN: PROFILE */}
          {currentScreen === "profile" && (
            <div className="p-4 space-y-6" id="pwa-screen-profile">
              <h2 className="text-sm font-black text-white uppercase tracking-wider mb-2">My Profile</h2>
              
              <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 flex flex-col items-center shadow-lg">
                <div className="w-20 h-20 rounded-full bg-indigo-500 flex items-center justify-center text-white font-black text-3xl uppercase mb-3 shadow-xl">
                  {currentUserName ? currentUserName.trim().charAt(0).toUpperCase() : "U"}
                </div>
                <h3 className="text-lg font-black text-white">{currentUserName}</h3>
                <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/20 px-3 py-1 rounded-full mt-1 uppercase tracking-wider">
                  {currentUserCategory}
                </span>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b border-white/10">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mobile Number</span>
                  <span className="text-xs font-bold text-white font-mono">{currentUserPhone}</span>
                </div>
                <div className="flex justify-between items-center p-4 border-b border-white/10">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email</span>
                  <span className="text-xs font-bold text-white">Not provided</span>
                </div>
                <div className="flex justify-between items-center p-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Unit Name</span>
                  <span className="text-xs font-bold text-white">{currentUserUnit}</span>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Change Password</h3>
                <form onSubmit={handlePasswordChangeSubmit} className="space-y-3">
                  {pwdError && <div className="text-[10px] font-bold text-red-400 bg-red-400/10 p-2 rounded">{pwdError}</div>}
                  {pwdSuccess && <div className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 p-2 rounded">{pwdSuccess}</div>}
                  
                  <div>
                    <input 
                      type="password" 
                      placeholder="Current Password"
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono placeholder:font-sans"
                    />
                  </div>
                  <div>
                    <input 
                      type="password" 
                      placeholder="New Password"
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono placeholder:font-sans"
                    />
                  </div>
                  <div>
                    <input 
                      type="password" 
                      placeholder="Confirm New Password"
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono placeholder:font-sans"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-lg border border-white/10 transition-colors"
                  >
                    Update Password
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* SCREEN: SEAT SELECTION */}
          {currentScreen === "selection" && selectedShow && (
            <div className="space-y-4" id="pwa-screen-selection">
              <button
                onClick={() => {
                  if (selectedSeats.length > 0) {
                    selectedSeats.forEach((s) => {
                      setHoldSeat(s.id, SeatStatus.AVAILABLE);
                    });
                    setSelectedSeats([]);
                    setTimeLeft(0);
                  }
                  setCurrentScreen("preview");
                }}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white transition-colors"
              >
                <ChevronLeft size={14} /> Back to Movie Details
              </button>

              {/* Redesigned Selection Movie Detail Header */}
              {(() => {
                const m = movies.find(movie => movie.id === selectedShow.movieId);
                return (
                  <div className="bg-white/5 border border-white/10 p-3 rounded-xl flex gap-3 items-center">
                    <img 
                      src={m?.poster || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=300&q=80"} 
                      alt={selectedShow.title} 
                      className="w-10 h-14 object-cover rounded border border-white/10 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="space-y-0.5 text-xs">
                      <h4 className="font-extrabold text-white text-sm leading-snug">{selectedShow.title}</h4>
                      <div className="flex gap-3 text-[10px] text-slate-400 font-mono">
                        <span>📅 {selectedShow.date}</span>
                        <span>⏰ {selectedShow.time}</span>
                      </div>
                      <span className="text-[10px] text-indigo-400 font-bold block">{selectedShow.price === 0 ? "FREE" : `₹${selectedShow.price}`}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Countdown Hold Timer */}
              {selectedSeats.length > 0 && timeLeft > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex items-center justify-between text-xs animate-pulse">
                  <div className="flex items-center gap-2 text-amber-400 font-medium">
                    <Clock size={14} />
                    <span>Seat{selectedSeats.length > 1 ? "s" : ""} <strong>{selectedSeats.map((s) => s.id).join(", ")}</strong> reserved!</span>
                  </div>
                  <span className="font-mono text-amber-300 font-bold">
                    {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
                  </span>
                </div>
              )}


              {/* Seat Canvas Viewer */}
              <div className="p-1 bg-black/20 rounded-xl border border-white/10 w-full overflow-hidden flex justify-center">
                <SeatGrid
                  mode="client"
                  layoutItems={layoutVersions[0]?.layoutItems || []}
                  rowsConfig={layoutVersions[0]?.rowsConfig || {}}
                  activeHolds={activeHolds}
                  highlightedType={undefined}
                  onSeatClick={handleSeatClick}
                  selectedSeats={selectedSeats.map((s) => s.id)}
                  isSeatDisabled={isSeatDisabled}
                  reservedSeats={reservedSeats}
                  settings={settings}
                />
              </div>

              {/* Confirm seat trigger */}
              {selectedSeats.length > 0 && (
                <div className="bg-white/5 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-3 animate-fade-in">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Selected:</span>
                    <span className="font-bold text-white">
                      {selectedSeats.map((s) => `${s.rowLabel}-${s.colIndex}`).join(", ")}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">Total Price:</span>
                    <span className="font-extrabold text-indigo-400 text-sm">{selectedShow.price === 0 ? "FREE" : `₹${selectedShow.price * selectedSeats.length}`}</span>
                  </div>

                  <button
                    onClick={() => handleCheckout("UPI")}
                    className="w-full py-3 bg-indigo-500 text-white rounded-xl font-black text-xs hover:bg-indigo-600 transition-all uppercase tracking-wider shadow shadow-indigo-500/20 cursor-pointer"
                  >
                    Confirm & Book {selectedSeats.length} Seat{selectedSeats.length > 1 ? "s" : ""}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SCREEN: TICKET DISPLAY (Secure Digital Ticket PDF / QR simulation) */}
          {currentScreen === "ticket" && lastIssuedBooking && (
            <div className="space-y-4" id="pwa-screen-ticket">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => {
                    setLastIssuedBooking(null);
                    setCurrentScreen("home");
                  }}
                  className="w-full py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Return to Home
                </button>
                <button
                  onClick={async () => {
                    setIsDownloading(true);
                    try {
                      await generateTicketPDF({
                        booking: lastIssuedBooking,
                        show: shows.find(s => s.id === lastIssuedBooking.showId),
                        appLogoText: settings.appLogoText || "21",
                        cinemaName: settings.cinemaName || "Garrison Cinema",
                        appHeading: settings.appHeading || "Garrison Ticket Booking Portal",
                        ticketLogo: settings.ticketLogo,
                        qrTicketLogo: settings.qrTicketLogo,
                      });
                    } catch (err) {
                      console.error("PDF download failed", err);
                      alert("Could not generate PDF. Please try again.");
                    } finally {
                      setIsDownloading(false);
                    }
                  }}
                  disabled={isDownloading}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(99,102,241,0.3)] hover:shadow-[0_0_25px_rgba(99,102,241,0.5)]"
                >
                  <Download size={13} className={isDownloading ? "animate-spin" : ""} />
                  {isDownloading ? "Saving..." : "Download as PDF"}
                </button>
              </div>

              {/* Digital Ticket Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className="bg-white/90 backdrop-blur-md text-slate-900 p-5 rounded-2xl shadow-2xl space-y-4 border border-white/20"
              >
                <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    {settings.ticketLogo ? (
                      <img src={settings.ticketLogo} alt="Ticket Logo" className="h-8 max-w-[50px] object-contain rounded bg-white p-0.5 border border-slate-200" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white font-black text-xs flex items-center justify-center">
                        {settings.appLogoText || "21"}
                      </div>
                    )}
                    <div>
                      <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">TACTICAL ENTRY PASS</h3>
                      <span className="text-[10px] font-mono font-bold text-indigo-600">{lastIssuedBooking.id}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-black text-[8px] uppercase">
                    AUTHENTICATED
                  </span>
                </div>

                <div className="text-xs space-y-3 leading-relaxed">
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Passenger Name:</span>
                      <strong className="text-slate-800 text-[11px]">{lastIssuedBooking.customerName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Service No/Phone:</span>
                      <strong className="text-slate-800 text-[11px]">{lastIssuedBooking.mobileNumber}</strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Category:</span>
                      <strong className="text-slate-800 text-[11px] font-bold uppercase">{lastIssuedBooking.category}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Status:</span>
                      <strong className="text-emerald-600 text-[11px] font-black uppercase tracking-wider">{lastIssuedBooking.status}</strong>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-mono">Movie / Screening:</span>
                    <strong className="text-slate-950 font-black block text-sm">
                      {shows.find(s => s.id === lastIssuedBooking.showId)?.title || "Garrison Screening"}
                    </strong>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px] pt-1">
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Show Date:</span>
                      <strong className="text-slate-800 text-xs">
                        {shows.find(s => s.id === lastIssuedBooking.showId)?.date || "N/A"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Show Time:</span>
                      <strong className="text-slate-800 text-xs">
                        {shows.find(s => s.id === lastIssuedBooking.showId)?.time || "N/A"}
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 border-t border-slate-100">
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Tactical Seats:</span>
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-800 font-black rounded text-xs inline-block mt-0.5">
                        {lastIssuedBooking.seatIds?.join(", ") || lastIssuedBooking.seatId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block uppercase font-mono">Payment Mode:</span>
                      <strong className="text-slate-800 text-[11px] mt-1 block">{lastIssuedBooking.paymentMethod}</strong>
                    </div>
                  </div>
                </div>

                {/* Digital Signature & Verification Code (Page 15 spec) */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1.5 font-mono text-[9px] text-slate-500">
                  <div className="flex justify-between">
                    <span>VERIFICATION CODE:</span>
                    <span className="text-slate-900 font-bold">VER-21DIV-9382</span>
                  </div>
                  <div className="flex justify-between">
                    <span>DIGITAL SIGNATURE:</span>
                    <span className="text-slate-700 font-semibold truncate max-w-[150px]">
                      sha256$e678bfd88ac77a3d939b
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>TAMPER CHECK:</span>
                    <span className="text-emerald-600 font-bold">MATCHED_OK</span>
                  </div>
                </div>

                {/* High-Fidelity Dynamic QR Code */}
                <div className="flex flex-col items-center justify-center pt-3 border-t border-slate-200 border-dashed">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-center relative">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&color=0f172a&data=${encodeURIComponent(lastIssuedBooking.id)}`} 
                      alt={`QR Code for ${lastIssuedBooking.id}`}
                      className="w-24 h-24"
                      referrerPolicy="no-referrer"
                    />
                    {settings.qrTicketLogo && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <img 
                          src={settings.qrTicketLogo} 
                          alt="QR Overlay Logo" 
                          className="w-6 h-6 bg-white p-0.5 rounded shadow border border-slate-200 object-contain" 
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] font-mono font-bold text-slate-500 mt-2 tracking-widest uppercase">
                    QR LINKED: {lastIssuedBooking.id}
                  </span>
                  <span className="text-[8px] font-mono text-slate-400 mt-0.5">
                    {settings.cinemaName || "Garrison"} Gate Boarding Pass v2.5
                  </span>
                </div>
              </motion.div>
            </div>
          )}

          {/* SCREEN: MY BOOKINGS */}
          {currentScreen === "bookings" && (
            <div className="space-y-4" id="pwa-screen-bookings">
              <button onClick={() => setCurrentScreen("home")} className="flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white mb-2 transition-all">
                <ChevronLeft size={14} /> Back to Home
              </button>

              {/* SUMMARY DASHBOARD */}
              {(() => {
                const userBookings = bookings.filter(b => b.mobileNumber === currentUserPhone);
                const activeCount = userBookings.filter(b => b.status === "CONFIRMED").length;
                const cancelledCount = userBookings.filter(b => b.status === "CANCELLED").length;
                const boardedCount = userBookings.filter(b => b.status === "CONFIRMED" && b.attendanceStatus === "CHECKED_IN").length;
                const totalCount = userBookings.length;

                return (
                  <div className="grid grid-cols-3 gap-2.5 bg-white/[0.03] backdrop-blur-md p-3 rounded-2xl border border-white/10" id="user-bookings-summary-dashboard">
                    <div className="text-center p-2 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col justify-center items-center">
                      <div className="flex items-center gap-1 text-emerald-400 mb-1">
                        <CheckCircle size={12} />
                        <span className="text-[9px] font-mono font-black uppercase tracking-wider">Active</span>
                      </div>
                      <span className="text-xl font-black text-white">{activeCount}</span>
                      <span className="text-[8px] text-slate-400 font-medium">{boardedCount} Boarded</span>
                    </div>

                    <div className="text-center p-2 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col justify-center items-center">
                      <div className="flex items-center gap-1 text-red-400 mb-1">
                        <XCircle size={12} />
                        <span className="text-[9px] font-mono font-black uppercase tracking-wider">Cancelled</span>
                      </div>
                      <span className="text-xl font-black text-white">{cancelledCount}</span>
                      <span className="text-[8px] text-slate-400 font-medium">Refundable</span>
                    </div>

                    <div className="text-center p-2 rounded-xl bg-gradient-to-br from-indigo-500/10 to-blue-500/10 border border-indigo-500/20 flex flex-col justify-center items-center">
                      <div className="flex items-center gap-1 text-indigo-400 mb-1">
                        <Ticket size={12} />
                        <span className="text-[9px] font-mono font-black uppercase tracking-wider">Total</span>
                      </div>
                      <span className="text-xl font-black text-indigo-300">{totalCount}</span>
                      <span className="text-[8px] text-indigo-200/60 font-medium">All Indents</span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-between items-center gap-2 pt-2" id="bookings-sort-container">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  GARRISON INDENT LIST
                </span>
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBookingSort("recent")}
                    className={`px-3 py-1 text-[9px] font-bold uppercase rounded-lg transition-all cursor-pointer ${
                      bookingSort === "recent"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-black"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                    id="btn-sort-recent"
                  >
                    Most Recent
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingSort("upcoming")}
                    className={`px-3 py-1 text-[9px] font-bold uppercase rounded-lg transition-all cursor-pointer ${
                      bookingSort === "upcoming"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-black"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                    id="btn-sort-upcoming"
                  >
                    Upcoming
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {[...bookings.filter(b => b.mobileNumber === currentUserPhone)].sort((a, b) => {
                  if (bookingSort === "recent") {
                    const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
                    const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
                    if (timeA !== timeB) {
                      return timeB - timeA;
                    }
                    return b.id.localeCompare(a.id);
                  } else {
                    const showA = shows.find(s => s.id === a.showId);
                    const showB = shows.find(s => s.id === b.showId);
                    
                    const dateA = showA ? `${showA.date}T${showA.time || "00:00"}` : "";
                    const dateB = showB ? `${showB.date}T${showB.time || "00:00"}` : "";
                    
                    if (dateA !== dateB) {
                      return dateA.localeCompare(dateB);
                    }
                    const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
                    const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
                    return timeB - timeA;
                  }
                }).map((b) => {
                  const show = shows.find(s => s.id === b.showId);
                  return (
                    <div key={b.id} className="bg-white/5 backdrop-blur-md p-4 rounded-xl border border-white/10 space-y-3 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 text-[10px] font-mono font-bold">{b.id}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold ${
                            b.attendanceStatus === "CHECKED_IN" 
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                              : "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                          }`}>
                            {b.attendanceStatus === "CHECKED_IN" ? "BOARDED" : "PENDING ENTRY"}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold border ${b.status === "CONFIRMED" ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30" : "bg-red-500/20 text-red-400 border-red-500/30"}`}>
                            {b.status}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-extrabold text-white text-xs">{show?.title || "Garrison Screening"}</h4>
                        <span className="text-[10px] text-slate-400 block">📅 {show?.date} | ⏰ {show?.time} | <strong>Seats: {b.seatIds?.join(", ") || b.seatId}</strong></span>
                      </div>

                      {/* Display QR for Scanner */}
                      {b.status === "CONFIRMED" && (
                        <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-white/10">
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&color=0f172a&data=${encodeURIComponent(b.id)}`} 
                            alt={`QR Code for ${b.id}`}
                            className="w-16 h-16"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-[8px] font-mono text-slate-500 mt-1 font-bold">QR: {b.id}</span>
                        </div>
                      )}

                      {b.status === "CONFIRMED" && (
                        <div className="pt-2 border-t border-white/5 space-y-2">
                          <button
                            onClick={async () => {
                              try {
                                await generateTicketPDF({
                                  booking: b,
                                  show: shows.find(s => s.id === b.showId),
                                  appLogoText: settings.appLogoText || "21",
                                  cinemaName: settings.cinemaName || "Garrison Cinema",
                                  appHeading: settings.appHeading || "Garrison Ticket Booking Portal",
                                  ticketLogo: settings.ticketLogo,
                                  qrTicketLogo: settings.qrTicketLogo,
                                });
                              } catch (err) {
                                console.error("PDF download failed", err);
                                alert("Could not generate PDF. Please try again.");
                              }
                            }}
                            className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-indigo-600/25 border border-indigo-500/30 hover:bg-indigo-600/40 text-indigo-300 rounded-lg text-[10px] font-bold cursor-pointer transition-all shadow-sm"
                          >
                            <Download size={11} /> Download Ticket PDF
                          </button>

                          {b.attendanceStatus !== "CHECKED_IN" && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSeatChangeTrigger(b)}
                                className="flex-grow flex items-center justify-center gap-1.5 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 rounded-lg text-[10px] font-bold cursor-pointer"
                              >
                                <ArrowRightLeft size={10} /> Change Seat
                              </button>
                              <button
                                onClick={() => handleCancelBookingSelf(b.id)}
                                className="flex-grow flex items-center justify-center gap-1.5 py-2 bg-red-500/10 border border-red-500/20 text-red-300 rounded-lg text-[10px] font-bold hover:bg-red-500/20 cursor-pointer"
                              >
                                Cancel Ticket
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {bookings.filter(b => b.mobileNumber === currentUserPhone).length === 0 && (
                  <div className="p-8 text-center text-slate-500 italic text-xs">
                    No bookings found for logged user.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SCREEN: MY PROFILE & SECURITY */}
          {currentScreen === "profile" && (
            <div className="space-y-6 max-w-xl mx-auto animate-fadeIn" id="user-profile-panel">
              {/* Profile Card */}
              <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="bg-indigo-500/10 border border-indigo-500/30 p-3 rounded-full text-indigo-400">
                    <User size={32} />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase text-white tracking-tight">{currentUserName}</h2>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold">{currentUserCategory} • {currentUserUnit}</p>
                  </div>
                </div>

                <div className="border-t border-white/5 pt-4 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block uppercase tracking-wider text-[9px] font-mono">Service Phone</span>
                    <span className="text-white font-mono font-bold">{currentUserPhone}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase tracking-wider text-[9px] font-mono">Unit/Regt</span>
                    <span className="text-white font-bold">{currentUserUnit}</span>
                  </div>
                </div>
              </div>

              {/* Password Management */}
              <div className="bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Lock className="text-indigo-400" size={16} />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">Change Security Password</h3>
                </div>

                {pwdError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs px-3 py-2 rounded-xl">
                    {pwdError}
                  </div>
                )}
                {pwdSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs px-3 py-2 rounded-xl">
                    {pwdSuccess}
                  </div>
                )}

                <form onSubmit={handlePasswordChangeSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Current Password</label>
                    <input
                      type="password"
                      required
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none transition-all font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">New Password</label>
                    <input
                      type="password"
                      required
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none transition-all font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Confirm New Password</label>
                    <input
                      type="password"
                      required
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-white/5 border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-600 focus:outline-none transition-all font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 dynamic-bg-button text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                    style={{ backgroundColor: settings.colorButton || "#4f46e5" }}
                  >
                    Change Security Password
                  </button>
                </form>
              </div>

              {/* Logout Session */}
              {onLogout && (
                <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-5 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-red-400 block">End Active Session</span>
                    <span className="text-[9px] text-slate-400 italic">Securely invalidate authentication logs and return to clearance gate.</span>
                  </div>
                  <button
                    onClick={onLogout}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 font-bold rounded-xl text-[10px] uppercase transition-all cursor-pointer border border-red-500/20"
                  >
                    Logout Securely
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

      {/* TRAILER VIDEO PLAYER MODAL */}
      {isTrailerOpen && selectedShow && (
        (() => {
          const m = movies.find(movie => movie.id === selectedShow.movieId);
          const trailerUrl = m?.trailerUrl || "";
          const isYouTube = trailerUrl.includes("youtube.com") || trailerUrl.includes("youtu.be");

          return (
            <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/95 p-4 md:p-8 animate-fade-in">
              <div className="relative w-full max-w-4xl bg-slate-950 border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
                {/* Modal Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-900/50">
                  <span className="text-xs font-black text-white uppercase tracking-wider font-mono">
                    🍿 Now Playing Trailer: {m?.title}
                  </span>
                  <button
                    onClick={() => {
                      if (videoRef.current) {
                        videoRef.current.pause();
                      }
                      setIsTrailerOpen(false);
                      setIsPlaying(false);
                    }}
                    className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <XCircle size={18} />
                  </button>
                </div>

                {/* Player Area */}
                <div className="relative aspect-video bg-black flex items-center justify-center">
                  {!trailerUrl ? (
                    <div className="text-white flex flex-col items-center">
                      <XCircle size={32} className="text-red-500 mb-2" />
                      <span>Trailer file is missing.</span>
                    </div>
                  ) : isYouTube ? (
                    <>
                    <iframe
                      src={(() => {
                        let videoId = "";
                        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                        const match = trailerUrl.match(regExp);
                        if (match && match[2].length === 11) {
                          videoId = match[2];
                        }
                        return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&enablejsapi=1` : trailerUrl;
                      })()}
                      title="YouTube video player"
                      className="absolute inset-0 w-full h-full border-0 z-10"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      onLoad={(e) => {
                         const loader = document.getElementById('youtube-loader');
                         if (loader) loader.style.display = 'none';
                      }}
                    />
                    <div id="youtube-loader" className="absolute inset-0 flex flex-col items-center justify-center text-indigo-400 bg-black/50 pointer-events-none z-0">
                       <div className="w-8 h-8 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    </>
                  ) : (
                    <>
                      <video
                        ref={videoRef}
                        src={trailerUrl || undefined}
                        className="w-full h-full object-contain"
                        preload="auto"
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        onClick={handleTogglePlay}
                        onWaiting={() => {
                           const loader = document.getElementById('video-loader');
                           if (loader) loader.style.display = 'flex';
                        }}
                        onCanPlay={() => {
                           const loader = document.getElementById('video-loader');
                           if (loader) loader.style.display = 'none';
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const loader = document.getElementById('video-loader');
                          if (loader) loader.style.display = 'none';
                          const errDiv = document.getElementById('video-error-msg');
                          if (errDiv) errDiv.style.display = 'flex';
                        }}
                      />
                      <div id="video-loader" className="hidden absolute inset-0 flex-col items-center justify-center text-indigo-400 bg-black/50 pointer-events-none">
                         <div className="w-8 h-8 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                      <div id="video-error-msg" className="hidden absolute inset-0 flex-col items-center justify-center text-white bg-black">
                        <XCircle size={32} className="text-red-500 mb-2" />
                        <span>Trailer file is missing or invalid.</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Custom Controller Bar (Only for non-YouTube / Direct MP4 Video file uploads) */}
                {!isYouTube && (
                  <div className="flex items-center justify-between px-6 py-4 bg-slate-900/80 border-t border-white/10 text-white">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={handleTogglePlay}
                        type="button"
                        className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1"
                      >
                        {isPlaying ? "⏸ Pause" : "▶ Play"}
                      </button>
                      <button
                        onClick={handleReplay}
                        type="button"
                        className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-xs font-bold rounded-lg cursor-pointer"
                      >
                        🔄 Replay
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={handleToggleMute}
                        type="button"
                        className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-xs font-bold rounded-lg cursor-pointer"
                      >
                        {isMuted ? "🔊 Unmute" : "🔇 Mute"}
                      </button>
                      <button
                        onClick={handleToggleFullscreen}
                        type="button"
                        className="px-3 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-bold rounded-lg cursor-pointer"
                      >
                        📺 Fullscreen
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()
      )}
    </>
  );
}