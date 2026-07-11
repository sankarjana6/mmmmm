import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  Dimensions
} from "react-native";
import { GarrisonStorage } from "../services/storage";
import { Show, Movie, SeatLayoutVersion, SeatStatus, UserCategory, Booking } from "../types";
import { ChevronLeft, Info, Clock, CheckCircle } from "lucide-react-native";

export default function SeatSelectionScreen({ route, navigation }: any) {
  const { show, movie } = route.params as { show: Show; movie: Movie };
  const [profile, setProfile] = useState<any>(null);
  const [layout, setLayout] = useState<SeatLayoutVersion | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [holds, setHolds] = useState<any>({});
  
  // Selected seats state
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [holdTime, setHoldTime] = useState<number>(300); // 5 minutes
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [highlightFilter, setHighlightFilter] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isHolding && holdTime > 0) {
      interval = setInterval(() => {
        setHoldTime((prev) => {
          if (prev <= 1) {
            handleHoldExpiry();
            return 300;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isHolding, holdTime]);

  const loadData = async () => {
    const prof = await GarrisonStorage.getProfile();
    setProfile(prof);

    const lay = await GarrisonStorage.getLayout();
    setLayout(lay);

    const bks = await GarrisonStorage.getBookings();
    setBookings(bks.filter((b) => b.showId === show.id));

    const hlds = await GarrisonStorage.getHolds();
    setHolds(hlds);
  };

  const handleHoldExpiry = async () => {
    if (selectedSeat) {
      await GarrisonStorage.setHold(selectedSeat, SeatStatus.AVAILABLE);
      setSelectedSeat(null);
      setIsHolding(false);
      setHoldTime(300);
      Alert.alert("Hold Expired", "Your seat hold has expired and the seat has been released.");
      loadData();
    }
  };

  const checkCategoryClearance = (rowLabel: string): { allowed: boolean; rowCat: UserCategory } => {
    const rowCat = (layout?.rowsConfig[rowLabel] || UserCategory.OR) as UserCategory;
    const userCat = profile?.category as UserCategory;

    if (userCat === UserCategory.OR || userCat === UserCategory.AV) {
      if (rowCat === UserCategory.OFFICER || rowCat === UserCategory.JCO) {
        return { allowed: false, rowCat };
      }
    } else if (userCat === UserCategory.JCO) {
      if (rowCat === UserCategory.OFFICER) {
        return { allowed: false, rowCat };
      }
    }
    return { allowed: true, rowCat };
  };

  const handleSeatPress = async (seatId: string, rowLabel: string) => {
    // Check if booked
    const isBooked = bookings.some((b) => b.seatId === seatId && b.status === "CONFIRMED");
    if (isBooked) {
      Alert.alert("Unavailable", "This seat is already booked.");
      return;
    }

    // Check if locked by someone else
    const hold = holds[seatId];
    if (hold && hold.lockedBySession !== profile?.phone) {
      Alert.alert("Locked", "This seat is temporarily locked by another checkout session.");
      return;
    }

    // Check clearance
    const { allowed, rowCat } = checkCategoryClearance(rowLabel);
    if (!allowed) {
      Alert.alert(
        "Clearance Blocked",
        `Access Denied! Row ${rowLabel} is strictly reserved for ${rowCat} rank. Your Clearance Category is ${profile?.category}.`,
        [
          {
            text: "Request Waitlist",
            onPress: () => handleJoinWaitlist(rowCat)
          },
          { text: "Cancel", style: "cancel" }
        ]
      );
      return;
    }

    // Perform seat lock
    if (selectedSeat === seatId) {
      // Toggle off
      await GarrisonStorage.setHold(seatId, SeatStatus.AVAILABLE);
      setSelectedSeat(null);
      setIsHolding(false);
      setHoldTime(300);
    } else {
      // Clear previous hold if exists
      if (selectedSeat) {
        await GarrisonStorage.setHold(selectedSeat, SeatStatus.AVAILABLE);
      }
      await GarrisonStorage.setHold(seatId, SeatStatus.LOCKED, profile?.category, profile?.phone);
      setSelectedSeat(seatId);
      setIsHolding(true);
      setHoldTime(300);
    }
    loadData();
  };

  const handleJoinWaitlist = async (neededCategory: UserCategory) => {
    const entry = {
      id: `wait-${Date.now()}`,
      showId: show.id,
      customerName: profile?.name,
      mobileNumber: profile?.phone,
      category: neededCategory,
      status: "waiting" as const,
      joinedAt: new Date().toISOString()
    };
    await GarrisonStorage.joinWaitingList(entry);
    Alert.alert("Success", `You have requested tactical placement on the ${neededCategory} Waiting List. You will be notified of seat clearances.`);
  };

  const handleConfirmBooking = async () => {
    if (!selectedSeat) return;

    const signatureStr = `SECURE-SIG-${show.id}-${selectedSeat}-${profile?.phone}-${Date.now().toString().slice(-4)}`;

    const booking: Booking = {
      id: `bk-${Date.now()}`,
      showId: show.id,
      customerName: profile?.name,
      mobileNumber: profile?.phone,
      category: profile?.category,
      seatId: selectedSeat,
      paymentMethod: "MILITARY_PAY_GROUP",
      paymentStatus: "PAID",
      status: "CONFIRMED",
      timestamp: new Date().toISOString(),
      attendanceStatus: "NOT_CHECKED_IN"
    };

    await GarrisonStorage.addBooking(booking);
    setIsHolding(false);
    
    // Clear lock
    setSelectedSeat(null);
    
    Alert.alert(
      "Clearance Confirmed",
      `Seat ${booking.seatId} successfully allocated and ticket signature generated!`,
      [
        {
          text: "View Boarding Pass",
          onPress: () => navigation.replace("Ticket", { booking, movie, show })
        }
      ]
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const legendChips = [
    { label: "VIP (Offrs)", val: "VIP" },
    { label: "Premium (JCO)", val: "PREMIUM" },
    { label: "Regular (ORs)", val: "REGULAR" },
    { label: "Held", val: "HELD" },
    { label: "Booked", val: "BOOKED" }
  ];

  const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={20} color="#ffffff" />
          <Text style={styles.backBtnText}>BACK</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ALLOCATION GRID</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Screen / Stage indicator */}
      <View style={styles.screenIndicator}>
        <View style={styles.screenBar} />
        <Text style={styles.screenText}>AUDITORIUM SCREEN / STAGE FRONT</Text>
      </View>

      {/* Interactive Seat Grid */}
      <ScrollView contentContainerStyle={styles.scrollGrid}>
        <View style={styles.gridContainer}>
          {rows.map((row) => {
            const cols = row === "A" || row === "B" ? 10 : 14;
            return (
              <View key={row} style={styles.row}>
                <Text style={styles.rowLabel}>{row}</Text>
                <View style={styles.seatsRow}>
                  {Array.from({ length: cols }).map((_, idx) => {
                    const colNum = idx + 1;
                    const seatId = `${row}-${colNum}`;
                    const isBooked = bookings.some((b) => b.seatId === seatId);
                    const hold = holds[seatId];
                    const isHeld = !!hold && hold.lockedBySession !== profile?.phone;
                    const isMySelection = selectedSeat === seatId;

                    // Determine Seat type
                    const rowCat = layout?.rowsConfig[row] || UserCategory.OR;
                    const isVip = rowCat === UserCategory.OFFICER;
                    const isPremium = rowCat === UserCategory.JCO;

                    // Highlight styling
                    let seatColor = "rgba(255,255,255,0.08)";
                    let borderColor = "rgba(255,255,255,0.2)";

                    if (isVip) {
                      seatColor = "rgba(99, 102, 241, 0.1)";
                      borderColor = "#6366f1";
                    } else if (isPremium) {
                      seatColor = "rgba(16, 185, 129, 0.1)";
                      borderColor = "#10b981";
                    }

                    if (isBooked) {
                      seatColor = "#ef4444";
                      borderColor = "#f87171";
                    } else if (isHeld) {
                      seatColor = "#f59e0b";
                      borderColor = "#fbbf24";
                    } else if (isMySelection) {
                      seatColor = "#a855f7";
                      borderColor = "#c084fc";
                    }

                    // Apply legend chip filter opacity
                    let opacity = 1;
                    if (highlightFilter) {
                      if (highlightFilter === "VIP" && !isVip) opacity = 0.2;
                      else if (highlightFilter === "PREMIUM" && !isPremium) opacity = 0.2;
                      else if (highlightFilter === "REGULAR" && (isVip || isPremium)) opacity = 0.2;
                      else if (highlightFilter === "HELD" && !isHeld) opacity = 0.2;
                      else if (highlightFilter === "BOOKED" && !isBooked) opacity = 0.2;
                    }

                    return (
                      <TouchableOpacity
                        key={seatId}
                        style={[
                          styles.seat,
                          {
                            backgroundColor: seatColor,
                            borderColor: borderColor,
                            opacity
                          }
                        ]}
                        onPress={() => handleSeatPress(seatId, row)}
                      >
                        <Text style={styles.seatText}>{colNum}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={styles.rowLabel}>{row}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Legend Filtering Chips */}
      <View style={styles.legendSection}>
        <Text style={styles.legendTitle}>TAP CHIPS TO FILTER MAP HIGHLIGHTS</Text>
        <View style={styles.legendContainer}>
          {legendChips.map((chip) => (
            <TouchableOpacity
              key={chip.val}
              style={[
                styles.legendChip,
                highlightFilter === chip.val && styles.legendChipActive
              ]}
              onPress={() => setHighlightFilter(highlightFilter === chip.val ? null : chip.val)}
            >
              <Text style={styles.legendChipText}>{chip.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Lock/Hold Status and Selection confirmation */}
      {isHolding && selectedSeat && (
        <View style={styles.holdBanner}>
          <Clock size={16} color="#fbbf24" />
          <Text style={styles.holdText}>
            SEAT {selectedSeat} LOCKED FOR CHECKOUT:{" "}
            <Text style={styles.timer}>{formatTime(holdTime)}</Text>
          </Text>
        </View>
      )}

      {selectedSeat ? (
        <View style={styles.confirmPane}>
          <View style={styles.paneRow}>
            <View>
              <Text style={styles.allocatedLabel}>ALLOCATED SEAT</Text>
              <Text style={styles.allocatedSeat}>{selectedSeat}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.allocatedLabel}>FARES / COST</Text>
              <Text style={styles.allocatedSeat}>₹{show.price}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmBooking}>
            <CheckCircle size={16} color="#ffffff" />
            <Text style={styles.confirmBtnText}>GENERATE BOARDING PASS & SIGN</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.selectPrompt}>
          <Info size={16} color="#475569" />
          <Text style={styles.selectPromptText}>
            Tap any available tactical seat above to check clearance, initialize holding locks, and proceed to booking.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#090d16"
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  backBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "900"
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1
  },
  screenIndicator: {
    alignItems: "center",
    marginVertical: 14
  },
  screenBar: {
    width: "80%",
    height: 4,
    backgroundColor: "#6366f1",
    borderRadius: 2,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 3
  },
  screenText: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4
  },
  scrollGrid: {
    flexGrow: 1,
    alignItems: "center",
    paddingVertical: 10
  },
  gridContainer: {
    paddingHorizontal: 16
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8
  },
  rowLabel: {
    color: "#475569",
    fontSize: 10,
    fontWeight: "900",
    width: 20,
    textAlign: "center"
  },
  seatsRow: {
    flexDirection: "row",
    gap: 4,
    marginHorizontal: 8
  },
  seat: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center"
  },
  seatText: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "800"
  },
  legendSection: {
    paddingHorizontal: 20,
    marginVertical: 10
  },
  legendTitle: {
    fontSize: 8,
    fontWeight: "900",
    color: "#475569",
    letterSpacing: 1,
    marginBottom: 6
  },
  legendContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  legendChip: {
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20
  },
  legendChipActive: {
    borderColor: "#a855f7",
    backgroundColor: "rgba(168, 85, 247, 0.12)"
  },
  legendChipText: {
    color: "#94a3b8",
    fontSize: 9,
    fontWeight: "700"
  },
  holdBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.2)",
    paddingVertical: 8,
    marginHorizontal: 20,
    borderRadius: 6,
    marginBottom: 8
  },
  holdText: {
    color: "#f59e0b",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5
  },
  timer: {
    color: "#ffffff",
    fontWeight: "900"
  },
  confirmPane: {
    backgroundColor: "#0d1527",
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 20,
    paddingVertical: 16
  },
  paneRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14
  },
  allocatedLabel: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1
  },
  allocatedSeat: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900"
  },
  confirmBtn: {
    backgroundColor: "#6366f1",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8
  },
  confirmBtnText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 12,
    letterSpacing: 0.5
  },
  selectPrompt: {
    backgroundColor: "#0d1527",
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  selectPromptText: {
    color: "#475569",
    fontSize: 10,
    fontWeight: "600",
    flex: 1,
    lineHeight: 14
  }
});
