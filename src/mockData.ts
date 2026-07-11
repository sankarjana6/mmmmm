/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  UserRole,
  UserCategory,
  SeatType,
  SeatStatus,
  LayoutStatus,
  Movie,
  Cinema,
  Screen,
  SeatLayoutItem,
  SeatLayoutVersion,
  Show,
  SeatState,
  Booking,
  WaitingListEntry,
  SystemSettings,
  AuditLog,
  AdminUser
} from "./types";

export const mockAdminUsers: AdminUser[] = [
  { id: 1, username: "admin", role: UserRole.ADMIN, name: "Col. S. K. Verma" },
  { id: 2, username: "manager", role: UserRole.MANAGER, name: "Maj. Rajesh Sen" },
  { id: 3, username: "operator", role: UserRole.OPERATOR, name: "Havildar Amit Kumar" }
];

export const mockUsers = [
  { id: "u1", name: "Capt. Rohan Sharma", mobileNumber: "9876543210", category: UserCategory.OFFICER, status: "active" as const, unit: "21 MTN DIV SIG REGT" },
  { id: "u2", name: "Subedar Baldev Singh", mobileNumber: "9876543211", category: UserCategory.JCO, status: "active" as const, unit: "15 SIKH LI" },
  { id: "u3", name: "Sepoy Sunil Dutt", mobileNumber: "9876543212", category: UserCategory.OR, status: "active" as const, unit: "8 JAK RIF" },
  { id: "u4", name: "Havildar Gurpreet Singh", mobileNumber: "9876543213", category: UserCategory.OR, status: "active" as const, unit: "3 PUNJAB" },
  { id: "u5", name: "Lt. Col. Vikrant Mehta", mobileNumber: "9876543214", category: UserCategory.OFFICER, status: "active" as const, unit: "21 DIV HQ" }
];

export const mockMovies: Movie[] = [
  {
    id: "m1",
    title: "Border Command: Ladakh Front",
    poster: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=300&q=80",
    banner: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80",
    duration: 142,
    genre: "Action / War / Drama",
    language: "Hindi",
    cast: "Sunny Deol, Vicky Kaushal, Pankaj Tripathi",
    certificate: "UA",
    trailerUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
  },
  {
    id: "m2",
    title: "The Regiment: 21 Mountain",
    poster: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=300&q=80",
    banner: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80",
    duration: 128,
    genre: "Biography / Patriotic",
    language: "Hindi",
    cast: "Sidharth Malhotra, Kiara Advani",
    certificate: "U",
    trailerUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
  },
  {
    id: "m3",
    title: "Rescue Mission: Sikkim",
    poster: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=300&q=80",
    banner: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1200&q=80",
    duration: 115,
    genre: "Thriller / Disaster",
    language: "Hindi & Gorkhali",
    cast: "Manoj Bajpayee, Kay Kay Menon",
    certificate: "UA",
    trailerUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ"
  }
];

export const mockCinemas: Cinema[] = [
  { id: "c1", name: "21 MTN DIV Garrison Cinema", location: "Srinagar Cantonment" }
];

export const mockScreens: Screen[] = [
  { id: "s1", cinemaId: "c1", name: "Main Auditorium (Screen 1)", activeLayoutId: "layout-s1-v1" }
];

// Helper to generate a realistic initial layout
export function generateInitialLayout(screenId: string): SeatLayoutItem[] {
  const items: SeatLayoutItem[] = [];
  const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K"]; // Skipping 'I' as per general seat naming
  const colsCount = 14;

  rows.forEach((row, rIdx) => {
    for (let c = 1; c <= colsCount; c++) {
      let seatType = SeatType.REGULAR;
      if (rIdx < 2) {
        seatType = SeatType.VIP; // Top rows A and B are VIP (Officers)
      } else if (rIdx < 5) {
        seatType = SeatType.PREMIUM; // C, D, E are Premium (JCOs)
      } else {
        seatType = SeatType.REGULAR; // F, G, H, J, K are Regular (OR)
      }

      // Add side and center gaps
      if (c === 7 || c === 8) {
        if (row === "A") {
          seatType = SeatType.VIP;
        } else {
          seatType = SeatType.AISLE;
        }
      }

      // Add some wheelchair spots on the back corner
      if (row === "K" && (c === 1 || c === 14)) {
        seatType = SeatType.WHEELCHAIR;
      }

      // Blocked seat for ventilation / projection equipment
      if (row === "F" && c === 1) {
        seatType = SeatType.BLOCKED;
      }

      // Calculate simple coordinates for our canvas
      items.push({
        id: `${row}-${c}`,
        rowLabel: row,
        colIndex: c,
        seatType,
        x: c * 44 + 40,
        y: rIdx * 50 + 100
      });
    }
  });

  return items;
}

export const initialRowsConfig: { [rowLabel: string]: UserCategory } = {
  "A": UserCategory.OFFICER,
  "B": UserCategory.OFFICER,
  "C": UserCategory.JCO,
  "D": UserCategory.JCO,
  "E": UserCategory.JCO,
  "F": UserCategory.OR,
  "G": UserCategory.OR,
  "H": UserCategory.OR,
  "J": UserCategory.OR,
  "K": UserCategory.OR
};

export const mockLayoutVersions: SeatLayoutVersion[] = [
  {
    id: "layout-s1-v1",
    screenId: "s1",
    versionNumber: 1,
    description: "Standard Tactical Layout (21 MTN DIV SIG REGT)",
    status: LayoutStatus.PUBLISHED,
    layoutItems: generateInitialLayout("s1"),
    rowsConfig: initialRowsConfig,
    canvasWidth: 800,
    canvasHeight: 650,
    screenPosition: { x: 100, y: 600, width: 600 },
    approvalHistory: [
      {
        status: LayoutStatus.DRAFT,
        actor: "Maj. Rajesh Sen (Manager)",
        comment: "Created first tactical grid draft",
        timestamp: "2026-07-01T10:00:00Z"
      },
      {
        status: LayoutStatus.PENDING_APPROVAL,
        actor: "Maj. Rajesh Sen (Manager)",
        comment: "Ready for Colonel review",
        timestamp: "2026-07-02T11:30:00Z"
      },
      {
        status: LayoutStatus.APPROVED,
        actor: "Col. S. K. Verma (Admin)",
        comment: "Looks excellent. Officers & JCO categories mapped properly.",
        timestamp: "2026-07-03T15:00:00Z"
      },
      {
        status: LayoutStatus.PUBLISHED,
        actor: "Col. S. K. Verma (Admin)",
        comment: "Deployed as screen 1 live grid.",
        timestamp: "2026-07-03T15:10:00Z"
      }
    ]
  }
];

export const mockShows: Show[] = [
  {
    id: "show-1",
    title: "Border Command: Ladakh Front",
    date: "2026-07-07",
    time: "18:00",
    price: 150,
    layoutVersionId: "layout-s1-v1"
  },
  {
    id: "show-2",
    title: "The Regiment: 21 Mountain",
    date: "2026-07-07",
    time: "21:15",
    price: 120,
    layoutVersionId: "layout-s1-v1"
  },
  {
    id: "show-3",
    title: "Rescue Mission: Sikkim",
    date: "2026-07-08",
    time: "15:30",
    price: 100,
    layoutVersionId: "layout-s1-v1"
  }
];

// Pre-seeded booking list to make the app feel alive!
export const mockBookings: Booking[] = [
  {
    id: "BKG-00109",
    showId: "show-1",
    customerName: "Capt. Rohan Sharma",
    mobileNumber: "9876543210",
    category: UserCategory.OFFICER,
    seatId: "A-5",
    paymentMethod: "UPI",
    paymentStatus: "PAID",
    status: "CONFIRMED",
    timestamp: "2026-07-06T15:30:00Z",
    attendanceStatus: "NOT_CHECKED_IN"
  },
  {
    id: "BKG-00110",
    showId: "show-1",
    customerName: "Subedar Baldev Singh",
    mobileNumber: "9876543211",
    category: UserCategory.JCO,
    seatId: "C-6",
    paymentMethod: "Cash",
    paymentStatus: "PAID",
    status: "CONFIRMED",
    timestamp: "2026-07-06T16:15:00Z",
    attendanceStatus: "NOT_CHECKED_IN"
  },
  {
    id: "BKG-00111",
    showId: "show-1",
    customerName: "Sepoy Sunil Dutt",
    mobileNumber: "9876543212",
    category: UserCategory.OR,
    seatId: "F-5",
    paymentMethod: "Wallets",
    paymentStatus: "PAID",
    status: "CONFIRMED",
    timestamp: "2026-07-06T17:40:00Z",
    attendanceStatus: "NOT_CHECKED_IN"
  },
  {
    id: "BKG-00112",
    showId: "show-2",
    customerName: "Havildar Gurpreet Singh",
    mobileNumber: "9876543213",
    category: UserCategory.OR,
    seatId: "G-10",
    paymentMethod: "Cash",
    paymentStatus: "PAID",
    status: "CONFIRMED",
    timestamp: "2026-07-06T18:00:00Z",
    attendanceStatus: "NOT_CHECKED_IN"
  }
];

export const mockWaitingList: WaitingListEntry[] = [
  {
    id: "WL-01",
    showId: "show-1",
    customerName: "Sepoy Vikram Rathore",
    mobileNumber: "9876543220",
    category: UserCategory.OR,
    status: "waiting",
    joinedAt: "2026-07-06T19:00:00Z"
  },
  {
    id: "WL-02",
    showId: "show-1",
    customerName: "Subedar Major Swaran Singh",
    mobileNumber: "9876543221",
    category: UserCategory.JCO,
    status: "waiting",
    joinedAt: "2026-07-06T19:15:00Z"
  }
];

export const defaultSettings: SystemSettings = {
  cinemaName: "21 MTN DIV Garrison Cinema",
  emergencyNumberCivil: "+91 194 245 2333",
  emergencyNumberAscon: "244-9333",
  holdSeconds: 300,
  maintenanceMode: false,
  maintenanceMessage: "Systems update underway. Offline ticket booking available at cantonment desk.",
  dynamicPricingEnabled: true,
  paymentGatewayEnabled: false,
  pushNotificationsEnabled: true,
  smsNotificationsEnabled: true,
  appLogoText: "21",
  appIconName: "film",
  appHeading: "Garrison Ticket booking portal",
  appSubheading: "Authorized User Booking System",
  loginHeading: "Garrison Secure Login",
  loginSubheading: "21 MTN DIV SIG REGT • Srinagar Cantt",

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

  // Logos (empty by default so standard CSS fallbacks display)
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

export const mockAuditLogs: AuditLog[] = [
  {
    id: 1,
    timestamp: "2026-07-06T09:00:00Z",
    actor: "Col. S. K. Verma (Admin)",
    action: "SYSTEM_STARTUP",
    detail: "Enterprise Movie Booking Server initialized successfully on 21 Garrison PC.",
    level: "info"
  },
  {
    id: 2,
    timestamp: "2026-07-06T10:15:00Z",
    actor: "Maj. Rajesh Sen (Manager)",
    action: "SHOW_CREATED",
    detail: "Created show-1: 'Border Command: Ladakh Front' for 2026-07-07 at 18:00.",
    level: "info"
  },
  {
    id: 3,
    timestamp: "2026-07-06T15:30:00Z",
    actor: "Capt. Rohan Sharma",
    action: "SEAT_BOOKED",
    detail: "Booked seat A-5 for show-1 under OFFICER quota.",
    level: "info"
  }
];
