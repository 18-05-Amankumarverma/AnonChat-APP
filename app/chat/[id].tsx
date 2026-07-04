import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams } from "expo-router";
import { Check, Send, UserPlus, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { API_URL } from "../config";
import { ChatUser, connectSocket, getSocket } from "../lib/socket";

const MessageBubble = ({ item, isMe }: any) => {
  const sentAt = new Date(item.createdAt).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <View style={[styles.messageRow, isMe ? styles.rowRight : styles.rowLeft]}>
      <View style={[styles.bubble, isMe ? styles.rightBubble : styles.leftBubble]}>
        <Text style={[styles.msgText, isMe ? styles.rightText : styles.leftText]}>
          {item.text}
        </Text>

        <View style={styles.metaRow}>
          <Text style={[styles.time, isMe ? styles.rightTime : styles.leftTime]}>
            {sentAt}
          </Text>
        </View>
      </View>
    </View>
  );
};

export const MessageSendBar = ({ onSend, bottomInset = 0 }: any) => {
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (!message.trim()) return;

    onSend?.(message);
    setMessage("");
  };

  return (
    <View style={[styles.inputBar, { paddingBottom: 15 + bottomInset }]}>
      <TextInput
        value={message}
        onChangeText={setMessage}
        placeholder="Type a message..."
        placeholderTextColor="#888"
        style={styles.input}
        multiline
      />

      <Pressable
        onPress={handleSend}
        style={({ pressed }) => [
          styles.button,
          pressed && { opacity: 0.6 },
        ]}
      >
        <Send color="#fff" size={20} />
      </Pressable>
    </View>
  );
};

type MessageItem = {
  id: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  receiverId: string;
  receiverName: string;
  receiverEmail: string;
  text: string;
  createdAt: string;
};

export default function Chat() {
  const { id, name } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [currentUser, setCurrentUser] = useState<ChatUser | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [relationshipStatus, setRelationshipStatus] = useState<
    "none" | "incoming_pending" | "outgoing_pending" | "accepted"
  >("none");
  const [invitationId, setInvitationId] = useState<string | null>(null);
  const [relationshipLoading, setRelationshipLoading] = useState(true);
  const flatListRef = useRef<FlatList<MessageItem>>(null);

  const loadMessages = useCallback(async (userId: string, otherUserId: string) => {
    const response = await fetch(
      `${API_URL}/api/v1/chats/${otherUserId}?currentUserId=${userId}`
    );
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to load chat history");
    }

    setMessages(data.messages);
  }, []);

  const loadRelationship = useCallback(async (userId: string, otherUserId: string) => {
    setRelationshipLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/v1/invitations/relationship/${otherUserId}?currentUserId=${userId}`
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load relationship");
      }

      setRelationshipStatus(data.relationship.status);
      setInvitationId(data.relationship.invitation?.id ?? null);

      if (data.relationship.canChat) {
        await loadMessages(userId, otherUserId);
      } else {
        setMessages([]);
      }
    } finally {
      setRelationshipLoading(false);
    }
  }, [loadMessages]);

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
      await loadRelationship(parsedUser.id, String(id));
    };

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, [id, loadRelationship]);

  useEffect(() => {
    const socket = getSocket();

    const handleIncoming = (message: MessageItem) => {
      if (!currentUser) {
        return;
      }

      const isThreadMessage =
        (message.senderId === currentUser.id && message.receiverId === String(id)) ||
        (message.senderId === String(id) && message.receiverId === currentUser.id);

      if (!isThreadMessage) {
        return;
      }

      setMessages((prev) => {
        if (prev.some((item) => item.id === message.id)) {
          return prev;
        }

        return [...prev, message];
      });
    };

    socket.on("message:received", handleIncoming);
    socket.on("message:sent", handleIncoming);

    return () => {
      socket.off("message:received", handleIncoming);
      socket.off("message:sent", handleIncoming);
    };
  }, [currentUser, id]);

  useEffect(() => {
    const socket = getSocket();

    const refreshRelationship = async () => {
      if (!currentUser) return;
      await loadRelationship(currentUser.id, String(id));
    };

    socket.on("invitations:update", refreshRelationship);

    return () => {
      socket.off("invitations:update", refreshRelationship);
    };
  }, [currentUser, id, loadRelationship]);

  useEffect(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const handleSend = (msg: string) => {
    if (!currentUser) return;

    const socket = getSocket();

    socket.emit(
      "message:send",
      {
        sender: currentUser,
        receiver: {
          id: String(id),
          username: String(name || id),
          email: "",
        },
        text: msg,
      },
      (ack: any) => {
        if (!ack?.success) {
          return;
        }

        setMessages((prev) => {
          if (prev.some((item) => item.id === ack.message.id)) {
            return prev;
          }

          return [...prev, ack.message];
        });
      }
    );
  };

  const handleInviteAction = async () => {
    if (!currentUser) return;

    if (relationshipStatus === "none") {
      const response = await fetch(`${API_URL}/api/v1/invitations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentUserId: currentUser.id,
          receiverId: String(id),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to send invitation");
      }

      setRelationshipStatus(
        data.invitation.status === "accepted" ? "accepted" : "outgoing_pending"
      );
      setInvitationId(data.invitation.id ?? null);
      return;
    }

    if (relationshipStatus === "incoming_pending") {
      if (!invitationId) {
        throw new Error("Invitation not found");
      }

      const response = await fetch(
        `${API_URL}/api/v1/invitations/${invitationId}/respond`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            currentUserId: currentUser.id,
            action: "accept",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to accept invitation");
      }

      await loadRelationship(currentUser.id, String(id));
    }
  };

  const showComposer = relationshipStatus === "accepted";
  const inviteLabel =
    relationshipStatus === "incoming_pending"
      ? "Accept Invitation"
      : relationshipStatus === "outgoing_pending"
        ? "Pending"
        : "Send Invite";

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View style={styles.screen}>
        {relationshipLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.loadingText}>Checking permission...</Text>
          </View>
        ) : (
          <>
            {showComposer ? (
              <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item) => item.id}
                inverted={false}
                renderItem={({ item }) => (
                  <MessageBubble
                    item={item}
                    isMe={currentUser?.id === item.senderId}
                  />
                )}
                style={styles.list}
                contentContainerStyle={[
                  styles.listContent,
                  { paddingBottom: 14 + insets.bottom },
                ]}
                keyboardShouldPersistTaps="handled"
              />
            ) : (
              <View style={styles.lockState}>
                <View style={styles.lockIcon}>
                  {relationshipStatus === "incoming_pending" ? (
                    <UserPlus color="#fff" size={24} />
                  ) : (
                    <UserPlus color="#fff" size={24} />
                  )}
                </View>
                <Text style={styles.lockTitle}>
                  {relationshipStatus === "incoming_pending"
                    ? "Invitation waiting"
                    : relationshipStatus === "outgoing_pending"
                      ? "Invitation sent"
                      : "Chat locked"}
                </Text>
                <Text style={styles.lockText}>
                  {relationshipStatus === "incoming_pending"
                    ? "Accept this invitation before messages can be exchanged."
                    : relationshipStatus === "outgoing_pending"
                      ? "This person needs to accept your request before you can chat."
                      : "Send an invitation first. Only accepted users can chat here."}
                </Text>

                <Pressable
                  onPress={handleInviteAction}
                  disabled={relationshipStatus === "outgoing_pending"}
                  style={[
                    styles.lockButton,
                    relationshipStatus === "outgoing_pending" &&
                      styles.lockButtonDisabled,
                  ]}
                >
                  {relationshipStatus === "incoming_pending" ? (
                    <Check color="#fff" size={18} />
                  ) : relationshipStatus === "outgoing_pending" ? (
                    <X color="#fff" size={18} />
                  ) : (
                    <Send color="#fff" size={18} />
                  )}
                  <Text style={styles.lockButtonText}>{inviteLabel}</Text>
                </Pressable>
              </View>
            )}

            {showComposer ? (
              <MessageSendBar
                onSend={handleSend}
                bottomInset={insets.bottom}
              />
            ) : null}
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#000",
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 12,
    paddingTop: 14,
    backgroundColor: "#000",
  },

  loadingState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },

  loadingText: {
    color: "#D1D5DB",
    fontSize: 14,
  },

  lockState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },

  lockIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "transparent",
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },

  lockTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
  },

  lockText: {
    color: "#9CA3AF",
    textAlign: "center",
    lineHeight: 20,
  },

  lockButton: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#3176FD",
    justifyContent: "center",
  },

  lockButtonDisabled: {
    backgroundColor: "transparent",
  },

  lockButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },

  messageRow: {
    flexDirection: "row",
    marginVertical: 5,
  },

  rowLeft: {
    justifyContent: "flex-start",
  },

  rowRight: {
    justifyContent: "flex-end",
  },

  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000000",
    padding: 15,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: "#a5a1a121",
  },
  input: {
    flex: 1,
    backgroundColor: "#1F222B",
    color: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 8,
    fontSize: 15,
  },

  button: {
    marginLeft: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#3176FD",
    justifyContent: "center",
    alignItems: "center",
  },
  bubble: {
    maxWidth: "76%",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 5,

  },

  leftBubble: {
    backgroundColor: "#171B22",
    borderTopLeftRadius: 6,
  },

  rightBubble: {
    backgroundColor: "#3176FD",
    borderTopRightRadius: 6,
  },

  msgText: {
    fontSize: 16,
    lineHeight: 21,
  },

  leftText: {
    color: "#E5E7EB",
  },

  rightText: {
    color: "#FFFFFF",
  },

  metaRow: {
    marginTop: 4,
    alignItems: "flex-end",
  },

  time: {
    fontSize: 10,
    fontWeight: "500",
  },

  leftTime: {
    color: "#9CA3AF",
  },

  rightTime: {
    color: "rgba(255,255,255,0.72)",
  },
});
