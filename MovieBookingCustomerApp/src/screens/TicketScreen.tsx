import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Share,
  Alert,
  Platform,
  ScrollView
} from "react-native";
import { Booking, Movie, Show } from "../types";
import QRCode from "react-native-qrcode-svg";
import { ShieldAlert, Printer, Share2, Home, CheckCircle2 } from "lucide-react-native";

export default function TicketScreen({ route, navigation }: any) {
  const { booking, movie, show } = route.params as { booking: Booking; movie: Movie; show: Show };

  const secureSignature = `GARRISON-SIG-${booking.id}-${booking.seatId}-${booking.mobileNumber}`;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Garrison Boarding Ticket: Seat ${booking.seatId} allocated for ${show.title} - ${movie.title} at ${show.time}. Sig: ${secureSignature}`
      });
    } catch (error) {
      Alert.alert("Error", "Could not share boarding pass.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <CheckCircle2 size={24} color="#10b981" />
        <Text style={styles.headerTitle}>SECURE BOARDING PASS</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.ticketCard}>
          {/* Top segment */}
          <View style={styles.ticketTop}>
            <Text style={styles.garrisonTag}>GARRISON AUDITORIUM GATE PASS</Text>
            <Text style={styles.movieTitle}>{movie.title}</Text>
            <Text style={styles.showTitle}>{show.title}</Text>
          </View>

          {/* Dash line */}
          <View style={styles.dashLine} />

          {/* Details Grid */}
          <View style={styles.ticketDetails}>
            <View style={styles.gridRow}>
              <View style={styles.gridCol}>
                <Text style={styles.detailLabel}>BOARDING DATE</Text>
                <Text style={styles.detailVal}>{show.date}</Text>
              </View>
              <View style={[styles.gridCol, { alignItems: "flex-end" }]}>
                <Text style={styles.detailLabel}>REPORTING TIME</Text>
                <Text style={[styles.detailVal, { color: "#10b981" }]}>{show.time}</Text>
              </View>
            </View>

            <View style={[styles.gridRow, { marginTop: 16 }]}>
              <View style={styles.gridCol}>
                <Text style={styles.detailLabel}>RANK CATEGORY</Text>
                <Text style={styles.detailVal}>{booking.category}</Text>
              </View>
              <View style={[styles.gridCol, { alignItems: "flex-end" }]}>
                <Text style={styles.detailLabel}>ALLOCATED SEAT</Text>
                <Text style={[styles.detailVal, { color: "#6366f1", fontSize: 16 }]}>{booking.seatId}</Text>
              </View>
            </View>

            <View style={[styles.gridRow, { marginTop: 16 }]}>
              <View style={styles.gridCol}>
                <Text style={styles.detailLabel}>SOLDIER NAME</Text>
                <Text style={styles.detailVal}>{booking.customerName}</Text>
              </View>
              <View style={[styles.gridCol, { alignItems: "flex-end" }]}>
                <Text style={styles.detailLabel}>TICKET STATUS</Text>
                <Text style={[styles.detailVal, { color: "#10b981" }]}>PAID & VALID</Text>
              </View>
            </View>
          </View>

          {/* Dash line */}
          <View style={styles.dashLine} />

          {/* QR Code Validation block */}
          <View style={styles.qrBlock}>
            <Text style={styles.qrTitle}>SECURE ENTRY QR VALIDATOR</Text>
            <Text style={styles.qrDesc}>Present this code at Gate-Entry scanners for tactical check-in clearance.</Text>
            
            <View style={styles.qrWrapper}>
              <QRCode
                value={booking.id}
                size={140}
                backgroundColor="#ffffff"
                color="#090d16"
              />
            </View>

            <Text style={styles.sigLabel}>DIGITAL TRUST HASH / VERIFICATION KEY</Text>
            <Text style={styles.sigValue}>{secureSignature}</Text>
          </View>
        </View>

        {/* Security Alert Rules block */}
        <View style={styles.rulesBlock}>
          <ShieldAlert size={16} color="#ef4444" />
          <View style={{ flex: 1 }}>
            <Text style={styles.ruleTitle}>ENTRY & DISCIPLINE RULES:</Text>
            <Text style={styles.ruleText}>• Bring a valid military service identity card.</Text>
            <Text style={styles.ruleText}>• Checked-in seats are non-transferable.</Text>
            <Text style={styles.ruleText}>• Reporting time is 15 minutes prior to screening.</Text>
          </View>
        </View>

        {/* Action controls */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Share2 size={16} color="#ffffff" />
            <Text style={styles.shareBtnText}>SHARE TICKET</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.homeBtn}
            onPress={() => navigation.navigate("Main")}
          >
            <Home size={16} color="#ffffff" />
            <Text style={styles.homeBtnText}>RETURN TO BASE</Text>
          </TouchableOpacity>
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
  headerTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1
  },
  scroll: {
    padding: 20
  },
  ticketCard: {
    backgroundColor: "#0d1527",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 16
  },
  ticketTop: {
    padding: 20
  },
  garrisonTag: {
    color: "#818cf8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1
  },
  movieTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 6
  },
  showTitle: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2
  },
  dashLine: {
    height: 1,
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    marginHorizontal: 12
  },
  ticketDetails: {
    padding: 20
  },
  gridRow: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  gridCol: {
    flex: 1
  },
  detailLabel: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  detailVal: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3
  },
  qrBlock: {
    alignItems: "center",
    padding: 20
  },
  qrTitle: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  qrDesc: {
    color: "#475569",
    fontSize: 9,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: 20
  },
  qrWrapper: {
    backgroundColor: "#ffffff",
    padding: 12,
    borderRadius: 8,
    marginVertical: 16
  },
  sigLabel: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.5,
    marginTop: 4
  },
  sigValue: {
    color: "#64748b",
    fontSize: 8,
    fontFamily: Platform.OS === "ios" ? "CourierNewPSMT" : "monospace",
    marginTop: 2,
    textAlign: "center"
  },
  rulesBlock: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.15)",
    borderRadius: 8,
    padding: 12,
    marginBottom: 20
  },
  ruleTitle: {
    color: "#ef4444",
    fontSize: 9,
    fontWeight: "900",
    marginBottom: 4
  },
  ruleText: {
    color: "#94a3b8",
    fontSize: 9,
    fontWeight: "600",
    lineHeight: 13
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 40
  },
  shareBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    paddingVertical: 12,
    borderRadius: 8
  },
  shareBtnText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 11
  },
  homeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#4f46e5",
    paddingVertical: 12,
    borderRadius: 8
  },
  homeBtnText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 11
  }
});
