import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView
} from "react-native";
import { AdminStorage } from "../services/storage";
import { Show, Booking, SeatLayoutVersion, UserCategory, SeatStatus } from "../types";
import { ChevronLeft, Info, Grid, ShieldAlert } from "lucide-react-native";

export default function SeatMapScreen({ navigation }: any) {
  const [shows, setShows] = useState<Show[]>([]);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [layout, setLayout] = useState<SeatLayoutVersion | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!selectedShow) return;

    // Sync the seat statuses in real-time every 3 seconds
    const intervalId = setInterval(() => {
      loadShowBookings(selectedShow.id);
    }, 3000);

    return () => clearInterval(intervalId);
  }, [selectedShow]);

  const loadData = async () => {
    const shs = await AdminStorage.getShows();
    setShows(shs);
    if (shs.length > 0) {
      setSelectedShow(shs[0]);
      await loadShowBookings(shs[0].id);
    }
  };

  const loadShowBookings = async (showId: string) => {
    const bks = await AdminStorage.getBookings();
    setBookings(bks.filter((b) => b.showId === showId));
  };

  const handleShowSelect = async (show: Show) => {
    setSelectedShow(show);
    await loadShowBookings(show.id);
  };

  const rows = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];

  // Seating configuration and counts
  const totalSeats = 140;
  const bookedCount = bookings.length;
  const freeCount = totalSeats - bookedCount;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={20} color="#ffffff" />
          <Text style={styles.backBtnText}>BACK</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AUDITORIUM MAP OVERVIEW</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Show selector tab */}
      <View style={styles.showTabRow}>
        {shows.map((s) => (
          <TouchableOpacity
            key={s.id}
            style={[
              styles.showTab,
              selectedShow?.id === s.id && styles.showTabActive
            ]}
            onPress={() => handleShowSelect(s)}
          >
            <Text
              style={[
                styles.showTabText,
                selectedShow?.id === s.id && styles.showTabTextActive
              ]}
            >
              {s.title.split(" ")[0]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Live Counts Panel */}
      <View style={styles.metricsBox}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>TOTAL</Text>
          <Text style={styles.metricValue}>140</Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: "#10b981" }]}>FREE</Text>
          <Text style={[styles.metricValue, { color: "#10b981" }]}>{freeCount}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: "#818cf8" }]}>BOOKED</Text>
          <Text style={[styles.metricValue, { color: "#818cf8" }]}>{bookedCount}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: "#fbbf24" }]}>HELD/LOCK</Text>
          <Text style={[styles.metricValue, { color: "#fbbf24" }]}>0</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Stage layout indicator */}
        <View style={styles.screenIndicator}>
          <View style={styles.screenBar} />
          <Text style={styles.screenText}>FRONT STAGE / SPEAKER PLATFORM</Text>
        </View>

        {/* Tactical rows grid */}
        <View style={styles.grid}>
          {rows.map((row) => {
            const cols = row === "A" || row === "B" ? 10 : 14;
            const isOfficer = row === "A" || row === "B";
            const isJco = row === "C" || row === "D" || row === "E";

            return (
              <View key={row} style={styles.row}>
                <Text style={styles.rowLabel}>{row}</Text>
                <View style={styles.rowSeats}>
                  {Array.from({ length: cols }).map((_, idx) => {
                    const colNum = idx + 1;
                    const seatId = `${row}-${colNum}`;
                    const isBooked = bookings.some((b) => b.seatId === seatId);

                    let seatBg = "rgba(255,255,255,0.08)";
                    let seatBorder = "rgba(255,255,255,0.2)";

                    if (isOfficer) {
                      seatBg = "rgba(99,102,241,0.08)";
                      seatBorder = "#6366f1";
                    } else if (isJco) {
                      seatBg = "rgba(16,185,129,0.08)";
                      seatBorder = "#10b981";
                    }

                    if (isBooked) {
                      seatBg = "#ef4444";
                      seatBorder = "#f87171";
                    }

                    return (
                      <View
                        key={seatId}
                        style={[styles.seat, { backgroundColor: seatBg, borderColor: seatBorder }]}
                      >
                        <Text style={styles.seatText}>{colNum}</Text>
                      </View>
                    );
                  })}
                </View>
                <Text style={styles.rowLabel}>{row}</Text>
              </View>
            );
          })}
        </View>

        {/* Row guidelines rules card */}
        <View style={styles.rulesCard}>
          <ShieldAlert size={16} color="#818cf8" />
          <View style={{ flex: 1 }}>
            <Text style={styles.rulesTitle}>TACTICAL CLASSIFICATION MAP RULES</Text>
            <Text style={styles.rulesText}>• Row A, B: Strictly reserved for Officer class allocations.</Text>
            <Text style={styles.rulesText}>• Row C, D, E: Reserved for Junior Commissioned Officer (JCO) ranks.</Text>
            <Text style={styles.rulesText}>• Row F to K: Open clearance other ranks (OR) / AV cohort.</Text>
          </View>
        </View>
      </ScrollView>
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
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1
  },
  showTabRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.04)"
  },
  showTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.02)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 6
  },
  showTabActive: {
    borderColor: "#6366f1",
    backgroundColor: "rgba(99,102,241,0.1)"
  },
  showTabText: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "700"
  },
  showTabTextActive: {
    color: "#ffffff"
  },
  metricsBox: {
    flexDirection: "row",
    backgroundColor: "#0d1527",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.08)"
  },
  metric: {
    flex: 1,
    alignItems: "center"
  },
  metricLabel: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "900"
  },
  metricValue: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 2
  },
  scroll: {
    padding: 20,
    alignItems: "center"
  },
  screenIndicator: {
    alignItems: "center",
    marginBottom: 16
  },
  screenBar: {
    width: 260,
    height: 4,
    backgroundColor: "#6366f1",
    borderRadius: 2
  },
  screenText: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4
  },
  grid: {
    marginTop: 10,
    marginBottom: 20
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6
  },
  rowLabel: {
    color: "#475569",
    fontSize: 9,
    fontWeight: "900",
    width: 15,
    textAlign: "center"
  },
  rowSeats: {
    flexDirection: "row",
    gap: 3,
    marginHorizontal: 6
  },
  seat: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderRadius: 3,
    alignItems: "center",
    justifyContent: "center"
  },
  seatText: {
    color: "#ffffff",
    fontSize: 7,
    fontWeight: "800"
  },
  rulesCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(99,102,241,0.05)",
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.15)",
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
    width: "100%",
    marginBottom: 40
  },
  rulesTitle: {
    color: "#818cf8",
    fontSize: 9,
    fontWeight: "900",
    marginBottom: 4
  },
  rulesText: {
    color: "#64748b",
    fontSize: 9,
    fontWeight: "600",
    lineHeight: 14
  }
});
