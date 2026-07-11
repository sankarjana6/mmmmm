import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView,
  ActivityIndicator
} from "react-native";
import { Camera, CameraView } from "expo-camera";
import { AdminStorage } from "../services/storage";
import { Booking } from "../types";
import { ChevronLeft, ShieldCheck, ShieldAlert, Scan, Keyboard, UserCheck } from "lucide-react-native";

export default function ScannerScreen({ navigation }: any) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [sessionUser, setSessionUser] = useState<any>(null);
  
  // Manual checkin state
  const [manualId, setManualId] = useState("");
  const [showManual, setShowManual] = useState(false);

  // Scan result overlays
  const [scanResult, setScanResult] = useState<{
    status: "success" | "error" | null;
    message: string;
    booking?: Booking;
  }>({ status: null, message: "" });

  useEffect(() => {
    async function requestPermission() {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");

      const sess = await AdminStorage.getAdminSession();
      setSessionUser(sess);
    }
    requestPermission();
  }, []);

  const handleBarcodeScanned = async ({ type, data }: any) => {
    if (scanned) return;
    setScanned(true);
    await processCheckIn(data);
  };

  const processCheckIn = async (bookingId: string) => {
    const operatorName = sessionUser?.name || "Gate Operator";
    const result = await AdminStorage.checkInBooking(bookingId, operatorName);

    if (result.success) {
      setScanResult({
        status: "success",
        message: result.message,
        booking: result.booking
      });
    } else {
      setScanResult({
        status: "error",
        message: result.message,
        booking: result.booking
      });
    }
  };

  const handleManualCheckIn = async () => {
    if (!manualId.trim()) return;
    await processCheckIn(manualId.trim());
    setManualId("");
  };

  const resetScanner = () => {
    setScanned(false);
    setScanResult({ status: null, message: "" });
  };

  if (hasPermission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.permissionText}>Awaiting secure camera authorization...</Text>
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
        <Text style={styles.headerTitle}>GATE ENTRY SCANNER</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Main layout */}
      <View style={styles.scannerWrapper}>
        {scanResult.status === null ? (
          !showManual && hasPermission ? (
            <View style={styles.cameraBox}>
              <CameraView
                onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                barcodeScannerSettings={{
                  barcodeTypes: ["qr"],
                }}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={styles.overlayFrame}>
                <View style={styles.scanTarget} />
                <Text style={styles.scannerPrompt}>ALIGN TICKET QR CODE</Text>
              </View>
            </View>
          ) : (
            <View style={styles.manualBox}>
              <Keyboard size={36} color="#818cf8" style={{ marginBottom: 12 }} />
              <Text style={styles.manualTitle}>MANUAL ENTRY CLEARANCE</Text>
              <Text style={styles.manualDesc}>
                Use when barcode scanning is restricted or credentials are unreadable.
              </Text>
              
              <TextInput
                style={styles.input}
                value={manualId}
                onChangeText={setManualId}
                placeholder="ENTER SECURE BOOKING ID"
                placeholderTextColor="#475569"
                autoCapitalize="none"
              />

              <TouchableOpacity style={styles.manualBtn} onPress={handleManualCheckIn}>
                <UserCheck size={16} color="#ffffff" />
                <Text style={styles.manualBtnText}>VERIFY BOARDING ACCESS</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          /* Check-In Scan results Screen overlay */
          <View
            style={[
              styles.resultBox,
              scanResult.status === "success" ? styles.resultSuccess : styles.resultError
            ]}
          >
            {scanResult.status === "success" ? (
              <ShieldCheck size={64} color="#10b981" style={{ marginBottom: 16 }} />
            ) : (
              <ShieldAlert size={64} color="#ef4444" style={{ marginBottom: 16 }} />
            )}

            <Text style={styles.resultTitle}>
              {scanResult.status === "success" ? "ACCESS GRANTED" : "CLEARANCE REJECTED"}
            </Text>
            <Text style={styles.resultDesc}>{scanResult.message}</Text>

            {scanResult.booking && (
              <View style={styles.profileSummary}>
                <Text style={styles.summaryLabel}>PASSENGER IDENTITY:</Text>
                <Text style={styles.summaryVal}>{scanResult.booking.customerName}</Text>
                
                <Text style={[styles.summaryLabel, { marginTop: 10 }]}>SEAT ALLOCATION:</Text>
                <Text style={[styles.summaryVal, { color: "#818cf8", fontSize: 18 }]}>
                  {scanResult.booking.seatId}
                </Text>

                <Text style={[styles.summaryLabel, { marginTop: 10 }]}>RANK CLASS:</Text>
                <Text style={styles.summaryVal}>{scanResult.booking.category}</Text>
              </View>
            )}

            <TouchableOpacity style={styles.resetBtn} onPress={resetScanner}>
              <Text style={styles.resetBtnText}>SCAN NEXT TICKET</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Manual toggle row */}
      {scanResult.status === null && (
        <TouchableOpacity
          style={styles.toggleRow}
          onPress={() => setShowManual(!showManual)}
        >
          {showManual ? (
            <>
              <Scan size={16} color="#818cf8" />
              <Text style={styles.toggleText}>SWITCH TO CAMERA SCANNER</Text>
            </>
          ) : (
            <>
              <Keyboard size={16} color="#818cf8" />
              <Text style={styles.toggleText}>MANUAL TICKETING CODES</Text>
            </>
          )}
        </TouchableOpacity>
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
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1
  },
  center: {
    flex: 1,
    backgroundColor: "#090d16",
    justifyContent: "center",
    alignItems: "center"
  },
  permissionText: {
    color: "#475569",
    fontSize: 11,
    marginTop: 10,
    fontWeight: "700"
  },
  scannerWrapper: {
    flex: 1,
    padding: 24,
    justifyContent: "center"
  },
  cameraBox: {
    aspectRatio: 1,
    backgroundColor: "#000000",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    position: "relative"
  },
  overlayFrame: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)"
  },
  scanTarget: {
    width: "60%",
    height: "60%",
    borderWidth: 2,
    borderColor: "#818cf8",
    borderRadius: 12,
    borderStyle: "dashed"
  },
  scannerPrompt: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 16,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4
  },
  manualBox: {
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 20,
    alignItems: "center"
  },
  manualTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  manualDesc: {
    color: "#475569",
    fontSize: 10,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 14
  },
  input: {
    width: "100%",
    backgroundColor: "#090d16",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 8,
    color: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 16
  },
  manualBtn: {
    width: "100%",
    backgroundColor: "#4f46e5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 8
  },
  manualBtnText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 11
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    marginBottom: 10
  },
  toggleText: {
    color: "#818cf8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1
  },
  resultBox: {
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1
  },
  resultSuccess: {
    backgroundColor: "rgba(16, 185, 129, 0.05)",
    borderColor: "rgba(16, 185, 129, 0.3)"
  },
  resultError: {
    backgroundColor: "rgba(239, 68, 68, 0.05)",
    borderColor: "rgba(239, 68, 68, 0.3)"
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: 1
  },
  resultDesc: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 4
  },
  profileSummary: {
    width: "100%",
    backgroundColor: "#0d1527",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    borderRadius: 8,
    padding: 16,
    marginTop: 20,
    marginBottom: 24
  },
  summaryLabel: {
    color: "#475569",
    fontSize: 8,
    fontWeight: "900"
  },
  summaryVal: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 2
  },
  resetBtn: {
    backgroundColor: "#334155",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8
  },
  resetBtnText: {
    color: "#ffffff",
    fontWeight: "900",
    fontSize: 11
  }
});
