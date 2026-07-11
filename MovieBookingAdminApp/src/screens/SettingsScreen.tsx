import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert
} from "react-native";
import { AdminStorage } from "../services/storage";
import { ChevronLeft, Trash2, Database, ShieldAlert, BadgePlus, CheckCircle2 } from "lucide-react-native";
import { UserCategory } from "../types";

export default function SettingsScreen({ navigation }: any) {
  const [operator, setOperator] = useState<any>(null);

  useEffect(() => {
    async function getSess() {
      const sess = await AdminStorage.getAdminSession();
      setOperator(sess);
    }
    getSess();
  }, []);

  const handleResetCache = async () => {
    Alert.alert(
      "Confirm Factory Reset",
      "Are you sure you want to delete all tickets, bookings, and audit history from this terminal? This operation is irreversible.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Wipe Storage",
          style: "destructive",
          onPress: async () => {
            await AdminStorage.clearAll();
            await AdminStorage.addAuditLog(operator?.name || "System", "FACTORY_RESET", "All local database caches successfully formatted.");
            Alert.alert("Format Complete", "Garrison cache has been cleared successfully.");
            navigation.replace("Login");
          }
        }
      ]
    );
  };

  const handleSeedMockTickets = async () => {
    const mockBookings = [
      {
        id: "bk-test-1",
        showId: "show-1",
        customerName: "CAPT. HARSH VARDHAN",
        mobileNumber: "9876543210",
        category: UserCategory.OFFICER,
        seatId: "A-4",
        paymentMethod: "MILITARY_PAY_GROUP",
        paymentStatus: "PAID" as const,
        status: "CONFIRMED" as const,
        timestamp: new Date().toISOString(),
        attendanceStatus: "NOT_CHECKED_IN" as const
      },
      {
        id: "bk-test-2",
        showId: "show-1",
        customerName: "SUBEDAR GURMEET SINGH",
        mobileNumber: "9123456789",
        category: UserCategory.JCO,
        seatId: "D-8",
        paymentMethod: "MILITARY_PAY_GROUP",
        paymentStatus: "PAID" as const,
        status: "CONFIRMED" as const,
        timestamp: new Date().toISOString(),
        attendanceStatus: "NOT_CHECKED_IN" as const
      },
      {
        id: "bk-test-3",
        showId: "show-2",
        customerName: "SEPOY VIKRAM RATHORE",
        mobileNumber: "9555667788",
        category: UserCategory.OR,
        seatId: "G-12",
        paymentMethod: "MILITARY_PAY_GROUP",
        paymentStatus: "PAID" as const,
        status: "CONFIRMED" as const,
        timestamp: new Date().toISOString(),
        attendanceStatus: "NOT_CHECKED_IN" as const
      }
    ];

    const existing = await AdminStorage.getBookings();
    
    // Add if not already present
    let addedCount = 0;
    for (const b of mockBookings) {
      if (!existing.some((ex) => ex.id === b.id)) {
        existing.push(b);
        addedCount++;
      }
    }

    if (addedCount > 0) {
      await AdminStorage.saveBookings(existing);
      await AdminStorage.addAuditLog(
        operator?.name || "System",
        "SEED_MOCKS",
        `Injected ${addedCount} secure mock passenger passes for testing and simulator scans.`
      );
      Alert.alert(
        "Seeding Successful",
        `${addedCount} test passes injected! Use the scan screen to check-in 'bk-test-1' (A-4 Officer) or 'bk-test-2' (D-8 JCO) manually or via test bar codes.`
      );
    } else {
      Alert.alert("Already Seeded", "Mock test bookings are already present in the database.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={20} color="#ffffff" />
          <Text style={styles.backBtnText}>BACK</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>SYSTEM CONFIGURATION</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Simulation testing tools card */}
        <Text style={styles.sectionTitle}>SIMULATOR TESTING & DEVELOPMENT</Text>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Database size={16} color="#818cf8" />
            <Text style={styles.cardTitle}>GARRISON SEED CONTROLS</Text>
          </View>
          <Text style={styles.desc}>
            Generate mock soldier passes to test QR gate entry and role clearance levels instantly in the emulator without completing manual checkout flows.
          </Text>

          <TouchableOpacity style={styles.seedBtn} onPress={handleSeedMockTickets}>
            <BadgePlus size={16} color="#ffffff" />
            <Text style={styles.seedBtnText}>INJECT SECURE MOCK PASSES</Text>
          </TouchableOpacity>
        </View>

        {/* Clear database factory reset */}
        <Text style={styles.sectionTitle}>CRITICAL OPERATIONAL COMMANDS</Text>
        <View style={[styles.card, { borderColor: "rgba(239, 68, 68, 0.2)" }]}>
          <View style={styles.cardHeader}>
            <ShieldAlert size={16} color="#ef4444" />
            <Text style={[styles.cardTitle, { color: "#ef4444" }]}>FACTORY RECONSTRUCTION</Text>
          </View>
          <Text style={styles.desc}>
            Wipe all local SQLite tables, bookings, tickets, and user session keys. This restores the gate system to standard out-of-box security parameters.
          </Text>

          <TouchableOpacity style={styles.wipeBtn} onPress={handleResetCache}>
            <Trash2 size={16} color="#ffffff" />
            <Text style={styles.wipeBtnText}>FORMAT ENTIRE LOCAL CACHE</Text>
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
  scroll: {
    padding: 20
  },
  sectionTitle: {
    fontSize: 9,
    fontWeight: "900",
    color: "#64748b",
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 10
  },
  card: {
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    paddingBottom: 8,
    marginBottom: 10
  },
  cardTitle: {
    fontSize: 9,
    fontWeight: "900",
    color: "#818cf8",
    letterSpacing: 0.5
  },
  desc: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "600",
    lineHeight: 14,
    marginBottom: 16
  },
  seedBtn: {
    backgroundColor: "#4f46e5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8
  },
  seedBtnText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "900"
  },
  wipeBtn: {
    backgroundColor: "#ef4444",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8
  },
  wipeBtnText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "900"
  }
});
