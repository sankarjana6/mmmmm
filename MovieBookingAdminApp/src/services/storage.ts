import AsyncStorage from "@react-native-async-storage/async-storage";
import { Movie, Show, Booking, AuditLog, AdminUser, UserRole } from "../types";

const INITIAL_MOVIES: Movie[] = [
  {
    id: "movie-1",
    title: "Border (Tactical Restoration)",
    poster: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&q=80&w=400",
    banner: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&q=80&w=1200",
    duration: 178,
    genre: "War, Drama",
    language: "Hindi",
    cast: "Sunny Deol, Suniel Shetty",
    certificate: "U/A"
  },
  {
    id: "movie-2",
    title: "Uri: The Surgical Strike",
    poster: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&q=80&w=400",
    banner: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&q=80&w=1200",
    duration: 138,
    genre: "Action, Thriller",
    language: "Hindi",
    cast: "Vicky Kaushal, Yami Gautam",
    certificate: "A"
  }
];

const INITIAL_SHOWS: Show[] = [
  {
    id: "show-1",
    title: "Morning Parade Special",
    date: new Date().toISOString().split("T")[0],
    time: "10:00 AM",
    price: 120,
    movieId: "movie-1",
    cinemaId: "cinema-1",
    screenId: "screen-1",
    layoutVersionId: "layout-s1-v1"
  },
  {
    id: "show-2",
    title: "Evening Retreat screening",
    date: new Date().toISOString().split("T")[0],
    time: "18:30 PM",
    price: 150,
    movieId: "movie-2",
    cinemaId: "cinema-1",
    screenId: "screen-1",
    layoutVersionId: "layout-s1-v1"
  }
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 1,
    timestamp: new Date().toISOString(),
    actor: "Col. S. K. Verma",
    action: "SYSTEM_INITIALIZE",
    detail: "Garrison seating and gate security parameters initialized on mobile node",
    level: "info"
  }
];

export class AdminStorage {
  static async init() {
    const movies = await AsyncStorage.getItem("movies");
    if (!movies) {
      await AsyncStorage.setItem("movies", JSON.stringify(INITIAL_MOVIES));
      await AsyncStorage.setItem("shows", JSON.stringify(INITIAL_SHOWS));
      await AsyncStorage.setItem("bookings", JSON.stringify([]));
      await AsyncStorage.setItem("audit_logs", JSON.stringify(INITIAL_AUDIT_LOGS));
    }
  }

  static async getMovies(): Promise<Movie[]> {
    const data = await AsyncStorage.getItem("movies");
    return data ? JSON.parse(data) : [];
  }

  static async getShows(): Promise<Show[]> {
    const data = await AsyncStorage.getItem("shows");
    return data ? JSON.parse(data) : [];
  }

  static async addShow(show: Show) {
    const shows = await this.getShows();
    shows.push(show);
    await AsyncStorage.setItem("shows", JSON.stringify(shows));
    await this.addAuditLog("Admin Node", "ADD_SHOW", `Scheduled show ${show.title} on ${show.date}`);
  }

  static async getBookings(): Promise<Booking[]> {
    const data = await AsyncStorage.getItem("bookings");
    return data ? JSON.parse(data) : [];
  }

  static async saveBookings(bookings: Booking[]) {
    await AsyncStorage.setItem("bookings", JSON.stringify(bookings));
  }

  static async getAuditLogs(): Promise<AuditLog[]> {
    const data = await AsyncStorage.getItem("audit_logs");
    return data ? JSON.parse(data) : [];
  }

  static async addAuditLog(actor: string, action: string, detail: string, level: "info" | "warning" | "error" = "info") {
    const logs = await this.getAuditLogs();
    const newLog: AuditLog = {
      id: logs.length + 1,
      timestamp: new Date().toISOString(),
      actor,
      action,
      detail,
      level
    };
    logs.unshift(newLog); // Newest first
    await AsyncStorage.setItem("audit_logs", JSON.stringify(logs));
  }

  static async checkInBooking(bookingId: string, operatorName: string): Promise<{ success: boolean; message: string; booking?: Booking }> {
    const bookings = await this.getBookings();
    const idx = bookings.findIndex((b) => b.id === bookingId);
    
    if (idx === -1) {
      return { success: false, message: "No clearance profile matching this token." };
    }

    const booking = bookings[idx];
    if (booking.attendanceStatus === "CHECKED_IN") {
      return { success: false, message: `Ticket already checked-in at ${booking.checkedInAt}`, booking };
    }

    booking.attendanceStatus = "CHECKED_IN";
    booking.checkedInAt = new Date().toISOString();
    bookings[idx] = booking;

    await this.saveBookings(bookings);
    await this.addAuditLog(operatorName, "QR_CHECK_IN", `Admitted passenger ${booking.customerName} into Seat ${booking.seatId}`);

    return { success: true, message: "Gate Check-In Approved!", booking };
  }

  static async getAdminSession(): Promise<AdminUser | null> {
    const data = await AsyncStorage.getItem("admin_session");
    return data ? JSON.parse(data) : null;
  }

  static async setAdminSession(session: AdminUser | null) {
    if (session) {
      await AsyncStorage.setItem("admin_session", JSON.stringify(session));
    } else {
      await AsyncStorage.removeItem("admin_session");
    }
  }

  static async clearAll() {
    await AsyncStorage.removeItem("admin_session");
    await AsyncStorage.setItem("bookings", JSON.stringify([]));
    await AsyncStorage.setItem("shows", JSON.stringify(INITIAL_SHOWS));
    await AsyncStorage.setItem("audit_logs", JSON.stringify(INITIAL_AUDIT_LOGS));
  }
}
