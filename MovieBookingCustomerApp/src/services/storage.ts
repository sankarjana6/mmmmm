import AsyncStorage from "@react-native-async-storage/async-storage";
import { Movie, Show, Booking, UserCategory, SeatLayoutVersion, SeatStatus, WaitingListEntry, LayoutStatus } from "../types";

// Seed initial data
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

// Generates 140 seats layout items
const generateLayoutItems = () => {
  const items = [];
  const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];
  for (const row of rows) {
    const cols = row === "A" || row === "B" ? 10 : 14;
    for (let c = 1; c <= cols; c++) {
      items.push({
        id: `${row}-${c}`,
        rowLabel: row,
        colIndex: c,
        seatType: row === "A" || row === "B" ? 2 : 0, // VIP for Offrs
        x: c * 25,
        y: rows.indexOf(row) * 30
      });
    }
  }
  return items;
};

const INITIAL_LAYOUT: SeatLayoutVersion = {
  id: "layout-s1-v1",
  screenId: "screen-1",
  versionNumber: 1,
  description: "Standard Garrison 140 seat layout",
  status: LayoutStatus.PUBLISHED,
  layoutItems: generateLayoutItems() as any,
  rowsConfig: {
    A: UserCategory.OFFICER,
    B: UserCategory.OFFICER,
    C: UserCategory.JCO,
    D: UserCategory.JCO,
    E: UserCategory.JCO,
    F: UserCategory.OR,
    G: UserCategory.OR,
    H: UserCategory.OR,
    I: UserCategory.OR,
    J: UserCategory.OR,
    K: UserCategory.OR
  },
  approvalHistory: [],
  canvasWidth: 500,
  canvasHeight: 400,
  screenPosition: { x: 50, y: 10, width: 400 }
};

export class GarrisonStorage {
  static async init() {
    const movies = await AsyncStorage.getItem("movies");
    if (!movies) {
      await AsyncStorage.setItem("movies", JSON.stringify(INITIAL_MOVIES));
      await AsyncStorage.setItem("shows", JSON.stringify(INITIAL_SHOWS));
      await AsyncStorage.setItem("layout", JSON.stringify(INITIAL_LAYOUT));
      await AsyncStorage.setItem("bookings", JSON.stringify([]));
      await AsyncStorage.setItem("waiting_list", JSON.stringify([]));
      await AsyncStorage.setItem("active_holds", JSON.stringify({}));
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

  static async getLayout(): Promise<SeatLayoutVersion> {
    const data = await AsyncStorage.getItem("layout");
    return data ? JSON.parse(data) : INITIAL_LAYOUT;
  }

  static async getBookings(): Promise<Booking[]> {
    const data = await AsyncStorage.getItem("bookings");
    return data ? JSON.parse(data) : [];
  }

  static async addBooking(booking: Booking) {
    const bookings = await this.getBookings();
    bookings.push(booking);
    await AsyncStorage.setItem("bookings", JSON.stringify(bookings));

    // Release holding seat
    const holds = await this.getHolds();
    delete holds[booking.seatId];
    await AsyncStorage.setItem("active_holds", JSON.stringify(holds));
  }

  static async getWaitingList(): Promise<WaitingListEntry[]> {
    const data = await AsyncStorage.getItem("waiting_list");
    return data ? JSON.parse(data) : [];
  }

  static async joinWaitingList(entry: WaitingListEntry) {
    const list = await this.getWaitingList();
    list.push(entry);
    await AsyncStorage.setItem("waiting_list", JSON.stringify(list));
  }

  static async getHolds(): Promise<{ [seatId: string]: { status: SeatStatus; customerCategory?: any; lockedBySession?: string; lockedUntil?: string } }> {
    const data = await AsyncStorage.getItem("active_holds");
    return data ? JSON.parse(data) : {};
  }

  static async setHold(seatId: string, status: SeatStatus, category?: any, phone?: string) {
    const holds = await this.getHolds();
    if (status === SeatStatus.AVAILABLE) {
      delete holds[seatId];
    } else {
      holds[seatId] = {
        status,
        customerCategory: category,
        lockedBySession: phone,
        lockedUntil: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      };
    }
    await AsyncStorage.setItem("active_holds", JSON.stringify(holds));
  }

  static async clearHolds() {
    await AsyncStorage.setItem("active_holds", JSON.stringify({}));
  }

  static async getProfile(): Promise<{ name: string; phone: string; category: UserCategory } | null> {
    const data = await AsyncStorage.getItem("user_profile");
    return data ? JSON.parse(data) : null;
  }

  static async saveProfile(profile: { name: string; phone: string; category: UserCategory }) {
    await AsyncStorage.setItem("user_profile", JSON.stringify(profile));
  }

  static async clearAll() {
    await AsyncStorage.removeItem("user_profile");
    await AsyncStorage.setItem("bookings", JSON.stringify([]));
    await AsyncStorage.setItem("waiting_list", JSON.stringify([]));
    await AsyncStorage.setItem("active_holds", JSON.stringify({}));
  }
}
