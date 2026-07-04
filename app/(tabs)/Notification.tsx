import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Users, BellRing, Check, X } from "lucide-react-native";
import { API_URL } from "../config";
import { ChatUser, connectSocket, getSocket } from "../lib/socket";

type InvitationUser = {
  id: string;
  username: string;
  email: string;
  profilePic?: string | null;
};

type InvitationItem = {
  id: string;
  senderId: string;
  receiverId: string;
  sender: InvitationUser;
  receiver: InvitationUser;
  status: "pending" | "accepted" | "rejected";
  direction: "incoming" | "outgoing" | "unknown";
  createdAt: string;
  updatedAt: string;
};

const fetchInvitations = async (currentUserId: string) => {
  const response = await fetch(
    `${API_URL}/api/v1/invitations?currentUserId=${currentUserId}`
  );
  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Failed to load invitations");
  }

  return data.invitations as InvitationItem[];
};

const formatTime = (value: string) =>
  new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const getCounterpart = (item: InvitationItem, currentUserId: string) =>
  String(item.senderId) === String(currentUserId) ? item.receiver : item.sender;

const getInvitationCopy = (item: InvitationItem, currentUserId: string) => {
  if (String(item.senderId) === String(currentUserId)) {
    return {
      title: `Invite sent to ${item.receiver.username}`,
      description: "Waiting for them to accept your request.",
      icon: <BellRing color="#3B82F6" size={24} />,
    };
  }

  return {
    title: `${item.sender.username} wants to chat`,
    description: "Accept the request to unlock messaging.",
    icon: <Users color="#22C55E" size={24} />,
  };
};

export default function Notification() {
  const [currentUser, setCurrentUser] = useState<ChatUser | null>(null);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);

  const loadInvitations = async (userId: string) => {
    const items = await fetchInvitations(userId);
    setInvitations(items);
  };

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
      await loadInvitations(parsedUser.id);
    };

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const handleInvitationsUpdate = async () => {
      if (!currentUser) return;
      await loadInvitations(currentUser.id);
    };

    socket.on("invitations:update", handleInvitationsUpdate);

    return () => {
      socket.off("invitations:update", handleInvitationsUpdate);
    };
  }, [currentUser]);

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

    await loadInvitations(currentUser.id);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={invitations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          invitations.length === 0 ? styles.emptyContainer : styles.list
        }
        renderItem={({ item }) => {
          if (!currentUser) return null;

          const counterpart = getCounterpart(item, currentUser.id);
          const copy = getInvitationCopy(item, currentUser.id);
          const isIncoming = item.direction === "incoming";

          return (
            <View style={styles.card}>
              <View style={styles.iconContainer}>{copy.icon}</View>

              <View style={styles.content}>
                <Text style={styles.title}>{copy.title}</Text>
                <Text style={styles.description}>{copy.description}</Text>
                <Text style={styles.meta}>
                  {counterpart.username} - {formatTime(item.createdAt)}
                </Text>
              </View>

              {isIncoming ? (
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => respondToInvitation(item.id, "accept")}
                    style={[styles.actionButton, styles.acceptButton]}
                  >
                    <Check color="#fff" size={16} />
                  </Pressable>
                  <Pressable
                    onPress={() => respondToInvitation(item.id, "reject")}
                    style={[styles.actionButton, styles.rejectButton]}
                  >
                    <X color="#fff" size={16} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.pendingPill}>
                  <Text style={styles.pendingText}>Pending</Text>
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Users color="#3B82F6" size={42} />
            <Text style={styles.emptyTitle}>No invitations yet</Text>
            <Text style={styles.emptyText}>
              When someone sends you a request, it will show up here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  list: {
    paddingVertical: 10,
  },

  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#91919221",
    marginHorizontal: 12,
    marginVertical: 6,
    padding: 11,
    borderRadius: 4,
  },

  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#232936",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },

  content: {
    flex: 1,
  },

  title: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  description: {
    color: "#9CA3AF",
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18,
  },

  meta: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 7,
  },

  actions: {
    flexDirection: "row",
    gap: 8,
    marginLeft: 10,
  },

  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },

  acceptButton: {
    backgroundColor: "#22C55E",
  },

  rejectButton: {
    backgroundColor: "#EF4444",
  },

  pendingPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#2A2F3A",
    marginLeft: 10,
  },

  pendingText: {
    color: "#D1D5DB",
    fontSize: 12,
    fontWeight: "700",
  },

  emptyState: {
    alignItems: "center",
    gap: 10,
  },

  emptyTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },

  emptyText: {
    color: "#9CA3AF",
    textAlign: "center",
    lineHeight: 20,
  },
});
