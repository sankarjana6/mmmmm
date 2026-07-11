import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  StatusBar
} from "react-native";
import { GarrisonStorage } from "../services/storage";
import { Movie, Show } from "../types";
import { Shield, Play, LogOut, Phone, ShieldAlert, Calendar, Clock } from "lucide-react-native";

export default function ShowsScreen({ navigation }: any) {
  const [profile, setProfile] = useState<any>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    await GarrisonStorage.init();
    const prof = await GarrisonStorage.getProfile();
    if (!prof) {
      navigation.replace("Register");
      return;
    }
    setProfile(prof);

    const movs = await GarrisonStorage.getMovies();
    const shs = await GarrisonStorage.getShows();
    setMovies(movs);
    setShows(shs);
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadData);
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    await GarrisonStorage.clearAll();
    navigation.replace("Register");
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const renderShowCard = ({ item }: { item: Show }) => {
    const movie = movies.find((m) => m.id === item.movieId);
    if (!movie) return null;

    return (
      <TouchableOpacity
        style={styles.showCard}
        onPress={() => navigation.navigate("SeatSelection", { show: item, movie })}
      >
        <Image source={{ uri: movie.poster }} style={styles.poster} />
        <View style={styles.cardInfo}>
          <Text style={styles.showTitle}>{item.title}</Text>
          <Text style={styles.movieTitle}>{movie.title}</Text>

          <View style={styles.metaRow}>
            <Calendar size={12} color="#6366f1" />
            <Text style={styles.metaText}>{item.date}</Text>
            <Clock size={12} color="#10b981" style={{ marginLeft: 10 }} />
            <Text style={[styles.metaText, { color: "#10b981" }]}>{item.time}</Text>
          </View>

          <View style={styles.badgeRow}>
            <Text style={styles.badge}>{movie.genre}</Text>
            <Text style={styles.badge}>{movie.duration} MINS</Text>
            <Text style={[styles.badge, styles.badgeCert]}>{movie.certificate}</Text>
          </View>

          <View style={styles.bookButton}>
            <Play size={12} color="#ffffff" fill="#ffffff" />
            <Text style={styles.bookButtonText}>SELECT SEAT GRID</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header Profile */}
      <View style={styles.header}>
        <View style={styles.profileInfo}>
          <Shield size={20} color="#818cf8" />
          <View style={{ marginLeft: 8 }}>
            <Text style={styles.profileName}>{profile?.name}</Text>
            <Text style={styles.profileCategory}>CLEARANCE LEVEL: {profile?.category}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <LogOut size={16} color="#ef4444" />
        </TouchableOpacity>
      </View>

      {/* Emergency Banner */}
      <View style={styles.emergencyBanner}>
        <View style={styles.emergencyLeft}>
          <ShieldAlert size={18} color="#ef4444" />
          <Text style={styles.emergencyTitle}>GARRISON SECT EMERGENCY COMMMS</Text>
        </View>
        <View style={styles.emergencyNumbers}>
          <View style={styles.phoneRow}>
            <Phone size={10} color="#94a3b8" />
            <Text style={styles.phoneText}>ASCON: 2341-2</Text>
          </View>
          <View style={[styles.phoneRow, { marginLeft: 8 }]}>
            <Phone size={10} color="#94a3b8" />
            <Text style={styles.phoneText}>CIVIL: 011-25672</Text>
          </View>
        </View>
      </View>

      {/* Screen Title */}
      <View style={styles.titleSection}>
        <Text style={styles.sectionTitle}>TACTICAL SCHEDULE & SCREENINGS</Text>
        <Text style={styles.sectionSub}>Select an event to request seat allocation clearance</Text>
      </View>

      {/* Shows List */}
      <FlatList
        data={shows}
        keyExtractor={(item) => item.id}
        renderItem={renderShowCard}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No upcoming tactical screenings scheduled.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#090d16"
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#090d16",
    justifyContent: "center",
    alignItems: "center"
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
  profileInfo: {
    flexDirection: "row",
    alignItems: "center"
  },
  profileName: {
    fontSize: 13,
    fontWeight: "900",
    color: "#ffffff"
  },
  profileCategory: {
    fontSize: 9,
    fontWeight: "700",
    color: "#818cf8",
    letterSpacing: 0.5
  },
  logoutBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.15)"
  },
  emergencyBanner: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
    borderRadius: 8,
    marginHorizontal: 20,
    marginTop: 14,
    padding: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center"
  },
  emergencyLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  emergencyTitle: {
    color: "#ef4444",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  emergencyNumbers: {
    flexDirection: "row",
    alignItems: "center"
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3
  },
  phoneText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94a3b8"
  },
  titleSection: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 10
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "900",
    color: "#94a3b8",
    letterSpacing: 1
  },
  sectionSub: {
    fontSize: 10,
    color: "#475569",
    marginTop: 2
  },
  listContainer: {
    padding: 20,
    paddingTop: 10
  },
  showCard: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.02)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    padding: 12,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3
  },
  poster: {
    width: 80,
    height: 120,
    borderRadius: 8,
    backgroundColor: "#1e293b"
  },
  cardInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: "space-between"
  },
  showTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#6366f1",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  movieTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#ffffff"
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4
  },
  metaText: {
    fontSize: 10,
    color: "#94a3b8",
    fontWeight: "600",
    marginLeft: 4
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 6
  },
  badge: {
    fontSize: 8,
    fontWeight: "700",
    color: "#94a3b8",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    textTransform: "uppercase"
  },
  badgeCert: {
    color: "#ef4444",
    backgroundColor: "rgba(239,68,68,0.1)",
    borderColor: "rgba(239,68,68,0.2)",
    borderWidth: 0.5
  },
  bookButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#4f46e5",
    borderRadius: 6,
    paddingVertical: 8,
    marginTop: 10
  },
  bookButtonText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  emptyText: {
    color: "#475569",
    textAlign: "center",
    marginTop: 40,
    fontSize: 12,
    fontWeight: "600"
  }
});
