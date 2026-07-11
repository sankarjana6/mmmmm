import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator
} from "react-native";
import { GarrisonStorage } from "../services/storage";
import { Booking, Movie, Show } from "../types";
import { Clipboard, Ticket, Calendar, Clock, ChevronRight } from "lucide-react-native";

export default function MyBookingsScreen({ navigation }: any) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBookings = async () => {
    setLoading(true);
    const prof = await GarrisonStorage.getProfile();
    const bks = await GarrisonStorage.getBookings();
    const movs = await GarrisonStorage.getMovies();
    const shs = await GarrisonStorage.getShows();

    // Filter by customer mobile phone
    if (prof) {
      const myBks = bks.filter((b) => b.mobileNumber === prof.phone);
      setBookings(myBks);
    }
    setMovies(movs);
    setShows(shs);
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadBookings);
    return unsubscribe;
  }, [navigation]);

  const renderBookingCard = ({ item }: { item: Booking }) => {
    const showItem = shows.find((s) => s.id === item.showId);
    const movieItem = showItem ? movies.find((m) => m.id === showItem.movieId) : null;

    if (!showItem || !movieItem) return null;

    const isCheckedIn = item.attendanceStatus === "CHECKED_IN";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          navigation.navigate("Ticket", { booking: item, movie: movieItem, show: showItem })
        }
      >
        <View style={styles.cardLeft}>
          <Ticket size={24} color={isCheckedIn ? "#10b981" : "#6366f1"} />
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.movieTitle}>{movieItem.title}</Text>
          <Text style={styles.showTitle}>{showItem.title}</Text>

          <View style={styles.meta}>
            <View style={styles.metaRow}>
              <Calendar size={10} color="#94a3b8" />
              <Text style={styles.metaText}>{showItem.date}</Text>
            </View>
            <View style={[styles.metaRow, { marginLeft: 10 }]}>
              <Clock size={10} color="#94a3b8" />
              <Text style={styles.metaText}>{showItem.time}</Text>
            </View>
          </View>

          <View style={styles.seatBadge}>
            <Text style={styles.seatBadgeText}>SEAT {item.seatId}</Text>
          </View>
        </View>

        <View style={styles.cardRight}>
          <Text style={[styles.statusText, isCheckedIn ? styles.statusIn : styles.statusPending]}>
            {isCheckedIn ? "ADMITTED" : "CONFIRMED"}
          </Text>
          <ChevronRight size={16} color="#475569" />
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Clipboard size={20} color="#818cf8" />
        <Text style={styles.headerTitle}>MY BOARDING CLEARANCES</Text>
        <View style={{ width: 20 }} />
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id}
        renderItem={renderBookingCard}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ticket size={48} color="#1e293b" style={{ marginBottom: 12 }} />
            <Text style={styles.emptyText}>No boarding passes found.</Text>
            <Text style={styles.emptySub}>Book a seat from the schedule to request entry clearances.</Text>
          </View>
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
  loading: {
    flex: 1,
    backgroundColor: "#090d16",
    justifyContent: "center",
    alignItems: "center"
  },
  list: {
    padding: 20
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14
  },
  cardLeft: {
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: 10,
    borderRadius: 8,
    marginRight: 12
  },
  cardBody: {
    flex: 1
  },
  movieTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900"
  },
  showTitle: {
    color: "#818cf8",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 1
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  metaText: {
    color: "#94a3b8",
    fontSize: 9,
    fontWeight: "600"
  },
  seatBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(99, 102, 241, 0.1)",
    borderWidth: 0.5,
    borderColor: "rgba(99, 102, 241, 0.3)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 6
  },
  seatBadgeText: {
    color: "#818cf8",
    fontSize: 8,
    fontWeight: "900"
  },
  cardRight: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 8,
    marginLeft: 8
  },
  statusText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4
  },
  statusPending: {
    color: "#6366f1",
    backgroundColor: "rgba(99, 102, 241, 0.1)"
  },
  statusIn: {
    color: "#10b981",
    backgroundColor: "rgba(16, 185, 129, 0.1)"
  },
  empty: {
    alignItems: "center",
    marginTop: 60
  },
  emptyText: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "800"
  },
  emptySub: {
    color: "#475569",
    fontSize: 10,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: 40
  }
});
