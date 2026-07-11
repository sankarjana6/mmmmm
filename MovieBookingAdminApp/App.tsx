import "react-native-gesture-handler";
import React, { useState, useEffect } from "react";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { StatusBar, ActivityIndicator, View } from "react-native";
import { AdminStorage } from "./src/services/storage";
import LoginScreen from "./src/screens/LoginScreen";
import DashboardScreen from "./src/screens/DashboardScreen";
import ScannerScreen from "./src/screens/ScannerScreen";
import SeatMapScreen from "./src/screens/SeatMapScreen";
import AuditLogsScreen from "./src/screens/AuditLogsScreen";
import SettingsScreen from "./src/screens/SettingsScreen";

const Stack = createStackNavigator();

const adminDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "#090d16",
    card: "#0d1527",
    text: "#ffffff",
    border: "rgba(255,255,255,0.08)",
    primary: "#6366f1"
  }
};

export default function App() {
  const [loading, setLoading] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    async function checkAuthSession() {
      await AdminStorage.init();
      const session = await AdminStorage.getAdminSession();
      setHasSession(!!session);
      setLoading(false);
    }
    checkAuthSession();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#090d16", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={adminDarkTheme}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <Stack.Navigator
        initialRouteName={hasSession ? "Main" : "Login"}
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: "#090d16" }
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Main" component={DashboardScreen} />
        <Stack.Screen name="Scanner" component={ScannerScreen} />
        <Stack.Screen name="SeatMap" component={SeatMapScreen} />
        <Stack.Screen name="AuditLogs" component={AuditLogsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
