import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import {
  CircleUserRound,
  LogOut,
  MapPinned,
  SunMoon,
} from "lucide-react-native";
import * as Location from "expo-location";
import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Switch } from "react-native-paper";
import {
  clearSavedLocation,
  formatLocation,
  getSavedLocation,
  LOCATION_PERMISSION_KEY,
  saveCurrentLocation,
} from "../utils/locationStorage";
import { getDiceBearAvatarUrl } from "../utils/avatar";


export default function Settings() {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [user, setUser] = useState({
    name: "",
    email: "",
    profilePic: null as string | null,
  });

  const [location, setLocation] = useState("Getting location...");

  useEffect(() => {
    const loadLocationState = async () => {
      try {
        const enabled =
          (await AsyncStorage.getItem(LOCATION_PERMISSION_KEY)) === "true";

        if (!enabled) {
          setIsLocationEnabled(false);
          setLocation("Location disabled");
          return;
        }

        const { status } = await Location.getForegroundPermissionsAsync();

        if (status !== "granted") {
          await clearSavedLocation();
          setIsLocationEnabled(false);
          setLocation("Location permission denied");
          return;
        }

        setIsLocationEnabled(true);
        setLocation("Updating location...");

        const coords = await saveCurrentLocation();
        setLocation(await formatLocation(coords));
      } catch (err) {
        console.log("Failed to load location setting:", err);

        const savedLocation = await getSavedLocation();

        if (savedLocation) {
          setLocation(await formatLocation(savedLocation));
        } else {
          setLocation("Location unavailable");
        }
      }
    };

    loadLocationState();
  }, []);


  const handleLocationToggle = async (value: boolean) => {
    try {
      if (value) {
        setIsLocationEnabled(true);
        setLocation("Updating location...");

        // ✅ Request permission
        const { status } =
          await Location.requestForegroundPermissionsAsync();

        if (status !== "granted") {
          setIsLocationEnabled(false);
          await clearSavedLocation();
          setLocation("Location permission denied");
          Alert.alert(
            "Permission Denied",
            "Location permission is required to enable this feature."
          );
          return;
        }

        // ✅ Get current location
        const coords = await saveCurrentLocation();
        setLocation(await formatLocation(coords));
      } else {
        // ❌ Disabled
        setIsLocationEnabled(false);
        await clearSavedLocation();
        setLocation("Location disabled");
      }
    } catch (err) {
      console.log("Location toggle error:", err);
      setIsLocationEnabled(false);
      setLocation("Location unavailable");
      await clearSavedLocation();
      Alert.alert("Error", "Failed to update location settings");
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem("user");

        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);

          setUser({
            name: parsedUser.username,
            email: parsedUser.email,
            profilePic: parsedUser.profilePic,
          });
        }
      } catch (err) {
        console.log("Failed to load user:", err);
      }
    };

    loadUser();
  }, []);


  const handleLogout = async () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            try {
              // Remove all stored login data
              await AsyncStorage.multiRemove(["user", "token"]);

              // Navigate back to login
              router.replace("/login");
            } catch (err) {
              console.log("Logout failed:", err);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Profile */}
      <View style={styles.profileContainer}>
        {user.profilePic || user.name ? (
          <Image
            source={{
              uri:
                user.profilePic ||
                getDiceBearAvatarUrl(user.name || user.email || "profile"),
            }}
            style={styles.profileImage}
            contentFit="cover"
            transition={180}
          />
        ) : (
          <View style={styles.profilePlaceholder}>
            <CircleUserRound size={55} color="#A1A1AA" />
          </View>
        )}

        <View style={styles.profileInfo}>
          <Text style={styles.name}>{user.name}</Text>

          <Text style={styles.email}>{user.email}</Text>

          <View style={styles.locationRow}>
            {location === "Getting location..." ? (
              <>
                <ActivityIndicator size="small" color="#60A5FA" />
                <Text style={styles.location}>Getting location...</Text>
              </>
            ) : (
              <>
                <MapPinned size={14} color="#60A5FA" />
                <Text style={styles.location}>{location}</Text>
              </>
            )}
          </View>
        </View>
      </View>
      {/* Theme */}
      <View style={styles.card}>
        <View style={styles.left}>
          <SunMoon color="#fff" size={33} />
          <Text style={styles.title}>Dark Mode</Text>
        </View>

        <Switch
          value={isDarkMode}
          onValueChange={setIsDarkMode}
          color="#4F8EF7"
          style={{
            transform: [{ scaleX: 1.15 }, { scaleY: 1.15 }],
          }}
        />
      </View>

      {/* Location */}
      <View style={styles.card}>
        <View style={styles.left}>
          <MapPinned color="#fff" size={30} />
          <Text style={styles.title}>Location</Text>
        </View>

        <Switch
          value={isLocationEnabled}
          onValueChange={handleLocationToggle}
          color="#4F8EF7"
          style={{
            transform: [{ scaleX: 1.15 }, { scaleY: 1.15 }],
          }}
        />
      </View>

      {/* Logout */}
      <Pressable
        style={styles.logout}
        onPress={handleLogout}
      >
        <LogOut color="#ff3b30" size={22} />
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    padding: 12,
    paddingTop: 30,
    gap: 10,
  },
  profileContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },

  profileImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },

  profilePlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#1F1F23",
    justifyContent: "center",
    alignItems: "center",
  },

  profileInfo: {
    marginLeft: 15,
  },

  name: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },

  email: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 4,
  },
  card: {
    backgroundColor: "#1F1F23",
    borderRadius: 5,
    padding: 5,
    paddingHorizontal: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  title: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "500",
  },

  logout: {
    marginTop: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 5,
    padding: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },

  logoutText: {
    color: "#ff3b30",
    fontWeight: "600",
    fontSize: 17,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start", // Makes the tag wrap its content
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#1F2937", // Dark gray
    borderWidth: 1,
    borderColor: "#374151",
  },

  location: {
    color: "#E5E7EB",
    fontSize: 13,
    fontWeight: "500",
    marginLeft: 6,
  },
});
