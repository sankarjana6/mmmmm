import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from "react-native";
import { AdminStorage } from "../services/storage";
import { UserRole } from "../types";
import { ShieldCheck, User, Lock, Award } from "lucide-react-native";

export default function LoginScreen({ navigation }: any) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.ADMIN);

  const handleLogin = async () => {
    const u = username.trim().toLowerCase();
    const p = password.trim();

    if (!u || !p) {
      Alert.alert("Validation Error", "Please provide credentials.");
      return;
    }

    // Check credentials matching our predefined roles
    let authUser = null;
    if (u === "admin" && p === "admin") {
      authUser = { id: 1, username: "admin", role: UserRole.ADMIN, name: "Col. S. K. Verma" };
    } else if (u === "manager" && p === "manager") {
      authUser = { id: 2, username: "manager", role: UserRole.MANAGER, name: "Maj. Rajesh Sen" };
    } else if (u === "operator" && p === "operator") {
      authUser = { id: 3, username: "operator", role: UserRole.OPERATOR, name: "Havildar Amit Kumar" };
    }

    if (authUser) {
      if (authUser.role !== selectedRole) {
        Alert.alert("Role Mismatch", `The user '${username}' does not hold '${selectedRole}' privileges.`);
        return;
      }

      await AdminStorage.setAdminSession(authUser);
      await AdminStorage.addAuditLog(authUser.name, "LOGIN", `Authorized session initialized under ${selectedRole}`);
      navigation.replace("Main");
    } else {
      Alert.alert("Security Alert", "Access Denied! Invalid credentials provided.");
    }
  };

  const roles = [
    { label: "Admin", value: UserRole.ADMIN },
    { label: "Manager", value: UserRole.MANAGER },
    { label: "Operator", value: UserRole.OPERATOR }
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <ShieldCheck size={52} color="#818cf8" style={styles.logo} />
          <Text style={styles.title}>GARRISON GATE</Text>
          <Text style={styles.subtitle}>TACTICAL ADMINISTRATION CONSOLE</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.sectionLabel}>AUTHENTICATE CRYPTO-TOKEN</Text>

          {/* PRIVILEGE LEVEL SELECT */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>REQUIRED PRIVILEGE LEVEL</Text>
            <View style={styles.roleContainer}>
              {roles.map((r) => (
                <TouchableOpacity
                  key={r.value}
                  style={[
                    styles.roleCard,
                    selectedRole === r.value && styles.roleCardActive
                  ]}
                  onPress={() => setSelectedRole(r.value)}
                >
                  <Award
                    size={14}
                    color={selectedRole === r.value ? "#818cf8" : "#94a3b8"}
                  />
                  <Text
                    style={[
                      styles.roleText,
                      selectedRole === r.value && styles.roleTextActive
                    ]}
                  >
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* USERNAME */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>OPERATOR LOGON KEY (USERNAME)</Text>
            <View style={styles.inputWrapper}>
              <User size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { paddingLeft: 38 }]}
                value={username}
                onChangeText={setUsername}
                placeholder="e.g. admin, manager, operator"
                placeholderTextColor="#475569"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* PASSWORD */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SECURE ACCESS CODE (PASSWORD)</Text>
            <View style={styles.inputWrapper}>
              <Lock size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { paddingLeft: 38 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#475569"
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
          </View>

          <TouchableOpacity style={styles.btn} onPress={handleLogin}>
            <Text style={styles.btnText}>VALIDATE PRIVILEGES</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hintBox}>
          <Text style={styles.hintTitle}>SIMULATION ACCESS CREDENTIALS:</Text>
          <Text style={styles.hintText}>• Admin role: admin / admin</Text>
          <Text style={styles.hintText}>• Manager role: manager / manager</Text>
          <Text style={styles.hintText}>• Operator role: operator / operator</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#090d16",
    padding: 24,
    justifyContent: "center"
  },
  header: {
    alignItems: "center",
    marginBottom: 32
  },
  logo: {
    marginBottom: 12
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: 2
  },
  subtitle: {
    fontSize: 9,
    color: "#818cf8",
    marginTop: 4,
    fontWeight: "800",
    letterSpacing: 1
  },
  form: {
    backgroundColor: "rgba(255,255,255,0.02)",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)"
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#6366f1",
    letterSpacing: 1.5,
    marginBottom: 18,
    textAlign: "center"
  },
  inputGroup: {
    marginBottom: 18
  },
  label: {
    fontSize: 8,
    fontWeight: "800",
    color: "#94a3b8",
    marginBottom: 6,
    letterSpacing: 1
  },
  inputWrapper: {
    position: "relative",
    justifyContent: "center"
  },
  inputIcon: {
    position: "absolute",
    left: 12,
    zIndex: 1
  },
  input: {
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 8,
    color: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 13,
    fontWeight: "600"
  },
  roleContainer: {
    flexDirection: "row",
    gap: 6
  },
  roleCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 6,
    paddingVertical: 8
  },
  roleCardActive: {
    borderColor: "#6366f1",
    backgroundColor: "rgba(99, 102, 241, 0.12)"
  },
  roleText: {
    fontSize: 10,
    color: "#94a3b8",
    fontWeight: "700"
  },
  roleTextActive: {
    color: "#818cf8"
  },
  btn: {
    backgroundColor: "#4f46e5",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8
  },
  btnText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 12,
    letterSpacing: 1
  },
  hintBox: {
    marginTop: 24,
    backgroundColor: "rgba(99, 102, 241, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(99, 102, 241, 0.15)",
    borderRadius: 8,
    padding: 12
  },
  hintTitle: {
    color: "#818cf8",
    fontSize: 8,
    fontWeight: "900",
    marginBottom: 4
  },
  hintText: {
    color: "#64748b",
    fontSize: 9,
    fontWeight: "600",
    lineHeight: 14
  }
});
