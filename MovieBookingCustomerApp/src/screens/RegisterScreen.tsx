import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert
} from "react-native";
import { UserCategory } from "../types";
import { GarrisonStorage } from "../services/storage";
import { ShieldCheck, User, Phone, Award } from "lucide-react-native";

export default function RegisterScreen({ navigation }: any) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<UserCategory>(UserCategory.OR);
  const [rankPrefix, setRankPrefix] = useState("SEPOY");

  const handleRegister = async () => {
    if (!name.trim()) {
      Alert.alert("Validation Error", "Please enter your name.");
      return;
    }
    if (!phone.trim() || phone.length < 10) {
      Alert.alert("Validation Error", "Please enter a valid 10-digit mobile number.");
      return;
    }

    const cleanRank = category === UserCategory.AV ? "AV" : rankPrefix.trim();
    const combinedName = `${cleanRank} ${name.toUpperCase()}`.trim();

    const profile = {
      name: combinedName,
      phone: phone.trim(),
      category
    };

    await GarrisonStorage.saveProfile(profile);
    navigation.replace("Main");
  };

  const categories = [
    { label: "Other Ranks (ORs)", value: UserCategory.OR, prefix: "SEPOY" },
    { label: "Junior Commissioned (JCOs)", value: UserCategory.JCO, prefix: "SUBEDAR" },
    { label: "Officers", value: UserCategory.OFFICER, prefix: "CAPT." },
    { label: "Auxiliary Force (AV)", value: UserCategory.AV, prefix: "VETERAN" }
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <ShieldCheck size={48} color="#6366f1" style={styles.logo} />
          <Text style={styles.title}>GARRISON GATE</Text>
          <Text style={styles.subtitle}>Tactical Seat Booking & Entry Control System</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.sectionLabel}>SOLDIER IDENTITY PROFILE</Text>

          {/* Category Select */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SELECT CATEGORY / COHORT</Text>
            <View style={styles.categoryContainer}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryCard,
                    category === cat.value && styles.categoryCardActive
                  ]}
                  onPress={() => {
                    setCategory(cat.value);
                    setRankPrefix(cat.prefix);
                  }}
                >
                  <Award
                    size={16}
                    color={category === cat.value ? "#818cf8" : "#94a3b8"}
                  />
                  <Text
                    style={[
                      styles.categoryCardText,
                      category === cat.value && styles.categoryCardTextActive
                    ]}
                  >
                    {cat.label.split(" ")[0]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Rank Prefix */}
          {category !== UserCategory.AV && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>SPECIFIC TACTICAL RANK PREFIX</Text>
              <TextInput
                style={styles.input}
                value={rankPrefix}
                onChangeText={setRankPrefix}
                placeholder="e.g. SEPOY, NAIK, HAVILDAR, SUBEDAR, CAPT, COL"
                placeholderTextColor="#475569"
                autoCapitalize="characters"
              />
            </View>
          )}

          {/* Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>FULL SOLDIER NAME (NO PREFIX)</Text>
            <View style={styles.inputWrapper}>
              <User size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { paddingLeft: 38 }]}
                value={name}
                onChangeText={setName}
                placeholder="ENTER NAME"
                placeholderTextColor="#475569"
                autoCapitalize="characters"
              />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>SECURE PHONE NUMBER (10 DIGITS)</Text>
            <View style={styles.inputWrapper}>
              <Phone size={16} color="#64748b" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { paddingLeft: 38 }]}
                value={phone}
                onChangeText={setPhone}
                placeholder="9876543210"
                placeholderTextColor="#475569"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>
          </View>

          <TouchableOpacity style={styles.btn} onPress={handleRegister}>
            <Text style={styles.btnText}>ESTABLISH SECURE SESSION</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Garrison Auditorium Security & Clearance Protocol.
          </Text>
          <Text style={styles.footerTextSub}>
            Authorized Personnel and Registered Dependents Only.
          </Text>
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
    marginBottom: 32,
    marginTop: 20
  },
  logo: {
    marginBottom: 12
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: 2
  },
  subtitle: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 4,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  form: {
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#6366f1",
    letterSpacing: 1.5,
    marginBottom: 16,
    textAlign: "center"
  },
  inputGroup: {
    marginBottom: 18
  },
  label: {
    fontSize: 9,
    fontWeight: "700",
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
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 8,
    color: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 13,
    fontWeight: "600"
  },
  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4
  },
  categoryCard: {
    flex: 1,
    minWidth: "45%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  categoryCardActive: {
    borderColor: "#6366f1",
    backgroundColor: "rgba(99, 102, 241, 0.1)"
  },
  categoryCardText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600"
  },
  categoryCardTextActive: {
    color: "#818cf8"
  },
  btn: {
    backgroundColor: "#4f46e5",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3
  },
  btnText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 1
  },
  footer: {
    marginTop: 32,
    alignItems: "center"
  },
  footerText: {
    color: "#475569",
    fontSize: 9,
    fontWeight: "700"
  },
  footerTextSub: {
    color: "#334155",
    fontSize: 8,
    marginTop: 2
  }
});
