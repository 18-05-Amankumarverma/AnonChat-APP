import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Check,
  Clock3,
  GlobeCheck,
  GlobeOff,
  MessageCircle,
  UserPlus,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { API_URL } from "../config";
import { ChatUser, connectSocket, getSocket } from "../lib/socket";
import { getDiceBearAvatarUrl } from "../utils/avatar";

interface contactType {
  id: string;
  color?: string;
  icon: string;
  avatarUrl: string;
  name: string;
  message: string;
  timeStamp: string;
  unReadMessageCount: number;
  online: boolean;
  relationshipStatus: "none" | "incoming_pending" | "outgoing_pending" | "accepted";
  canChat: boolean;
  invitationId?: string | null;
}

type DirectoryUser = ChatUser & {
  online: boolean;
  latestMessage?: string;
  latestMessageTime?: string | null;
  relationshipStatus: "none" | "incoming_pending" | "outgoing_pending" | "accepted";
  canChat: boolean;
  invitationId?: string | null;
};

const fetchUsers = async (currentUserId: string) => {
  const response = await fetch(
    `${API_URL}/api/v1/users?currentUserId=${currentUserId}`
  );
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Failed to load users");
  }

  return data.users as DirectoryUser[];
};

const formatTime = (value?: string | null) => {
  if (!value) {
    return "Now";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Now";
  }

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
};

const toContact = (user: DirectoryUser, index: number): contactType => ({
  id: user.id,
  color: [
    "#7646FB",
    "#ED9E64",
    "#22B148",
    "#E661CB",
    "#C4A142",
    "#40B7E5",
    "#FF6B6B",
    "#00B894",
    "#6C5CE7",
    "#F39C12",
  ][index % 10],
  icon: user.username.slice(0, 2).toUpperCase(),
  avatarUrl:
    user.profilePic || getDiceBearAvatarUrl(`${user.id}-${user.username}`),
  name: user.username,
  message: user.latestMessage || (user.online ? "Online now" : "Offline"),
  timeStamp: formatTime(user.latestMessageTime),
  unReadMessageCount: 0,
  online: user.online,
  relationshipStatus: user.relationshipStatus,
  canChat: user.canChat,
  invitationId: user.invitationId,
});

function ChatListItem({
  item,
  onAction,
}: {
  item: contactType;
  onAction: () => void;
}) {
  const pressAnim = useRef(new Animated.Value(0)).current;

  const animatePress = (toValue: number, onComplete?: () => void) => {
    Animated.timing(pressAnim, {
      toValue,
      duration: toValue === 1 ? 110 : 170,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onComplete?.();
      }
    });
  };

  const openChat = () => {
    router.push({
      pathname: "/chat/[id]",
      params: {
        id: item.id,
        name: item.name,
      },
    });
  };

  const ActionIcon =
    item.relationshipStatus === "accepted"
      ? MessageCircle
      : item.relationshipStatus === "incoming_pending"
        ? Check
        : item.relationshipStatus === "outgoing_pending"
          ? Clock3
          : UserPlus;

  const actionIconColor =
    item.relationshipStatus === "outgoing_pending" ? "#9CA3AF" : "#fff";

  const actionDisabled = item.relationshipStatus === "outgoing_pending";
  const actionButtonStyle =
    item.relationshipStatus === "accepted"
      ? styles.actionButton
      : [styles.actionButton, styles.actionButtonPending];

  const rowScale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.975],
  });

  const avatarScale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  const contentTranslate = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <Pressable
      onPressIn={() => animatePress(1)}
      onPressOut={() => animatePress(0)}
      onPress={item.relationshipStatus === "accepted" ? openChat : undefined}
    >
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ scale: rowScale }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.avatar,
            {
              backgroundColor: item.color || "#40B7E5",
              transform: [{ scale: avatarScale }],
            },
          ]}
        >
          <Image
            source={{ uri: item.avatarUrl }}
            style={styles.avatarImage}
            contentFit="cover"
            transition={180}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.body,
            {
              transform: [{ translateX: contentTranslate }],
            },
          ]}
        >
          <View style={styles.left}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{item.name}</Text>
              {item.online ? (
                <GlobeCheck size={16} color="#31d17c" />
              ) : (
                <GlobeOff size={16} color="#6b7280" />
              )}
            </View>

            <Text numberOfLines={1} style={styles.message}>
              {item.message}
            </Text>
          </View>

          <View style={styles.right}>
            <Text style={styles.time}>{item.timeStamp}</Text>

            <Pressable
              onPress={item.relationshipStatus === "accepted" ? openChat : onAction}
              disabled={actionDisabled}
              style={[
                actionButtonStyle,
                actionDisabled && styles.actionButtonDisabled,
              ]}
            >
              <ActionIcon color={actionIconColor} size={25} />
            </Pressable>

            {item.unReadMessageCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {item.unReadMessageCount}
                </Text>
              </View>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export default function Index() {
  const [contacts, setContacts] = useState<contactType[]>([]);
  const [currentUser, setCurrentUser] = useState<ChatUser | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      const storedUser = await AsyncStorage.getItem("user");

      if (!storedUser) {
        return;
      }

      const parsedUser = JSON.parse(storedUser) as ChatUser;

      if (!isMounted) {
        return;
      }

      setCurrentUser(parsedUser);
      connectSocket(parsedUser);
    };

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const loadContacts = async () => {
      if (!currentUser) {
        return;
      }

      const directory = await fetchUsers(currentUser.id);

      setContacts(directory.map(toContact));
    };

    loadContacts();
  }, [currentUser]);

  const handleRefresh = async () => {
    if (!currentUser) {
      return;
    }

    setRefreshing(true);

    try {
      const directory = await fetchUsers(currentUser.id);

      setContacts(directory.map(toContact));
    } finally {
      setRefreshing(false);
    }
  };

  const refreshDirectory = useCallback(async () => {
    if (!currentUser) {
      return;
    }

    const directory = await fetchUsers(currentUser.id);
    setContacts(directory.map(toContact));
  }, [currentUser]);

  const sendInvitation = async (targetUserId: string) => {
    if (!currentUser) return;

    const response = await fetch(`${API_URL}/api/v1/invitations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currentUserId: currentUser.id,
        receiverId: targetUserId,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to send invitation");
    }

    await refreshDirectory();
  };

  const respondToInvitation = async (
    invitationId: string,
    action: "accept" | "reject"
  ) => {
    if (!currentUser) return;

    const response = await fetch(
      `${API_URL}/api/v1/invitations/${invitationId}/respond`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentUserId: currentUser.id,
          action,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to update invitation");
    }

    await refreshDirectory();
  };

  useEffect(() => {
    const socket = getSocket();

    const handleUsersUpdate = (payload: { users: DirectoryUser[] }) => {
      setContacts(payload.users.map(toContact));
    };

    const handleInvitationsUpdate = async () => {
      await refreshDirectory();
    };

    socket.on("users:update", handleUsersUpdate);
    socket.on("invitations:update", handleInvitationsUpdate);

    return () => {
      socket.off("users:update", handleUsersUpdate);
      socket.off("invitations:update", handleInvitationsUpdate);
    };
  }, [refreshDirectory]);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        style={{ backgroundColor: "#000" }}
        renderItem={({ item }) => (
          <ChatListItem
            item={item}
            onAction={async () => {
              try {
                if (item.relationshipStatus === "none") {
                  await sendInvitation(item.id);
                } else if (item.relationshipStatus === "incoming_pending" && item.invitationId) {
                  await respondToInvitation(item.invitationId, "accept");
                } else if (item.relationshipStatus === "accepted") {
                  router.push({
                    pathname: "/chat/[id]",
                    params: { id: item.id, name: item.name },
                  });
                }
              } catch (err) {
                console.log("Invitation action failed:", err);
              }
            }}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000",
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#a5a1a121",
  },

  avatar: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    overflow: "hidden",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
  },

  body: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  left: {
    flex: 1,
    marginRight: 12,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },

  name: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },

  message: {
    color: "#9CA3AF",
    fontSize: 14,
  },

  right: {
    alignItems: "flex-end",
    gap: 8,
  },

  time: {
    color: "#9CA3AF",
    fontSize: 12,
    marginBottom: 8,
  },

  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#28C4F5",
    justifyContent: "center",
    alignItems: "center",
  },

  badgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },

  actionButton: {
    minWidth: 72,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  actionButtonPending: {
    minWidth: 30,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  actionButtonDisabled: {
    backgroundColor: "transparent",
  },

});
