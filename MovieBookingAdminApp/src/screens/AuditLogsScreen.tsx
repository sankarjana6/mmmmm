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
import { AdminStorage } from "../services/storage";
import { AuditLog } from "../types";
import { ChevronLeft, FileSpreadsheet, ShieldCheck, AlertTriangle, Info } from "lucide-react-native";

export default function AuditLogsScreen({ navigation }: any) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLevel, setFilterLevel] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    const data = await AdminStorage.getAuditLogs();
    setLogs(data);
    setLoading(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadLogs);
    return unsubscribe;
  }, [navigation]);

  const filteredLogs = filterLevel
    ? logs.filter((l) => l.level === filterLevel)
    : logs;

  const renderLogCard = ({ item }: { item: AuditLog }) => {
    const isError = item.level === "error";
    const isWarning = item.level === "warning";

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            {isError ? (
              <AlertTriangle size={14} color="#ef4444" />
            ) : isWarning ? (
              <AlertTriangle size={14} color="#f59e0b" />
            ) : (
              <Info size={14} color="#818cf8" />
            )}
            <Text style={styles.action}>{item.action}</Text>
          </View>
          <Text style={styles.time}>{new Date(item.timestamp).toLocaleTimeString()}</Text>
        </View>

        <Text style={styles.detail}>{item.detail}</Text>

        <View style={styles.footerRow}>
          <Text style={styles.actor}>ACTOR: {item.actor}</Text>
          <Text style={[styles.levelBadge, isError ? styles.levelErr : isWarning ? styles.levelWarn : styles.levelInfo]}>
            {item.level.toUpperCase()}
          </Text>
        </View>
      </View>
    );
  };

  const chips = [
    { label: "ALL TRAILS", val: null },
    { label: "INFO", val: "info" },
    { label: "WARNING", val: "warning" },
    { label: "ERROR", val: "error" }
  ];

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ChevronLeft size={20} color="#ffffff" />
          <Text style={styles.backBtnText}>BACK</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>SECURE AUDIT TRAILS</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Log level filter tabs */}
      <View style={styles.filterBar}>
        {chips.map((chip) => (
          <TouchableOpacity
            key={chip.val}
            style={[
              styles.chip,
              filterLevel === chip.val && styles.chipActive
            ]}
            onPress={() => setFilterLevel(chip.val)}
          >
            <Text style={[styles.chipText, filterLevel === chip.val && styles.chipTextActive]}>
              {chip.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logs List */}
      <FlatList
        data={filteredLogs}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderLogCard}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <FileSpreadsheet size={48} color="#1e293b" style={{ marginBottom: 12 }} />
            <Text style={styles.emptyText}>No matching audit logs found.</Text>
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
  filterBar: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.04)"
  },
  chip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.02)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 6
  },
  chipActive: {
    borderColor: "#6366f1",
    backgroundColor: "rgba(99, 102, 241, 0.1)"
  },
  chipText: {
    color: "#64748b",
    fontSize: 8,
    fontWeight: "800"
  },
  chipTextActive: {
    color: "#818cf8"
  },
  list: {
    padding: 20
  },
  card: {
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  action: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  time: {
    color: "#475569",
    fontSize: 9,
    fontWeight: "700"
  },
  detail: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 15,
    marginBottom: 10
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.04)",
    paddingTop: 8
  },
  actor: {
    color: "#64748b",
    fontSize: 8,
    fontWeight: "800"
  },
  levelBadge: {
    fontSize: 8,
    fontWeight: "900",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  levelInfo: {
    color: "#818cf8",
    backgroundColor: "rgba(129, 140, 248, 0.1)"
  },
  levelWarn: {
    color: "#f59e0b",
    backgroundColor: "rgba(245, 158, 11, 0.1)"
  },
  levelErr: {
    color: "#ef4444",
    backgroundColor: "rgba(239, 68, 68, 0.1)"
  },
  loading: {
    flex: 1,
    backgroundColor: "#090d16",
    justifyContent: "center",
    alignItems: "center"
  },
  empty: {
    alignItems: "center",
    marginTop: 60
  },
  emptyText: {
    color: "#475569",
    fontSize: 11,
    fontWeight: "800"
  }
});
