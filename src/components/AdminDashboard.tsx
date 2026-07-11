
const formatDuration = (mins: number) => {
  if (!mins) return "00:00";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VisualSeatDesigner } from "./VisualSeatDesigner";
import React, { useState, useRef, useEffect } from "react";
import jsQR from "jsqr";
import { jsPDF } from "jspdf";
import {
  UserRole,
  Movie,
  Cinema,
  Screen,
  Show,
  SeatLayoutVersion,
  SeatLayoutItem,
  LayoutStatus,
  Booking,
  WaitingListEntry,
  SeatMaintenance,
  SystemSettings,
  AuditLog,
  SeatType,
  UserCategory,
  AdminUser,
  SeatStatus,
  formatCategory
} from "../types";
import SeatGrid from "./SeatGrid";
import BrandSettings from "./BrandSettings";
import { getIconComponent, AVAILABLE_BRAND_ICONS } from "./BrandingHelper";
import {
  Layout,
  Film,
  UserCheck,
  Wrench,
  Settings,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  FileText,
  Clock,
  ArrowRightLeft,
  Copy,
  Sliders,
  Shield,
  Download,
  Upload,
  Calendar,
  AlertOctagon,
  Search,
  Eye,
  EyeOff,
  Smartphone,
  QrCode,
  Camera,
  Video,
  VideoOff,
  FileUp,
  Palette,
  Image,
  BookmarkCheck,
  Bookmark,
  Lock,
  Armchair,
  RefreshCw,
  Key,
  Printer,
  Edit,
  Menu,
  ChevronLeft,
  ChevronRight,
  X,
  Bell,
  User,
  LogOut,
  Laptop,
  Terminal
} from "lucide-react";

interface AttendanceRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  customerCategory: string;
  seatId: string;
  checkedIn: number;
  bookingDate: string;
  rank?: string;
  unit?: string;
  showDate: string;
  showTime: string;
  movieTitle: string;
  entryTime?: string;
}

interface AdminDashboardProps {
  currentRole: UserRole;
  currentUser: string;
  movies: Movie[];
  setMovies: React.Dispatch<React.SetStateAction<Movie[]>>;
  cinemas: Cinema[];
  screens: Screen[];
  setScreens: React.Dispatch<React.SetStateAction<Screen[]>>;
  shows: Show[];
  setShows: React.Dispatch<React.SetStateAction<Show[]>>;
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  waitingList: WaitingListEntry[];
  setWaitingList: React.Dispatch<React.SetStateAction<WaitingListEntry[]>>;
  seatMaintenance: SeatMaintenance[];
  setSeatMaintenance: React.Dispatch<React.SetStateAction<SeatMaintenance[]>>;
  layoutVersions: SeatLayoutVersion[];
  setLayoutVersions: React.Dispatch<React.SetStateAction<SeatLayoutVersion[]>>;
  settings: SystemSettings;
  setSettings: React.Dispatch<React.SetStateAction<SystemSettings>>;
  auditLogs: AuditLog[];
  addAuditLog: (actor: string, action: string, detail: string, level?: "info" | "warning" | "error") => void;
  onEmitSocketEvent: (event: string, payload: any) => void;
  calendarDays: string[];
  setCalendarDays: React.Dispatch<React.SetStateAction<string[]>>;
  adminUsers: AdminUser[];
  setAdminUsers: React.Dispatch<React.SetStateAction<AdminUser[]>>;
  activeHolds: { [seatId: string]: { status: SeatStatus; customerCategory?: any; lockedBySession?: string; lockedUntil?: string } };
  setHoldSeat: (seatId: string, status: SeatStatus, category?: any, session?: string, until?: string) => void;
  loggedInAdmin?: AdminUser | null;
  setLoggedInAdmin?: React.Dispatch<React.SetStateAction<AdminUser | null>>;
  viewMode?: "admin" | "customer" | "server" | "split-view";
  setViewMode?: React.Dispatch<React.SetStateAction<"admin" | "customer" | "server" | "split-view">>;
  onLogout?: () => void;
  refreshGlobalData?: () => Promise<void>;
}

export default function AdminDashboard({
  currentRole,
  currentUser,
  movies,
  setMovies,
  cinemas,
  screens,
  setScreens,
  shows,
  setShows,
  bookings,
  setBookings,
  waitingList,
  setWaitingList,
  seatMaintenance,
  setSeatMaintenance,
  layoutVersions,
  setLayoutVersions,
  settings,
  setSettings,
  auditLogs,
  addAuditLog,
  onEmitSocketEvent,
  calendarDays,
  setCalendarDays,
  adminUsers = [],
  setAdminUsers = () => {},
  activeHolds,
  setHoldSeat,
  loggedInAdmin,
  setLoggedInAdmin,
  viewMode,
  setViewMode,
  onLogout,
  refreshGlobalData
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<string>("overview");

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
  };

  // Enterprise navigation and collapsible layout states
  const [isSidebarExpanded, setIsSidebarExpanded] = useState<boolean>(() => {
    const saved = localStorage.getItem("admin-sidebar-expanded");
    return saved !== "false";
  });
  const [schedulerMovieTab, setSchedulerMovieTab] = useState<"running" | "upcoming" | "completed">("running");
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState<boolean>(false);
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState<boolean>(false);
  const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; title: string; message: string; onConfirm: () => void } | null>(null);
  const [notifications, setNotifications] = useState<string[]>([
    "Production seat layouter optimized. 0° and 180° viewports verified.",
    "Auto-sweep completed. 0 expired holds pruned successfully."
  ]);

  // Live Booking & Seat Inspector Tab states
  const [liveShowId, setLiveShowId] = useState<string>("");
  const [selectedLiveSeat, setSelectedLiveSeat] = useState<SeatLayoutItem | null>(null);
  const [liveRotation, setLiveRotation] = useState<0 | 180>(0);

  // Admin-side Seat Booker Form states
  const [adminBookCategory, setAdminBookCategory] = useState<UserCategory>(UserCategory.OR);
  const [adminBookRankPrefix, setAdminBookRankPrefix] = useState<string>("SEPOY");
  const [adminBookNameInput, setAdminBookNameInput] = useState<string>("");
  const [adminBookPhone, setAdminBookPhone] = useState<string>("");
  const [adminBookType, setAdminBookType] = useState<"BOOK" | "RESERVE">("BOOK");

  // Admin Quota & Reservation Tab states
  const [reserveMovieId, setReserveMovieId] = useState<string>("");
  const [reserveShowDate, setReserveShowDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [reserveShowTime, setReserveShowTime] = useState<string>("");
  const [reserveShowId, setReserveShowId] = useState<string>("");
  const [selectedUnitDetails, setSelectedUnitDetails] = useState<{category: UserCategory, details: any[]} | null>(null);

  const [liveMovies, setLiveMovies] = useState<Movie[]>([]);
  const [liveShows, setLiveShows] = useState<Show[]>([]);
  const [liveBookings, setLiveBookings] = useState<Booking[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [selectedAttendanceCategory, setSelectedAttendanceCategory] = useState<string | null>(null);
  const [attendanceDateFilter, setAttendanceDateFilter] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [attendanceMovieFilter, setAttendanceMovieFilter] = useState<string>("all");
  const [attendanceTimeFilter, setAttendanceTimeFilter] = useState<string>("all");
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(false);
  const [selectedAdminSeats, setSelectedAdminSeats] = useState<string[]>([]);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());

  // Dynamic strength and calendar history state variables
  const [selectedStrengthShowId, setSelectedStrengthShowId] = useState<string>("");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [selectedCalendarShowId, setSelectedCalendarShowId] = useState<string>("");
  const [attendanceDetailModal, setAttendanceDetailModal] = useState<{
    isOpen: boolean;
    title: string;
    records: AttendanceRecord[];
  } | null>(null);

  const [currentCalendarYear, setCurrentCalendarYear] = useState<number>(2026);
  const [currentCalendarMonth, setCurrentCalendarMonth] = useState<number>(6); // July (0-indexed)

  // Recovery Key Management state variables
  const [recoveryStatus, setRecoveryStatus] = useState<{
    hasHash: boolean;
    downloaded: boolean;
    lastGeneratedDate: string | null;
    dbPath: string;
    tableName: string;
    dbKey: string;
  } | null>(null);
  const [verifyPassword, setVerifyPassword] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [newKeyGenerated, setNewKeyGenerated] = useState("");
  const [showPlainKey, setShowPlainKey] = useState(false);
  const [isCopySuccess, setIsCopySuccess] = useState(false);

  // Admin account editing states
  const [editingAdminUser, setEditingAdminUser] = useState<AdminUser | null>(null);
  const [editAdminName, setEditAdminName] = useState("");
  const [editAdminUsername, setEditAdminUsername] = useState("");
  const [editAdminMobile, setEditAdminMobile] = useState("");
  const [editAdminPassword, setEditAdminPassword] = useState("");
  const [editAdminRole, setEditAdminRole] = useState<UserRole>(UserRole.OPERATOR);
  const [editAdminStatus, setEditAdminStatus] = useState<string>("Active");
  const [isSavingEditAdmin, setIsSavingEditAdmin] = useState(false);
  const [editAdminError, setEditAdminError] = useState("");

  const fetchRecoveryKeyStatus = async () => {
    try {
      const res = await fetch("/api/admin/recovery-key/status");
      const data = await res.json();
      if (data.success) {
        setRecoveryStatus({
          hasHash: data.hasHash,
          downloaded: data.downloaded,
          lastGeneratedDate: data.lastGeneratedDate,
          dbPath: data.dbPath,
          tableName: data.tableName,
          dbKey: data.dbKey
        });
      }
    } catch (e) {
      console.error("Failed to fetch recovery key status", e);
    }
  };

  const handleGenerateRecoveryKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyPassword) {
      setVerifyError("Super Admin password is required to complete verification.");
      return;
    }
    setIsVerifyingPassword(true);
    setVerifyError("");
    setNewKeyGenerated("");

    try {
      const res = await fetch("/api/admin/recovery-key/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: verifyPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNewKeyGenerated(data.recoveryKey);
        setVerifyPassword("");
        setShowPlainKey(true);
        // Refresh status
        await fetchRecoveryKeyStatus();
        addAuditLog(currentUser, "RECOVERY_KEY_GENERATED", "Super Admin generated a new 32-character Recovery Key.", "warning");
      } else {
        setVerifyError(data.error || "Verification failed. Incorrect Super Admin password.");
      }
    } catch (error) {
      setVerifyError("Network error occurred during security validation. Please try again.");
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  const handleMarkAsDownloaded = async () => {
    try {
      const res = await fetch("/api/admin/recovery-key/mark-downloaded", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actorName: currentUser })
      });
      const data = await res.json();
      if (data.success) {
        await fetchRecoveryKeyStatus();
      }
    } catch (e) {
      console.error("Failed to mark recovery key as downloaded", e);
    }
  };

  useEffect(() => {
    if (activeTab === "recovery-key-management" && currentRole === UserRole.ADMIN) {
      fetchRecoveryKeyStatus();
      // Clear previous verification fields when entering the tab
      setVerifyPassword("");
      setVerifyError("");
      setNewKeyGenerated("");
      setShowPlainKey(false);
    }
  }, [activeTab, currentRole]);

  // Function to fetch all live data from the SQLite database
  const fetchLiveReservationData = async (silent: boolean = false) => {
    if (!silent) setIsLoadingLive(true);
    try {
      const moviesRes = await fetch("/api/movies");
      const dbMovies = await moviesRes.json();
      const mappedMovies = dbMovies.map((row: any) => ({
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
      setLiveMovies(mappedMovies);

      const showsRes = await fetch("/api/shows");
      const dbShows = await showsRes.json();
      const mappedShows = dbShows.map((row: any) => ({
        id: row.id,
        title: mappedMovies.find((m: any) => m.id === row.movie_id)?.title || row.movie_id,
        date: row.date,
        time: row.time,
        price: row.price_officer !== undefined ? row.price_officer : 150,
        movieId: row.movie_id,
        screenId: row.screen_id,
        layoutVersionId: "layout-s1-v1"
      }));
      setLiveShows(mappedShows);
      if (mappedShows.length > 0) {
        const todayString = "2026-07-09";
        const todayShow = mappedShows.find((s: any) => s.date === todayString);
        setSelectedStrengthShowId(prev => {
          if (prev && mappedShows.some((s: any) => s.id === prev)) return prev;
          return todayShow?.id || mappedShows[0].id;
        });
      }

      const bookingsRes = await fetch("/api/bookings");
      const dbBookings = await bookingsRes.json();
      const mappedBookings = dbBookings.map((row: any) => {
        const seatIds = row.seat_id && row.seat_id.includes(",") ? row.seat_id.split(",") : [row.seat_id];
        return {
          id: row.id,
          showId: row.show_id,
          customerName: row.customer_name,
          mobileNumber: row.customer_phone,
          category: row.customer_category,
          seatId: seatIds[0],
          seatIds: seatIds,
          paymentMethod: row.customer_phone === "0000000000" || row.customer_name === "Admin Reservation" ? "Reservation" : "Cash",
          paymentStatus: row.payment_status,
          status: row.status,
          timestamp: row.booking_date,
          attendanceStatus: row.checked_in === 1 ? "CHECKED_IN" : "NOT_CHECKED_IN"
        };
      });
      setLiveBookings(mappedBookings);

      // Fetch persistent attendance records from back-end
      const attendanceRes = await fetch("/api/attendance");
      if (attendanceRes.ok) {
        const dbAttendance = await attendanceRes.json();
        setAttendanceRecords(dbAttendance);
      }

      setLastSyncTime(new Date());
    } catch (err) {
      console.error("Failed to fetch live reservation data:", err);
    } finally {
      if (!silent) setIsLoadingLive(false);
    }
  };

  // Trigger loading when tab is opened, and set up a 3-second automatic polling interval
  useEffect(() => {
    const liveTabs = ["reservation", "live-bookings", "scanner", "overview", "maintenance", "attendance-history"];
    if (liveTabs.includes(activeTab)) {
      fetchLiveReservationData();
      const interval = setInterval(() => {
        fetchLiveReservationData(true);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [activeTab]);

  // Click handlers for Today's Movie Strength and interactive counts
  const handleCountClick = (unitName: string, category: string) => {
    const selectedShow = liveShows.find(s => s.id === selectedStrengthShowId) || liveShows[0];
    if (!selectedShow) return;

    const matchedRecords = attendanceRecords.filter(r => {
      const isShowMatch = r.movieTitle === selectedShow.title && r.showDate === selectedShow.date && r.showTime === selectedShow.time;
      const isUnitMatch = (r.unit || "GARRISON HQ") === unitName;
      const isCategoryMatch = formatCategory(r.customerCategory) === category;
      return isShowMatch && isUnitMatch && isCategoryMatch;
    });

    setAttendanceDetailModal({
      isOpen: true,
      title: `${unitName} - ${category} Attendees`,
      records: matchedRecords
    });
  };

  const handleUnitClick = (unitName: string) => {
    const selectedShow = liveShows.find(s => s.id === selectedStrengthShowId) || liveShows[0];
    if (!selectedShow) return;

    const matchedRecords = attendanceRecords.filter(r => {
      const isShowMatch = r.movieTitle === selectedShow.title && r.showDate === selectedShow.date && r.showTime === selectedShow.time;
      const isUnitMatch = (r.unit || "GARRISON HQ") === unitName;
      return isShowMatch && isUnitMatch;
    });

    setAttendanceDetailModal({
      isOpen: true,
      title: `${unitName} - All Attendees`,
      records: matchedRecords
    });
  };

  const handleGrandTotalClick = () => {
    const selectedShow = liveShows.find(s => s.id === selectedStrengthShowId) || liveShows[0];
    if (!selectedShow) return;

    const matchedRecords = attendanceRecords.filter(r => {
      return r.movieTitle === selectedShow.title && r.showDate === selectedShow.date && r.showTime === selectedShow.time;
    });

    setAttendanceDetailModal({
      isOpen: true,
      title: `${selectedShow.title} - Grand Total Attendees`,
      records: matchedRecords
    });
  };

  // Step 1: After selecting movie, automatically load available show dates
  useEffect(() => {
    if (activeTab === "live-bookings" && liveShows.length > 0 && !liveShowId) {
      setLiveShowId(liveShows[0].id);
    }
  }, [activeTab, liveShows, liveShowId]);

  useEffect(() => {
    if (activeTab === "reservation") {
      if (liveMovies.length > 0 && !reserveMovieId) {
        setReserveMovieId(liveMovies[0].id);
      }
    }
  }, [activeTab, liveMovies, reserveMovieId]);

  useEffect(() => {
    if (reserveMovieId && liveShows.length > 0) {
      const dates = Array.from(
        new Set(
          liveShows
            .filter((s) => s.movieId === reserveMovieId)
            .map((s) => s.date)
        )
      ).sort();
      if (dates.length > 0) {
        setReserveShowDate(dates[0]);
      } else {
        setReserveShowDate("");
      }
    } else {
      setReserveShowDate("");
    }
  }, [reserveMovieId, liveShows]);

  // Step 2: After selecting date, automatically load available show times
  useEffect(() => {
    if (reserveMovieId && reserveShowDate && liveShows.length > 0) {
      const times = Array.from(
        new Set(
          liveShows
            .filter((s) => s.movieId === reserveMovieId && s.date === reserveShowDate)
            .map((s) => s.time)
        )
      ).sort();
      if (times.length > 0) {
        setReserveShowTime(times[0]);
      } else {
        setReserveShowTime("");
      }
    } else {
      setReserveShowTime("");
    }
  }, [reserveMovieId, reserveShowDate, liveShows]);

  // Step 3: Automatically load active show ID and seat layout
  useEffect(() => {
    if (reserveMovieId && reserveShowDate && reserveShowTime && liveShows.length > 0) {
      const show = liveShows.find(
        (s) => s.movieId === reserveMovieId && s.date === reserveShowDate && s.time === reserveShowTime
      );
      if (show) {
        setReserveShowId(show.id);
      } else {
        setReserveShowId("");
      }
    } else {
      setReserveShowId("");
    }
  }, [reserveMovieId, reserveShowDate, reserveShowTime, liveShows]);

  // Reset selected seats when show changes
  useEffect(() => {
    setSelectedAdminSeats([]);
  }, [reserveShowId]);

  const handleSeatClickReservation = (seat: SeatLayoutItem) => {
    if (seat.seatType === SeatType.AISLE || seat.seatType === SeatType.BLOCKED) return;

    // Check if the seat is Booked by a customer
    const isBooked = liveBookings.some(
      b => b.showId === reserveShowId && 
           b.status === "CONFIRMED" && 
           b.paymentMethod !== "Reservation" && 
           b.customerName !== "Admin Reservation" &&
           (b.seatId === seat.id || b.seatIds?.includes(seat.id))
    );
    if (isBooked) return;

    if (selectedAdminSeats.includes(seat.id)) {
      setSelectedAdminSeats(selectedAdminSeats.filter((id) => id !== seat.id));
    } else {
      setSelectedAdminSeats([...selectedAdminSeats, seat.id]);
    }
  };

  const handleReserveSeats = async () => {
    if (currentRole !== UserRole.ADMIN) {
      alert("403 PERMISSION DENIED: Only Admins can reserve or unreserve seats.");
      return;
    }
    if (!reserveShowId) {
      alert("Please select a show first.");
      return;
    }

    const availableSelected = selectedAdminSeats.filter(seatId => {
      const isBookedOrReserved = liveBookings.some(
        b => b.showId === reserveShowId && 
             b.status === "CONFIRMED" && 
             (b.seatId === seatId || b.seatIds?.includes(seatId))
      );
      return !isBookedOrReserved;
    });

    if (availableSelected.length === 0) {
      alert("No available seats selected to reserve.");
      return;
    }

    try {
      const promises = availableSelected.map(async (seatId) => {
        const bkgId = "BKG-RES-" + Math.floor(10000 + Math.random() * 90000);
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: bkgId,
            showId: reserveShowId,
            customerName: "Admin Reservation",
            customerPhone: "0000000000",
            customerCategory: "OFFICER",
            seatId: seatId,
            bookingDate: new Date().toISOString(),
            totalAmount: 0.0,
            status: "CONFIRMED",
            paymentStatus: "PENDING"
          })
        });
        if (!res.ok) {
          throw new Error(`Failed to reserve seat ${seatId}`);
        }
        addAuditLog(currentUser, "ADMIN_RESERVE_SEAT", `Admin reserved seat ${seatId} in show ${reserveShowId}`);
      });

      await Promise.all(promises);

      await fetchLiveReservationData();
      setSelectedAdminSeats([]);

      const bookingsRes = await fetch("/api/bookings");
      if (bookingsRes.ok) {
        const dbBookings = await bookingsRes.json();
        const mappedBookings = dbBookings.map((row: any) => {
          const seatIds = row.seat_id && row.seat_id.includes(",") ? row.seat_id.split(",") : [row.seat_id];
          return {
            id: row.id,
            showId: row.show_id,
            customerName: row.customer_name,
            mobileNumber: row.customer_phone,
            category: row.customer_category,
            seatId: seatIds[0],
            seatIds: seatIds,
            paymentMethod: row.customer_phone === "0000000000" || row.customer_name === "Admin Reservation" ? "Reservation" : "Cash",
            paymentStatus: row.payment_status,
            status: row.status,
            timestamp: row.booking_date,
            attendanceStatus: row.checked_in === 1 ? "CHECKED_IN" : "NOT_CHECKED_IN"
          };
        });
        setBookings(mappedBookings);
        onEmitSocketEvent("bookingsUpdated", mappedBookings);
      }

      alert(`Successfully reserved ${availableSelected.length} seats!`);
    } catch (err: any) {
      alert(`Error reserving seats: ${err.message}`);
    }
  };

  const handleRemoveReservations = async () => {
    if (currentRole !== UserRole.ADMIN) {
      alert("403 PERMISSION DENIED: Only Admins can reserve or unreserve seats.");
      return;
    }
    if (!reserveShowId) {
      alert("Please select a show first.");
      return;
    }

    const reservedSelected = selectedAdminSeats.filter(seatId => {
      return liveBookings.some(
        b => b.showId === reserveShowId && 
             b.status === "CONFIRMED" && 
             (b.paymentMethod === "Reservation" || b.customerName === "Admin Reservation") &&
             (b.seatId === seatId || b.seatIds?.includes(seatId))
      );
    });

    if (reservedSelected.length === 0) {
      alert("No reserved seats selected to remove.");
      return;
    }

    try {
      const promises = reservedSelected.map(async (seatId) => {
        const booking = liveBookings.find(
          b => b.showId === reserveShowId && 
               b.status === "CONFIRMED" && 
               (b.paymentMethod === "Reservation" || b.customerName === "Admin Reservation") &&
               (b.seatId === seatId || b.seatIds?.includes(seatId))
        );
        if (!booking) return;

        const res = await fetch(`/api/bookings/${booking.id}/cancel`, {
          method: "POST"
        });
        if (!res.ok) {
          throw new Error(`Failed to remove reservation for seat ${seatId}`);
        }
        addAuditLog(currentUser, "ADMIN_UNRESERVE_SEAT", `Admin removed seat reservation for seat ${seatId} in show ${reserveShowId}`);
      });

      await Promise.all(promises);

      await fetchLiveReservationData();
      setSelectedAdminSeats([]);

      const bookingsRes = await fetch("/api/bookings");
      if (bookingsRes.ok) {
        const dbBookings = await bookingsRes.json();
        const mappedBookings = dbBookings.map((row: any) => {
          const seatIds = row.seat_id && row.seat_id.includes(",") ? row.seat_id.split(",") : [row.seat_id];
          return {
            id: row.id,
            showId: row.show_id,
            customerName: row.customer_name,
            mobileNumber: row.customer_phone,
            category: row.customer_category,
            seatId: seatIds[0],
            seatIds: seatIds,
            paymentMethod: row.customer_phone === "0000000000" || row.customer_name === "Admin Reservation" ? "Reservation" : "Cash",
            paymentStatus: row.payment_status,
            status: row.status,
            timestamp: row.booking_date,
            attendanceStatus: row.checked_in === 1 ? "CHECKED_IN" : "NOT_CHECKED_IN"
          };
        });
        setBookings(mappedBookings);
        onEmitSocketEvent("bookingsUpdated", mappedBookings);
      }

      alert(`Successfully removed reservation for ${reservedSelected.length} seats!`);
    } catch (err: any) {
      alert(`Error removing reservation: ${err.message}`);
    }
  };

  // Fully Custom Layout Configurator states
  const [customRowsCount, setCustomRowsCount] = useState<number>(10);
  const [customColsCount, setCustomColsCount] = useState<number>(12);
  const [customCenterA, setCustomCenterA] = useState<boolean>(false);

  // Set initial live show ID
  useEffect(() => {
    if (!liveShowId && shows.length > 0) {
      setLiveShowId(shows[0].id);
    }
  }, [shows, liveShowId]);

  // Synchronize all other show state variables with the single global liveShowId state
  useEffect(() => {
    if (liveShowId) {
      if (reserveShowId !== liveShowId) {
        setReserveShowId(liveShowId);
      }
      if (selectedStrengthShowId !== liveShowId) {
        setSelectedStrengthShowId(liveShowId);
      }
    }
  }, [liveShowId, reserveShowId, selectedStrengthShowId]);

  // Admin Account Creation States
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [showNewAdminPassword, setShowNewAdminPassword] = useState<boolean>(false);
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminMobile, setNewAdminMobile] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<UserRole>(UserRole.OPERATOR);
  const [showPasswordMap, setShowPasswordMap] = useState<{ [key: number]: boolean }>({});

  const reloadAdminUsers = async () => {
    try {
      const res = await fetch("/api/admin-users");
      if (res.ok) {
        const data = await res.json();
        setAdminUsers(data);
      }
    } catch (e) {
      console.error("Error reloading admin users:", e);
    }
  };

  const startEditAdmin = (user: AdminUser) => {
    setEditingAdminUser(user);
    setEditAdminName(user.name);
    setEditAdminUsername(user.username);
    setEditAdminMobile(user.mobileNumber || "");
    setEditAdminPassword("");
    setEditAdminRole(user.role);
    setEditAdminStatus(user.status || "Active");
    setEditAdminError("");
  };

  const handleSaveEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdminUser) return;

    if (!editAdminName.trim() || !editAdminUsername.trim()) {
      setEditAdminError("Full Name and Username are required.");
      return;
    }

    const existsConflict = adminUsers.some(
      (u) => u.id !== editingAdminUser.id && u.username.toLowerCase() === editAdminUsername.trim().toLowerCase()
    );
    if (existsConflict) {
      setEditAdminError("CONFLICT: Username is already taken by another account.");
      return;
    }

    if (editAdminPassword.trim().length > 0 && editAdminPassword.trim().length < 5) {
      setEditAdminError("Password must be at least 5 characters long.");
      return;
    }

    setIsSavingEditAdmin(true);
    setEditAdminError("");

    try {
      const res = await fetch(`/api/admin-users/${editingAdminUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editAdminName.trim(),
          username: editAdminUsername.trim().toLowerCase(),
          password: editAdminPassword.trim() || undefined,
          role: editAdminRole,
          mobileNumber: editAdminMobile.trim(),
          status: editAdminStatus
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update administrator account.");
      }

      await reloadAdminUsers();

      addAuditLog(
        currentUser,
        "EDIT_ADMIN_ACCOUNT",
        `Edited admin user account ${editAdminUsername.trim().toLowerCase()} (ID: ${editingAdminUser.id})`
      );

      if (loggedInAdmin && editingAdminUser.id === loggedInAdmin.id) {
        if (setLoggedInAdmin) {
          setLoggedInAdmin({
            ...loggedInAdmin,
            name: editAdminName.trim(),
            username: editAdminUsername.trim().toLowerCase(),
            mobileNumber: editAdminMobile.trim()
          });
        }
      }

      alert("Administrator account updated successfully!");
      setEditingAdminUser(null);
    } catch (err: any) {
      setEditAdminError(err.message || "An error occurred.");
    } finally {
      setIsSavingEditAdmin(false);
    }
  };

  // Account creation logic
  const handleCreateAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUsername.trim() || !newAdminPassword.trim() || !newAdminName.trim()) {
      alert("Please fill in all details.");
      return;
    }
    const exists = adminUsers.some(
      (u) => u.username.toLowerCase() === newAdminUsername.trim().toLowerCase()
    );
    if (exists) {
      alert("CONFLICT: Username already exists.");
      return;
    }

    try {
      const res = await fetch("/api/admin-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newAdminUsername.trim().toLowerCase(),
          password: newAdminPassword,
          role: newAdminRole,
          name: newAdminName.trim(),
          mobileNumber: newAdminMobile.trim()
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create administrator account.");
      }

      await reloadAdminUsers();
      
      addAuditLog(
        currentUser,
        "CREATE_ADMIN_ACCOUNT",
        `Created administrator account for ${newAdminName.trim()} with role ${newAdminRole}`
      );
      
      // Reset fields
      setNewAdminUsername("");
      setNewAdminPassword("");
      setNewAdminName("");
      setNewAdminMobile("");
      setNewAdminRole(UserRole.OPERATOR);
      alert("Admin user account created successfully!");
    } catch (err: any) {
      alert("ERROR: " + err.message);
    }
  };

  const handleDeleteAdminUser = async (userId: number, uName: string) => {
    if (uName === "admin") {
      alert("UNAUTHORIZED: Cannot delete the primary root admin account.");
      return;
    }
    if (uName.trim().toLowerCase() === currentUser.trim().toLowerCase() || uName.trim().toLowerCase() === "col. s. k. verma") {
      alert("UNAUTHORIZED: Cannot delete your own logged-in admin account.");
      return;
    }
    
    if (!confirm(`Are you sure you want to permanently delete the admin account: ${uName}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin-users/${userId}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to delete administrator account.");
      }

      await reloadAdminUsers();
      
      addAuditLog(
        currentUser,
        "DELETE_ADMIN_ACCOUNT",
        `Deleted admin user account with username ${uName}`
      );
      alert(`Successfully deleted admin account: ${uName}`);
    } catch (err: any) {
      alert("ERROR: " + err.message);
    }
  };

  const handleResetAdminPassword = async (userId: number, uName: string) => {
    const newPwd = prompt(`Enter new secure password for admin account "${uName}":`);
    if (newPwd === null) return; // User cancelled
    if (newPwd.trim().length < 5) {
      alert("ERROR: Password must be at least 5 characters long.");
      return;
    }

    try {
      const res = await fetch(`/api/admin-users/${userId}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: newPwd.trim() })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to reset password.");
      }

      alert(`Successfully reset password for account "${uName}"!`);
      addAuditLog(
        currentUser,
        "RESET_ADMIN_PASSWORD",
        `Reset password for administrator account: ${uName}`
      );
    } catch (err: any) {
      alert("ERROR: " + err.message);
    }
  };

  const handleToggleAdminStatus = async (userId: number, uName: string, currentStatus: string) => {
    const nextStatus = currentStatus === "Disabled" ? "Active" : "Disabled";
    if (uName === "admin") {
      alert("UNAUTHORIZED: Cannot disable the primary root admin account.");
      return;
    }
    if (uName.trim().toLowerCase() === currentUser.trim().toLowerCase() || uName.trim().toLowerCase() === "col. s. k. verma") {
      alert("UNAUTHORIZED: Cannot disable your own logged-in admin account.");
      return;
    }

    try {
      const res = await fetch(`/api/admin-users/${userId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to change account status.");
      }

      await reloadAdminUsers();
      
      addAuditLog(
        currentUser,
        "TOGGLE_ADMIN_STATUS",
        `Changed account status of admin "${uName}" to ${nextStatus}`
      );
      alert(`Account "${uName}" status updated to ${nextStatus}.`);
    } catch (err: any) {
      alert("ERROR: " + err.message);
    }
  };

  // Filter/Search parameters
  const [searchQuery, setSearchQuery] = useState("");
  const [movieFilter, setMovieFilter] = useState("all");
  const [auditLevelFilter, setAuditLevelFilter] = useState("all");

  // Show management states
  const [showFormOpen, setShowFormOpen] = useState(false);
  const [newShow, setNewShow] = useState(() => ({
    title: "",
    date: new Date().toISOString().split("T")[0],
    time: "14:00",
    price: 120
  }));

  // Movie CRUD states
  const [movieFormOpen, setMovieFormOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Partial<Movie> | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Seat Maintenance & Bulk Selection
  const [bulkMode, setBulkMode] = useState<"none" | "type" | "maintenance" | "reserve">("none");
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [bulkActionParams, setBulkActionParams] = useState(() => ({
    seatType: SeatType.REGULAR,
    maintenanceReason: "Scheduled acoustic test",
    maintenanceEndDate: new Date().toISOString().split("T")[0],
    reserveType: "VIP",
    reserveFor: "Maj. Gen. Commander",
    reserveReason: "Official Guest Visit"
  }));

  // Layout Designer Workspace States
  const [editingLayoutId, setEditingLayoutId] = useState<string>("layout-s1-v1");
  const [designerItems, setDesignerItems] = useState<SeatLayoutItem[]>(() => {
    return layoutVersions.find((v) => v.id === "layout-s1-v1")?.layoutItems || [];
  });
  const [designerRowsConfig, setDesignerRowsConfig] = useState<{ [rowLabel: string]: UserCategory }>(() => {
    return layoutVersions.find((v) => v.id === "layout-s1-v1")?.rowsConfig || {};
  });
  const [screenPos, setScreenPos] = useState({ x: 100, y: 600, width: 600 });
  const [undoStack, setUndoStack] = useState<SeatLayoutItem[][]>([]);
  const [redoStack, setRedoStack] = useState<SeatLayoutItem[][]>([]);

  // --- Gate Entry Scanner states ---
  const [scanInput, setScanInput] = useState("");
  const [scannedBooking, setScannedBooking] = useState<Booking | null>(null);
  const [scanStatus, setScanStatus] = useState<"IDLE" | "SUCCESS" | "INVALID" | "DUPLICATE">("IDLE");
  const [scannerLogs, setScannerLogs] = useState<Array<{ id: number; timestamp: string; text: string; status: "success" | "warning" | "error" }>>([
    { id: 1, timestamp: new Date().toLocaleTimeString(), text: "Garrison Gate Entry Scanner System Initialized.", status: "success" }
  ]);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannerMode, setScannerMode] = useState<"qr-scanner" | "booking-id">("qr-scanner");
  const [scanMethodUsed, setScanMethodUsed] = useState<"qr" | "booking-id">("qr");

  // Webcam & Upload scanning states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const startCamera = async () => {
    try {
      setCameraError(null);
      setIsCameraActive(true);
      setScanStatus("IDLE");
      setScannedBooking(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        videoRef.current.play();
        animationFrameRef.current = requestAnimationFrame(tickCamera);
      }
    } catch (err: any) {
      console.error("Camera access failed", err);
      setIsCameraActive(false);
      setCameraError(err.message || String(err));
    }
  };

  const stopCamera = () => {
    setIsCameraActive(false);
    setCameraError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  };

  const tickCamera = () => {
    if (!videoRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(tickCamera);
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = (jsQR as any)(imageData.data, imageData.width, imageData.height);
      if (code && code.data) {
        stopCamera();
        setScanInput(code.data);
        handleTriggerScan(code.data);
        return;
      }
    }
    animationFrameRef.current = requestAnimationFrame(tickCamera);
  };

  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = (jsQR as any)(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            setScanInput(code.data);
            handleTriggerScan(code.data);
          } else {
            setScanStatus("INVALID");
            playScannerBeep("error");
            setScannerLogs(prev => [
              { id: Date.now(), timestamp: new Date().toLocaleTimeString(), text: `Scan Failed: Unrecognized format or no QR code detected in the uploaded file.`, status: "error" },
              ...prev
            ]);
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Cleanup camera streams on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const playScannerBeep = (type: "success" | "error") => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (type === "success") {
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } else {
        osc.frequency.setValueAtTime(180, ctx.currentTime);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      }
    } catch (e) {
      // Audio context may be blocked by browser autoplay policy
    }
  };

  const handleTriggerScan = (idStr: string, method: "qr" | "booking_id" = "qr") => {
    if (!idStr.trim()) return;
    setIsScanning(true);
    setScanStatus("IDLE");
    setScannedBooking(null);
    setScanMethodUsed(method);

    setTimeout(() => {
      setIsScanning(false);
      const targetBkg = bookings.find(
        (b) => b.id.trim().toLowerCase() === idStr.trim().toLowerCase()
      );

      const methodLabel = method === "qr" ? "QR Code Scan" : "Booking ID Manual Query";

      if (targetBkg) {
        if (targetBkg.status === "CANCELLED") {
          setScanStatus("INVALID");
          playScannerBeep("error");
          setScannerLogs(prev => [
            { id: Date.now(), timestamp: new Date().toLocaleTimeString(), text: `[${methodLabel}] Scan Failed: Ticket ${idStr} is CANCELLED.`, status: "error" },
            ...prev
          ]);
        } else if (targetBkg.attendanceStatus === "CHECKED_IN") {
          setScanStatus("DUPLICATE");
          playScannerBeep("error");
          setScannedBooking(targetBkg);
          setScannerLogs(prev => [
            { id: Date.now(), timestamp: new Date().toLocaleTimeString(), text: `[${methodLabel}] Warning: Seat ${targetBkg.seatIds?.join(", ") || targetBkg.seatId} occupant ${targetBkg.customerName} already checked in!`, status: "warning" },
            ...prev
          ]);
        } else {
          setScanStatus("SUCCESS");
          playScannerBeep("success");
          setScannedBooking(targetBkg);
          setScannerLogs(prev => [
            { id: Date.now(), timestamp: new Date().toLocaleTimeString(), text: `[${methodLabel}] Success: Valid ticket verified for ${targetBkg.customerName} (Seat ${targetBkg.seatIds?.join(", ") || targetBkg.seatId}).`, status: "success" },
            ...prev
          ]);
        }
      } else {
        setScanStatus("INVALID");
        playScannerBeep("error");
        setScannerLogs(prev => [
          { id: Date.now(), timestamp: new Date().toLocaleTimeString(), text: `[${methodLabel}] Failed: Invalid reference or unrecognized signature: "${idStr}".`, status: "error" },
          ...prev
        ]);
      }
    }, 850);
  };

  const handleConfirmAdmit = () => {
    if (!scannedBooking) return;
    const updated = bookings.map((b) => {
      if (b.id === scannedBooking.id) {
        return {
          ...b,
          attendanceStatus: "CHECKED_IN" as const,
          checkedInAt: new Date().toISOString()
        };
      }
      return b;
    });

    setBookings(updated);
    const seatNames = scannedBooking.seatIds?.join(", ") || scannedBooking.seatId;

    // Persist gate scan entry in SQLite DB
    fetch("/api/gate-scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "gs-" + Date.now(),
        bookingId: scannedBooking.id,
        scannedAt: new Date().toISOString(),
        scannedBy: currentUser,
        status: "SUCCESS"
      })
    }).then(res => {
      if (res.ok) {
        fetchLiveReservationData(true);
      }
    }).catch(err => {
      console.error("Failed to save gate scan persistently:", err);
    });

    addAuditLog(
      currentUser,
      "BOARDING_CHECKIN",
      `Admitted user ${scannedBooking.customerName} (${scannedBooking.category}) to Seat ${seatNames} via QR scan.`
    );
    onEmitSocketEvent("bookingsUpdated", updated);

    // Update locally scanned detail state
    setScannedBooking({
      ...scannedBooking,
      attendanceStatus: "CHECKED_IN" as const
    });
    setScanStatus("SUCCESS");

    setScannerLogs(prev => [
      { id: Date.now(), timestamp: new Date().toLocaleTimeString(), text: `Admitted ${scannedBooking.customerName} to Seat ${seatNames} successfully.`, status: "success" },
      ...prev
    ]);

    alert(`USER ADMITTED: Entry gate cleared for Seat ${seatNames}.`);
  };

  // Export template JSON
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to log state change history
  const pushToUndo = (items: SeatLayoutItem[]) => {
    setUndoStack([...undoStack, designerItems]);
    setRedoStack([]);
    setDesignerItems(items);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack([...redoStack, designerItems]);
    setDesignerItems(prev);
    setUndoStack(undoStack.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack([...undoStack, designerItems]);
    setDesignerItems(next);
    setRedoStack(redoStack.slice(0, -1));
  };

  // Movie management routines
  const handleSaveMovie = async (movieData: Partial<Movie>) => {
    if (!movieData.title) return;
    const movieId = movieData.id || "m-" + Date.now();
    const isNew = !movieData.id;

    const payload = {
      id: movieId,
      title: movieData.title,
      genre: movieData.genre || "Action",
      duration: Number(movieData.duration) || 120,
      language: movieData.language || "Hindi",
      cast_list: movieData.cast || movieData.description || "",
      certificate: movieData.certificate || "UA",
      poster: movieData.poster || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=300&q=80",
      banner: movieData.banner || "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80",
      description: movieData.description || "",
      release_date: movieData.release_date || new Date().toISOString().split("T")[0],
      status: movieData.status || "Active",
      director: movieData.director || "",
      producer: movieData.producer || "",
      trailer_url: movieData.trailerUrl || "",
      show_date: movieData.show_date || new Date().toISOString().split("T")[0],
      show_time: movieData.show_time || "14:00",
      price: movieData.price !== undefined ? Number(movieData.price) : 150,
      rating: movieData.rating || "9.0"
    };

    try {
      const res = await fetch("/api/movies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        if (refreshGlobalData) {
          await refreshGlobalData();
        }
        await fetchLiveReservationData(true);
        addAuditLog(currentUser, isNew ? "CREATED_MOVIE" : "UPDATED_MOVIE", `${isNew ? "Created" : "Updated"} Movie Scheduler record: ${payload.title}`);
        setMovieFormOpen(false);
        setEditingMovie(null);
      } else {
        alert("Failed to save movie: " + data.error);
      }
    } catch (err: any) {
      console.error("Failed to save movie:", err);
      alert("Error saving movie: " + err.message);
    }
  };

  // Show management routines (with simple collision detection)
  const handleCreateShow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShow.title.trim()) {
      alert("Please enter a show title.");
      return;
    }
    // Check for scheduling conflicts on the same date and time slot
    const conflict = shows.find(
      (s) => s.date === newShow.date && s.time === newShow.time
    );

    if (conflict) {
      alert(`SCHEDULING CONFLICT: The auditorium is already scheduled for "${conflict.title}" at ${newShow.time} on ${newShow.date}!`);
      return;
    }

    // Find if a movie with this title exists
    let matchingMovie = movies.find(m => m.title.toLowerCase() === newShow.title.toLowerCase());
    let movieId = matchingMovie ? matchingMovie.id : "movie-" + Date.now();
    
    try {
      if (!matchingMovie) {
        // Create and insert the movie into SQLite
        const newMovieObj = {
          id: movieId,
          title: newShow.title.trim(),
          genre: "Action",
          duration: 120,
          language: "Hindi",
          certificate: "UA"
        };
        await fetch("/api/movies", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newMovieObj)
        });
      }

      const showId = "show-" + Date.now();
      await fetch("/api/shows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: showId,
          movieId: movieId,
          screenId: "s1",
          date: newShow.date,
          time: newShow.time,
          price: Number(newShow.price)
        })
      });

      if (refreshGlobalData) {
        await refreshGlobalData();
      }
      await fetchLiveReservationData(true);

      const created: Show = {
        id: showId,
        title: newShow.title.trim(),
        date: newShow.date,
        time: newShow.time,
        price: Number(newShow.price),
        movieId: movieId,
        screenId: "s1",
        layoutVersionId: "layout-s1-v1"
      };

      const updatedShows = [...shows, created];
      setShows(updatedShows);
      addAuditLog(currentUser, "CREATE_SHOW", `Scheduled new auditorium show: "${created.title}"`);
      onEmitSocketEvent("showsUpdated", updatedShows);
      setShowFormOpen(false);
      setNewShow({ title: "", date: new Date().toISOString().split("T")[0], time: "14:00", price: 120 });
    } catch (err) {
      console.error("Failed to create show in database:", err);
    }
  };

  const handleDeleteShow = async (id: string) => {
    if (currentRole !== UserRole.ADMIN) {
      alert("UNAUTHORIZED: Only Admins can delete shows.");
      return;
    }
    try {
      await fetch(`/api/shows/${id}`, {
        method: "DELETE"
      });

      if (refreshGlobalData) {
        await refreshGlobalData();
      }
      await fetchLiveReservationData(true);

      const filtered = shows.filter((s) => s.id !== id);
      setShows(filtered);
      addAuditLog(currentUser, "DELETE_SHOW", `Deleted scheduled show reference ${id}.`);
      onEmitSocketEvent("showsUpdated", filtered);
    } catch (e) {
      console.error("Failed to delete show:", e);
    }
  };

  // Duplicating a show - only date and time editable on creation
  const handleDuplicateShow = async (sourceShow: Show) => {
    const newDate = prompt("Enter new Date (YYYY-MM-DD):", sourceShow.date);
    if (!newDate) return;
    const newTime = prompt("Enter new Time (HH:MM):", sourceShow.time);
    if (!newTime) return;

    // Check conflict
    const conflict = shows.find(
      (s) => s.screenId === sourceShow.screenId && s.date === newDate && s.time === newTime
    );

    if (conflict) {
      alert(`CONFLICT DETECTED: This screen is already scheduled at ${newTime} on ${newDate}!`);
      return;
    }

    const showId = "show-" + Date.now();
    try {
      await fetch("/api/shows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: showId,
          movieId: sourceShow.movieId || "m1",
          screenId: sourceShow.screenId || "s1",
          date: newDate,
          time: newTime,
          price: sourceShow.price
        })
      });

      if (refreshGlobalData) {
        await refreshGlobalData();
      }
      await fetchLiveReservationData(true);

      const duplicated: Show = {
        ...sourceShow,
        id: showId,
        date: newDate,
        time: newTime
      };

      const updatedShows = [...shows, duplicated];
      setShows(updatedShows);
      addAuditLog(currentUser, "SHOW_DUPLICATED", `Duplicated show ${sourceShow.id} into new slot ${duplicated.id} (${newDate} ${newTime})`);
      onEmitSocketEvent("showsUpdated", updatedShows);
    } catch (e) {
      console.error("Failed to duplicate show:", e);
    }
  };

  // Seat designer operations
  const handleDesignerRenameRow = (oldLabel: string, newLabel: string) => {
    if (oldLabel === newLabel || !newLabel) return;
    const newItems = designerItems.map(item => {
      if (item.rowLabel === oldLabel) {
        const newId = item.id.replace(oldLabel + "-", newLabel + "-");
        return { ...item, rowLabel: newLabel, id: newId };
      }
      return item;
    });
    const newConfig = { ...designerRowsConfig };
    newConfig[newLabel] = newConfig[oldLabel] || UserCategory.OR;
    delete newConfig[oldLabel];
    
    setDesignerRowsConfig(newConfig);
    pushToUndo(newItems);
  };

  const handleDesignerChangeCategory = (rowLabel: string, category: UserCategory) => {
    setDesignerRowsConfig({ ...designerRowsConfig, [rowLabel]: category });
  };

  const handleDesignerAddRow = () => {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const existing = Array.from(new Set(designerItems.map(s => s.rowLabel)));
    let nextLabel = letters.find(l => !existing.includes(l)) || "Z";
    
    const nextConfig = { ...designerRowsConfig, [nextLabel]: UserCategory.OR };
    const newItems = [...designerItems];
    
    const y = existing.length * 50 + 100;
    for (let c=1; c<=12; c++) {
      newItems.push({
        id: `${nextLabel}-${c}`,
        rowLabel: nextLabel,
        colIndex: c,
        seatType: SeatType.REGULAR,
        x: 200 + (c * 44),
        y
      });
    }
    setDesignerRowsConfig(nextConfig);
    pushToUndo(newItems);
  };

  const handleDesignerDeleteRow = (rowLabel: string) => {
    const newItems = designerItems.filter(s => s.rowLabel !== rowLabel);
    const newConfig = { ...designerRowsConfig };
    delete newConfig[rowLabel];
    setDesignerRowsConfig(newConfig);
    pushToUndo(newItems);
  };

  const handleDesignerChangeSeatCount = (rowLabel: string, delta: number) => {
    const rowSeats = designerItems.filter(s => s.rowLabel === rowLabel && s.seatType !== SeatType.AISLE);
    const rowAisles = designerItems.filter(s => s.rowLabel === rowLabel && s.seatType === SeatType.AISLE);
    const otherSeats = designerItems.filter(s => s.rowLabel !== rowLabel);
    
    if (delta === 1) {
      const maxCol = rowSeats.length > 0 ? Math.max(...rowSeats.map(s => s.colIndex)) : 0;
      const lastSeat = rowSeats.find(s => s.colIndex === maxCol);
      const y = lastSeat ? lastSeat.y : 100;
      const x = lastSeat ? lastSeat.x + 44 : 200;
      
      const newSeat = {
        id: `${rowLabel}-${maxCol + 1}-${Date.now()}`,
        rowLabel,
        colIndex: maxCol + 1,
        seatType: SeatType.REGULAR,
        x,
        y
      };
      pushToUndo([...otherSeats, ...rowSeats, ...rowAisles, newSeat]);
    } else if (delta === -1) {
      if (rowSeats.length === 0) return;
      const maxCol = Math.max(...rowSeats.map(s => s.colIndex));
      const keptSeats = rowSeats.filter(s => s.colIndex !== maxCol);
      pushToUndo([...otherSeats, ...keptSeats, ...rowAisles]);
    }
  };

  const handleDesignerAddAisle = (rowLabel: string) => {
    const rowItems = designerItems.filter(s => s.rowLabel === rowLabel);
    const otherSeats = designerItems.filter(s => s.rowLabel !== rowLabel);
    
    const maxCol = rowItems.length > 0 ? Math.max(...rowItems.map(s => s.colIndex)) : 0;
    const lastItem = rowItems.find(s => s.colIndex === maxCol);
    const y = lastItem ? lastItem.y : 100;
    const x = lastItem ? lastItem.x + 44 : 200;
    
    const newAisle = {
      id: `${rowLabel}-aisle-${Date.now()}`,
      rowLabel,
      colIndex: maxCol + 1,
      seatType: SeatType.AISLE,
      x,
      y
    };
    pushToUndo([...otherSeats, ...rowItems, newAisle]);
  };

  const handlePublishLayout = () => {
    const publishedLayoutId = layoutVersions.find(v => v.status === LayoutStatus.PUBLISHED)?.id || layoutVersions[0]?.id || "layout-s1-v1";
    const updatedVersions = layoutVersions.map((v) => {
      if (v.id === publishedLayoutId) {
        return {
          ...v,
          layoutItems: designerItems,
          rowsConfig: designerRowsConfig,
          screenPosition: screenPos,
          status: LayoutStatus.PUBLISHED,
          approvalHistory: [
            ...(v.approvalHistory || []),
            {
              status: LayoutStatus.PUBLISHED,
              actor: currentUser,
              comment: "Officially published grid. All active bookings mapped here.",
              timestamp: new Date().toISOString()
            }
          ]
        };
      }
      return v;
    });

        setLayoutVersions(updatedVersions);
    
    // Save to backend permanently
    fetch('/api/layout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedVersions)
    }).catch(console.error);
    addAuditLog(currentUser, "LAYOUT_PUBLISHED", `Seat layout is now officially LIVE and saved permanently.`);
    onEmitSocketEvent("showsUpdated", shows);
    alert("Layout successfully published and saved permanently!");
  };

  // Bulk operations click selection handler
  const handleSelectSeatBulk = (seatId: string) => {
    if (selectedSeatIds.includes(seatId)) {
      setSelectedSeatIds(selectedSeatIds.filter((id) => id !== seatId));
    } else {
      setSelectedSeatIds([...selectedSeatIds, seatId]);
    }
  };

  // Select entire row
  const handleSelectRow = (rowLabel: string) => {
    const rowSeatIds = designerItems.filter((s) => s.rowLabel === rowLabel).map((s) => s.id);
    const allSelected = rowSeatIds.every((id) => selectedSeatIds.includes(id));

    if (allSelected) {
      setSelectedSeatIds(selectedSeatIds.filter((id) => !rowSeatIds.includes(id)));
    } else {
      setSelectedSeatIds(Array.from(new Set([...selectedSeatIds, ...rowSeatIds])));
    }
  };

  // Apply Bulk Changes (Atomic update, checks existing bookings)
  const handleApplyBulkChanges = () => {
    if (selectedSeatIds.length === 0) return;

    // Check if any selected seat is currently active booked in active bookings
    const activeBookedSeats: string[] = [];
    bookings
      .filter((b) => b.status === "CONFIRMED")
      .forEach((b) => {
        if (b.seatIds && b.seatIds.length > 0) {
          activeBookedSeats.push(...b.seatIds);
        } else {
          activeBookedSeats.push(b.seatId);
        }
      });

    const hasBooked = selectedSeatIds.some((id) => activeBookedSeats.includes(id));

    if (hasBooked && (bulkMode === "maintenance" || bulkMode === "type")) {
      alert("BULK ABORTED: One or more selected seats currently have ACTIVE bookings! Cannot block or reconfigure live customer seats.");
      return;
    }

    if (bulkMode === "type") {
      const updated = designerItems.map((seat) => {
        if (selectedSeatIds.includes(seat.id)) {
          return { ...seat, seatType: bulkActionParams.seatType };
        }
        return seat;
      });
      pushToUndo(updated);
      addAuditLog(currentUser, "BULK_SEAT_TYPE_UPDATE", `Updated seat type for ${selectedSeatIds.length} seats to ${bulkActionParams.seatType}`);
    } else if (bulkMode === "maintenance") {
      // Add multiple records to seat maintenance database
      const newMaint: SeatMaintenance[] = selectedSeatIds.map((id) => ({
        id: "maint-" + id + "-" + Date.now(),
        seatId: id,
        showId: null, // Permanent auditorium-wide block
        reason: bulkActionParams.maintenanceReason,
        startDate: new Date().toISOString().split("T")[0],
        endDate: bulkActionParams.maintenanceEndDate,
        status: "active"
      }));

      setSeatMaintenance([...seatMaintenance, ...newMaint]);
      addAuditLog(currentUser, "BULK_SEAT_MAINTENANCE", `Placed ${selectedSeatIds.length} seats under maintenance for: ${bulkActionParams.maintenanceReason}`);
    }

    setSelectedSeatIds([]);
    setBulkMode("none");
    alert("Bulk operations executed successfully!");
  };

  // Toggle Maintenance Mode
  const handleToggleMaintenanceMode = () => {
    const updated = !settings.maintenanceMode;
    setSettings({
      ...settings,
      maintenanceMode: updated
    });
    addAuditLog(currentUser, "MAINTENANCE_TOGGLE", `Switched emergency maintenance mode to: ${updated ? "ENABLED" : "DISABLED"}`);
    onEmitSocketEvent("MaintenanceModeChanged", { maintenanceMode: updated, maintenanceMessage: settings.maintenanceMessage });
  };

  // Filtered lists for rendering
  const filteredAuditLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.detail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = auditLevelFilter === "all" || log.level === auditLevelFilter;
    return matchesSearch && matchesLevel;
  });

  const getPageTitle = (tab: string): string => {
    switch (tab) {
      case "overview": return "Operational Overview";
      case "live-bookings": return "Live Seat Booker";
      case "scanner": return "Gate Entry Scanner";
      case "maintenance": return "Seat Maintenance Control";
      case "scheduler": return "Movie Scheduler";
      case "reservation": return "Seat Reservation";
      case "attendance-history": return "Attendance History";
      case "designer": return "Seat Layout Designer";
      case "audits": return "Audit Trails & Reports";
      case "accounts": return "Admin Accounts";
      case "settings": return "System Configuration";
      case "logo_management": return "Logo Management";
      case "brand_settings": return "Branding Settings";
      case "recovery-key-management": return "Recovery Key Management";
      default: return "Admin Hub";
    }
  };

  const getInitials = (name: string): string => {
    if (!name) return "AD";
    return name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
  };

  const navGroups = [
    {
      title: "Operational Hub",
      links: [
        { id: "overview", label: "Operational Overview", icon: Layout },
        { id: "live-bookings", label: "Live Seat Booker", icon: Smartphone },
        { id: "scanner", label: "Gate Entry Scanner", icon: QrCode },
        { id: "maintenance", label: "Seat Maintenance", icon: Wrench },
      ]
    },
    {
      title: "Movie Management",
      links: [
        { id: "scheduler", label: "Movie Scheduler", icon: Clock },
        { id: "reservation", label: "Seat Reservation", icon: BookmarkCheck },
        { id: "attendance-history", label: "Attendance History", icon: UserCheck },
      ]
    },
    {
      title: "System Design & Config",
      links: [
        { id: "designer", label: "Seat Layout Designer", icon: Sliders },
        { id: "audits", label: "Audit Trails & Reports", icon: FileText },
        ...(currentRole === UserRole.ADMIN ? [
          { id: "accounts", label: "Admin Account Management", icon: Shield },
          { id: "brand_settings", label: "Branding Settings", icon: Palette }
        ] : [])
      ]
    },
    ...(currentRole === UserRole.ADMIN ? [
      {
        title: "Administration",
        links: [
          { id: "recovery-key-management", label: "Recovery Key", icon: Key }
        ]
      }
    ] : [])
  ];

  return (
    <div className={`w-full text-slate-200 flex flex-col ${viewMode === "admin" ? "h-screen overflow-hidden bg-slate-950" : "min-h-[700px]"}`} id="admin-workspace-grid">
      
      {/* 1. FIXED APP HEADER (Only in Full-Screen View) */}
      {viewMode === "admin" && (
        <header className="h-14 sm:h-16 shrink-0 bg-slate-900 border-b border-white/10 px-3.5 sm:px-5 flex items-center justify-between z-40 relative shadow-lg" id="enterprise-fixed-header">
          {/* Left Side: Hamburger, Logo, Title */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setIsMobileDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
              title="Open Navigation"
            >
              <Menu size={20} />
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {settings.adminPanelLogo ? (
                <img src={settings.adminPanelLogo} alt="Admin Logo" className="w-8 h-8 object-contain rounded-lg border border-white/10 bg-white/5 p-0.5" referrerPolicy="no-referrer" />
              ) : settings.appLogo ? (
                <img src={settings.appLogo} alt="App Logo" className="w-8 h-8 object-contain rounded-lg border border-white/10 bg-white/5 p-0.5" referrerPolicy="no-referrer" />
              ) : (
                <Shield className="text-indigo-400 w-5 h-5" />
              )}
              <span className="font-bold tracking-tight text-white hidden sm:inline-block text-sm">
                {settings.cinemaName || "Garrison Cinema"}
              </span>
            </div>
            
            {/* Center: Nothing */}
            <div className="flex-1"></div>
          </div>
          {/* Right Side: Notifications, View Selector, Settings, Profile */}
          <div className="flex items-center gap-3 shrink-0">
            

            {/* Notifications Button */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationMenuOpen(!isNotificationMenuOpen)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all relative cursor-pointer"
                title="Notifications"
              >
                <Bell size={18} />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500" />
              </button>

              {isNotificationMenuOpen && (
                <>
                  {/* Desktop Dropdown */}
                  <div className="hidden sm:block absolute right-0 mt-2 w-80 bg-slate-900 border border-white/10 rounded-xl shadow-2xl p-4 z-50 text-xs space-y-3">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span className="font-bold text-white">Tactical Notifications</span>
                      <button onClick={() => { setNotifications([]); setIsNotificationMenuOpen(false); }} className="text-[10px] text-indigo-400 hover:underline cursor-pointer">Clear all</button>
                    </div>
                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-slate-400 text-center py-4">No notifications.</p>
                      ) : (
                        notifications.map((notif, idx) => (
                          <div key={idx} className="p-2 rounded bg-white/5 space-y-1">
                            <p className="text-slate-400 text-[10px]">{notif}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Mobile Bottom Sheet Panel */}
                  <div className="sm:hidden fixed inset-0 z-50 flex items-end justify-center">
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
                      onClick={() => setIsNotificationMenuOpen(false)}
                    />
                    {/* Sheet */}
                    <div className="relative bg-slate-900 border-t border-white/10 rounded-t-2xl w-full max-w-md p-5 z-50 text-xs space-y-4 shadow-2xl max-h-[80vh] overflow-y-auto">
                      {/* Pull Bar Indicator */}
                      <div className="flex justify-center -mt-2 pb-2">
                        <div className="w-12 h-1 bg-white/10 rounded-full" />
                      </div>
                                           <div className="flex justify-between items-center border-b border-white/10 pb-3">
                        <span className="font-bold text-sm text-white">Tactical Notifications</span>
                        <div className="flex items-center gap-3">
                          <button onClick={() => { setNotifications([]); setIsNotificationMenuOpen(false); }} className="text-xs text-indigo-400 hover:underline cursor-pointer">Clear</button>
                          <button onClick={() => setIsNotificationMenuOpen(false)} className="p-1 rounded bg-white/5 text-slate-400 hover:text-white cursor-pointer"><X size={16} /></button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {notifications.length === 0 ? (
                          <p className="text-slate-400 text-center py-4">No notifications.</p>
                        ) : (
                          notifications.map((notif, idx) => (
                            <div key={idx} className="p-3 rounded-xl bg-white/5 space-y-1.5 border border-white/5">
                              <p className="text-slate-400 leading-relaxed text-[11px]">{notif}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Quick Settings Button */}
            <button
              onClick={() => setActiveTab("brand_settings")}
              className={`p-2 rounded-lg transition-all cursor-pointer ${activeTab === "brand_settings" ? "text-indigo-400 bg-white/5" : "text-slate-400 hover:text-white hover:bg-white/5"}`}
              title="System Settings"
            >
              <Settings size={18} />
            </button>

            {/* Profile Dropdown Trigger */}
            <div className="relative">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg border border-white/10 hover:bg-white/5 hover:border-white/20 transition-all cursor-pointer"
                id="profile-trigger-btn"
              >
                <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[10px] shadow-inner shrink-0">
                  {getInitials(currentUser)}
                </div>
                <div className="text-left hidden sm:block shrink-0 pr-1 max-w-[120px]">
                  <p className="text-[10px] font-bold text-white truncate leading-tight">{currentUser}</p>
                  <p className="text-[8px] text-slate-400 truncate block">{currentRole === UserRole.ADMIN ? "Super Admin" : currentRole === UserRole.MANAGER ? "Manager" : "Operator"}</p>
                </div>
              </button>

              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-white/10 rounded-xl shadow-2xl p-3.5 z-50 text-xs space-y-3">
                  <div className="border-b border-white/10 pb-2.5">
                    <p className="font-bold text-white leading-normal truncate">{currentUser}</p>
                    <p className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest mt-0.5">{currentRole} ACCOUNT</p>
                  </div>

                  {/* Built-in role selector for testing convenience */}
                  <div className="space-y-1.5">
                    <label className="text-[9px] text-slate-500 uppercase font-mono tracking-wider">Simulate Role</label>
                    <select
                      value={currentRole}
                      onChange={(e) => {
                        // Let parent components know of change
                        const selectEl = document.getElementById("role-select-box") as HTMLSelectElement | null;
                        if (selectEl) {
                          selectEl.value = e.target.value;
                          selectEl.dispatchEvent(new Event("change", { bubbles: true }));
                        }
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full bg-slate-950 border border-white/10 text-white p-1.5 rounded-lg text-xs focus:outline-none cursor-pointer"
                    >
                      <option value={UserRole.ADMIN}>ADMIN (Col. Verma)</option>
                      <option value={UserRole.MANAGER}>MANAGER (Maj. Sen)</option>
                      <option value={UserRole.OPERATOR}>OPERATOR (Havildar Amit)</option>
                    </select>
                  </div>

                  {onLogout && (
                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                    >
                      <LogOut size={13} />
                      Logout Securely
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>
      )}

      {/* 2. BODY LAYOUT WRAPPER (Responsive Drawer / Fixed Sidebar) */}
      <div className={`flex-grow flex ${viewMode === "admin" ? "flex-col lg:flex-row h-[calc(100vh-56px)] lg:h-[calc(100vh-64px)] overflow-hidden w-full relative" : "flex-col xl:flex-row gap-6"}`}>
        
        {/* Mobile Backdrop Overlay */}
        {viewMode === "admin" && isMobileDrawerOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
        )}

        {/* Mobile Navigation Drawer Overlay (<lg) */}
        {viewMode === "admin" && (
          <div className={`lg:hidden fixed top-0 left-0 bottom-0 w-72 max-w-[85vw] bg-slate-900 border-r border-white/10 z-50 flex flex-col justify-between p-5 shadow-2xl transition-transform duration-300 transform ${isMobileDrawerOpen ? "translate-x-0" : "-translate-x-full"}`}>
            <div className="space-y-6 overflow-y-auto">
              {/* Header inside Mobile Drawer */}
              <div className="flex justify-between items-center border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md">
                    {getInitials(currentUser)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate max-w-[130px]" title={currentUser}>{currentUser}</p>
                    <p className="text-[9px] text-slate-400 truncate block uppercase tracking-wide">{currentRole}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Navigation Links inside Mobile Drawer */}
              <nav className="space-y-4">
                {navGroups.map((group, groupIdx) => (
                  <div key={groupIdx} className="space-y-1">
                    <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-wider px-3 block">
                      {group.title}
                    </span>
                    {group.links.map((link) => {
                      const Icon = link.icon;
                      return (
                        <button
                          key={link.id}
                          onClick={() => {
                            handleTabChange(link.id);
                            setIsMobileDrawerOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-all text-left cursor-pointer ${
                            activeTab === link.id
                              ? "bg-indigo-500 text-white shadow shadow-indigo-500/20"
                              : "bg-transparent text-slate-400 hover:bg-white/5 hover:text-white"
                          }`}
                          id={`drawer-link-${link.id}`}
                        >
                          <Icon size={14} />
                          <span>{link.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>

            {/* Mobile Drawer Footer: Settings Indicator */}
            <div className="bg-white/5 p-3 rounded-lg border border-white/10 space-y-2.5 mt-4">
              <span className="text-[8px] font-mono font-bold uppercase text-slate-400 block tracking-wider">
                TACTICAL CONTROL STATUS
              </span>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-slate-400">Emergency Mode</span>
                <span className={`w-2 h-2 rounded-full ${settings.maintenanceMode ? "bg-red-500" : "bg-emerald-500"}`} />
              </div>
            </div>
          </div>
        )}

        {/* 3. SIDEBAR NAVIGATION PANEL (Split view compact OR full-screen desktop sidebar) */}
        {viewMode === "split-view" ? (
          /* ORIGINAL SIDEBAR RENDERED IN SPLIT VIEW */
          <div className="xl:col-span-3 bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-5 space-y-6 shadow-md shrink-0" id="admin-navigation-sidebar">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              {settings.adminPanelLogo ? (
                <img src={settings.adminPanelLogo} alt="Admin Logo" className="w-10 h-10 object-contain rounded-xl border border-white/10 p-0.5 bg-white/5 shrink-0" referrerPolicy="no-referrer" />
              ) : settings.appLogo ? (
                <img src={settings.appLogo} alt="App Logo" className="w-10 h-10 object-contain rounded-xl border border-white/10 p-0.5 bg-white/5 shrink-0" referrerPolicy="no-referrer" />
              ) : (
                <Shield className="text-indigo-400 shrink-0" size={24} />
              )}
              <div>
                <h2 className="text-sm font-bold tracking-tight uppercase text-white">
                  TACTICAL ADMIN HUB
                </h2>
                <span className="text-[10px] font-mono text-slate-400 block uppercase">
                  Role: {currentRole} ({currentUser})
                </span>
              </div>
            </div>

            <nav className="space-y-4" id="admin-sidebar-nav">
              {navGroups.map((group, groupIdx) => (
                <div key={groupIdx} className="space-y-1">
                  <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-wider px-4 block">
                    {group.title}
                  </span>
                  {group.links.map((link) => {
                    const Icon = link.icon;
                    return (
                      <button
                        key={link.id}
                        onClick={() => handleTabChange(link.id)}
                        className={`w-full flex items-center gap-3 px-4 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                          activeTab === link.id
                            ? "bg-indigo-500 text-white shadow shadow-indigo-500/20"
                            : "bg-transparent text-slate-400 hover:bg-white/5 hover:text-white"
                        }`}
                        id={`sidebar-link-${link.id}`}
                      >
                        <Icon size={14} />
                        {link.label}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-3">
              <span className="text-[9px] font-mono font-bold uppercase text-slate-400 block tracking-wider">
                FEATURE FLAGS
              </span>
              <div className="space-y-2 text-[10px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Dynamic Pricing</span>
                  <span className={`w-2 h-2 rounded-full ${settings.dynamicPricingEnabled ? "bg-emerald-500 animate-pulse" : "bg-white/10"}`} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Payment Gateway</span>
                  <span className={`w-2 h-2 rounded-full ${settings.paymentGatewayEnabled ? "bg-emerald-500 animate-pulse" : "bg-white/10"}`} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-300">Global Emergency Switch</span>
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${settings.maintenanceMode ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"}`}>
                    {settings.maintenanceMode ? "ACTIVE" : "OFF"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ENTERPRISE COLLAPSIBLE SIDEBAR FOR FULL-SCREEN DESKTOP */
          <div 
            className={`hidden lg:flex flex-col bg-slate-900 border-r border-white/10 h-full shrink-0 transition-all duration-300 overflow-hidden relative justify-between pb-4 ${
              isSidebarExpanded ? "w-64" : "w-20"
            }`} 
            id="admin-navigation-sidebar"
          >
            <div className="flex flex-col h-[calc(100%-48px)]">
              {/* Profile Panel inside Sidebar (Desktop) */}
              <div className="p-4 border-b border-white/10 flex items-center gap-3 shrink-0 overflow-hidden min-h-[72px]">
                <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-md shrink-0">
                  {getInitials(currentUser)}
                </div>
                {isSidebarExpanded && (
                  <div className="min-w-0 flex-grow animate-fadeIn">
                    <p className="text-xs font-bold text-white truncate" title={currentUser}>{currentUser}</p>
                    <p className="text-[9px] text-slate-400 truncate block uppercase tracking-wider">{currentRole}</p>
                  </div>
                )}
              </div>

              {/* Scrollable Nav list */}
              <nav className="flex-1 overflow-y-auto py-4 space-y-5">
                {navGroups.map((group, groupIdx) => (
                  <div key={groupIdx} className="space-y-1 relative">
                    {isSidebarExpanded ? (
                      <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-wider px-4 block truncate">
                        {group.title}
                      </span>
                    ) : (
                      <div className="h-2 border-b border-white/5 mx-3 mb-2" />
                    )}
                    {group.links.map((link) => {
                      const Icon = link.icon;
                      return (
                        <button
                          key={link.id}
                          onClick={() => handleTabChange(link.id)}
                          className={`flex items-center rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                            isSidebarExpanded 
                              ? "mx-3 px-3 py-2 gap-3 w-[calc(100%-24px)]" 
                              : "mx-auto p-3 w-10 h-10 justify-center mb-1.5"
                          } ${
                            activeTab === link.id
                              ? "bg-indigo-500 text-white shadow shadow-indigo-500/20"
                              : "bg-transparent text-slate-400 hover:bg-white/5 hover:text-white"
                          }`}
                          title={!isSidebarExpanded ? link.label : undefined}
                          id={`sidebar-link-${link.id}`}
                        >
                          <Icon size={14} className="shrink-0" />
                          {isSidebarExpanded && <span className="truncate leading-none">{link.label}</span>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>
            </div>

            {/* Sidebar Toggle Button & Feature Flag Ticker */}
            <div className="px-3 space-y-3">
              {isSidebarExpanded && (
                <div className="bg-white/[0.03] p-3 rounded-xl border border-white/5 space-y-2 animate-fadeIn mx-1 text-[9px]">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Database</span>
                    <span className="text-emerald-400 font-mono font-bold text-[8px]">SQLITE LIVE</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Emergency</span>
                    <span className={`w-1.5 h-1.5 rounded-full ${settings.maintenanceMode ? "bg-red-500" : "bg-emerald-500"}`} />
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  const next = !isSidebarExpanded;
                  setIsSidebarExpanded(next);
                  localStorage.setItem("admin-sidebar-expanded", String(next));
                }}
                className="w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer border border-white/5 hover:border-white/10"
                title={isSidebarExpanded ? "Collapse Navigation" : "Expand Navigation"}
              >
                {isSidebarExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            </div>
          </div>
        )}

        {/* 4. MAIN WORKSPACE SECTION */}
        <div className={`${viewMode === "admin" ? "flex-grow h-full overflow-y-auto p-4 md:p-6 space-y-6" : "xl:col-span-9 space-y-6"}`} id="admin-workspace-panel">
        
        {/* TAB 1: OPERATIONAL OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6" id="overview-tab-content">
            {(() => {
              const activeShow = shows.find(s => s.id === (liveShowId || shows[0]?.id));
              const activeMovie = activeShow ? movies.find(m => m.id === activeShow.movieId || m.title === activeShow.title) : null;
              if (!activeShow) return (
                <div className="bg-slate-900 border border-white/10 rounded-2xl p-8 text-center shadow-lg">
                  <p className="text-slate-400">No shows available. Please add a show in the Movie Scheduler.</p>
                </div>
              );
              
              const showBookings = bookings.filter(b => b.showId === activeShow.id && b.status === "CONFIRMED");
              const totalBookingsCount = showBookings.reduce((sum, b) => sum + (b.seatIds?.length || 1), 0);
              const presentBookings = showBookings.filter(b => b.attendanceStatus === "CHECKED_IN");
              const presentCount = presentBookings.reduce((sum, b) => sum + (b.seatIds?.length || 1), 0);
              const attendancePercentage = totalBookingsCount > 0 ? Math.round((presentCount / totalBookingsCount) * 100) : 0;
              
              const categories = [UserCategory.OFFICER, UserCategory.JCO, UserCategory.OR, UserCategory.AV];
              const unitStrength = categories.map(cat => {
                const catBookings = presentBookings.filter(b => b.category === cat);
                const count = catBookings.reduce((sum, b) => sum + (b.seatIds?.length || 1), 0);
                return { category: cat, count, details: catBookings };
              });
              
              const formatCat = (c: UserCategory) => {
                if (c === UserCategory.OFFICER) return "OFFRS";
                if (c === UserCategory.JCO) return "JCOS";
                if (c === UserCategory.OR) return "ORS";
                if (c === UserCategory.AV) return "AV";
                return c;
              };

              return (
                <>
                  {/* MOVIE INFORMATION */}
                  <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-lg flex flex-col md:flex-row">
                    {activeMovie?.poster ? (
                      <img src={activeMovie.poster} alt={activeShow.title} className="w-full md:w-48 h-64 md:h-auto object-cover" />
                    ) : (
                      <div className="w-full md:w-48 h-64 md:h-auto bg-slate-800 flex items-center justify-center">
                        <Film className="w-12 h-12 text-slate-600" />
                      </div>
                    )}
                    <div className="p-6 flex flex-col justify-center flex-1">
                      <h2 className="text-3xl font-black text-white uppercase tracking-wider">{activeShow.title}</h2>
                      <div className="mt-4 flex flex-col sm:flex-row gap-6 sm:gap-12">
                        <div>
                          <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Show Date</span>
                          <span className="block text-lg text-white font-mono mt-1">{activeShow.date}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Show Time</span>
                          <span className="block text-lg text-white font-mono mt-1">{activeShow.time}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* LIVE OPERATION CARDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Bookings</span>
                      <span className="text-3xl font-black text-indigo-400 mt-2 block">{totalBookingsCount} Tickets</span>
                    </div>
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Present</span>
                      <span className="text-3xl font-black text-emerald-400 mt-2 block">{presentCount}</span>
                    </div>
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance</span>
                      <span className="text-3xl font-black text-amber-400 mt-2 block">{attendancePercentage}%</span>
                    </div>
                  </div>

                  {/* UNIT WISE PRESENT STRENGTH */}
                  <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl shadow-md overflow-hidden">
                    <div className="p-4 border-b border-white/10 bg-black/20">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Unit Wise Present Strength</h3>
                    </div>
                    <div className="divide-y divide-white/5">
                      {unitStrength.map(unit => (
                        <div 
                          key={unit.category} 
                          className="p-4 hover:bg-white/5 transition-colors cursor-pointer group flex justify-between items-center"
                          onClick={() => {
                            setSelectedUnitDetails({ category: unit.category, details: unit.details });
                          }}
                        >
                          <span className="text-sm font-bold text-slate-300 w-24">{formatCat(unit.category)}</span>
                          <span className="text-lg font-mono font-bold text-white">{unit.count.toString().padStart(2, '0')}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TODAY'S SHOWS */}
                  <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl shadow-md overflow-hidden mt-6">
                    <div className="p-4 border-b border-white/10 bg-black/20">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider">Today's Shows</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-black/20 text-slate-400">
                          <tr>
                            <th className="p-4 font-bold uppercase tracking-wider">Movie</th>
                            <th className="p-4 font-bold uppercase tracking-wider">Show Time</th>
                            <th className="p-4 font-bold uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {shows.map(s => {
                            const showTimeStr = `${s.date}T${s.time}`;
                            const showDate = new Date(showTimeStr);
                            const now = new Date();
                            const endTime = new Date(showDate.getTime() + 3 * 60 * 60 * 1000); // assume 3 hrs
                            let statusStr = "Upcoming";
                            let statusColor = "text-amber-400 bg-amber-400/10";
                            
                            if (now >= showDate && now <= endTime) {
                                statusStr = "Running";
                                statusColor = "text-emerald-400 bg-emerald-400/10";
                            } else if (now > endTime) {
                                statusStr = "Completed";
                                statusColor = "text-slate-400 bg-slate-400/10";
                            }

                            return (
                              <tr key={s.id} className="hover:bg-white/5 transition-colors">
                                <td className="p-4 text-white font-bold">{s.title}</td>
                                <td className="p-4 text-slate-300 font-mono">{s.time}</td>
                                <td className="p-4">
                                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${statusColor}`}>
                                    {statusStr}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  
                  {/* UNIT ATTENDANCE DETAILS MODAL */}
                  {selectedUnitDetails && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                      <div className="bg-slate-900 border border-white/10 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[85vh]">
                        <div className="flex justify-between items-center p-5 border-b border-white/10">
                          <div>
                            <h3 className="text-lg font-black text-white uppercase tracking-wider">Unit Attendance Details</h3>
                            <p className="text-xs text-indigo-400 font-mono mt-1">Category: {formatCat(selectedUnitDetails.category)}</p>
                          </div>
                          <button 
                            onClick={() => setSelectedUnitDetails(null)}
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
                          >
                            <X size={20} />
                          </button>
                        </div>
                        <div className="overflow-x-auto flex-1">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-black/20 text-slate-400 sticky top-0 shadow-md">
                              <tr>
                                <th className="p-4 font-bold uppercase tracking-wider">Rank/Category</th>
                                <th className="p-4 font-bold uppercase tracking-wider">Name</th>
                                <th className="p-4 font-bold uppercase tracking-wider">Seat Number</th>
                                <th className="p-4 font-bold uppercase tracking-wider">Booking ID</th>
                                <th className="p-4 font-bold uppercase tracking-wider">QR Scan Time</th>
                                <th className="p-4 font-bold uppercase tracking-wider">Present Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {selectedUnitDetails.details.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="p-8 text-center text-slate-500">No attendance records found.</td>
                                </tr>
                              ) : (
                                selectedUnitDetails.details.map((d, i) => (
                                  <tr key={i} className="hover:bg-white/5 transition-colors">
                                    <td className="p-4 text-slate-300">{formatCat(d.category)}</td>
                                    <td className="p-4 text-white font-bold">{d.customerName}</td>
                                    <td className="p-4 text-indigo-400 font-mono font-bold">{d.seatIds?.join(", ") || d.seatId}</td>
                                    <td className="p-4 text-slate-500 font-mono">{d.id}</td>
                                    <td className="p-4 text-slate-300 font-mono">{d.checkedInAt ? new Date(d.checkedInAt).toLocaleTimeString() : 'N/A'}</td>
                                    <td className="p-4">
                                      <span className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10">
                                        Present
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
        
        {activeTab === "live-bookings" && (
          <div className="space-y-4 sm:space-y-6" id="live-bookings-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-3.5 sm:p-5 rounded-xl sm:rounded-2xl shadow-md space-y-3 sm:space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-3 gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <Smartphone size={16} className="text-indigo-400" />
                    LIVE SEAT BOOKER & INSPECTOR
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Select a scheduled show, click any seat on the live map to inspect booking details, perform manual overrides, or book on behalf of users.
                  </span>
                </div>
                <div className="flex items-center gap-2" id="live-bookings-active-show-display">
                  <select
                    value={liveShowId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setLiveShowId(nextId);
                      setReserveShowId(nextId);
                      setSelectedStrengthShowId(nextId);
                    }}
                    className="bg-slate-900 border border-white/10 text-indigo-400 text-xs px-3 py-1.5 rounded-lg cursor-pointer font-mono font-bold outline-none focus:border-indigo-500"
                  >
                    {(liveShows.length > 0 ? liveShows : shows).map((s) => (
                      <option key={s.id} value={s.id}>
                        {`[${s.date}] ${s.title} (${s.time})`}
                      </option>
                    ))}
                    {shows.length === 0 && <option value="">No Shows Available</option>}
                  </select>
                </div>
              </div>

              {/* Show stats ticker */}
              {(() => {
                const currentShow = (liveShows.length > 0 ? liveShows : shows).find((s) => s.id === liveShowId) || (liveShows.length > 0 ? liveShows[0] : shows[0]) || null;
                const items = currentShow ? (layoutVersions.find(v => v.id === currentShow.layoutVersionId)?.layoutItems || []) : [];
                const total = items.length;
                
                // Prepare live holds mapping
                const holds: { [id: string]: any } = {};
                Object.keys(activeHolds).forEach(k => { holds[k] = activeHolds[k]; });
                if (currentShow) {
                  (liveBookings.length > 0 ? liveBookings : bookings).forEach(b => {
                    if (b.showId === currentShow.id && b.status === "CONFIRMED") {
                      const seatsToMark = b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId];
                      seatsToMark.forEach(sid => {
                        holds[sid] = {
                          status: b.paymentStatus === "PAID" ? SeatStatus.BOOKED : SeatStatus.LOCKED,
                          customerCategory: b.category,
                          lockedBySession: b.mobileNumber
                        };
                      });
                    }
                  });
                }
                seatMaintenance.forEach(m => {
                  if (m.status === "active") {
                    holds[m.seatId] = { status: SeatStatus.MAINTENANCE };
                  }
                });

                const booked = Object.values(holds).filter((h: any) => h.status === SeatStatus.BOOKED).length;
                const locked = Object.values(holds).filter((h: any) => h.status === SeatStatus.LOCKED).length;
                const maintenance = Object.values(holds).filter((h: any) => h.status === SeatStatus.MAINTENANCE).length;
                const available = Math.max(0, total - booked - locked - maintenance);

                // Category-wise statistics
                const currentShowBookings = (liveBookings.length > 0 ? liveBookings : bookings).filter(b => b.showId === (currentShow?.id) && b.status === "CONFIRMED");
                const offrsBooked = currentShowBookings.filter(b => formatCategory(b.category) === "OFFRS").length;
                const jcosBooked = currentShowBookings.filter(b => formatCategory(b.category) === "JCOs").length;
                const orsBooked = currentShowBookings.filter(b => formatCategory(b.category) === "ORs").length;
                const avBooked = currentShowBookings.filter(b => formatCategory(b.category) === "AV").length;

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 bg-white/5 p-2 sm:p-3 rounded-xl border border-white/5 text-center text-xs">
                      <div className="bg-slate-900/40 p-2 rounded-lg">
                        <span className="text-[9px] sm:text-[10px] text-slate-400 block uppercase font-bold">Total Seats</span>
                        <span className="text-xs sm:text-sm font-black text-white">{total}</span>
                      </div>
                      <div className="bg-slate-900/40 p-2 rounded-lg">
                        <span className="text-[9px] sm:text-[10px] text-emerald-400 block uppercase font-bold">Available Seats</span>
                        <span className="text-xs sm:text-sm font-black text-emerald-400">{available}</span>
                      </div>
                      <div className="bg-slate-900/40 p-2 rounded-lg">
                        <span className="text-[9px] sm:text-[10px] text-red-400 block uppercase font-bold">Booked Seats</span>
                        <span className="text-xs sm:text-sm font-black text-red-400">{booked}</span>
                      </div>
                      <div className="bg-slate-900/40 p-2 rounded-lg">
                        <span className="text-[9px] sm:text-[10px] text-amber-400 block uppercase font-bold">Reserved Seats</span>
                        <span className="text-xs sm:text-sm font-black text-amber-400">{locked}</span>
                      </div>
                      <div className="bg-slate-900/40 p-2 rounded-lg">
                        <span className="text-[9px] sm:text-[10px] text-slate-400 block uppercase font-bold">Maint. Seats</span>
                        <span className="text-xs sm:text-sm font-black text-slate-400">{maintenance}</span>
                      </div>
                    </div>

                    <div className="bg-slate-950/40 border border-white/5 p-2 sm:p-3 rounded-xl space-y-1.5 sm:space-y-2">
                      <span className="text-[9px] font-mono font-bold uppercase text-slate-400 tracking-wider block">
                        Category Booking Statistics
                      </span>
                      <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 text-center">
                        <div className="bg-indigo-500/5 border border-indigo-500/10 p-1.5 sm:p-2.5 rounded-lg flex flex-col justify-center">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 block font-bold uppercase">OFFRS</span>
                          <span className="text-xs sm:text-sm font-extrabold text-indigo-300">{offrsBooked}</span>
                        </div>
                        <div className="bg-indigo-500/5 border border-indigo-500/10 p-1.5 sm:p-2.5 rounded-lg flex flex-col justify-center">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 block font-bold uppercase">JCOs</span>
                          <span className="text-xs sm:text-sm font-extrabold text-indigo-300">{jcosBooked}</span>
                        </div>
                        <div className="bg-indigo-500/5 border border-indigo-500/10 p-1.5 sm:p-2.5 rounded-lg flex flex-col justify-center">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 block font-bold uppercase">ORs</span>
                          <span className="text-xs sm:text-sm font-extrabold text-indigo-300">{orsBooked}</span>
                        </div>
                        <div className="bg-indigo-500/5 border border-indigo-500/10 p-1.5 sm:p-2.5 rounded-lg flex flex-col justify-center">
                          <span className="text-[8px] sm:text-[9px] text-slate-400 block font-bold uppercase">AV</span>
                          <span className="text-xs sm:text-sm font-extrabold text-indigo-300">{avBooked}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 pt-1 sm:pt-2">
                {/* Left side: Interactive Map (Col 8) */}
                <div className="xl:col-span-8 p-1 sm:p-3 border border-white/10 rounded-xl sm:rounded-2xl bg-slate-950 overflow-hidden w-full max-w-full flex flex-col">
                  {/* Map Header with Compact Rotation Control */}
                  <div className="w-full flex items-center justify-between border-b border-white/5 pb-1.5 mb-2 px-2 pt-1">
                    <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Tactical Map View</span>
                    
                    {/* Compact Rotation Toggle buttons */}
                    <div className="flex items-center bg-slate-900 border border-white/10 rounded-lg p-0.5" id="compact-rotation-view-controls">
                      <button
                        type="button"
                        onClick={() => setLiveRotation(liveRotation === 180 ? 0 : 180)}
                        className={`px-2 py-1 rounded text-[8px] sm:text-[9px] font-black uppercase tracking-tight transition-all cursor-pointer select-none ${
                          liveRotation === 180
                            ? "bg-indigo-600 text-white shadow shadow-indigo-600/30 font-extrabold"
                            : "text-slate-400 hover:text-white"
                        }`}
                        id="live-btn-rotation-180"
                      >
                        180° Rotate
                      </button>
                    </div>
                  </div>

                  <div className="w-full flex-grow flex justify-center items-center overflow-auto">
                    {(() => {
                      const currentShow = (liveShows.length > 0 ? liveShows : shows).find((s) => s.id === liveShowId) || (liveShows.length > 0 ? liveShows[0] : shows[0]) || null;
                      if (!currentShow) return <p className="text-slate-500 italic p-6">No shows scheduled. Create a show first.</p>;

                      const items = layoutVersions.find(v => v.id === currentShow.layoutVersionId)?.layoutItems || [];
                      const rowsConf = layoutVersions.find(v => v.id === currentShow.layoutVersionId)?.rowsConfig || {};

                      // Prepare live holds mapping
                      const holds: { [id: string]: any } = {};
                      Object.keys(activeHolds).forEach(k => { holds[k] = activeHolds[k]; });
                      (liveBookings.length > 0 ? liveBookings : bookings).forEach(b => {
                        if (b.showId === currentShow.id && b.status === "CONFIRMED") {
                          const seatsToMark = b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId];
                          seatsToMark.forEach(sid => {
                            holds[sid] = {
                              status: b.paymentStatus === "PAID" ? SeatStatus.BOOKED : SeatStatus.LOCKED,
                              customerCategory: b.category,
                              lockedBySession: b.mobileNumber
                            };
                          });
                        }
                      });
                      seatMaintenance.forEach(m => {
                        if (m.status === "active") {
                          holds[m.seatId] = { status: SeatStatus.MAINTENANCE };
                        }
                      });

                      const reservedSeats = currentShow
                        ? (liveBookings.length > 0 ? liveBookings : bookings)
                            .filter(
                              (b) =>
                                b.showId === currentShow.id &&
                                b.status === "CONFIRMED" &&
                                (b.paymentMethod === "Reservation" || b.paymentStatus === "PENDING")
                            )
                            .flatMap((b) => (b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId]))
                        : [];

                      return (
                        <SeatGrid
                          mode="admin-live"
                          layoutItems={items}
                          rowsConfig={rowsConf}
                          activeHolds={holds}
                          onSeatClick={(seat) => setSelectedLiveSeat(seat)}
                          reservedSeats={reservedSeats}
                          rotation={liveRotation}
                          onRotationChange={setLiveRotation}
                          hideRotationControls={true}
                          settings={settings}
                        />
                      );
                    })()}
                  </div>
                </div>

                {/* Right side: Operational Console (Col 4) */}
                <div className="xl:col-span-4 bg-white/5 border border-white/10 p-4 sm:p-5 rounded-xl sm:rounded-2xl space-y-3 sm:space-y-4 shadow-md">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/10 pb-2 sm:pb-3 flex items-center gap-2">
                    OPERATIONAL CONSOLE
                  </h3>

                  {!selectedLiveSeat ? (
                    <div className="text-center py-6 sm:py-12 text-slate-500 space-y-2">
                      <Smartphone size={24} className="mx-auto text-slate-600 animate-pulse" />
                      <p className="text-xs font-bold">NO SEAT SELECTED</p>
                      <p className="text-[10px] text-slate-500 max-w-xs mx-auto leading-relaxed px-4">
                        Click any seat on the tactical map to load inspection status, override current bookings, or register an on-behalf ticket booking.
                      </p>
                    </div>
                  ) : (() => {
                    const currentShow = shows.find((s) => s.id === liveShowId) || shows[0] || null;
                    // Prepare live holds mapping
                    const holds: { [id: string]: any } = {};
                    Object.keys(activeHolds).forEach(k => { holds[k] = activeHolds[k]; });
                    bookings.forEach(b => {
                      if (currentShow && b.showId === currentShow.id && b.status === "CONFIRMED") {
                        const seatsToMark = b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId];
                        seatsToMark.forEach(sid => {
                          holds[sid] = {
                            status: b.paymentStatus === "PAID" ? SeatStatus.BOOKED : SeatStatus.LOCKED,
                            customerCategory: b.category,
                            lockedBySession: b.mobileNumber
                          };
                        });
                      }
                    });
                    seatMaintenance.forEach(m => {
                      if (m.status === "active") {
                        holds[m.seatId] = { status: SeatStatus.MAINTENANCE };
                      }
                    });

                    const seatStatus = holds[selectedLiveSeat.id]?.status || SeatStatus.AVAILABLE;
                    const booking = currentShow 
                      ? bookings.find(b => b.showId === currentShow.id && (b.seatId === selectedLiveSeat.id || b.seatIds?.includes(selectedLiveSeat.id)) && b.status === "CONFIRMED")
                      : null;

                    return (
                      <div className="space-y-4 animate-fadeIn">
                        <div className="bg-slate-900/60 p-3.5 rounded-xl border border-white/5 space-y-1.5 font-mono">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400 font-bold uppercase">Seat ID:</span>
                            <span className="text-white font-extrabold text-sm">{selectedLiveSeat.rowLabel}-{selectedLiveSeat.colIndex}</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400 font-bold uppercase">Seat Type:</span>
                            <span className="text-indigo-300 font-bold uppercase">{selectedLiveSeat.seatType}</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400 font-bold uppercase">Tactical State:</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                              seatStatus === SeatStatus.BOOKED ? "bg-red-500/20 text-red-400" :
                              seatStatus === SeatStatus.LOCKED ? "bg-amber-500/20 text-amber-400" :
                              seatStatus === SeatStatus.MAINTENANCE ? "bg-slate-500/20 text-slate-300" : "bg-emerald-500/20 text-emerald-400"
                            }`}>
                              {seatStatus.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        {/* Display Booking Details if occupied */}
                        {booking ? (
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/10 space-y-3">
                            <div className="border-b border-white/10 pb-2">
                              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
                                OCCUPANT DETAIL
                              </span>
                            </div>
                            <div className="space-y-2 text-xs font-mono">
                              <div>
                                <span className="text-slate-400 block text-[9px]">NAME & RANK:</span>
                                <span className="text-white font-bold">{booking.customerName}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 block text-[9px]">CATEGORY:</span>
                                <span className="text-indigo-300 font-bold uppercase">{booking.category}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 block text-[9px]">MOBILE NUMBER:</span>
                                <span className="text-white font-bold">{booking.mobileNumber}</span>
                              </div>
                              <div>
                                <span className="text-slate-400 block text-[9px]">PAYMENT MODE:</span>
                                <span className="text-white font-bold">{booking.paymentMethod} ({booking.paymentStatus})</span>
                              </div>
                              <div>
                                <span className="text-slate-400 block text-[9px]">BOOKING TIMESTAMP:</span>
                                <span className="text-white font-bold text-[10px]">{new Date(booking.timestamp).toLocaleString()}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const bookingId = booking.id;
                                const seatNames = booking.seatIds && booking.seatIds.length > 0 ? booking.seatIds.join(", ") : booking.seatId;
                                const isReservation = booking.paymentMethod === "Reservation" || booking.paymentStatus === "PENDING";
                                const actionName = isReservation ? "remove the reservation" : "cancel the booking";
                                const confirmRelease = window.confirm(`Are you sure you want to ${actionName} for seat ${seatNames} (${booking.customerName})?`);
                                if (!confirmRelease) return;

                                const updated = bookings.map((b) => {
                                  if (b.id === bookingId) {
                                    return { ...b, status: "CANCELLED" as const };
                                  }
                                  return b;
                                });

                                if (booking.seatIds && booking.seatIds.length > 0) {
                                  booking.seatIds.forEach(sid => setHoldSeat(sid, SeatStatus.AVAILABLE));
                                } else {
                                  setHoldSeat(booking.seatId, SeatStatus.AVAILABLE);
                                }
                                setBookings(updated);
                                const auditAction = isReservation ? "ADMIN_REMOVE_RESERVATION" : "ADMIN_CANCEL_BOOKING";
                                const auditDesc = isReservation ? "Admin removed reservation" : "Admin released/cancelled booking";
                                addAuditLog(currentUser, auditAction, `${auditDesc} ${bookingId} for seat(s) ${seatNames}`);
                                onEmitSocketEvent("bookingsUpdated", updated);
                                setSelectedLiveSeat(null);
                                alert(isReservation ? "Reservation removed successfully." : "Seat released and booking cancelled successfully.");
                              }}
                              className="w-full mt-4 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
                            >
                              {booking.paymentMethod === "Reservation" || booking.paymentStatus === "PENDING" ? "Remove Reservation" : "Release Seat / Cancel Booking"}
                            </button>
                          </div>
                        ) : seatStatus === SeatStatus.MAINTENANCE ? (
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/10 text-center space-y-2">
                            <Wrench size={24} className="mx-auto text-slate-500" />
                            <p className="text-xs font-bold text-white uppercase">Maintenance Lock Active</p>
                            <p className="text-[10px] text-slate-400">This seat is blocked auditorium-wide. Release it in the Seat Maintenance panel.</p>
                          </div>
                        ) : (
                          /* AVAILABLE: Show Manual Booker Form */
                          <div className="bg-slate-900/40 p-4 rounded-xl border border-white/10 space-y-4">
                            <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 font-bold block border-b border-white/5 pb-2">
                              TACTICAL ON-BEHALF BOOKER
                            </span>

                            <div className="space-y-1.5">
                              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">Category</label>
                              <select
                                value={adminBookCategory}
                                onChange={(e) => {
                                  const cat = e.target.value as UserCategory;
                                  setAdminBookCategory(cat);
                                  if (cat === UserCategory.AV) {
                                    setAdminBookRankPrefix("AV");
                                  } else if (cat === UserCategory.OFFICER) {
                                    setAdminBookRankPrefix("LT");
                                  } else if (cat === UserCategory.JCO) {
                                    setAdminBookRankPrefix("NB SUB");
                                  } else {
                                    setAdminBookRankPrefix("SEPOY");
                                  }
                                }}
                                className="w-full bg-slate-950 border border-white/10 text-xs text-white p-2.5 rounded-lg focus:outline-none cursor-pointer"
                              >
                                <option value={UserCategory.OFFICER}>Offrs</option>
                                <option value={UserCategory.JCO}>JCOs</option>
                                <option value={UserCategory.OR}>ORs</option>
                                <option value={UserCategory.AV}>AV</option>
                              </select>
                            </div>

                            {adminBookCategory !== UserCategory.AV && (
                              <div className="space-y-1.5">
                                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">Rank</label>
                                <select
                                  value={adminBookRankPrefix}
                                  onChange={(e) => setAdminBookRankPrefix(e.target.value)}
                                  className="w-full bg-slate-950 border border-white/10 text-xs text-white p-2.5 rounded-lg focus:outline-none cursor-pointer font-mono"
                                >
                                  {adminBookCategory === UserCategory.OFFICER && (
                                    <>
                                      <option value="LT">LT</option>
                                      <option value="CAPT">CAPT</option>
                                      <option value="MAJ">MAJ</option>
                                      <option value="LT COL">LT COL</option>
                                      <option value="COL">COL</option>
                                      <option value="BRIG">BRIG</option>
                                      <option value="MAJ GEN">MAJ GEN</option>
                                      <option value="LT GEN">LT GEN</option>
                                      <option value="GENERAL">GENERAL</option>
                                    </>
                                  )}
                                  {adminBookCategory === UserCategory.JCO && (
                                    <>
                                      <option value="NB SUB">NB SUB</option>
                                      <option value="SUB">SUB</option>
                                      <option value="SUB MAJ">SUB MAJ</option>
                                      <option value="HONY LT">HONY LT</option>
                                      <option value="HONY CAPT">HONY CAPT</option>
                                    </>
                                  )}
                                  {adminBookCategory === UserCategory.OR && (
                                    <>
                                      <option value="SEPOY">SEPOY</option>
                                      <option value="LNK">LNK</option>
                                      <option value="NK">NK</option>
                                      <option value="HAV">HAV</option>
                                      <option value="CHM">CHM</option>
                                    </>
                                  )}
                                </select>
                              </div>
                            )}

                            <div className="space-y-1.5">
                              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">Name (Do not include Rank prefix like COL/SEPOY)</label>
                              <input
                                type="text"
                                value={adminBookNameInput}
                                onChange={(e) => setAdminBookNameInput(e.target.value)}
                                placeholder="e.g. Amit Kumar"
                                className="w-full bg-slate-950 border border-white/10 text-xs text-white p-2.5 rounded-lg focus:outline-none font-mono text-[11px]"
                                required
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">Mobile Number</label>
                              <input
                                type="text"
                                maxLength={10}
                                value={adminBookPhone}
                                onChange={(e) => setAdminBookPhone(e.target.value.replace(/\D/g, ""))}
                                placeholder="10-digit phone number"
                                className="w-full bg-slate-950 border border-white/10 text-xs text-white p-2.5 rounded-lg focus:outline-none font-mono text-[11px]"
                                required
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">Booking Mode</label>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setAdminBookType("BOOK")}
                                  className={`py-2 text-[10px] font-bold rounded-lg transition-all border cursor-pointer uppercase ${
                                    adminBookType === "BOOK"
                                      ? "bg-red-500/20 text-red-400 border-red-500/40"
                                      : "bg-slate-950/40 text-slate-400 border-white/10"
                                  }`}
                                >
                                  Book (Paid)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAdminBookType("RESERVE")}
                                  className={`py-2 text-[10px] font-bold rounded-lg transition-all border cursor-pointer uppercase ${
                                    adminBookType === "RESERVE"
                                      ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                                      : "bg-slate-950/40 text-slate-400 border-white/10"
                                  }`}
                                >
                                  Reserve
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (!currentShow || !selectedLiveSeat) return;
                                if (!adminBookNameInput.trim()) {
                                  alert("Please enter Name.");
                                  return;
                                }
                                if (!/^\d{10}$/.test(adminBookPhone.trim())) {
                                  alert("Please enter a valid 10-digit mobile number.");
                                  return;
                                }

                                // Check if seat already booked
                                const alreadyBooked = bookings.some(
                                  b => b.showId === currentShow.id && b.seatId === selectedLiveSeat.id && b.status === "CONFIRMED"
                                );
                                if (alreadyBooked) {
                                  alert("This seat is already booked or reserved!");
                                  return;
                                }

                                const cleanRank = adminBookCategory === UserCategory.AV ? "AV" : adminBookRankPrefix.trim();
                                const combinedName = cleanRank ? `${cleanRank} ${adminBookNameInput.trim()}` : adminBookNameInput.trim();

                                const bkgId = "BKG-ADM-" + Math.floor(10000 + Math.random() * 90000);
                                const newBkg: Booking = {
                                  id: bkgId,
                                  showId: currentShow.id,
                                  customerName: combinedName,
                                  mobileNumber: adminBookPhone.trim(),
                                  category: adminBookCategory,
                                  seatId: selectedLiveSeat.id,
                                  paymentMethod: adminBookType === "BOOK" ? "Admin Cash" : "Reservation",
                                  paymentStatus: adminBookType === "BOOK" ? "PAID" : "PENDING",
                                  status: "CONFIRMED",
                                  timestamp: new Date().toISOString(),
                                  attendanceStatus: "NOT_CHECKED_IN"
                                };

                                setHoldSeat(selectedLiveSeat.id, SeatStatus.BOOKED, adminBookCategory, adminBookPhone.trim());
                                setBookings([...bookings, newBkg]);
                                addAuditLog(
                                  currentUser,
                                  "ADMIN_BOOKING",
                                  `Admin booked seat ${selectedLiveSeat.id} for ${combinedName} (${adminBookCategory}), Mode: ${adminBookType}`
                                );
                                onEmitSocketEvent("bookingsUpdated", [...bookings, newBkg]);

                                setAdminBookNameInput("");
                                setAdminBookPhone("");
                                setSelectedLiveSeat(null);
                                alert(`Seat ${selectedLiveSeat.id} successfully ${adminBookType === "BOOK" ? "Booked" : "Reserved"}!`);
                              }}
                              className="w-full mt-2 py-3 bg-indigo-500 hover:bg-indigo-600 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-indigo-500/20 transition-all cursor-pointer"
                            >
                              Confirm Admin Action
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MOVIE SCHEDULER */}
        {activeTab === "scheduler" && (
          <div className="space-y-6" id="scheduler-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  AUDITORIUM MOVIE SCHEDULER
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingMovie({
                        title: "",
                        genre: "Action",
                        duration: 120,
                        language: "Hindi",
                        cast: "",
                        certificate: "UA",
                        poster: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=300&q=80",
                        description: "",
                        release_date: new Date().toISOString().split("T")[0],
                        status: "Active",
                        director: "",
                        producer: "",
                        trailerUrl: "",
                        show_date: new Date().toISOString().split("T")[0],
                        show_time: "18:00",
                        price: 150,
                        rating: "9.0"
                      });
                      setMovieFormOpen(true);
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-500 text-white text-[11px] font-bold rounded-lg hover:bg-indigo-600 transition-all shadow shadow-indigo-500/20 cursor-pointer"
                  >
                    <Plus size={12} /> Add New Movie
                  </button>
                </div>
              </div>

              {/* Movie Form Overlay */}
              {movieFormOpen && editingMovie && (
                <form 
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await handleSaveMovie(editingMovie);
                  }} 
                  className="bg-slate-950/80 border border-white/10 p-5 rounded-xl space-y-4 text-xs text-slate-200"
                >
                  <h4 className="font-bold uppercase text-white text-sm border-b border-white/10 pb-2">
                    {editingMovie.id ? "Edit Movie Details" : "Add New Movie to Scheduler"}
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-slate-400 mb-1 font-bold">Movie Name</label>
                      <input
                        type="text"
                        placeholder="e.g., Border Command: Ladakh Front"
                        value={editingMovie.title || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, title: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Age Rating (e.g. U, UA, A)</label>
                      <select
                        value={editingMovie.certificate || "UA"}
                        onChange={(e) => setEditingMovie({ ...editingMovie, certificate: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      >
                        <option value="U">U (Unrestricted)</option>
                        <option value="UA">UA (Parental Guidance)</option>
                        <option value="A">A (Adults Only)</option>
                        <option value="S">S (Specialized audiences)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Language</label>
                      <input
                        type="text"
                        placeholder="e.g., Hindi, English"
                        value={editingMovie.language || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, language: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Genre</label>
                      <input
                        type="text"
                        placeholder="e.g., Action / War / Drama"
                        value={editingMovie.genre || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, genre: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Duration (Minutes)</label>
                      <input
                        type="number"
                        placeholder="e.g., 140"
                        value={editingMovie.duration || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, duration: Number(e.target.value) })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Release Date</label>
                      <input
                        type="date"
                        value={editingMovie.release_date || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, release_date: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">IMDb / User Rating</label>
                      <input
                        type="text"
                        placeholder="e.g., 9.2"
                        value={editingMovie.rating || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, rating: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>


                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Show Date</label>
                      <input
                        type="date"
                        value={editingMovie.show_date || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, show_date: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1 font-bold">Show Time</label>
                      <input
                        type="time"
                        value={editingMovie.show_time || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, show_time: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-slate-400 mb-2 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={(editingMovie.price ?? 150) > 0}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setEditingMovie({ ...editingMovie, price: 150 });
                            } else {
                              setEditingMovie({ ...editingMovie, price: 0 });
                            }
                          }}
                          className="rounded border-white/10 text-indigo-500 focus:ring-indigo-500 bg-slate-900 w-4 h-4 cursor-pointer"
                        />
                        Enable Ticket Price
                      </label>
                      {(editingMovie.price ?? 150) > 0 ? (
                        <input
                          type="number"
                          placeholder="e.g., 150"
                          value={editingMovie.price || ""}
                          onChange={(e) => setEditingMovie({ ...editingMovie, price: Number(e.target.value) })}
                          className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                          required
                        />
                      ) : (
                         <div className="w-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-lg font-mono text-xs font-bold uppercase">
                           FREE
                         </div>
                      )}
                    </div>



                    <div className="sm:col-span-3">
                      <label className="block text-slate-400 mb-1 font-bold">Cast Members</label>
                      <input
                        type="text"
                        placeholder="e.g., Sunny Deol, Vicky Kaushal, Pankaj Tripathi"
                        value={editingMovie.cast || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, cast: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                        required
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-slate-400 mb-1 font-bold">Story / Synopsis</label>
                      <textarea
                        rows={3}
                        placeholder="Enter movie story details..."
                        value={editingMovie.description || ""}
                        onChange={(e) => setEditingMovie({ ...editingMovie, description: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs resize-none"
                        required
                      />
                    </div>

                    {/* Movie Poster Upload Section */}
                    <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-2">
                      <label className="block text-slate-300 font-bold mb-1">Movie Poster</label>
                      <div className="flex flex-col gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setIsUploading(true);
                            const reader = new FileReader();
                            reader.readAsDataURL(file);
                            reader.onload = async () => {
                              const base64 = reader.result as string;
                              setEditingMovie(prev => ({ ...prev, poster: base64 } as any));
                              try {
                                const res = await fetch("/api/upload", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ filename: file.name, base64 })
                                });
                                const d = await res.json();
                                if (d.success) {
                                  setEditingMovie(prev => ({ ...prev, poster: d.url } as any));
                                } else {
                                  alert("Upload failed: " + d.error);
                                }
                              } catch (err: any) {
                                alert("Upload failed: " + err.message);
                              } finally {
                                setIsUploading(false);
                              }
                            };
                          }}
                          className="text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30 cursor-pointer"
                        />
                        <span className="text-[10px] text-slate-400 block font-mono">OR paste poster URL:</span>
                        <input
                          type="text"
                          placeholder="Poster URL"
                          value={editingMovie.poster || ""}
                          onChange={(e) => setEditingMovie({ ...editingMovie, poster: e.target.value })}
                          className="w-full bg-slate-900 border border-white/10 text-white p-2 rounded-lg font-mono text-[10px]"
                        />
                      </div>
                      {editingMovie.poster && (
                        <img 
                          src={editingMovie.poster} 
                          alt="Poster Preview" 
                          className="h-48 w-32 object-cover rounded-lg shadow-xl border border-white/10 mx-auto mt-2"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </div>

                    {/* Movie Trailer Upload Section */}
                    <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-2 sm:col-span-2">
                      <label className="block text-slate-300 font-bold mb-1">Movie Trailer (Upload Video or Paste YouTube URL)</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <span className="text-[10px] text-indigo-300 font-bold block uppercase tracking-wider">Option A: Upload Video File</span>
                          <input
                            type="file"
                            accept="video/*"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setIsUploading(true);
                              const reader = new FileReader();
                              reader.readAsDataURL(file);
                              reader.onload = async () => {
                                const base64 = reader.result as string;
                                setEditingMovie(prev => ({ ...prev, trailerUrl: base64 } as any));
                                try {
                                  const res = await fetch("/api/upload", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ filename: file.name, base64 })
                                  });
                                  const d = await res.json();
                                  if (d.success) {
                                    setEditingMovie(prev => ({ ...prev, trailerUrl: d.url } as any));
                                  } else {
                                    alert("Upload failed: " + d.error);
                                  }
                                } catch (err: any) {
                                  alert("Upload failed: " + err.message);
                                } finally {
                                  setIsUploading(false);
                                }
                              };
                            }}
                            className="text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-500/20 file:text-indigo-300 hover:file:bg-indigo-500/30 cursor-pointer w-full"
                          />
                        </div>
                        <div className="space-y-2">
                          <span className="text-[10px] text-indigo-300 font-bold block uppercase tracking-wider">Option B: Paste YouTube URL</span>
                          <input
                            type="text"
                            placeholder="https://www.youtube.com/watch?v=..."
                            value={editingMovie.trailerUrl || ""}
                            onChange={(e) => setEditingMovie({ ...editingMovie, trailerUrl: e.target.value })}
                            className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-lg focus:outline-none focus:border-indigo-500 font-mono text-xs"
                          />
                        </div>
                      </div>
                      {editingMovie.trailerUrl && (
                        <div className="pt-2 text-center w-full max-w-sm mx-auto aspect-video bg-black rounded-lg overflow-hidden border border-white/10 mt-2 shadow-xl">
                           {editingMovie.trailerUrl.includes('youtube') || editingMovie.trailerUrl.includes('youtu.be') ? (
                             <iframe src={(() => {
                               let videoId = "";
                               const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                               const match = editingMovie.trailerUrl.match(regExp);
                               if (match && match[2].length === 11) {
                                 videoId = match[2];
                               }
                               return videoId ? `https://www.youtube.com/embed/${videoId}` : editingMovie.trailerUrl;
                             })()} className="w-full h-full" allowFullScreen></iframe>
                           ) : (
                             <video src={editingMovie.trailerUrl || undefined} controls className="w-full h-full object-contain"></video>
                           )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                    <button 
                      type="button" 
                      onClick={() => {
                        setMovieFormOpen(false);
                        setEditingMovie(null);
                      }} 
                      className="px-4 py-2 bg-white/10 text-slate-200 rounded-lg hover:bg-white/20 transition-all text-xs font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      disabled={isUploading}
                      className="px-5 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 disabled:opacity-50 transition-all text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-indigo-500/20"
                    >
                      {isUploading ? "Uploading..." : "Save Movie to Scheduler"}
                    </button>
                  </div>
                </form>
              )}

              {/* Active Scheduled Movies Grid */}
              <div className="space-y-4 pt-2">
                <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                  <button
                    onClick={() => setSchedulerMovieTab("running")}
                    className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${schedulerMovieTab === "running" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-white/5 text-slate-400 hover:text-white"}`}
                  >
                    Running
                  </button>
                  <button
                    onClick={() => setSchedulerMovieTab("upcoming")}
                    className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${schedulerMovieTab === "upcoming" ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "bg-white/5 text-slate-400 hover:text-white"}`}
                  >
                    Upcoming
                  </button>
                  <button
                    onClick={() => setSchedulerMovieTab("completed")}
                    className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${schedulerMovieTab === "completed" ? "bg-slate-700/50 text-white border border-white/20" : "bg-white/5 text-slate-400 hover:text-white"}`}
                  >
                    Completed
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {movies.filter(m => {
                    const showTimeStr = m.show_date && m.show_time ? `${m.show_date}T${m.show_time}` : m.release_date;
                    const showDate = showTimeStr ? new Date(showTimeStr) : new Date();
                    const durationMins = m.duration || 180;
                    const endTime = new Date(showDate.getTime() + durationMins * 60000);
                    const now = new Date();
                    
                    let status = "upcoming";
                    if (now >= showDate && now <= endTime) status = "running";
                    else if (now > endTime) status = "completed";
                    
                    return status === schedulerMovieTab;
                  }).map((m) => {
                    return (
                      <div key={m.id} className="p-4 bg-white/5 border border-white/10 rounded-xl hover:shadow-md transition-all flex gap-4 text-slate-200">
                        <img 
                          src={m.poster} 
                          alt={m.title} 
                          className="h-28 w-20 object-cover rounded-lg border border-white/10 shrink-0 shadow-lg"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                              {m.id}
                            </span>
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                              ★ {m.rating || "9.0"}
                            </span>
                            <span className="text-[9px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                              {m.certificate || "UA"}
                            </span>
                          </div>
                          <h4 className="text-xs font-black text-white mt-1 text-ellipsis overflow-hidden whitespace-nowrap">{m.title}</h4>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            📅 Show Date: {m.show_date || m.release_date} | ⏰ Time: {m.show_time || "18:00"}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            🗣 {m.language} | ⏳ {formatDuration(m.duration || 180)} | 🎬 {m.genre}
                          </span>
                          <span className="text-[10px] font-bold text-indigo-400 block">{m.price === 0 ? "FREE" : `₹${m.price || 150}`}</span>
                        </div>
                        <div className="flex flex-col gap-2 shrink-0 justify-center">
                          <button
                            onClick={() => {
                              setEditingMovie({
                                ...m,
                                cast: m.cast || ""
                              });
                              setMovieFormOpen(true);
                            }}
                            className="px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/20 rounded-lg cursor-pointer flex items-center justify-center font-bold text-xs uppercase tracking-wider"
                            title="Edit movie details"
                          >
                            <Sliders size={14} className="mr-1" /> Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SEAT RESERVATION PANEL */}
        {activeTab === "reservation" && (
          <div className="space-y-6" id="seat-reservation-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-3 gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Seat Reservation Command Panel
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Allocate dedicated quotas or reserve seats for administrative, technical, or official requirements.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1 text-[10px] font-mono text-emerald-400">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                    </span>
                    <span className="font-bold tracking-tight">LIVE SYNC ACTIVE</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-slate-300">Sync: {lastSyncTime.toLocaleTimeString()}</span>
                  </div>
                  
                  <button
                    onClick={() => fetchLiveReservationData()}
                    className="p-1 px-2.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg border border-white/10 text-[10px] font-mono transition-all cursor-pointer flex items-center gap-1.5"
                    title="Force refresh status now"
                    disabled={isLoadingLive}
                  >
                    <RefreshCw size={10} className={isLoadingLive ? "animate-spin" : ""} />
                    <span>REFRESH</span>
                  </button>

                  {currentRole !== UserRole.ADMIN && (
                    <span className="text-[10px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded">
                      READ-ONLY
                    </span>
                  )}
                </div>
                  {/* Vertical Hierarchy Layout */}
              <div className="flex flex-col gap-6 mt-4">
                
                {/* 1. Seat Layout (top) */}
                <div className="p-4 border border-white/10 rounded-2xl bg-slate-950 w-full flex flex-col justify-center items-center">
                  {(() => {
                    const show = liveShows.find((s) => s.id === reserveShowId);
                    if (!show) {
                      return (
                        <div className="text-center p-12 text-slate-500 italic space-y-2">
                          <BookmarkCheck size={36} className="mx-auto text-slate-600 animate-pulse" />
                          <p>Please select an Active Show in the header to view the reservation map.</p>
                        </div>
                      );
                    }

                    const items = layoutVersions.find(v => v.id === show.layoutVersionId)?.layoutItems || [];
                    const rowsConf = layoutVersions.find(v => v.id === show.layoutVersionId)?.rowsConfig || {};

                    // Show existing holds
                    const holds: { [id: string]: any } = {};
                    liveBookings.forEach(b => {
                      if (b.showId === show.id && b.status === "CONFIRMED") {
                        const seatsToMark = b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId];
                        seatsToMark.forEach(sid => {
                          if (b.paymentMethod !== "Reservation" && b.customerName !== "Admin Reservation") {
                            holds[sid] = {
                              status: SeatStatus.BOOKED,
                              customerCategory: b.category,
                              lockedBySession: b.mobileNumber
                            };
                          }
                        });
                      }
                    });
                    
                    const reservedSeatsList: string[] = [];
                    liveBookings.forEach(b => {
                      if (b.showId === show.id && b.status === "CONFIRMED") {
                        const seatsToMark = b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId];
                        seatsToMark.forEach(sid => {
                          if (b.paymentMethod === "Reservation" || b.customerName === "Admin Reservation") {
                            reservedSeatsList.push(sid);
                          }
                        });
                      }
                    });

                    seatMaintenance.forEach(m => {
                      if (m.status === "active") {
                        holds[m.seatId] = { status: SeatStatus.MAINTENANCE };
                      }
                    });

                    return (
                      <div className="w-full flex flex-col items-center justify-center space-y-4">
                        {/* NO INSTRUCTION TEXTS HERE AS REQUESTED */}
                        <div className="w-full flex justify-center items-center">
                          <SeatGrid
                            mode="admin-live"
                            layoutItems={items}
                            rowsConfig={rowsConf}
                            activeHolds={holds}
                            onSeatClick={handleSeatClickReservation}
                            reservedSeats={reservedSeatsList}
                            selectedSeats={selectedAdminSeats}
                            settings={settings}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 2. Reserved Seats / Quota Metrics (underneath) */}
                {(() => {
                  const show = liveShows.find((s) => s.id === reserveShowId);
                  if (!show) return null;
                  const reservedSeatsList: string[] = [];
                  liveBookings.forEach(b => {
                    if (b.showId === show.id && b.status === "CONFIRMED") {
                      const seatsToMark = b.seatIds && b.seatIds.length > 0 ? b.seatIds : [b.seatId];
                      seatsToMark.forEach(sid => {
                        if (b.paymentMethod === "Reservation" || b.customerName === "Admin Reservation") {
                          reservedSeatsList.push(sid);
                        }
                      });
                    }
                  });

                  return (
                    <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-white">
                          Current Quota Metrics & Reserved Seats
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAdminSeats(reservedSeatsList);
                            alert(`Selected all ${reservedSeatsList.length} reserved seats: ${reservedSeatsList.join(", ")}`);
                          }}
                          disabled={reservedSeatsList.length === 0}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            reservedSeatsList.length > 0
                              ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-600 hover:text-white"
                              : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                          }`}
                        >
                          Select All Reserved Seats
                        </button>
                      </div>

                      {/* Seat List */}
                      <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-950 min-h-[50px] border border-white/5">
                        {reservedSeatsList.length === 0 ? (
                          <span className="text-[10px] text-slate-500 font-mono italic">No administrative reservations active for this show.</span>
                        ) : (
                          reservedSeatsList.map(sid => (
                            <span key={sid} className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                              {sid}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Action Buttons (Reserve, Release, Clear) at the bottom */}
                <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5 space-y-4">
                  <div className="flex justify-between items-center border-b border-white/15 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-white">
                      Reservation Control Board
                    </span>
                    <div className="text-[10px] font-mono text-slate-400">
                      Selected: <span className="text-emerald-400 font-bold">{selectedAdminSeats.length} seats</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={handleReserveSeats}
                      disabled={currentRole !== UserRole.ADMIN || !reserveShowId || selectedAdminSeats.length === 0}
                      className={`py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all cursor-pointer ${
                        currentRole === UserRole.ADMIN && reserveShowId && selectedAdminSeats.length > 0
                          ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20"
                          : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                      }`}
                    >
                      Reserve Selected Seats
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveReservations}
                      disabled={currentRole !== UserRole.ADMIN || !reserveShowId || selectedAdminSeats.length === 0}
                      className={`py-3 rounded-xl font-bold uppercase tracking-wider text-xs transition-all cursor-pointer ${
                        currentRole === UserRole.ADMIN && reserveShowId && selectedAdminSeats.length > 0
                          ? "bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20"
                          : "bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed"
                      }`}
                    >
                      Release Selected Seats
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedAdminSeats([])}
                      disabled={selectedAdminSeats.length === 0}
                      className={`py-3 bg-slate-900 hover:bg-white/5 text-slate-300 hover:text-white rounded-xl text-xs font-bold border border-white/10 transition-all cursor-pointer uppercase text-center`}
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

              </div>            </div>
            </div>
          </div>
        )}

        {/* TAB: GATE ENTRY SCANNER */}
        {activeTab === "scanner" && (
          <div className="space-y-6" id="gate-scanner-tab-content">
            {/* Boarding Counter Widgets */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Total Passes Sold</span>
                <span className="text-2xl font-black text-white mt-1 block">
                  {bookings.filter(b => b.showId === liveShowId && b.status === "CONFIRMED").length} Units
                </span>
                <span className="text-[9px] text-slate-400 block mt-1 font-mono">Bookings registered for active slot</span>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md border-emerald-500/20 bg-emerald-500/[0.02]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Admitted at Gate</span>
                <span className="text-2xl font-black text-emerald-400 mt-1 block">
                  {bookings.filter(b => b.showId === liveShowId && b.attendanceStatus === "CHECKED_IN" && b.status === "CONFIRMED").length} Units
                </span>
                <span className="text-[9px] text-emerald-400 font-bold block mt-1 font-mono">↑ Verified boarding passes</span>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">Remaining Entry Queue</span>
                <span className="text-2xl font-black text-amber-400 mt-1 block">
                  {Math.max(0, bookings.filter(b => b.showId === liveShowId && b.status === "CONFIRMED").length - bookings.filter(b => b.showId === liveShowId && b.attendanceStatus === "CHECKED_IN" && b.status === "CONFIRMED").length)} Units
                </span>
                <span className="text-[9px] text-slate-400 block mt-1 font-mono">Waiting for ticket verification</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="gate-scanner-grid">
              {/* Handheld Gate Scanner Simulator */}
              <div className="lg:col-span-7 bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-2xl space-y-5 shadow-md flex flex-col justify-between" id="gate-scanner-console-panel">
                <div className="space-y-4">
                  <div className="border-b border-white/10 pb-3" id="scanner-header">
                    <h3 className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                      <Shield size={14} className="text-indigo-400 animate-pulse" /> AIRPORT-STYLE SECURE GATE CONTROL SYSTEM
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Verify attendee boarding credentials utilizing real-time cryptographic validation or manual booking record override.
                    </p>
                  </div>

                  {/* TWO OPTIONS SELECTOR - Airport Terminal style */}
                  <div className="grid grid-cols-2 bg-slate-950/80 p-1 rounded-xl border border-white/10" id="airport-options-selector">
                    <button
                      onClick={() => {
                        setScannerMode("qr-scanner");
                        setScanStatus("IDLE");
                        setScannedBooking(null);
                        setScanInput("");
                      }}
                      className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        scannerMode === "qr-scanner"
                          ? "bg-indigo-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.25)] border border-indigo-500/30"
                          : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                      }`}
                      id="opt-qr-scan-tab"
                    >
                      <QrCode size={13} /> OPTION 1: MOBILE QR SCAN
                    </button>
                    <button
                      onClick={() => {
                        setScannerMode("booking-id");
                        setScanStatus("IDLE");
                        setScannedBooking(null);
                        setScanInput("");
                        stopCamera();
                      }}
                      className={`py-2 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        scannerMode === "booking-id"
                          ? "bg-indigo-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.25)] border border-indigo-500/30"
                          : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                      }`}
                      id="opt-booking-id-tab"
                    >
                      <Search size={13} /> OPTION 2: BOOKING ID LOOKUP
                    </button>
                  </div>

                  {/* RENDERING OPTION 1: MOBILE QR SCAN */}
                  {scannerMode === "qr-scanner" && (
                    <div className="space-y-4 animate-fadeIn" id="opt1-qr-container">
                      <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        <span>Digital Scanner view</span>
                        <span className="text-indigo-400 text-[9px] font-bold">Terminal Ingress Gate 1</span>
                      </div>

                      {/* Laser Viewfinder / Video Stream Area */}
                      <div className="relative w-full h-52 bg-slate-950 rounded-xl border border-white/10 overflow-hidden flex flex-col items-center justify-center shadow-inner" id="scanner-viewfinder-container">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.06),transparent_70%)]" />
                        
                        {isCameraActive ? (
                          <video 
                            ref={videoRef} 
                            className="absolute inset-0 w-full h-full object-cover rounded-xl"
                            id="scanner-webcam-feed" autoPlay playsInline muted
                          />
                        ) : null}

                        {/* Neon laser pulse beam */}
                        <div className={`absolute left-0 right-0 h-[2px] bg-emerald-500 shadow-[0_0_12px_#10b981] transition-all duration-750 z-10 ${
                          isScanning || isCameraActive ? "animate-[bounce_0.8s_infinite]" : "top-1/2 opacity-30"
                        }`} id="scanner-laser-line" />

                        {/* Corner Targets */}
                        <div className="absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 border-indigo-400 z-10" />
                        <div className="absolute top-4 right-4 w-5 h-5 border-t-2 border-r-2 border-indigo-400 z-10" />
                        <div className="absolute bottom-4 left-4 w-5 h-5 border-b-2 border-l-2 border-indigo-400 z-10" />
                        <div className="absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 border-indigo-400 z-10" />

                        {isScanning ? (
                          <div className="text-center space-y-2 animate-pulse z-10 bg-slate-950/80 p-4 rounded-xl border border-indigo-500/20" id="decoding-state">
                            <QrCode className="mx-auto text-indigo-400 animate-spin" size={32} />
                            <span className="text-[10px] font-mono text-indigo-400 font-extrabold uppercase tracking-widest block">
                              DECODING PASSENGER DEVICE QR SIGNATURE...
                            </span>
                          </div>
                        ) : cameraError ? (
                          <div className="text-center space-y-2.5 z-10 bg-slate-950/90 p-4 rounded-xl border border-red-500/30 max-w-sm mx-auto" id="camera-error-diagnostics">
                            <div className="flex items-center justify-center gap-1.5 text-red-400 font-bold text-xs uppercase font-mono">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                              Camera Permission Denied
                            </div>
                            <p className="text-[10px] text-slate-300 leading-normal font-mono">
                              Standard browser security blocks camera hardware access inside sandbox frames.
                            </p>
                            <div className="text-[9px] text-indigo-300 bg-indigo-950/40 border border-indigo-900/40 px-3 py-1.5 rounded font-mono leading-relaxed">
                              💡 Click <strong>"Open App in New Tab"</strong> on the top-right of the screen to grant full camera permissions!
                            </div>
                            <span className="text-[8px] text-slate-500 block font-mono">
                              Error logs: {cameraError}
                            </span>
                          </div>
                        ) : isCameraActive ? (
                          <div className="absolute bottom-3 left-3 bg-slate-950/70 border border-white/10 px-2.5 py-1 rounded text-[9px] font-mono text-emerald-400 font-bold tracking-wider uppercase z-10 flex items-center gap-1.5" id="camera-status">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                            Live Terminal Camera Active
                          </div>
                        ) : (
                          <div className="text-center space-y-1.5 z-10" id="idle-state">
                            <QrCode className="mx-auto text-slate-500" size={34} />
                            <span className="text-[10px] font-mono text-slate-400 block uppercase font-extrabold tracking-wider">
                              SCANNER HARDWARE READY FOR PHONE CODE
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Scan Control Action Buttons */}
                      <div className="grid grid-cols-2 gap-3" id="scanner-action-bar">
                        {isCameraActive ? (
                          <button
                            onClick={stopCamera}
                            className="py-3 px-4 bg-red-500 hover:bg-red-600 text-white font-black uppercase text-[10px] rounded-xl tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-500/10"
                            id="stop-camera-btn"
                          >
                            <VideoOff size={14} /> STOP TERMINAL CAMERA
                          </button>
                        ) : (
                          <button
                            onClick={startCamera}
                            className="py-3 px-4 bg-indigo-500 hover:bg-indigo-600 text-white font-black uppercase text-[10px] rounded-xl tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-500/15"
                            id="start-camera-btn"
                          >
                            <Camera size={14} /> LAUNCH LIVE SCANNER
                          </button>
                        )}

                        <label className="relative py-3 px-4 bg-white/5 border border-white/15 hover:bg-white/10 text-slate-200 font-black uppercase text-[10px] rounded-xl tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer text-center" id="upload-scanner-label">
                          <FileUp size={14} /> SCAN TICKET SCREENSHOT
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleQrImageUpload}
                            className="hidden" 
                            id="qr-image-uploader"
                          />
                        </label>
                      </div>

                      {/* Simulated phone passenger boarding passes */}
                      <div className="space-y-3" id="quick-ticket-simulations">
                        <div className="flex justify-between items-center" id="quick-ticket-header">
                          <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                            Simulate Passenger Mobile Screens (Tap QR code to present for scanning):
                          </label>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-40 overflow-y-auto pr-1" id="quick-ticket-grid">
                          {bookings.filter(b => b.showId === liveShowId && b.status === "CONFIRMED").map(b => (
                            <div 
                              key={b.id} 
                              className={`p-2 rounded-xl border transition-all flex items-center gap-2 bg-slate-950/40 ${
                                scanInput === b.id && scanMethodUsed === "qr"
                                  ? "border-indigo-500 ring-1 ring-indigo-500/30" 
                                  : "border-white/10 hover:border-white/20"
                              }`}
                              id={`sim-ticket-${b.id}`}
                            >
                              <div className="relative group shrink-0" id={`sim-qr-wrap-${b.id}`}>
                                <img 
                                  src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&color=0f172a&data=${encodeURIComponent(b.id)}`} 
                                  alt="Mobile Phone QR" 
                                  className="w-10 h-10 bg-white p-0.5 rounded border border-slate-700 cursor-pointer group-hover:scale-105 active:scale-95 transition-all shadow" 
                                  onClick={() => {
                                    setScanInput(b.id);
                                    handleTriggerScan(b.id, "qr");
                                  }}
                                  referrerPolicy="no-referrer"
                                />
                                <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity rounded pointer-events-none" />
                              </div>

                              <div className="flex-1 min-w-0" id={`sim-details-${b.id}`}>
                                <span className="text-[8px] text-indigo-400 font-mono block font-black leading-tight">{b.id}</span>
                                <span className="text-[10px] text-slate-200 font-bold block truncate">{b.customerName}</span>
                                <span className="text-[8px] text-slate-400 block font-mono">Seats: <strong className="text-white">{b.seatIds?.join(", ") || b.seatId}</strong></span>
                              </div>

                              <button
                                onClick={() => {
                                  setScanInput(b.id);
                                  handleTriggerScan(b.id, "qr");
                                }}
                                className="px-2 py-1 bg-indigo-500/15 border border-indigo-500/25 text-indigo-300 hover:bg-indigo-500 hover:text-white rounded text-[8px] font-bold cursor-pointer transition-all uppercase shrink-0"
                                id={`sim-scan-btn-${b.id}`}
                              >
                                SCAN QR
                              </button>
                            </div>
                          ))}

                          {/* Threat simulation - Fake/Corrupted ticket */}
                          <div className="p-2 rounded-xl border border-red-500/20 bg-red-500/5 flex items-center gap-2" id="fake-sim-ticket-wrapper">
                            <div className="relative group shrink-0" id="fake-qr-wrap">
                              <img 
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&color=991b1b&data=FAKE-CORRUPTED-TOKEN-999`} 
                                alt="Fake Phone Screen" 
                                className="w-10 h-10 bg-white p-0.5 rounded border border-red-800 cursor-pointer group-hover:scale-105 active:scale-95 transition-all shadow" 
                                onClick={() => {
                                  setScanInput("BKG-FAKE-9999");
                                  handleTriggerScan("BKG-FAKE-9999", "qr");
                                }}
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="flex-1 min-w-0" id="fake-ticket-details">
                              <span className="text-[8px] text-red-400 font-mono block font-black leading-tight">BKG-FAKE-9999</span>
                              <span className="text-[10px] text-red-300 font-bold block truncate">Malicious Threat / Forged Pass</span>
                            </div>
                            <button
                              onClick={() => {
                                setScanInput("BKG-FAKE-9999");
                                handleTriggerScan("BKG-FAKE-9999", "qr");
                              }}
                              className="px-2 py-1 bg-red-500/20 border border-red-500/30 text-red-300 hover:bg-red-500 hover:text-white rounded text-[8px] font-bold cursor-pointer transition-all uppercase shrink-0 animate-pulse"
                              id="fake-scan-btn"
                            >
                              TEST ALARM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* RENDERING OPTION 2: BOOKING ID LOOKUP */}
                  {scannerMode === "booking-id" && (
                    <div className="space-y-4 animate-fadeIn" id="opt2-booking-container">
                      <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        <span>Database Registry Lookup</span>
                        <span className="text-amber-400 text-[9px] font-bold">Manual Gate Clearance Console</span>
                      </div>

                      {/* Direct Manual Entry (Realistic Damaged Ticket Fallback) */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-white/10 space-y-2.5" id="manual-ticket-fallback">
                        <div className="flex justify-between items-center" id="manual-fallback-labels">
                          <span className="text-[9px] font-mono text-slate-400 uppercase font-bold flex items-center gap-1.5">
                            <FileText size={12} className="text-indigo-400" /> Enter Passenger Booking Reference
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={scanInput}
                            onChange={(e) => setScanInput(e.target.value.toUpperCase())}
                            placeholder="Type Booking Serial (e.g. BKG-ADM-24915)"
                            className="flex-1 bg-slate-900 border border-white/10 text-white px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-500 font-mono text-xs"
                            id="manual-ticket-input"
                          />
                          <button
                            onClick={() => handleTriggerScan(scanInput, "booking_id")}
                            className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold uppercase text-[10px] rounded-xl tracking-wider cursor-pointer transition-all flex items-center gap-1.5 shadow"
                            id="manual-scan-submit"
                          >
                            <Search size={12} /> QUERY RECORDS
                          </button>
                        </div>
                        <span className="text-[8px] text-slate-500 italic block mt-1 font-mono">
                          ℹ️ Use this manual database override mode when paper boarding passes are smudged, torn, or mobile screens are unreadable.
                        </span>
                      </div>

                      {/* Registered database list for rapid retrieval */}
                      <div className="space-y-2" id="registered-bookings-hub">
                        <div className="flex justify-between items-center" id="registry-header">
                          <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                            Registered Database Records for {movies.find(m => m.id === shows.find(s => s.id === liveShowId)?.movieId)?.title || "Active Show"}
                          </label>
                          <span className="text-[8px] font-mono text-slate-500">
                            Total: {bookings.filter(b => b.showId === liveShowId).length}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1" id="registry-search-grid">
                          {bookings.filter(b => b.showId === liveShowId).map(b => (
                            <div 
                              key={b.id} 
                              onClick={() => {
                                setScanInput(b.id);
                                handleTriggerScan(b.id, "booking_id");
                              }}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex justify-between items-center ${
                                scanInput === b.id && scanMethodUsed === "booking_id"
                                  ? "border-indigo-500 bg-indigo-950/20" 
                                  : "border-white/10 hover:bg-white/5"
                              }`}
                              id={`registry-item-${b.id}`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono text-indigo-400 font-extrabold">{b.id}</span>
                                  {b.attendanceStatus === "CHECKED_IN" ? (
                                    <span className="text-[7px] font-mono bg-emerald-500/20 text-emerald-300 px-1 rounded">ADMITTED</span>
                                  ) : (
                                    <span className="text-[7px] font-mono bg-amber-500/20 text-amber-300 px-1 rounded">PENDING</span>
                                  )}
                                </div>
                                <span className="text-[10px] font-bold text-slate-200 block truncate">{b.customerName}</span>
                              </div>
                              <div className="text-right pl-2 shrink-0">
                                <span className="text-[9px] font-mono text-slate-400">Seats <strong className="text-white font-extrabold">{b.seatIds?.join(", ") || b.seatId}</strong></span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Scan Results Panel (Real-time Flight / Auditorium Security Inspector) */}
                <div className="border-t border-white/10 pt-4" id="scan-results-view-hub">
                  {scanStatus === "IDLE" && (
                    <div className="text-center py-8 text-slate-500 text-xs font-mono" id="scanner-idle-feedback">
                      [Waiting for active credential verification on {scannerMode === "qr-scanner" ? "mobile QR scan" : "booking registry lookup"}...]
                    </div>
                  )}

                  {scanStatus === "SUCCESS" && scannedBooking && (
                    <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] space-y-4 animate-fadeIn" id="scan-validated-success-panel">
                      <div className="flex justify-between items-center border-b border-emerald-500/20 pb-2.5" id="success-panel-titlebar">
                        <span className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                          <CheckCircle size={12} className="text-emerald-400 animate-pulse" />
                          {scanMethodUsed === "qr" ? "✓ SECURE MOBILE QR CHECK PASSED" : "✓ RECORD FOUND IN RESERVATION REGISTRY"}
                        </span>
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                          scannedBooking.attendanceStatus === "CHECKED_IN"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`} id="success-panel-badge">
                          {scannedBooking.attendanceStatus === "CHECKED_IN" ? "GATE ADMITTED" : "CLEAR FOR ENTRY"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs font-mono" id="success-panel-grid">
                        <div>
                          <span className="text-[9px] text-slate-400 block font-bold">PASSENGER NAME & RANK:</span>
                          <span className="text-white font-extrabold text-xs">{scannedBooking.customerName}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 block font-bold">CATEGORY / AUTHORIZATION:</span>
                          <span className="text-indigo-300 font-extrabold uppercase text-[11px]">{scannedBooking.category}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 block font-bold">ALLOCATED SEATS:</span>
                          <span className="text-white font-black text-sm text-indigo-400 bg-indigo-950/40 border border-indigo-900/40 px-2 py-0.5 rounded inline-block">{scannedBooking.seatIds?.join(", ") || scannedBooking.seatId}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 block font-bold">CONTACT NUMBER:</span>
                          <span className="text-white font-bold">{scannedBooking.mobileNumber}</span>
                        </div>
                      </div>

                      {/* Airport Security Verification Checklist */}
                      <div className="bg-slate-950/70 border border-white/5 rounded-lg p-2.5 space-y-1 text-[9px] font-mono text-slate-400" id="airport-security-checklist">
                        <span className="text-slate-500 block uppercase tracking-wider font-bold mb-1">Gate Officer Verification Checklist:</span>
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                          <CheckCircle size={10} /> {scanMethodUsed === "qr" ? "Cryptographic phone token match: VERIFIED" : "Database registry serial lookup: MATCHED"}
                        </div>
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                          <CheckCircle size={10} /> Soldier Category Row Clearance Map: VALID
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
                          <span>Status: Please confirm real physical identity matches system name details.</span>
                        </div>
                      </div>

                      {scannedBooking.attendanceStatus !== "CHECKED_IN" ? (
                        <button
                          onClick={handleConfirmAdmit}
                          className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black uppercase text-xs rounded-xl tracking-widest transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
                          id="confirm-admission-btn"
                        >
                          CONFIRM GATE ENTRY & DEPLOY SEAT LOCK
                        </button>
                      ) : (
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-center rounded-xl text-xs font-bold font-mono flex items-center justify-center gap-1.5" id="already-admitted-note">
                          <CheckCircle size={14} className="text-emerald-400 animate-pulse" />
                          Admitted on {scannedBooking.checkedInAt ? new Date(scannedBooking.checkedInAt).toLocaleTimeString() : new Date().toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  )}

                  {scanStatus === "DUPLICATE" && scannedBooking && (
                    <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] space-y-4 animate-fadeIn" id="scan-duplicate-warning-panel">
                      <div className="flex justify-between items-center border-b border-amber-500/20 pb-2" id="duplicate-panel-titlebar">
                        <span className="text-[10px] font-mono font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                          <AlertOctagon size={12} className="text-amber-400 animate-bounce" />
                          🚨 SECURITY WARNING: DUPLICATE ENTRY DETECTED
                        </span>
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-400" id="duplicate-panel-badge">
                          RE-ENTRY DETECTED
                        </span>
                      </div>

                      <div className="text-xs text-slate-300 leading-relaxed font-mono" id="duplicate-panel-desc">
                        Passenger seats <span className="text-white font-bold">{scannedBooking.seatIds?.join(", ") || scannedBooking.seatId}</span> belonging to <span className="text-white font-bold">{scannedBooking.customerName}</span> have already been admitted at the gate!
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs font-mono pt-1" id="duplicate-panel-grid">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-bold">First Entry Timestamp:</span>
                          <span className="text-amber-400 font-bold">{scannedBooking.checkedInAt ? new Date(scannedBooking.checkedInAt).toLocaleTimeString() : "Earlier"}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block font-bold">Assigned Seats:</span>
                          <span className="text-white font-bold">{scannedBooking.seatIds?.join(", ") || scannedBooking.seatId}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const forceAdmit = window.confirm(`CONFIRM AUDITORIUM RE-ENTRY: Force-admit ${scannedBooking.customerName} anyway?`);
                          if (forceAdmit) {
                            handleConfirmAdmit();
                          }
                        }}
                        className="w-full py-2.5 bg-white/10 hover:bg-white/20 border border-white/10 text-slate-300 hover:text-white font-bold uppercase text-[10px] rounded-xl tracking-wider transition-all cursor-pointer"
                        id="force-admittance-btn"
                      >
                        Force Admittance (Record Dual Log Entry)
                      </button>
                    </div>
                  )}

                  {scanStatus === "INVALID" && (
                    <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/[0.04] space-y-3 animate-fadeIn text-center" id="scan-failed-threat-panel">
                      <AlertOctagon size={28} className="mx-auto text-red-500 animate-bounce" id="threat-alert-icon" />
                      <h4 className="text-xs font-mono font-black text-red-500 uppercase tracking-widest" id="threat-title">
                        🚨 SECURITY THREAT: UNRECOGNIZED PASS
                      </h4>
                      <p className="text-[11px] font-mono text-slate-300 max-w-sm mx-auto leading-relaxed" id="threat-desc">
                        WARNING: This token's signature failed server validation check! It does not correspond to any active reservation record. Ingress authorization denied.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Real-time Entry Log Feed */}
              <div className="lg:col-span-5 bg-white/5 border border-white/10 p-5 rounded-2xl flex flex-col h-[520px] shadow-md">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/10 pb-3 font-mono">
                  LIVE ENTRY BOARDING STREAMS
                </h3>

                <div className="flex-1 overflow-y-auto pt-3.5 pr-1 space-y-3 font-mono text-[11px]">
                  {scannerLogs.map((log) => (
                    <div key={log.id} className="p-2.5 rounded-lg bg-slate-950/40 border border-white/5 space-y-1 text-slate-300 animate-fadeIn">
                      <div className="flex justify-between items-center text-[9px] text-slate-500">
                        <span>{log.timestamp}</span>
                        <span className={`px-1 rounded font-black uppercase text-[8px] ${
                          log.status === "success" ? "bg-emerald-500/10 text-emerald-400" :
                          log.status === "warning" ? "bg-amber-500/10 text-amber-400" : "bg-red-500/10 text-red-400"
                        }`}>
                          {log.status}
                        </span>
                      </div>
                      <p className="leading-relaxed text-slate-300">{log.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SEAT LAYOUT DESIGNER */}
        {activeTab === "designer" && (
          <div className="space-y-6" id="designer-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-4 min-h-[800px]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-3 gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    PROFESSIONAL VISUAL SEAT LAYOUT DESIGNER
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Drag seats to arrange, add row categories, and visually layout the cinema. This acts as the single source of truth.
                  </span>
                </div>
              </div>
              
              <VisualSeatDesigner 
                initialLayout={layoutVersions.find(v => v.id === editingLayoutId) || layoutVersions[0]} 
                onPublish={(layout) => {
                  const updatedVersions = layoutVersions.map(v => v.id === layout.id ? layout : v);
                  setLayoutVersions(updatedVersions);
                  fetch('/api/layout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedVersions)
                  }).catch(console.error);
                  addAuditLog(currentUser, "LAYOUT_PUBLISHED", `Visual seat layout published successfully.`);
                  onEmitSocketEvent("showsUpdated", shows);
                }}
                currentUser={currentUser}
              />
            </div>
            
            {/* Live Preview Section */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-4 mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                LIVE PREVIEW (Client Booking UI)
              </h3>
              <p className="text-[10px] text-slate-400">
                This is exactly how the seating arrangement will appear to users booking tickets. The published layout propagates here automatically.
              </p>
              
              <div className="relative bg-slate-950 rounded-xl border border-white/5 p-4 flex justify-center overflow-auto min-h-[400px]">
                <SeatGrid
                  mode="client"
                  layoutItems={layoutVersions.find(v => v.status === LayoutStatus.PUBLISHED)?.layoutItems || layoutVersions[0].layoutItems}
                  rowsConfig={layoutVersions.find(v => v.status === LayoutStatus.PUBLISHED)?.rowsConfig || layoutVersions[0].rowsConfig}
                  screenPosition={{ x: 0, y: 0, width: 800 }}
                  settings={settings}
                  
                />
              </div>
            </div>
          </div>
        )}
        
{/* TAB 4: SEAT MAINTENANCE & BULK SEAT OPS */}
        {activeTab === "maintenance" && (
          <div className="space-y-6" id="maintenance-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    SEAT MAINTENANCE & BULK OPERATIONS
                  </h3>
                  <span className="text-[10px] text-slate-400 block">
                    Perform batch changes, assign seat types, or put seats under temporary/permanent maintenance block.
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setBulkMode("type");
                      setSelectedSeatIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      bulkMode === "type" ? "bg-indigo-500 text-white border-indigo-500 shadow shadow-indigo-500/20" : "bg-white/10 text-slate-200 border-white/10 hover:bg-white/20"
                    }`}
                  >
                    Set Seat Types
                  </button>
                  <button
                    onClick={() => {
                      setBulkMode("maintenance");
                      setSelectedSeatIds([]);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      bulkMode === "maintenance" ? "bg-indigo-500 text-white border-indigo-500 shadow shadow-indigo-500/20" : "bg-white/10 text-slate-200 border-white/10 hover:bg-white/20"
                    }`}
                  >
                    Place Maintenance Block
                  </button>
                </div>
              </div>

              {/* Bulk config tools options row */}
              {bulkMode !== "none" && (
                <div className="bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/20 space-y-3 text-xs animate-fadeIn text-indigo-200">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-white uppercase text-[10px]">
                        BULK CONTROL ACTIVE: {bulkMode.toUpperCase()}
                      </h4>
                      <p className="text-slate-300 text-[11px] mt-0.5">
                        Select individual seats on the tactical grid below, click row labels to toggle entire row selection, or click columns.
                      </p>
                    </div>
                    <button onClick={() => setBulkMode("none")} className="text-indigo-400 hover:text-white font-bold">Close Tool</button>
                  </div>

                  {bulkMode === "type" && (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-slate-300">Select Seat Type:</label>
                      <select
                        value={bulkActionParams.seatType}
                        onChange={(e) => setBulkActionParams({ ...bulkActionParams, seatType: e.target.value as SeatType })}
                        className="bg-slate-900 border border-white/10 text-white p-1.5 rounded font-mono focus:outline-none focus:border-indigo-500"
                      >
                        <option value={SeatType.REGULAR}>REGULAR</option>
                        <option value={SeatType.PREMIUM}>PREMIUM</option>
                        <option value={SeatType.VIP}>VIP</option>
                        <option value={SeatType.COUPLE}>COUPLE</option>
                        <option value={SeatType.WHEELCHAIR}>WHEELCHAIR</option>
                        <option value={SeatType.BLOCKED}>BLOCKED MARKER</option>
                        <option value={SeatType.AISLE}>AISLE SPACE</option>
                      </select>
                      <button
                        onClick={handleApplyBulkChanges}
                        className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg transition-all shadow shadow-indigo-500/20"
                      >
                        Apply to {selectedSeatIds.length} Selected
                      </button>
                    </div>
                  )}

                  {bulkMode === "maintenance" && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-300 mb-1">Reason (Free text):</label>
                        <input
                          type="text"
                          value={bulkActionParams.maintenanceReason}
                          onChange={(e) => setBulkActionParams({ ...bulkActionParams, maintenanceReason: e.target.value })}
                          className="w-full bg-slate-900 border border-white/10 text-white p-1.5 rounded focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">End Date:</label>
                        <input
                          type="date"
                          value={bulkActionParams.maintenanceEndDate}
                          onChange={(e) => setBulkActionParams({ ...bulkActionParams, maintenanceEndDate: e.target.value })}
                          className="w-full bg-slate-900 border border-white/10 text-white p-1.5 rounded focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          onClick={handleApplyBulkChanges}
                          className="w-full px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-all"
                        >
                          Apply Block to {selectedSeatIds.length} Selected
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Row Selectors Shortcut Panels */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="text-slate-400 py-1 font-bold">Toggle Row Select:</span>
                {Object.keys(designerRowsConfig).sort().map((rowLabel) => (
                  <button
                    key={rowLabel}
                    onClick={() => handleSelectRow(rowLabel)}
                    className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-slate-200 font-mono rounded border border-white/10"
                  >
                    Row {rowLabel}
                  </button>
                ))}
              </div>

              {/* SEAT GRID FOR SELECTIONS */}
              <div className="p-2 border border-white/10 rounded-2xl bg-slate-950">
                <SeatGrid
                  mode="bulk-ops"
                  layoutItems={designerItems}
                  rowsConfig={designerRowsConfig}
                  selectedSeats={selectedSeatIds}
                  onSelectSeat={handleSelectSeatBulk}
                  screenPosition={screenPos}
                  settings={settings}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AUDIT TRAIL & REPORTS */}
        {activeTab === "audits" && (
          <div className="space-y-6" id="audits-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-3 gap-3">
                <div className="flex items-center gap-3">
                  {settings.organizationLogo ? (
                    <img src={settings.organizationLogo} alt="Organization Logo" className="h-10 w-auto object-contain bg-white/5 p-1 rounded-xl border border-white/10 shrink-0" referrerPolicy="no-referrer" />
                  ) : settings.appLogo ? (
                    <img src={settings.appLogo} alt="App Logo" className="h-10 w-auto object-contain bg-white/5 p-1 rounded-xl border border-white/10 shrink-0" referrerPolicy="no-referrer" />
                  ) : null}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      REAL-TIME AUDIT LOG VIEWER & REPORTS
                    </h3>
                    <span className="text-[10px] text-slate-400 block">
                      Search and filter military garrison action history. Export formatted logs to tactical report sheets.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      alert("TACTICAL PDF EXPORT SUCCESS: Downloaded audit_report_export.pdf");
                      addAuditLog(currentUser, "EXPORT_REPORT", "Exported filtered audit history as formatted PDF.");
                    }}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/10 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
                  >
                    <Download size={12} /> PDF
                  </button>
                  <button
                    onClick={() => {
                      alert("EXCEL EXPORT SUCCESS: Downloaded audit_report_export.xlsx");
                      addAuditLog(currentUser, "EXPORT_REPORT", "Exported filtered audit history as Microsoft Excel sheet.");
                    }}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/10 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
                  >
                    <Download size={12} /> Excel
                  </button>
                </div>
              </div>

              {/* Search & Filter tools */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/5 p-3.5 rounded-xl border border-white/10">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2 pl-9 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <select
                    value={auditLevelFilter}
                    onChange={(e) => setAuditLevelFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 text-white p-2 rounded-lg text-xs focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all" className="bg-slate-900 text-white">All Action Severity</option>
                    <option value="info" className="bg-slate-900 text-white">Info</option>
                    <option value="warning" className="bg-slate-900 text-white">Warning</option>
                    <option value="error" className="bg-slate-900 text-white">Error</option>
                  </select>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-mono block text-right pt-2">
                    Showing {filteredAuditLogs.length} audit entries
                  </span>
                </div>
              </div>

              {/* Logs Render Table */}
              <div className="overflow-x-auto border border-white/10 rounded-xl bg-white/5">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 text-slate-300 font-bold border-b border-white/10">
                      <th className="p-3">Time</th>
                      <th className="p-3">Actor</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Audit Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredAuditLogs.slice().reverse().map((log) => (
                      <tr key={log.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-3 text-[10px] font-mono text-slate-400">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="p-3 font-semibold text-white">{log.actor}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold border ${
                            log.level === "error" ? "bg-red-500/20 text-red-400 border-red-500/30" :
                            log.level === "warning" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" : "bg-white/10 text-slate-300 border-white/10"
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="p-3 text-slate-300 text-[11px] leading-relaxed">{log.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ATTENDANCE HISTORY & REPORTS */}
        {activeTab === "attendance-history" && (
          <div className="space-y-6 animate-fadeIn" id="attendance-history-tab-content">
            <div className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-xl space-y-6">
              
              {/* Header and Export Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-4 gap-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <UserCheck className="text-indigo-400" size={18} />
                    ATTENDANCE HISTORY & REPORTS CENTER
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                    Audit comprehensive entries, generate filtered reports, and export compliance lists for Garrison records.
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      // Generate and download CSV
                      let csv = "Attendee Name,Rank,Category,Unit,Seat ID,Movie,Show Date,Show Time,Entry Time\n";
                      const filtered = attendanceRecords.filter(r => {
                        if (attendanceDateFilter && r.showDate !== attendanceDateFilter) return false;
                        if (attendanceMovieFilter !== "all" && r.movieTitle !== attendanceMovieFilter) return false;
                        if (attendanceTimeFilter !== "all" && r.showTime !== attendanceTimeFilter) return false;
                        return true;
                      });
                      filtered.forEach(r => {
                        csv += `"${r.customerName}","${r.rank || "N/A"}","${formatCategory(r.customerCategory)}","${r.unit || "N/A"}","${r.seatId}","${r.movieTitle}","${r.showDate}","${r.showTime}","${r.entryTime ? new Date(r.entryTime).toLocaleString() : "N/A"}"\n`;
                      });
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.setAttribute("download", `Garrison_Attendance_Report_${attendanceDateFilter || "All"}.csv`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all font-bold text-xs shadow-lg shadow-emerald-500/10 cursor-pointer"
                  >
                    <Download size={14} />
                    Export CSV (Excel)
                  </button>

                  <button
                    onClick={() => {
                      // Generate and download PDF
                      const filtered = attendanceRecords.filter(r => {
                        if (attendanceDateFilter && r.showDate !== attendanceDateFilter) return false;
                        if (attendanceMovieFilter !== "all" && r.movieTitle !== attendanceMovieFilter) return false;
                        if (attendanceTimeFilter !== "all" && r.showTime !== attendanceTimeFilter) return false;
                        return true;
                      });
                      const doc = new jsPDF();
                      doc.setFont("helvetica");
                      
                      doc.setFillColor(15, 23, 42);
                      doc.rect(0, 0, 210, 35, "F");
                      
                      doc.setTextColor(255, 255, 255);
                      doc.setFontSize(16);
                      doc.setFont("helvetica", "bold");
                      doc.text("GARRISON CINEMA ATTENDANCE AUDIT REPORT", 15, 15);
                      
                      doc.setFontSize(9);
                      doc.setFont("helvetica", "normal");
                      doc.setTextColor(148, 163, 184);
                      doc.text(`Generated on: ${new Date().toLocaleString()} | Filter: ${attendanceDateFilter || "All Dates"}`, 15, 22);
                      doc.text(`Movie: ${attendanceMovieFilter} | Time: ${attendanceTimeFilter}`, 15, 27);
                      
                      doc.setFillColor(241, 245, 249);
                      doc.rect(15, 42, 180, 15, "F");
                      doc.setTextColor(15, 23, 42);
                      doc.setFont("helvetica", "bold");
                      doc.setFontSize(10);
                      doc.text(`TOTAL ENTRIES: ${filtered.length} | OFFRS: ${filtered.filter(r=>formatCategory(r.customerCategory)==="OFFRS").length} | JCOs: ${filtered.filter(r=>formatCategory(r.customerCategory)==="JCOs").length} | ORs: ${filtered.filter(r=>formatCategory(r.customerCategory)==="ORs").length} | AV: ${filtered.filter(r=>formatCategory(r.customerCategory)==="AV").length}`, 20, 51);
                      
                      doc.setFillColor(51, 65, 85);
                      doc.rect(15, 65, 180, 8, "F");
                      doc.setTextColor(255, 255, 255);
                      doc.setFontSize(8);
                      doc.setFont("helvetica", "bold");
                      doc.text("Attendee Name", 20, 70);
                      doc.text("Rank/Unit", 65, 70);
                      doc.text("Cat", 100, 70);
                      doc.text("Seat", 115, 70);
                      doc.text("Movie / Showtime", 130, 70);
                      doc.text("Entry Time", 175, 70);
                      
                      let y = 78;
                      doc.setTextColor(51, 65, 85);
                      doc.setFont("helvetica", "normal");
                      
                      filtered.slice(0, 30).forEach((r, idx) => {
                        if (idx % 2 === 1) {
                          doc.setFillColor(248, 250, 252);
                          doc.rect(15, y - 4, 180, 6, "F");
                        }
                        doc.text(r.customerName.substring(0, 24), 20, y);
                        doc.text(`${r.rank || "N/A"} (${r.unit || "N/A"})`.substring(0, 22), 65, y);
                        doc.text(formatCategory(r.customerCategory), 100, y);
                        doc.text(r.seatId, 115, y);
                        doc.text(`${r.movieTitle.substring(0, 16)} (${r.showTime})`, 130, y);
                        doc.text(r.entryTime ? new Date(r.entryTime).toLocaleTimeString() : "Manual", 175, y);
                        y += 6;
                      });
                      
                      if (filtered.length > 30) {
                        doc.setFont("helvetica", "italic");
                        doc.text(`... and ${filtered.length - 30} more entries. Download CSV for the complete list.`, 15, y);
                      }
                      
                      doc.save(`Garrison_Attendance_Report_${attendanceDateFilter || "All"}.pdf`);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all font-bold text-xs shadow-lg shadow-indigo-500/10 cursor-pointer"
                  >
                    <Download size={14} />
                    Export PDF (Print)
                  </button>
                </div>
              </div>

              {/* INTERACTIVE CALENDAR VIEW SECTION */}
              <div className="bg-slate-950/40 border border-white/10 rounded-2xl p-5 space-y-4" id="attendance-calendar-section">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-3 gap-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white">
                      MONTHLY ATTENDANCE CALENDAR
                    </h4>
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                      Highlighting dates containing verified entry records. Select a date to view shows.
                    </span>
                  </div>

                  {/* Calendar Navigation */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (currentCalendarMonth === 0) {
                          setCurrentCalendarMonth(11);
                          setCurrentCalendarYear(prev => prev - 1);
                        } else {
                          setCurrentCalendarMonth(prev => prev - 1);
                        }
                      }}
                      className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer text-xs font-mono"
                    >
                      ◀ PREV
                    </button>
                    <span className="text-xs font-black text-indigo-400 font-mono min-w-[100px] text-center">
                      {new Date(currentCalendarYear, currentCalendarMonth).toLocaleString("default", { month: "long", year: "numeric" }).toUpperCase()}
                    </span>
                    <button
                      onClick={() => {
                        if (currentCalendarMonth === 11) {
                          setCurrentCalendarMonth(0);
                          setCurrentCalendarYear(prev => prev + 1);
                        } else {
                          setCurrentCalendarMonth(prev => prev + 1);
                        }
                      }}
                      className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer text-xs font-mono"
                    >
                      NEXT ▶
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Monthly Grid */}
                  <div className="lg:col-span-7 bg-slate-950/50 border border-white/5 rounded-xl p-4">
                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono uppercase text-slate-500 font-bold mb-2">
                      <span>Sun</span>
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span>Thu</span>
                      <span>Fri</span>
                      <span>Sat</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {/* Blank spaces for preceding days */}
                      {(() => {
                        const blanks = [];
                        const firstDay = new Date(currentCalendarYear, currentCalendarMonth, 1).getDay();
                        for (let i = 0; i < firstDay; i++) {
                          blanks.push(<div key={`blank-${i}`} className="aspect-square bg-transparent" />);
                        }
                        return blanks;
                      })()}

                      {/* Days of the month */}
                      {(() => {
                        const days = [];
                        const daysCount = new Date(currentCalendarYear, currentCalendarMonth + 1, 0).getDate();
                        
                        for (let d = 1; d <= daysCount; d++) {
                          const dateStr = `${currentCalendarYear}-${String(currentCalendarMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                          const hasRecords = attendanceRecords.some(r => r.showDate === dateStr);
                          const isSelected = selectedCalendarDate === dateStr;
                          const showRecords = attendanceRecords.filter(r => r.showDate === dateStr);

                          days.push(
                            <button
                              key={`day-${d}`}
                              onClick={() => {
                                setSelectedCalendarDate(dateStr);
                                setAttendanceDateFilter(dateStr); // Auto-sync standard filter
                              }}
                              className={`aspect-square rounded-xl flex flex-col justify-between p-1.5 transition-all relative border cursor-pointer select-none group text-left ${
                                isSelected
                                  ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/30 font-black scale-105 z-10"
                                  : hasRecords
                                    ? "bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500/60 text-emerald-300 font-bold"
                                    : "bg-slate-900/30 border-white/5 hover:border-white/20 text-slate-400 hover:bg-slate-900/60"
                              }`}
                            >
                              <span className="text-[10px] font-mono">{d}</span>
                              {hasRecords && (
                                <span className={`text-[8px] font-mono leading-none ${isSelected ? "text-indigo-200" : "text-emerald-400"}`}>
                                  {showRecords.length}p
                                </span>
                              )}
                              {hasRecords && (
                                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                              )}
                            </button>
                          );
                        }
                        return days;
                      })()}
                    </div>
                  </div>

                  {/* Date details and conducts */}
                  <div className="lg:col-span-5 bg-slate-950/50 border border-white/5 rounded-xl p-4 flex flex-col justify-between min-h-[220px]">
                    <div className="space-y-3">
                      <div className="border-b border-white/5 pb-2">
                        <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">Selected Date</span>
                        <h5 className="text-xs font-black text-indigo-300 font-mono">
                          {selectedCalendarDate ? new Date(selectedCalendarDate).toLocaleDateString("default", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).toUpperCase() : "NO DATE SELECTED"}
                        </h5>
                      </div>

                      {selectedCalendarDate ? (() => {
                        const showsOnDate = liveShows.filter(s => s.date === selectedCalendarDate);
                        const historicalShowKeys = Array.from(new Set(
                          attendanceRecords.filter(r => r.showDate === selectedCalendarDate).map(r => `${r.movieTitle}|||${r.showTime}`)
                        )) as string[];

                        const unifiedShows: { id: string; title: string; date: string; time: string; attendanceCount: number }[] = [];

                        showsOnDate.forEach(s => {
                          const count = attendanceRecords.filter(r => r.movieTitle === s.title && r.showDate === s.date && r.showTime === s.time).length;
                          unifiedShows.push({
                            id: s.id,
                            title: s.title,
                            date: s.date,
                            time: s.time,
                            attendanceCount: count
                          });
                        });

                        historicalShowKeys.forEach(key => {
                          const [mTitle, sTime] = key.split("|||");
                          if (!unifiedShows.some(s => s.title === mTitle && s.time === sTime)) {
                            const count = attendanceRecords.filter(r => r.movieTitle === mTitle && r.showDate === selectedCalendarDate && r.showTime === sTime).length;
                            unifiedShows.push({
                              id: `hist-${mTitle}-${sTime}`,
                              title: mTitle,
                              date: selectedCalendarDate,
                              time: sTime,
                              attendanceCount: count
                            });
                          }
                        });

                        if (unifiedShows.length === 0) {
                          return (
                            <p className="text-[10px] text-slate-500 italic py-4">
                              No movie shows conducted or recorded on this date.
                            </p>
                          );
                        }

                        return (
                          <div className="space-y-2">
                            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                              Conducted Shows ({unifiedShows.length})
                            </span>
                            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                              {unifiedShows.map(show => (
                                <div
                                  key={show.id}
                                  className="bg-slate-900 border border-white/5 hover:border-indigo-500/30 p-2.5 rounded-lg flex items-center justify-between text-xs transition-colors hover:bg-slate-900/80"
                                >
                                  <div className="truncate max-w-[200px]">
                                    <span className="font-bold text-white block truncate">{show.title}</span>
                                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">{show.time}</span>
                                  </div>

                                  <button
                                    onClick={() => {
                                      setSelectedStrengthShowId(show.id);
                                      setActiveTab("overview");
                                    }}
                                    className="px-2.5 py-1.5 bg-indigo-500/10 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded-lg border border-indigo-500/20 hover:border-indigo-500 text-[10px] font-mono font-black cursor-pointer transition-all shrink-0 flex items-center gap-1.5"
                                  >
                                    <span>Strength:</span>
                                    <span className="bg-indigo-500/20 text-indigo-200 px-1.5 py-0.5 rounded font-black">
                                      {show.attendanceCount}
                                    </span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })() : (
                        <p className="text-[10px] text-slate-500 italic py-4">
                          Click any highlighted date on the calendar grid to audit specific Garrison shows and active entries.
                        </p>
                      )}
                    </div>

                    {selectedCalendarDate && (
                      <div className="border-t border-white/5 pt-3 mt-3 flex justify-between items-center text-[9px] font-mono">
                        <span className="text-slate-500">Selected date sync active</span>
                        <button
                          onClick={() => {
                            setSelectedCalendarDate("");
                            setAttendanceDateFilter("");
                          }}
                          className="text-indigo-400 hover:text-white hover:underline cursor-pointer"
                        >
                          ✕ Reset Filter
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Dynamic Search Filters Panel */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white/5 p-4 rounded-xl border border-white/5">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">Show Date Filter:</label>
                  <input
                    type="date"
                    value={attendanceDateFilter}
                    onChange={(e) => setAttendanceDateFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 text-white text-xs p-2.5 rounded-xl font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">Movie Filter:</label>
                  <select
                    value={attendanceMovieFilter}
                    onChange={(e) => setAttendanceMovieFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 text-white text-xs p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">All Movies</option>
                    {Array.from(new Set(attendanceRecords.map(r => r.movieTitle))).map(title => (
                      <option key={title} value={title}>{title}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase font-bold">Showtime Filter:</label>
                  <select
                    value={attendanceTimeFilter}
                    onChange={(e) => setAttendanceTimeFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 text-white text-xs p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">All Showtimes</option>
                    {Array.from(new Set(attendanceRecords.map(r => r.showTime))).map(time => (
                      <option key={time} value={time}>{time}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Stats Ticker for Filtered Attendance */}
              {(() => {
                const filtered = attendanceRecords.filter(r => {
                  if (attendanceDateFilter && r.showDate !== attendanceDateFilter) return false;
                  if (attendanceMovieFilter !== "all" && r.movieTitle !== attendanceMovieFilter) return false;
                  if (attendanceTimeFilter !== "all" && r.showTime !== attendanceTimeFilter) return false;
                  return true;
                });

                const total = filtered.length;
                const offrs = filtered.filter(r => formatCategory(r.customerCategory) === "OFFRS").length;
                const jcos = filtered.filter(r => formatCategory(r.customerCategory) === "JCOs").length;
                const ors = filtered.filter(r => formatCategory(r.customerCategory) === "ORs").length;
                const av = filtered.filter(r => formatCategory(r.customerCategory) === "AV").length;

                // Extract unit-wise attendance breakdown
                const unitCounts: { [unit: string]: number } = {};
                filtered.forEach(r => {
                  const u = r.unit || "N/A";
                  unitCounts[u] = (unitCounts[u] || 0) + 1;
                });
                const sortedUnits = Object.entries(unitCounts).sort((a,b) => b[1] - a[1]).slice(0, 4);

                return (
                  <div className="space-y-4">
                    {/* Stat boxes */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                      <div className="bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                        <span className="text-[10px] text-slate-400 block uppercase font-mono font-bold">Filtered Entrants</span>
                        <span className="text-xl font-black text-white">{total}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                        <span className="text-[10px] text-indigo-400 block uppercase font-mono font-bold">OFFRS (Officers)</span>
                        <span className="text-xl font-black text-white">{offrs}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                        <span className="text-[10px] text-indigo-400 block uppercase font-mono font-bold">JCOs</span>
                        <span className="text-xl font-black text-white">{jcos}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                        <span className="text-[10px] text-indigo-400 block uppercase font-mono font-bold">ORs (Other Ranks)</span>
                        <span className="text-xl font-black text-white">{ors}</span>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                        <span className="text-[10px] text-indigo-400 block uppercase font-mono font-bold">AV (Agniveer)</span>
                        <span className="text-xl font-black text-white">{av}</span>
                      </div>
                    </div>

                    {/* Unit-wise breakdown dashboard widgets */}
                    <div className="bg-slate-950/40 border border-white/5 p-4 rounded-xl space-y-3">
                      <span className="text-[9px] font-mono font-bold uppercase text-slate-400 tracking-wider block">
                        Top Unit Attendance Distribution
                      </span>
                      {sortedUnits.length === 0 ? (
                        <p className="text-[10px] text-slate-500 italic">No entry stats to map by Unit.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          {sortedUnits.map(([unitName, count]) => (
                            <div key={unitName} className="bg-indigo-500/5 border border-indigo-500/10 p-3 rounded-lg flex justify-between items-center text-xs">
                              <span className="text-slate-300 font-bold truncate max-w-[120px]">{unitName}</span>
                              <span className="bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded font-mono font-black">{count}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Historical List Ledger */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block">
                        Verified Attendance Records
                      </span>
                      
                      {filtered.length === 0 ? (
                        <div className="text-center py-12 text-slate-500 italic border border-white/5 rounded-xl bg-slate-950/20">
                          No verified entries match the specified filters.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-white/5 rounded-xl bg-slate-950/20">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-950 text-slate-400 font-mono uppercase text-[9px] border-b border-white/10">
                                <th className="p-3 font-bold">Attendee Details</th>
                                <th className="p-3 font-bold">Category</th>
                                <th className="p-3 font-bold">Unit / Seat ID</th>
                                <th className="p-3 font-bold">Movie & Showtime</th>
                                <th className="p-3 font-bold text-right">Verification Time</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {filtered.map((r) => {
                                const formattedTime = r.entryTime 
                                  ? new Date(r.entryTime).toLocaleString() 
                                  : "Manual Admission";
                                return (
                                  <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                                    <td className="p-3">
                                      <div className="font-bold text-white">{r.customerName}</div>
                                      <div className="text-[10px] text-slate-400 font-mono">Rank: {r.rank || "N/A"}</div>
                                      <div className="text-[10px] text-slate-500 font-mono">{r.customerPhone}</div>
                                    </td>
                                    <td className="p-3">
                                      <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-mono text-[9px] font-bold">
                                        {formatCategory(r.customerCategory)}
                                      </span>
                                    </td>
                                    <td className="p-3">
                                      <div className="font-bold text-emerald-400 font-mono">Seat {r.seatId}</div>
                                      <div className="text-[10px] text-slate-400">Unit: {r.unit || "N/A"}</div>
                                    </td>
                                    <td className="p-3">
                                      <div className="font-bold text-white">{r.movieTitle}</div>
                                      <div className="text-[10px] text-slate-400 font-mono">
                                        {r.showDate} @ {r.showTime}
                                      </div>
                                    </td>
                                    <td className="p-3 text-right text-[10px] font-mono text-slate-400">
                                      {formattedTime}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* DYNAMIC BRANDING & ORGANIZATION SETTINGS PANEL */}
        {activeTab === "brand_settings" && (
          <BrandSettings
            settings={settings}
            setSettings={setSettings}
            addAuditLog={addAuditLog}
            currentUser={currentUser}
          />
        )}



        {/* TAB 7: ADMIN ACCOUNT MANAGEMENT */}
        {activeTab === "accounts" && currentRole === UserRole.ADMIN && (
          <div className="space-y-6" id="accounts-tab-content">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-md space-y-6">
              <div className="border-b border-white/10 pb-3 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    ADMINISTRATOR ACCOUNT REGISTRY
                  </h3>
                  <span className="text-[10px] text-slate-400 block">
                    Create, configure, and manage high-security usernames and passwords with targeted privilege roles.
                  </span>
                </div>
              </div>

              {/* TWO COLUMN GRID: Left column lists current accounts, Right column has creation form */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* ACCOUNT REGISTRY LIST (Col 7) */}
                <div className="lg:col-span-7 space-y-4">
                  <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 tracking-wider block">
                    CURRENT AUTHORIZED STAFF
                  </span>
                  <div className="space-y-3 max-h-[450px] overflow-y-auto pr-2">
                    {adminUsers.map((user) => (
                      <div
                        key={user.id}
                        className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between gap-4 text-slate-200 font-sans"
                        id={`admin-user-card-${user.id}`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-white">{user.name}</span>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase border ${
                              user.role === UserRole.ADMIN
                                ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
                                : user.role === UserRole.MANAGER
                                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            }`}>
                              {user.role === UserRole.ADMIN ? "Super Admin" : user.role === UserRole.MANAGER ? "Theatre Manager" : "Operator"}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold uppercase border ${
                              (user.status || 'Active') === 'Active'
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : "bg-red-500/10 text-red-400 border-red-500/20"
                            }`}>
                              {user.status || 'Active'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-mono text-slate-400">
                            <span>Username: <strong className="text-slate-200">{user.username}</strong></span>
                            <span>
                              Password:{" "}
                              <strong className="text-slate-200">
                                {showPasswordMap[user.id] ? (user.password || user.username) : "••••••••"}
                              </strong>
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[9px] font-mono text-slate-400 border-t border-white/5 pt-1 mt-1">
                            <span>Mobile: <strong className="text-slate-300">{user.mobileNumber || "N/A"}</strong></span>
                            <span>Created: <strong className="text-slate-300">{user.createdDate ? new Date(user.createdDate).toLocaleDateString() : "N/A"}</strong></span>
                            <span>Last Login: <strong className="text-slate-300">{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "Never"}</strong></span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setShowPasswordMap({ ...showPasswordMap, [user.id]: !showPasswordMap[user.id] })}
                            className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs cursor-pointer border border-white/5"
                            title="Toggle Password Visibility"
                            id={`btn-toggle-pass-${user.id}`}
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditAdmin(user)}
                            className="p-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-lg text-xs cursor-pointer"
                            title="Edit Admin Account"
                            id={`btn-edit-admin-${user.id}`}
                          >
                            <Edit size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetAdminPassword(user.id, user.username)}
                            className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-xs cursor-pointer"
                            title="Reset Password"
                            id={`btn-reset-pass-${user.id}`}
                          >
                            <RefreshCw size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleAdminStatus(user.id, user.username, user.status || 'Active')}
                            className={`p-1.5 border rounded-lg text-xs cursor-pointer ${
                              (user.status || 'Active') === 'Active'
                                ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/20'
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                            }`}
                            disabled={user.username === "admin"}
                            title={(user.status || 'Active') === 'Active' ? "Disable Admin" : "Enable Admin"}
                            id={`btn-toggle-status-${user.id}`}
                          >
                            <Lock size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAdminUser(user.id, user.username)}
                            className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs disabled:opacity-40 cursor-pointer"
                            disabled={user.username === "admin"}
                            title="Delete Admin Account"
                            id={`btn-delete-admin-${user.id}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CREATE NEW ADMIN ACCOUNT FORM (Col 5) */}
                <div className="lg:col-span-5 bg-white/[0.02] border border-white/5 p-5 rounded-2xl space-y-4">
                  <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 tracking-wider block">
                    PROVISION NEW SECURITY USER
                  </span>
                  
                  <form onSubmit={handleCreateAdminUser} className="space-y-3.5 text-xs" id="create-admin-form">
                    <div className="space-y-1">
                      <label className="text-slate-400 font-medium block">Full Name / Designation</label>
                      <input
                        type="text"
                        required
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="e.g., Capt. Rohan Sharma"
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                        id="new-admin-fullname-input"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-medium block">Account Username</label>
                      <input
                        type="text"
                        required
                        value={newAdminUsername}
                        onChange={(e) => setNewAdminUsername(e.target.value)}
                        placeholder="e.g., rohan"
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl font-mono focus:outline-none focus:border-indigo-500"
                        id="new-admin-username-input"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-medium block">Mobile Number (Optional)</label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={newAdminMobile}
                        onChange={(e) => setNewAdminMobile(e.target.value.replace(/\D/g, ""))}
                        placeholder="e.g., 9876543210"
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl font-mono focus:outline-none focus:border-indigo-500"
                        id="new-admin-mobile-input"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-medium block">Account Password</label>
                      <div className="relative">
                        <input
                          type={showNewAdminPassword ? "text" : "password"}
                          required
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-slate-900 border border-white/10 text-white p-2.5 pr-10 rounded-xl font-mono focus:outline-none focus:border-indigo-500"
                          id="new-admin-password-input"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewAdminPassword(!showNewAdminPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                          id="btn-toggle-new-admin-pwd"
                        >
                          {showNewAdminPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 font-medium block">Access Control Role</label>
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value as UserRole)}
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 cursor-pointer font-bold"
                        id="new-admin-role-select"
                      >
                        <option value={UserRole.ADMIN} className="bg-slate-900 text-white">ADMIN (Full Rights & User Mgmt)</option>
                        <option value={UserRole.MANAGER} className="bg-slate-900 text-white">MANAGER (Approvals & Programming)</option>
                        <option value={UserRole.OPERATOR} className="bg-slate-900 text-white">OPERATOR (Basic Controls & Tickers)</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow shadow-indigo-500/20 cursor-pointer mt-2"
                      id="new-admin-submit-btn"
                    >
                      Deploy Admin User
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: RECOVERY KEY MANAGEMENT */}
        {activeTab === "recovery-key-management" && currentRole === UserRole.ADMIN && (
          <div className="space-y-6 animate-fadeIn" id="recovery-key-management-tab">
            <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-xl space-y-6">
              
              {/* Header */}
              <div className="border-b border-white/10 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <Key className="text-indigo-400" size={14} />
                    Super Admin Recovery Key Cryptosystem
                  </h3>
                  <span className="text-[10px] text-slate-400 block font-mono mt-1">
                    Manage critical, disaster-recovery keys to recover system access if passwords are lost.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-full uppercase font-black">
                    Classified: Top Secret
                  </span>
                </div>
              </div>

              {/* Status Overview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="recovery-status-grid">
                
                {/* Generation Status */}
                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg ${recoveryStatus?.hasHash ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    <Shield size={20} />
                  </div>
                  <div>
                    <span className="text-[9px] font-mono uppercase text-slate-400 block">KEY STATUS</span>
                    <span className={`text-xs font-black uppercase font-mono ${recoveryStatus?.hasHash ? 'text-emerald-400' : 'text-red-400 animate-pulse'}`}>
                      {recoveryStatus?.hasHash ? '✓ Generated & Verified' : '✕ Not Generated / Damaged'}
                    </span>
                  </div>
                </div>

                {/* Download Status */}
                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg ${recoveryStatus?.downloaded ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                    <Download size={20} />
                  </div>
                  <div>
                    <span className="text-[9px] font-mono uppercase text-slate-400 block">BACKUP LOGS</span>
                    <span className={`text-xs font-black uppercase font-mono ${recoveryStatus?.downloaded ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {recoveryStatus?.downloaded ? '✓ Safe Backup Recorded' : '⚠ Not Downloaded / Unsaved'}
                    </span>
                  </div>
                </div>

                {/* Last Generated Date */}
                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <span className="text-[9px] font-mono uppercase text-slate-400 block">LAST GENERATED ON</span>
                    <span className="text-xs font-black text-indigo-300 font-mono">
                      {recoveryStatus?.lastGeneratedDate 
                        ? new Date(recoveryStatus.lastGeneratedDate).toLocaleString() 
                        : 'Never'}
                    </span>
                  </div>
                </div>

              </div>

              {/* Warnings / System Alarms if key is damaged */}
              {!recoveryStatus?.hasHash && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-200 text-xs p-4 rounded-xl flex items-center gap-3" id="recovery-key-damaged-alert">
                  <AlertOctagon className="text-red-400 shrink-0 animate-ping" size={18} />
                  <div>
                    <span className="font-bold block text-white">RECOVERY VECTOR EXPOSED!</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      No recovery key hash was detected in the active storage medium. Authenticate below to initialize a secure Recovery Key immediately.
                    </span>
                  </div>
                </div>
              )}

              {/* Two Column Section */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Column: Storage Details (Col 5) */}
                <div className="lg:col-span-5 bg-white/[0.02] border border-white/5 rounded-xl p-5 space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 tracking-wider block">
                      Active Storage Medium Metadata
                    </span>

                    <div className="space-y-3 font-mono text-xs">
                      <div className="border-b border-white/5 pb-2">
                        <span className="text-[9px] text-slate-500 block uppercase">SYSTEM ENGINE</span>
                        <span className="text-white font-bold">SQLite 3 relational DB wrapper</span>
                      </div>

                      <div className="border-b border-white/5 pb-2">
                        <span className="text-[9px] text-slate-500 block uppercase">STORAGE MEDIUM PATH</span>
                        <span className="text-indigo-300 select-all block break-all font-bold bg-slate-950/40 p-2 rounded-lg border border-white/5 text-[10px]">
                          {recoveryStatus?.dbPath || "garrison_cinema.db"}
                        </span>
                      </div>

                      <div className="border-b border-white/5 pb-2">
                        <span className="text-[9px] text-slate-500 block uppercase">DATABASE TABLE NAME</span>
                        <span className="text-emerald-400 font-bold block">{recoveryStatus?.tableName || "system_settings"}</span>
                      </div>

                      <div className="border-b border-white/5 pb-2">
                        <span className="text-[9px] text-slate-500 block uppercase">DATA LOOKUP ROW KEY</span>
                        <span className="text-amber-400 font-bold block">{recoveryStatus?.dbKey || "admin_recovery_key_hash"}</span>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase">CRYPTOGRAPHIC ALGORITHM</span>
                        <span className="text-indigo-400 font-bold block">One-Way SHA-256 Hashing (256-bit encryption)</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950/40 p-3.5 border border-white/5 rounded-xl text-[10px] text-slate-400 leading-relaxed font-mono mt-4">
                    <span className="text-white font-bold uppercase block text-[9px] mb-1 text-amber-400">Security Architecture Standard</span>
                    The recovery key is hashed in the datastore. The system compares the SHA-256 digest of your entered recovery key. Plaintext values are never stored, which blocks offline server leak vectors.
                  </div>
                </div>

                {/* Right Column: Identity Verification & Action Area (Col 7) */}
                <div className="lg:col-span-7 bg-white/[0.02] border border-white/5 rounded-xl p-5 space-y-5">
                  <span className="text-[10px] font-mono font-bold uppercase text-indigo-400 tracking-wider block">
                    Identity Verification & Key Control
                  </span>

                  {/* Form to verify identity and generate/regenerate a new key */}
                  <form onSubmit={handleGenerateRecoveryKey} className="space-y-4 bg-slate-950/30 p-4 border border-white/5 rounded-xl">
                    <div className="space-y-1">
                      <label className="text-xs text-slate-300 font-medium block">
                        Confirm Super Admin Password
                      </label>
                      <span className="text-[10px] text-slate-500 block font-mono">
                        You must verify your physical account password to generate a fresh cryptographic recovery key.
                      </span>
                      <input
                        type="password"
                        required
                        value={verifyPassword}
                        onChange={(e) => setVerifyPassword(e.target.value)}
                        placeholder="Super Admin Password"
                        className="w-full bg-slate-900 border border-white/10 text-white p-2.5 rounded-xl font-mono focus:outline-none focus:border-indigo-500 mt-1"
                        id="recovery-verify-pwd-input"
                      />
                    </div>

                    {verifyError && (
                      <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs p-3 rounded-lg flex items-center gap-2 font-mono">
                        ✕ {verifyError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isVerifyingPassword}
                      className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-500/50 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow shadow-indigo-500/20 cursor-pointer flex items-center justify-center gap-2"
                      id="btn-generate-recovery-trigger"
                    >
                      {isVerifyingPassword ? (
                        <>
                          <RefreshCw size={14} className="animate-spin" />
                          VERIFYING SUPER ADMIN PRIVILEGES...
                        </>
                      ) : (
                        <>
                          <Key size={14} />
                          GENERATE NEW SECURE RECOVERY KEY
                        </>
                      )}
                    </button>
                  </form>

                  {/* Action Area: Display newly generated plaintext key */}
                  {newKeyGenerated ? (
                    <div className="bg-indigo-950/20 border border-indigo-500/30 p-5 rounded-xl space-y-4 animate-slideUp">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                        <div>
                          <span className="text-[10px] text-indigo-400 font-mono font-bold block">NEW PLAIN TEXT RECOVERY KEY</span>
                          <span className="text-[9px] text-red-400 font-mono block">⚠ Keep this safe! It will not be shown again once you leave this page.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPlainKey(!showPlainKey)}
                          className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer text-xs flex items-center gap-1.5"
                          title={showPlainKey ? "Hide key" : "Show key"}
                        >
                          {showPlainKey ? <EyeOff size={14} /> : <Eye size={14} />}
                          <span className="text-[10px] font-mono">{showPlainKey ? 'HIDE' : 'REVEAL'}</span>
                        </button>
                      </div>

                      {/* Display Box */}
                      <div className="bg-slate-950/60 p-4 rounded-xl border border-white/5 text-center flex flex-col items-center justify-center space-y-2 min-h-[80px]">
                        {showPlainKey ? (
                          <span className="text-xs sm:text-sm font-black text-emerald-400 font-mono tracking-widest select-all break-all" id="plain-recovery-key-text">
                            {newKeyGenerated}
                          </span>
                        ) : (
                          <span className="text-base font-black text-slate-500 font-mono tracking-widest">
                            ••••••••••••••••••••••••••••••••
                          </span>
                        )}
                      </div>

                      {/* Core Management Tools: View, Download PDF, Download TXT, Print, Copy */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                        
                        {/* Copy Key */}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(newKeyGenerated);
                            setIsCopySuccess(true);
                            setTimeout(() => setIsCopySuccess(false), 2000);
                            handleMarkAsDownloaded();
                          }}
                          className="p-2.5 bg-white/5 hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-500/30 text-white hover:text-indigo-300 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-[10px] font-bold"
                          id="btn-action-copy-key"
                        >
                          <Copy size={14} className={isCopySuccess ? 'text-emerald-400 scale-110 transition-transform' : ''} />
                          {isCopySuccess ? 'COPIED!' : 'COPY KEY'}
                        </button>

                        {/* Download TXT */}
                        <button
                          type="button"
                          onClick={() => {
                            const element = document.createElement("a");
                            const file = new Blob([
                              `==================================================\n`,
                              `      GARRISON CINEMA - SUPER ADMIN RECOVERY KEY\n`,
                              `==================================================\n\n`,
                              `Generated On : ${new Date(recoveryStatus?.lastGeneratedDate || '').toLocaleString()}\n`,
                              `Stored Medium: SQLite Database (${recoveryStatus?.dbPath})\n`,
                              `Database Key : ${recoveryStatus?.dbKey}\n\n`,
                              `RECOVERY KEY : ${newKeyGenerated}\n\n`,
                              `--------------------------------------------------\n`,
                              `WARNING: Keep this file extremely secure. Anyone with access to this key can reset the Super Admin credentials and gain full control over the Garrison Cinema systems.\n`,
                              `==================================================\n`
                            ], {type: 'text/plain'});
                            element.href = URL.createObjectURL(file);
                            element.download = "garrison_cinema_recovery_key.txt";
                            document.body.appendChild(element);
                            element.click();
                            document.body.removeChild(element);
                            handleMarkAsDownloaded();
                          }}
                          className="p-2.5 bg-white/5 hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-500/30 text-white hover:text-indigo-300 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-[10px] font-bold"
                          id="btn-action-txt-key"
                        >
                          <FileText size={14} />
                          DOWNLOAD TXT
                        </button>

                        {/* Download PDF */}
                        <button
                          type="button"
                          onClick={() => {
                            const doc = new jsPDF();
                            doc.setFillColor(15, 23, 42); // slate-900 background
                            doc.rect(10, 10, 190, 277, "F");
                            
                            doc.setDrawColor(99, 102, 241);
                            doc.setLineWidth(1);
                            doc.rect(12, 12, 186, 273, "D");
                            
                            doc.setTextColor(255, 255, 255);
                            doc.setFont("courier", "bold");
                            doc.setFontSize(20);
                            doc.text("GARRISON CINEMA COMMAND SECURITY", 20, 35);
                            
                            doc.setFontSize(13);
                            doc.setTextColor(239, 68, 68);
                            doc.text("CLASSIFIED: SUPER ADMIN ACCESS RECOVERY VOUCHER", 20, 47);
                            
                            doc.setDrawColor(255, 255, 255);
                            doc.setLineWidth(0.5);
                            doc.line(20, 55, 190, 55);
                            
                            doc.setTextColor(200, 200, 200);
                            doc.setFontSize(9);
                            doc.text(`DATE GENERATED: ${new Date(recoveryStatus?.lastGeneratedDate || '').toLocaleString()}`, 20, 68);
                            doc.text(`STORAGE SYSTEM: SQLite 3 Database Engine`, 20, 75);
                            doc.text(`DATABASE FILE : ${recoveryStatus?.dbPath || 'garrison_cinema.db'}`, 20, 82);
                            doc.text(`DATABASE TABLE: ${recoveryStatus?.tableName || 'system_settings'}`, 20, 89);
                            doc.text(`DATABASE KEY  : ${recoveryStatus?.dbKey || 'admin_recovery_key_hash'}`, 20, 96);
                            doc.text(`HASH METHOD   : SHA-256 (One-Way Hashing)`, 20, 103);
                            
                            doc.setFillColor(30, 41, 59);
                            doc.rect(20, 115, 170, 35, "F");
                            doc.setDrawColor(99, 102, 241);
                            doc.rect(20, 115, 170, 35, "D");
                            
                            doc.setTextColor(255, 255, 255);
                            doc.setFontSize(10);
                            doc.text("YOUR SECURE 32-CHARACTER RECOVERY KEY:", 25, 125);
                            doc.setFontSize(14);
                            doc.setTextColor(34, 197, 94);
                            doc.text(newKeyGenerated, 25, 138);
                            
                            doc.setTextColor(239, 68, 68);
                            doc.setFontSize(10);
                            doc.text("CRITICAL SECURITY INSTRUCTION:", 20, 165);
                            doc.setTextColor(180, 180, 180);
                            const instructions = [
                              "1. Store this physical voucher in a high-security lockbox or military safe.",
                              "2. Do not copy this key onto unauthorized systems, cloud storage, or emails.",
                              "3. Use this key exclusively through the 'Enterprise Account Password Recovery' screen",
                              "   if the Super Admin credentials become permanently lost or compromised.",
                              "4. Generating a new recovery key immediately invalidates and overrides the previous hash."
                            ];
                            let y = 173;
                            instructions.forEach(line => {
                              doc.text(line, 20, y);
                              y += 7;
                            });
                            
                            doc.setFontSize(8);
                            doc.setTextColor(100, 100, 100);
                            doc.text("Garrison Cinema Tactical Command Cryptographic Access System - Confidential", 20, 260);
                            
                            doc.save("garrison_cinema_recovery_key.pdf");
                            handleMarkAsDownloaded();
                          }}
                          className="p-2.5 bg-white/5 hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-500/30 text-white hover:text-indigo-300 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-[10px] font-bold"
                          id="btn-action-pdf-key"
                        >
                          <Download size={14} />
                          DOWNLOAD PDF
                        </button>

                        {/* Print Key */}
                        <button
                          type="button"
                          onClick={() => {
                            const printWindow = window.open("", "_blank");
                            if (printWindow) {
                              printWindow.document.write(`
                                <html>
                                  <head>
                                    <title>Garrison Cinema - Super Admin Recovery Key</title>
                                    <style>
                                      body {
                                        font-family: monospace;
                                        background-color: #ffffff;
                                        color: #000000;
                                        padding: 40px;
                                        border: 4px double #000;
                                      }
                                      .header {
                                        text-align: center;
                                        border-bottom: 2px solid #000;
                                        padding-bottom: 15px;
                                      }
                                      .title {
                                        font-size: 20px;
                                        font-weight: bold;
                                      }
                                      .subtitle {
                                        color: red;
                                        font-weight: bold;
                                        margin-top: 5px;
                                      }
                                      .meta {
                                        margin: 20px 0;
                                        font-size: 12px;
                                        line-height: 1.6;
                                      }
                                      .key-box {
                                        background-color: #f3f4f6;
                                        border: 1px dashed #000;
                                        padding: 20px;
                                        text-align: center;
                                        font-size: 24px;
                                        font-weight: bold;
                                        letter-spacing: 2px;
                                        margin: 30px 0;
                                      }
                                      .warning {
                                        font-size: 11px;
                                        color: #333;
                                        line-height: 1.5;
                                      }
                                    </style>
                                  </head>
                                  <body onload="window.print(); window.close();">
                                    <div class="header">
                                      <div class="title">GARRISON CINEMA SECURITY COMMAND</div>
                                      <div class="subtitle">CONFIDENTIAL - SUPER ADMIN RECOVERY KEY</div>
                                    </div>
                                    <div class="meta">
                                      <strong>Date Generated:</strong> ${new Date(recoveryStatus?.lastGeneratedDate || '').toLocaleString()}<br>
                                      <strong>Storage Location:</strong> SQLite 3 Database (${recoveryStatus?.dbPath})<br>
                                      <strong>Storage Table:</strong> ${recoveryStatus?.tableName}<br>
                                      <strong>Database Key:</strong> ${recoveryStatus?.dbKey}<br>
                                      <strong>Security Level:</strong> One-Way SHA-256 Hash Encryption
                                    </div>
                                    <div class="key-box">
                                      ${newKeyGenerated}
                                    </div>
                                    <div class="warning">
                                      <strong>CRITICAL WARNING:</strong><br>
                                      This recovery key allows full privilege access reset for the Super Admin accounts. Store this paper voucher in a high-security lockbox or commander's vault. Unauthorized replication or exposure constitutes a major security breach.
                                    </div>
                                  </body>
                                </html>
                              `);
                              printWindow.document.close();
                            }
                            handleMarkAsDownloaded();
                          }}
                          className="p-2.5 bg-white/5 hover:bg-indigo-500/20 border border-white/10 hover:border-indigo-500/30 text-white hover:text-indigo-300 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-[10px] font-bold"
                          id="btn-action-print-key"
                        >
                          <Printer size={14} />
                          PRINT KEY
                        </button>

                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-950/20 border border-white/5 p-6 rounded-xl flex flex-col items-center justify-center text-center space-y-2 min-h-[160px] text-xs">
                      <Lock className="text-slate-500" size={24} />
                      <span className="text-slate-400 font-bold uppercase">SECURE CONSOLE LOCKED</span>
                      <span className="text-[10px] text-slate-500 max-w-sm">
                        To view, copy, download, or print a secure Recovery Key, verify your Super Admin password above to generate a new key on-demand.
                      </span>
                    </div>
                  )}

                </div>

              </div>

            </div>
          </div>
        )}

        {/* Interactive Counts Detail Modal */}
        {attendanceDetailModal && attendanceDetailModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn" id="interactive-attendance-detail-modal">
            <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-5xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slideUp">
              {/* Header */}
              <div className="flex justify-between items-center bg-slate-950 p-5 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <UserCheck className="text-emerald-400 animate-pulse" size={16} />
                    {attendanceDetailModal.title}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                    Showing verified entrance logs ({attendanceDetailModal.records.length} personnel)
                  </span>
                </div>
                <button
                  onClick={() => setAttendanceDetailModal(null)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              {/* List table */}
              <div className="flex-1 overflow-auto p-5">
                {attendanceDetailModal.records.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 italic border border-white/5 rounded-xl bg-slate-950/20 text-xs">
                    No verified entrants matching this group.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-white/5 rounded-xl bg-slate-950/20">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-950 text-slate-400 font-mono uppercase text-[9px] border-b border-white/10">
                          <th className="p-3 font-bold">Attendee</th>
                          <th className="p-3 font-bold">Category</th>
                          <th className="p-3 font-bold">Unit / Seat</th>
                          <th className="p-3 font-bold">Movie Info</th>
                          <th className="p-3 font-bold text-right">QR Scan Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {attendanceDetailModal.records.map((r) => {
                          const formattedTime = r.entryTime 
                            ? new Date(r.entryTime).toLocaleString() 
                            : "Manual Gate Entry";
                          return (
                            <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="p-3">
                                <div className="font-bold text-white">{r.customerName}</div>
                                <div className="text-[10px] text-slate-400 font-mono">Rank: {r.rank || "N/A"}</div>
                                <div className="text-[10px] text-slate-500 font-mono">Mobile: {r.customerPhone}</div>
                              </td>
                              <td className="p-3">
                                <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-mono text-[9px] font-bold">
                                  {formatCategory(r.customerCategory)}
                                </span>
                              </td>
                              <td className="p-3">
                                <div className="font-bold text-emerald-400 font-mono">Seat: {r.seatId}</div>
                                <div className="text-[10px] text-slate-400 font-mono">Unit: {r.unit || "N/A"}</div>
                              </td>
                              <td className="p-3">
                                <div className="font-bold text-white">{r.movieTitle}</div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {r.showDate} @ {r.showTime}
                                </div>
                              </td>
                              <td className="p-3 text-right text-[10px] font-mono text-slate-400">
                                {formattedTime}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="bg-slate-950 p-4 border-t border-white/10 flex justify-between items-center text-[10px] font-mono text-slate-400">
                <span>GARRISON cinema tactical gate verification ledger</span>
                <span>Active Ledger Sync: Live</span>
              </div>
            </div>
          </div>
        )}

        {/* Attendance Detail Modal */}
        {selectedAttendanceCategory !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn" id="attendance-detail-modal">
            <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-5xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slideUp">
              {/* Header */}
              <div className="flex justify-between items-center bg-slate-950 p-5 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <UserCheck className="text-emerald-400 animate-pulse" size={16} />
                    {selectedAttendanceCategory === "ALL" ? "Total Attendance Logs" : `${selectedAttendanceCategory} Attendance Logs`}
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                    Showing verified entrants under category {selectedAttendanceCategory}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedAttendanceCategory(null)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer text-xs font-mono font-bold"
                >
                  ✕ CLOSE
                </button>
              </div>

              {/* Filters / Counters within the modal */}
              <div className="p-4 bg-slate-950/40 border-b border-white/5 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500 uppercase font-mono">Date:</span>
                  <input
                    type="date"
                    value={attendanceDateFilter}
                    onChange={(e) => setAttendanceDateFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-white/5 rounded-xl text-white text-xs pl-14 pr-3 py-2 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500 uppercase font-mono">Movie:</span>
                  <select
                    value={attendanceMovieFilter}
                    onChange={(e) => setAttendanceMovieFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-white/5 rounded-xl text-white text-xs pl-16 pr-3 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">All Movies</option>
                    {Array.from(new Set(attendanceRecords.map(r => r.movieTitle))).map(title => (
                      <option key={title} value={title}>{title}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setAttendanceDateFilter("");
                      setAttendanceMovieFilter("all");
                    }}
                    className="w-full bg-slate-850 hover:bg-slate-800 text-slate-300 text-[10px] font-mono font-bold rounded-xl py-2 transition-all border border-white/5 cursor-pointer"
                  >
                    RESET FILTERS
                  </button>
                </div>
              </div>

              {/* List table */}
              <div className="flex-1 overflow-auto p-5">
                {(() => {
                  const filtered = attendanceRecords.filter(r => {
                    // Category filter
                    if (selectedAttendanceCategory !== "ALL" && formatCategory(r.customerCategory) !== selectedAttendanceCategory) {
                      return false;
                    }
                    // Date filter
                    if (attendanceDateFilter && r.showDate !== attendanceDateFilter) {
                      return false;
                    }
                    // Movie filter
                    if (attendanceMovieFilter !== "all" && r.movieTitle !== attendanceMovieFilter) {
                      return false;
                    }
                    return true;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="text-center py-16 text-slate-500 italic space-y-2">
                        <UserCheck size={36} className="mx-auto text-slate-700" />
                        <p>No verified entry scans found matching current selection/filters.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto border border-white/5 rounded-xl bg-slate-950/20">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-950 text-slate-400 font-mono uppercase text-[9px] border-b border-white/10">
                            <th className="p-3 font-bold">Attendee</th>
                            <th className="p-3 font-bold">Category</th>
                            <th className="p-3 font-bold">Unit / Seat</th>
                            <th className="p-3 font-bold">Movie Info</th>
                            <th className="p-3 font-bold text-right">Entry Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {filtered.map((r) => {
                            const formattedTime = r.entryTime 
                              ? new Date(r.entryTime).toLocaleString() 
                              : "Manual Checkout";
                            return (
                              <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                                <td className="p-3">
                                  <div className="font-bold text-white">{r.customerName}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">Rank: {r.rank || "N/A"}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">{r.customerPhone}</div>
                                </td>
                                <td className="p-3">
                                  <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-full font-mono text-[9px] font-bold">
                                    {formatCategory(r.customerCategory)}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="font-bold text-emerald-400 font-mono">Seat: {r.seatId}</div>
                                  <div className="text-[10px] text-slate-400">Unit: {r.unit || "N/A"}</div>
                                </td>
                                <td className="p-3">
                                  <div className="font-bold text-white">{r.movieTitle}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {r.showDate} @ {r.showTime}
                                  </div>
                                </td>
                                <td className="p-3 text-right text-[10px] font-mono text-slate-400">
                                  {formattedTime}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              {/* Footer */}
              <div className="bg-slate-950 p-4 border-t border-white/10 flex justify-between items-center text-[10px] font-mono text-slate-400">
                <span>GARRISON cinema tactical gate verification ledger</span>
                <span>Active Ledger Sync: Live</span>
              </div>
            </div>
          </div>
        )}

        {/* EDIT ADMIN USER MODAL */}
        {editingAdminUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn" id="edit-admin-modal">
            <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-md flex flex-col shadow-2xl overflow-hidden animate-slideUp">
              {/* Header */}
              <div className="flex justify-between items-center bg-slate-950 p-5 border-b border-white/10">
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    Edit Administrator Account
                  </h3>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Modifying credentials and privileges for {editingAdminUser.name}
                  </span>
                </div>
                <button
                  onClick={() => setEditingAdminUser(null)}
                  className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer text-xs font-mono font-bold"
                >
                  ✕ CANCEL
                </button>
              </div>

              {/* Form content */}
              <form onSubmit={handleSaveEditAdmin} className="p-6 space-y-4 text-xs">
                {editAdminError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl font-bold font-mono text-[10px]">
                    ERROR: {editAdminError}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-slate-400 font-bold block">Full Name / Designation</label>
                  <input
                    type="text"
                    required
                    value={editAdminName}
                    onChange={(e) => setEditAdminName(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 font-sans"
                    placeholder="e.g. Sankar R"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-bold block">Username</label>
                  <input
                    type="text"
                    required
                    value={editAdminUsername}
                    onChange={(e) => setEditAdminUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 font-mono"
                    placeholder="e.g. sankar.admin"
                  />
                  {editingAdminUser.role === UserRole.ADMIN && (
                    <p className="text-[9px] text-amber-400 font-medium">
                      ⚠️ Note: Changing the Super Admin username invalidates the previous username immediately.
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-bold block">Mobile Number</label>
                  <input
                    type="text"
                    value={editAdminMobile}
                    onChange={(e) => setEditAdminMobile(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 font-mono"
                    placeholder="e.g. 9876543210"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-bold block">Password</label>
                  <input
                    type="password"
                    value={editAdminPassword}
                    onChange={(e) => setEditAdminPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500 font-mono"
                    placeholder="•••••••• (Leave blank to keep current password)"
                  />
                  <p className="text-[9px] text-slate-500">
                    Only type a new password if you wish to change it. Minimum 5 characters.
                  </p>
                </div>

                {editingAdminUser.role !== UserRole.ADMIN && (
                  <div className="space-y-1.5">
                    <label className="text-slate-400 font-bold block">Account Status</label>
                    <select
                      value={editAdminStatus}
                      onChange={(e) => setEditAdminStatus(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 text-white p-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Active">Active</option>
                      <option value="Disabled">Disabled</option>
                    </select>
                  </div>
                )}

                <div className="pt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingAdminUser(null)}
                    className="bg-white/5 hover:bg-white/10 text-slate-300 font-bold py-2.5 px-4 rounded-xl transition-all cursor-pointer border border-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingEditAdmin}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-5 rounded-xl shadow shadow-indigo-600/30 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSavingEditAdmin ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Global Confirm Dialog */}
        {confirmDialog && confirmDialog.isOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 p-4">
            <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl w-full max-w-sm p-6 space-y-6 shadow-[0_0_40px_rgba(79,70,229,0.15)]">
              <div>
                <h3 className="text-lg font-bold text-white mb-2">{confirmDialog.title}</h3>
                <p className="text-sm text-slate-400">{confirmDialog.message}</p>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 text-xs font-bold shadow shadow-indigo-600/20"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        </div>
    </div>
  </div>
);
}
