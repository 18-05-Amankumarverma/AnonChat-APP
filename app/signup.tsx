import { Link, router } from "expo-router";
import { Eye, KeyRound, Mail, User } from "lucide-react-native";
import { useState } from "react";
import { useRef } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";
import { Animated } from "react-native";
import { API_URL } from "./config";



/* ---------------- VALIDATION ---------------- */

const schema = z
  .object({
    name: z.string().min(2, "Name too short"),
    email: z.string().email("Invalid email"),
    password: z.string().min(6, "Min 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/* ---------------- COMPONENT ---------------- */

export default function Register() {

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

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState<string | null>(null);

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleRegister = async () => {
    try {
      // check empty fields first
      if (
        !form.name ||
        !form.email ||
        !form.password ||
        !form.confirmPassword
      ) {
        shakeButton();
        setError("Please fill all fields");
        return;
      }

      //  zod validation
      schema.parse(form);

      const res = await fetch(
        `${API_URL}/api/v1/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: form.name,
            email: form.email,
            password: form.password,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        shakeButton();
        throw new Error(data.message || "Registration failed");
      }

      router.navigate("/login");
    } catch (err: any) {
      shakeButton();
      setError(err.message);
      // Zod error format handling
      if (err?.issues) {
        setError(err.issues[0].message);
      } else {
        setError(err.message);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.title}>
          Create <Text style={styles.highlight}>Account</Text>
        </Text>

        <Text style={styles.subtitle}>
          Join us and start chatting today.
        </Text>

        {/* ERROR */}
        {error && <Text style={styles.error}>{error}</Text>}

        {/* NAME */}
        <View style={styles.inputContainer}>
          <User size={20} color="#8C8C8C" />
          <TextInput
            placeholder="Full Name"
            placeholderTextColor="#8C8C8C"
            value={form.name}
            onChangeText={(t) => handleChange("name", t)}
            style={styles.input}
          />
        </View>

        {/* EMAIL */}
        <View style={styles.inputContainer}>
          <Mail size={20} color="#8C8C8C" />
          <TextInput
            placeholder="Email"
            placeholderTextColor="#8C8C8C"
            value={form.email}
            onChangeText={(t) => handleChange("email", t)}
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        {/* PASSWORD */}
        <View style={styles.inputContainer}>
          <KeyRound size={20} color="#8C8C8C" />
          <TextInput
            placeholder="Password"
            placeholderTextColor="#8C8C8C"
            secureTextEntry
            value={form.password}
            onChangeText={(t) => handleChange("password", t)}
            style={styles.input}
          />
        </View>

        {/* CONFIRM */}
        <View style={styles.inputContainer}>
          <KeyRound size={20} color="#8C8C8C" />
          <TextInput
            placeholder="Confirm Password"
            placeholderTextColor="#8C8C8C"
            secureTextEntry
            value={form.confirmPassword}
            onChangeText={(t) =>
              handleChange("confirmPassword", t)
            }
            style={styles.input}
          />
        </View>

        {/* BUTTON */}
        <Animated.View
          style={{
            transform: [{ translateX: shakeAnim }],
          }}
        >
          <Pressable style={styles.button} onPress={handleRegister}>
            <Text style={styles.buttonText}>Create Account</Text>
          </Pressable>
        </Animated.View>
      </View>

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Already have an account?{" "}
          <Link href="/login">
            <Text style={styles.link}>Login</Text>
          </Link>
        </Text>
      </View>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const yellow = "#3D7CFF";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    paddingHorizontal: 24,
    paddingTop: 70,
    justifyContent: "space-between",
  },

  title: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "800",
  },

  highlight: {
    color: yellow,
  },

  subtitle: {
    color: "#9CA3AF",
    fontSize: 17,
    marginTop: 10,
    marginBottom: 20,
  },

  error: {
    color: "#ff4d4d",
    marginBottom: 10,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#18181B",
    borderRadius: 5,
    height: 52,
    paddingHorizontal: 16,
    marginBottom: 18,
  },

  input: {
    flex: 1,
    color: "#fff",
    marginLeft: 12,
    fontSize: 16,
  },

  button: {
    marginTop: 10,
    height: 52,
    borderRadius: 5,
    backgroundColor: yellow,
    justifyContent: "center",
    alignItems: "center",
  },

  buttonText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 16,
  },

  footer: {
    alignItems: "center",
    paddingBottom: 30,
  },

  footerText: {
    color: "#A1A1AA",
    fontSize: 13,
  },

  link: {
    color: yellow,
    fontWeight: "700",
  },
});