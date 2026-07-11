import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert
} from "react-native";
import { AdminStorage } from "../services/storage";
import { AdminUser, Show, Booking } from "../types";
import {
  Shield,
  QrCode,
  Grid,
  FileSpreadsheet,
  Settings as SettingsIcon,
  LogOut,
  Cpu,
  Database,
  Users
} from "lucide-react-native";

export default function DashboardScreen({ navigation }: any) {
  const [session, setSession] = useState<AdminUser | null>(null);
  const [shows, setShows] = useState<Show[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    await AdminStorage.init();
    const sess = await AdminStorage.getAdminSession();
    if (!sess) {
      navigation.replace("Login");
      return;
    }
    setSession(sess);

    const shs = await AdminStorage.getShows();
    const bks = await AdminStorage.getBookings();
    setShows(shs);
    setBookings(bks);
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    await AdminStorage.setAdminSession(null);
    navigation.replace("Login");
  };

  const totalBooked = bookings.length;
  const checkedInCount = bookings.filter((b) => b.attendanceStatus === "CHECKED_IN").length;

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const quickNavs = [
    {
      title: "GATE CODE VALIDATOR",
      desc: "Scan ticket QR codes for boarding check-ins",
      icon: <QrCode size={22} color="#818cf8" />,
      screen: "Scanner"
    },
    {
      title: "AUDITORIUM SEATING MAP",
      desc: "Real-time state overview of seats & locks",
      icon: <Grid size={22} color="#10b981" />,
      screen: "SeatMap"
    },
    {
      title: "DIGITAL AUDIT TRACKS",
      desc: "Live ledger of seat overrides and gate logs",
      icon: <FileSpreadsheet size={22} color="#f59e0b" />,
      screen: "AuditLogs"
    },
    {
      title: "SYSTEM SETTINGS",
      desc: "Configure hold durations and sweeps",
      icon: <SettingsIcon size={22} color="#94a3b8" />,
      screen: "Settings"
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Shield size={20} color="#818cf8" />
          <View style={{ marginLeft: 8 }}>
            <Text style={styles.username}>{session?.name}</Text>
            <Text style={styles.roleLabel}>SECURITY GRADE: {session?.role}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <LogOut size={16} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* System Diagnostics Metrics Grid */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Cpu size={16} color="#818cf8" />
            <Text style={styles.cardTitle}>GARRISON DIAGNOSTICS & TELEMETRY</Text>
          </View>

          <View style={styles.grid}>
            <View style={styles.gridCell}>
              <Text style={styles.cellLabel}>SQLITE REPOSITORY</Text>
              <Text style={styles.cellValue}>4.28 MB</Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.cellLabel}>ACTIVE BACKEND NODE</Text>
              <Text style={[styles.cellValue, { color: "#10b981" }]}>ONLINE</Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.cellLabel}>TOTAL SOLDIER TICKETS</Text>
              <Text style={styles.cellValue}>{totalBooked}</Text>
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.cellLabel}>ADMITTED / CHECKED IN</Text>
              <Text style={[styles.cellValue, { color: "#818cf8" }]}>{checkedInCount}</Text>
            </View>
          </View>
        </View>

        {/* Quick Nav list */}
        <Text style={styles.sectionTitle}>TACTICAL CONTROL MODULES</Text>
        <View style={styles.navContainer}>
          {quickNavs.map((nav, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.navCard}
              onPress={() => navigation.navigate(nav.screen)}
            >
              <View style={styles.navIcon}>{nav.icon}</View>
              <View style={styles.navText}>
                <Text style={styles.navTitle}>{nav.title}</Text>
                <Text style={styles.navDesc}>{nav.desc}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Screenings scheduled summary */}
        <Text style={styles.sectionTitle}>ACTIVE AUDITORIUM SCREENINGS</Text>
        <View style={styles.showContainer}>
          {shows.map((item) => (
            <View key={item.id} style={styles.showCard}>
              <View>
                <Text style={styles.showCardTitle}>{item.title}</Text>
                <Text style={styles.showCardTime}>{item.date} • {item.time}</Text>
              </View>
              <View style={styles.showCardPrice}>
                <Text style={styles.showPriceText}>₹{item.price}</Text>
              </View>
            </View>
          ))}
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
  headerLeft: {
    flexDirection: "row",
    alignItems: "center"
  },
  username: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900"
  },
  roleLabel: {
    color: "#818cf8",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.5
  },
  logoutBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "rgba(239,68,68,0.05)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.15)"
  },
  loading: {
    flex: 1,
    backgroundColor: "#090d16",
    justifyContent: "center",
    alignItems: "center"
  },
  scroll: {
    padding: 20
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.02)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 16,
    marginBottom: 24
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    marginBottom: 12,
    paddingBottom: 8
  },
  cardTitle: {
    color: "#818cf8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  gridCell: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 10,
    borderRadius: 8
  },
  cellLabel: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.5
  },
  cellValue: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "900",
    marginTop: 4
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "900",
    color: "#94a3b8",
    letterSpacing: 1,
    marginBottom: 12
  },
  navContainer: {
    gap: 12,
    marginBottom: 24
  },
  navCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 14
  },
  navIcon: {
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: 10,
    borderRadius: 8,
    marginRight: 14
  },
  navText: {
    flex: 1
  },
  navTitle: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  navDesc: {
    color: "#475569",
    fontSize: 9,
    marginTop: 2,
    fontWeight: "600"
  },
  showContainer: {
    gap: 10,
    marginBottom: 40
  },
  showCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.01)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.04)",
    borderRadius: 8,
    padding: 12
  },
  showCardTitle: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800"
  },
  showCardTime: {
    color: "#475569",
    fontSize: 9,
    marginTop: 2,
    fontWeight: "600"
  },
  showCardPrice: {
    backgroundColor: "rgba(99, 102, 241, 0.1)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4
  },
  showPriceText: {
    color: "#818cf8",
    fontSize: 10,
    fontWeight: "900"
  }
});
