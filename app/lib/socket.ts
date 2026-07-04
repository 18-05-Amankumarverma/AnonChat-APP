import { io, Socket } from "socket.io-client";
import { API_URL } from "../config";

export type ChatUser = {
  id: string;
  username: string;
  email: string;
  profilePic?: string | null;
};

let socket: Socket | null = null;
let currentUser: ChatUser | null = null;
let hasConnectListener = false;

const ensureSocket = () => {
  if (!socket) {
    socket = io(API_URL, {
      transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
    });
  }

  return socket;
};

const handleConnect = () => {
  if (socket && currentUser) {
    socket.emit("user:join", currentUser);
  }
};

export const connectSocket = (user: ChatUser) => {
  currentUser = user;
  const client = ensureSocket();

  if (!hasConnectListener) {
    client.on("connect", handleConnect);
    hasConnectListener = true;
  }

  if (client.connected) {
    client.emit("user:join", user);
  }

  return client;
};

export const getSocket = () => ensureSocket();

export const getCurrentSocketUser = () => currentUser;

export const disconnectSocket = () => {
  if (socket) {
    socket.off("connect", handleConnect);
    hasConnectListener = false;
    socket.disconnect();
    socket = null;
    currentUser = null;
  }
};
