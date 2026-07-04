import { Link, router } from "expo-router";
import { Eye, KeyRound, Mail, EyeOff } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";
import { API_URL } from "./config";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import {
  LOCATION_PERMISSION_KEY,
  saveCurrentLocation,
} from "./utils/locationStorage";
import { connectSocket } from "./lib/socket";

/* ---------------- VALIDATION ---------------- */

const schema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password too short"),
});

/* ---------------- COMPONENT ---------------- */

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  //  shake animation
  const shakeAnim = useState(new Animated.Value(0))[0];

  const shakeButton = () => {
    shakeAnim.setValue(0);

    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  /* ---------------- LOGIN HANDLER ---------------- */

  const handleLogin = async () => {
    if (isLoggingIn) {
      return;
    }

    try {
      setError(null);

      //  empty check
      if (!form.email || !form.password) {
        shakeButton();
        setError("Please fill all fields");
        return;
      }

      //  zod validation
      schema.parse(form);
      setIsLoggingIn(true);

      const res = await fetch(
        `${API_URL}/api/v1/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        shakeButton();
        setError(data.message || "Login failed");
        return;
      }
      const granted = await requestLocationPermission();

      if (!granted) {
        setError("Location permission is required to continue.");
        return;
      }

      await AsyncStorage.setItem(
        "user",
        JSON.stringify({
          id: data.user.id || data.user._id,
          username: data.user.username,
          email: data.user.email,
          profilePic: data.user.profilePic ?? null,
        })
      );

      connectSocket({
        id: data.user.id || data.user._id,
        username: data.user.username,
        email: data.user.email,
        profilePic: data.user.profilePic ?? null,
      });

      router.replace("/(tabs)");
    }
    catch (err: any) {
      shakeButton();

      console.log("Login Error:", err);

      // 🔥 Network error handling
      if (err.message === "Network request failed") {
        setError("Cannot connect to server. Please check your internet or backend.");
        return;
      }

      // 🔥 Zod error
      if (err?.issues?.length) {
        setError(err.issues[0].message);
        return;
      }

      // 🔥 API / normal error
      setError(err.message || "Something went wrong. Try again.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // location permisson 
  const requestLocationPermission = async (): Promise<boolean> => {
    return new Promise((resolve) => {
      Alert.alert(
        "Location Access Required",
        "This app requires your location to continue. Your location is used to provide nearby features and personalize your experience.",
        [
          {
            text: "Exit",
            style: "cancel",
            onPress: () => resolve(false),
          },
          {
            text: "Continue",
            onPress: async () => {
              const permission =
                await Location.getForegroundPermissionsAsync();

              let status = permission.status;

              if (status !== "granted") {
                const request =
                  await Location.requestForegroundPermissionsAsync();

                status = request.status;
              }

              if (status === "granted") {
                await saveCurrentLocation();

                resolve(true);
              } else {
                await AsyncStorage.setItem(
                  LOCATION_PERMISSION_KEY,
                  "false"
                );

                Alert.alert(
                  "Permission Required",
                  "Location permission is required to use this application.",
                  [
                    {
                      text: "Open Settings",
                      onPress: () => {
                        Linking.openSettings();
                        resolve(false);
                      },
                    },
                    {
                      text: "Try Again",
                      onPress: async () => {
                        const ok = await requestLocationPermission();
                        resolve(ok);
                      },
                    },
                  ]
                );
              }
            },
          },
        ]
      );
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>
          Welcome <Text style={styles.highlight}>Back</Text>
        </Text>

        <Text style={styles.subtitle}>
          Let us continue your journey
        </Text>

        {/* ERROR */}
        {error && <Text style={styles.error}>{error}</Text>}

        {/* EMAIL */}
        <View style={styles.inputContainer}>
          <Mail size={20} color="#8C8C8C" />
          <TextInput
            placeholder="Email"
            placeholderTextColor="#8C8C8C"
            value={form.email}
            onChangeText={(t) => handleChange("email", t)}
            style={styles.input}
            autoCapitalize="none"
          />
        </View>

        {/* PASSWORD */}
        <View style={styles.inputContainer}>
          <KeyRound size={20} color="#8C8C8C" />

          <TextInput
            placeholder="Password"
            placeholderTextColor="#8C8C8C"
            secureTextEntry={!showPassword}
            value={form.password}
            onChangeText={(t) => handleChange("password", t)}
            style={styles.input}
          />

          <Pressable onPress={() => setShowPassword((prev) => !prev)}>
            {showPassword ? (
              <EyeOff size={20} color="#8C8C8C" />
            ) : (
              <Eye size={20} color="#8C8C8C" />
            )}
          </Pressable>
        </View>

        <Pressable style={styles.forgot}>
          <Text style={styles.forgotText}>
            Forgot password?
          </Text>
        </Pressable>

        {/* BUTTON WITH SHAKE */}
        <Animated.View
          style={{
            transform: [{ translateX: shakeAnim }],
          }}
        >
          <Pressable
            style={[
              styles.button,
              isLoggingIn && styles.buttonDisabled,
            ]}
            onPress={handleLogin}
            disabled={isLoggingIn}
          >
            {isLoggingIn ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </Pressable>
        </Animated.View>

        {/* DIVIDER */}
        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <Text style={styles.dividerText}>or login with</Text>
          <View style={styles.line} />
        </View>

        {/* SOCIAL */}
        <View style={styles.socialRow}>
          <Pressable style={styles.socialButton}>
            <Text style={styles.google}>G</Text>
          </Pressable>
        </View>
      </View>

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          New here?{" "}
          <Link href="/signup">
            <Text style={styles.signup}>
              Create an account
            </Text>
          </Link>
        </Text>
      </View>
    </View>
  );
}
const yellow = "#3D7CFF";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "space-between",
  },

  content: {
    paddingHorizontal: 24,
    marginTop: 80,
  },

  title: {
    fontSize: 42,
    color: "#fff",
    fontWeight: "800",
  },

  highlight: {
    color: yellow,
  },

  subtitle: {
    color: "#A1A1AA",
    fontSize: 18,
    marginTop: 8,
    marginBottom: 35,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#18181B",
    borderRadius: 5,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 18,
  },

  input: {
    flex: 1,
    color: "#fff",
    marginLeft: 12,
    fontSize: 16,
    backgroundColor: "#18181B",

  },

  forgot: {
    alignSelf: "flex-end",
    marginBottom: 28,
  },

  forgotText: {
    color: "#fff",
    fontSize: 14,
  },

  button: {
    backgroundColor: yellow,
    height: 52,
    borderRadius: 5,
    justifyContent: "center",
    alignItems: "center",
  },

  buttonDisabled: {
    opacity: 0.7,
  },

  buttonText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 16,
  },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 45,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#333",
  },

  dividerText: {
    color: "#A1A1AA",
    marginHorizontal: 12,
    fontSize: 15,
  },

  socialRow: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    marginTop: 35,
  },

  socialButton: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: "#18181B",
    justifyContent: "center",
    alignItems: "center",
  },

  google: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 34,
  },

  footer: {
    alignItems: "center",
    marginBottom: 35,
  },

  footerText: {
    color: "#A1A1AA",
    fontSize: 13,
  },

  signup: {
    color: yellow,
    fontWeight: "700",
  },
  error: {
    color: "#ff4d4d",
    marginBottom: 10,
  },
});
