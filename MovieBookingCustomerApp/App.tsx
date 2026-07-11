import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { StatusBar, ActivityIndicator, View } from "react-native";
import { GarrisonStorage } from "./src/services/storage";
import RegisterScreen from "./src/screens/RegisterScreen";
import ShowsScreen from "./src/screens/ShowsScreen";
import SeatSelectionScreen from "./src/screens/SeatSelectionScreen";
import TicketScreen from "./src/screens/TicketScreen";
import MyBookingsScreen from "./src/screens/MyBookingsScreen";
import { Calendar, Ticket as TicketIcon } from "lucide-react-native";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const darkCustomTheme = {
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

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }: any) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#0d1527",
          borderTopWidth: 1,
          borderTopColor: "rgba(255,255,255,0.08)",
          paddingBottom: 4,
          paddingTop: 4,
          height: 56
        },
        tabBarActiveTintColor: "#818cf8",
        tabBarInactiveTintColor: "#475569",
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.5
        },
        tabBarIcon: ({ color, size }: any) => {
          if (route.name === "Schedule") {
            return <Calendar size={size - 2} color={color} />;
          } else if (route.name === "My Clearances") {
            return <TicketIcon size={size - 2} color={color} />;
          }
          return null;
        }
      })}
    >
      <Tab.Screen name="Schedule" component={ShowsScreen} />
      <Tab.Screen name="My Clearances" component={MyBookingsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    async function checkUserOnboarding() {
      await GarrisonStorage.init();
      const profile = await GarrisonStorage.getProfile();
      setHasProfile(!!profile);
      setLoading(false);
    }
    checkUserOnboarding();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#090d16", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={darkCustomTheme}>
      <StatusBar barStyle="light-content" backgroundColor="#090d16" />
      <Stack.Navigator
        initialRouteName={hasProfile ? "Main" : "Register"}
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: "#090d16" }
        }}
      >
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Main" component={TabNavigator} />
        <Stack.Screen name="SeatSelection" component={SeatSelectionScreen} />
        <Stack.Screen name="Ticket" component={TicketScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
