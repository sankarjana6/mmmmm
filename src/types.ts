/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
  OPERATOR = "OPERATOR"
}

export enum UserCategory {
  OFFICER = "OFFICER",
  JCO = "JCO",
  OR = "OR",
  AV = "AV"
}

export function formatCategory(cat: string | UserCategory): string {
  if (!cat) return "";
  const upper = cat.toString().toUpperCase().trim();
  if (upper === "OFFICER" || upper === "OFFICERS" || upper === "OFFRS") return "OFFRS";
  if (upper === "JCO" || upper === "JCOS" || upper === "JCOs") return "JCOs";
  if (upper === "OR" || upper === "ORS" || upper === "ORs") return "ORs";
  if (upper === "AV" || upper === "AGNIVEER" || upper === "AGNIVEERS") return "AV";
  return upper;
}

export enum SeatType {
  REGULAR = "REGULAR",
  PREMIUM = "PREMIUM",
  VIP = "VIP",
  COUPLE = "COUPLE",
  WHEELCHAIR = "WHEELCHAIR",
  AISLE = "AISLE",
  BLOCKED = "BLOCKED"
}

export enum SeatStatus {
  AVAILABLE = "AVAILABLE",
  LOCKED = "LOCKED",
  BOOKED = "BOOKED",
  MAINTENANCE = "MAINTENANCE",
  OUT_OF_SERVICE = "OUT_OF_SERVICE"
}

export enum LayoutStatus {
  DRAFT = "DRAFT",
  PENDING_APPROVAL = "PENDING_APPROVAL",
  APPROVED = "APPROVED",
  PUBLISHED = "PUBLISHED",
  REJECTED = "REJECTED"
}

export interface User {
  id: string;
  name: string;
  mobileNumber: string;
  category: UserCategory;
  status: "active" | "inactive";
  unit?: string;
}

export interface AdminUser {
  id: number;
  username: string;
  role: UserRole;
  name: string;
  password?: string;
  status?: string;
  mobileNumber?: string;
  lastLogin?: string;
  createdDate?: string;
}

export interface Movie {
  id: string;
  title: string;
  poster: string;
  banner: string;
  duration: number; // in minutes
  genre: string;
  language: string;
  cast: string;
  certificate: string;
  trailerUrl?: string;
  description?: string; // story/synopsis
  release_date?: string;
  status?: string; // Active / Upcoming / Completed
  director?: string;
  producer?: string;
  rating?: string; // IMDb rating
  show_date?: string;
  show_time?: string;
  price?: number;
}

export interface Cinema {
  id: string;
  name: string;
  location: string;
}

export interface Screen {
  id: string;
  cinemaId: string;
  name: string;
  activeLayoutId?: string;
}

export interface SeatLayoutItem {
  id: string; // "row-col" (e.g., "A-1")
  rowLabel: string;
  colIndex: number;
  seatType: SeatType;
  x: number;
  y: number;
}

export interface LayoutApprovalHistory {
  status: LayoutStatus;
  actor: string;
  comment?: string;
  timestamp: string;
}

export interface SeatLayoutVersion {
  id: string;
  screenId: string;
  versionNumber: number;
  description: string;
  status: LayoutStatus;
  layoutItems: SeatLayoutItem[];
  rowsConfig: { [rowLabel: string]: UserCategory }; // row -> rank-category map
  approvalHistory: LayoutApprovalHistory[];
  canvasWidth: number;
  canvasHeight: number;
  screenPosition: { x: number; y: number; width: number };
}

export interface Show {
  id: string;
  title: string; // direct event/screening title
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  price: number;
  movieId?: string;
  cinemaId?: string;
  screenId?: string;
  layoutVersionId?: string; // snapshot of seat positions
}

export interface SeatState {
  showId: string;
  seatId: string;
  status: SeatStatus;
  lockedUntil?: string; // ISO string
  lockedBySession?: string; // session id or customer phone
  userCategory?: UserCategory;
}

export interface Booking {
  id: string;
  showId: string;
  customerName: string;
  mobileNumber: string;
  category: UserCategory;
  seatId: string;
  seatIds?: string[];
  paymentMethod: string;
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  status: "CONFIRMED" | "CANCELLED";
  timestamp: string;
  attendanceStatus: "NOT_CHECKED_IN" | "CHECKED_IN" | "NO_SHOW";
  checkedInAt?: string;
  unit?: string;
}

export interface WaitingListEntry {
  id: string;
  showId: string;
  customerName: string;
  mobileNumber: string;
  category: UserCategory; // Waitlist is grouped/ordered within category
  status: "waiting" | "offered" | "booked" | "expired" | "removed";
  joinedAt: string;
  offerExpiresAt?: string;
}

export interface SeatMaintenance {
  id: string;
  seatId: string;
  showId: string | null; // null = permanent/all-shows, not null = specific show
  reason: string;
  startDate: string;
  endDate: string;
  status: "active" | "completed";
}

export interface AuditLog {
  id: number;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
  level: "info" | "warning" | "error";
}

export interface GateScan {
  id: string;
  bookingId: string | null;
  scannedAt: string;
  result: "SUCCESS" | "FAILED_CHECK_IN" | "DUPLICATE" | "INVALID_SIGNATURE";
  gateIdentifier: string;
  failReason?: string;
}

export interface TicketSecurity {
  id: string;
  bookingId: string;
  ticketId: string;
  verificationCode: string;
  ticketHash: string;
  signature: string;
  issuedAt: string;
}

export interface SystemSettings {
  cinemaName: string;
  emergencyNumberCivil: string;
  emergencyNumberAscon: string;
  holdSeconds: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  // Feature flags
  dynamicPricingEnabled: boolean;
  paymentGatewayEnabled: boolean;
  pushNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  // Branding Customization
  appLogoText?: string;
  appIconName?: string;
  appHeading?: string;
  appSubheading?: string;
  loginHeading?: string;
  loginSubheading?: string;

  // New Organization Settings
  orgName?: string;
  cinemaHallName?: string;
  cinemaHallSubtitle?: string;
  appName?: string;
  headerTitle?: string;
  footerText?: string;
  copyrightText?: string;
  welcomeMessage?: string;
  contactNumber?: string;
  emailAddress?: string;
  physicalAddress?: string;

  // New Logo Management (Base64 strings)
  appLogo?: string;
  organizationLogo?: string;
  splashScreenLogo?: string;
  loginScreenLogo?: string;
  loginBackground?: string;
  ticketLogo?: string;
  qrTicketLogo?: string;
  headerLogo?: string;
  footerLogo?: string;
  favicon?: string;
  adminPanelLogo?: string;

  // New Theme Settings
  colorPrimary?: string;
  colorSecondary?: string;
  colorAccent?: string;
  colorBackground?: string;
  colorHeader?: string;
  colorFooter?: string;
  colorButton?: string;

  // New App Icon
  appIcon?: string;
}
