import { Tabs } from "expo-router";
import {
  House,
  Users,
  Bell,
  Settings,
} from "lucide-react-native";
import { Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: "#fff",
        tabBarInactiveTintColor: "#888",
        tabBarStyle: {
          backgroundColor: "#000",
          borderTopColor: "#2A2A2A",
          height: 70 + bottomInset,
          paddingTop: 14,
          paddingBottom: bottomInset,
        },
        tabBarButton: ({ ref: _ref, style, ...props }) => (
          <Pressable
            {...props}
            android_ripple={{ color: "#444" }}
            style={({ pressed }) => [
              style,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ color }) => (
            <House color={color} size={30} />
          ),
        }}
      />

      <Tabs.Screen
        name="Groups"
        options={{
          tabBarIcon: ({ color }) => (
            <Users color={color} size={30} />
          ),
        }}
      />

      <Tabs.Screen
        name="Notification"
        options={{
          tabBarIcon: ({ color }) => (
            <Bell color={color} size={30} />
          ),
        }}
      />

      <Tabs.Screen
        name="Settings"
        options={{
          tabBarIcon: ({ color }) => (
            <Settings color={color} size={30} />
          ),
        }}
      />
    </Tabs>
  );
}
