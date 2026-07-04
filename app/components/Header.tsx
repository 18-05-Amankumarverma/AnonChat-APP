import {
    ArrowLeft,
    MoreVertical,
    Phone,
    Search,
    Video,
    X,
} from "lucide-react-native";
import React, { useState } from "react";
import { router } from "expo-router";
import {
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface pathnameType {
    pathname: string;
    chatName?: string;
}

export default function Header({ pathname, chatName }: pathnameType) {
    const [isSearch, setIsSearch] = useState(false);
    const insets = useSafeAreaInsets();

    let title = "Messages";
    const isChatRoute = pathname.startsWith("/chat");
    const chatTitle = chatName || "Chat";

    if (pathname === "/") {
      title = "Messages";
    } else if (pathname.startsWith("/chat")) {
      title = chatTitle;
    } else {
      title = pathname.replace("/", "");
    }

    const chatInitial = chatTitle.trim().charAt(0).toUpperCase() || "C";

    return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 12 },
      ]}
      >
        {!isSearch ? (
          isChatRoute ? (
            <View style={styles.chatHeader}>
              <TouchableOpacity
                onPress={() => router.back()}
                style={styles.iconButton}
              >
                <ArrowLeft color="#fff" size={22} />
              </TouchableOpacity>

              <View style={styles.chatIdentity}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{chatInitial}</Text>
                </View>

                <View style={styles.chatTextWrap}>
                  <Text style={styles.chatTitle} numberOfLines={1}>
                    {title}
                  </Text>
                  <Text style={styles.chatSubtitle}>online</Text>
                </View>
              </View>

              <View style={styles.chatActions}>
                {/* <TouchableOpacity style={styles.iconButton}>
                  <Video color="#fff" size={21} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton}>
                  <Phone color="#fff" size={20} />
                </TouchableOpacity> */}
                <TouchableOpacity style={styles.iconButton}>
                  <MoreVertical color="#fff" size={22} />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
                <Text style={styles.title}>{title}</Text>

                {!isChatRoute && (
                    <TouchableOpacity onPress={() => setIsSearch(true)}>
                        <Search color="white" size={24} />
                    </TouchableOpacity>
                )}
            </>
          )
        ) : (
            <>
                <TextInput
                    style={[
                        styles.input,
                        { outlineStyle: "none" } as any,
                    ]}
                    placeholder="Type to Search..."
                    placeholderTextColor="#999"
                />

                <TouchableOpacity onPress={() => setIsSearch(false)}>
                    <X color="white" size={35} />
                </TouchableOpacity>
            </>
        )}
    </View>
);
}

const styles = StyleSheet.create({
  container: {
        backgroundColor: "#3D7CFF",
        paddingBottom: 10,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottomWidth: 1,
        borderBottomColor: "#a5a1a121",
    },

    chatHeader: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },

    iconButton: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: "center",
        alignItems: "center",
    },

    chatIdentity: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        minWidth: 0,
    },

    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "#2563EB",
        justifyContent: "center",
        alignItems: "center",
    },

    avatarText: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "700",
    },

    chatTextWrap: {
        flex: 1,
        minWidth: 0,
    },

    chatTitle: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "700",
    },

    chatSubtitle: {
        color: "rgba(255,255,255,0.85)",
        fontSize: 12,
        marginTop: 1,
    },

    chatActions: {
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
    },

    title: {
        color: "#fff",
        fontSize: 25,
        fontWeight: "700",
    },

    input: {
        flex: 1,
        marginRight: 10,
        backgroundColor: "#222",
        color: "#fff",
        paddingHorizontal: 15,
        height: 40,
        borderRadius: 4,
        fontSize: 14
    },
});
