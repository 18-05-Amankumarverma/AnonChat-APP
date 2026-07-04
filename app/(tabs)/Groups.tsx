import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function Groups() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>In Progress</Text>
        </View>

        <Text style={styles.title}>Groups feature</Text>

        <Text style={styles.subtitle}>
          This screen is currently under development and will be available soon.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#111318",
    borderWidth: 1,
    borderRadius: 5,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: "center",
  },
  badge: {
    backgroundColor: "#1F3B74",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 14,
  },
  badgeText: {
    color: "#B7D2FF",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
});
