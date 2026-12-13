
import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import { sortChatsByRecent } from "../utils/chatUtils";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

function useChatSocket({
  token,
  selectedId,
  currentUserId,
  loadChats,
  setChats,
  setMessages,
  setOnlineUsers,
}) {
  // Keep the latest UI values without reconnecting the socket.
  const selectedIdRef = useRef(selectedId);
  const currentUserIdRef = useRef(currentUserId);
  const loadChatsRef = useRef(loadChats);

  selectedIdRef.current = selectedId;
  currentUserIdRef.current = currentUserId;
  loadChatsRef.current = loadChats;

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection failed:", err.message);
    });

    socket.on("userOnline", ({ userId }) => {
      setOnlineUsers((previous) =>
        new Set([...previous, String(userId)])
      );
    });

    socket.on("onlineUsers", (users) => {
      setOnlineUsers(new Set(users.map(String)));
    });

    socket.on("userOffline", ({ userId }) => {
      setOnlineUsers((previous) => {
        const next = new Set(previous);
        next.delete(String(userId));
        return next;
      });
    });

    // Handle incoming messages.
    socket.on("newMessage", (incoming) => {
      const incomingChatId =
        incoming.chat?._id || incoming.chat;

      if (!incomingChatId) return;

      setChats((previous) => {
        const exists = previous.some(
          (chat) =>
            String(chat._id) === String(incomingChatId)
        );

        if (!exists) {
          loadChatsRef.current();
          return previous;
        }

        return sortChatsByRecent(
          previous.map((chat) =>
            String(chat._id) === String(incomingChatId)
              ? {
                  ...chat,
                  latestMessage: incoming,
                  updatedAt: new Date().toISOString(),
                }
              : chat
          )
        );
      });

      if (
        String(incomingChatId) ===
        String(selectedIdRef.current)
      ) {
        setMessages((previous) => {
          const incomingId = String(incoming._id);

          if (
            previous.some(
              (item) => String(item._id) === incomingId
            )
          ) {
            return previous;
          }

          return [...previous, incoming];
        });

        api
          .patch(`/message/${incomingChatId}/read`)
          .catch((err) =>
            console.error("Read receipt failed:", err)
          );
      }
    });

    // Handle read receipts.
    socket.on("messagesRead", ({ chatId, messageIds }) => {
      if (
        String(chatId) !== String(selectedIdRef.current)
      ) {
        return;
      }

      const readIds = new Set(
        (messageIds || []).map(String)
      );

      setMessages((previous) =>
        previous.map((item) =>
          readIds.has(String(item._id))
            ? {
                ...item,
                readBy: [
                  ...(item.readBy || []),
                  currentUserIdRef.current,
                ],
              }
            : item
        )
      );
    });

    // Handle message deletion.
    socket.on(
      "messageDeleted",
      ({ messageId, chatId, mode }) => {
        // Refresh sidebar data for both deletion modes.
        // This also works when the deleted chat isn't open.
        loadChatsRef.current();

        // Only update messages when this chat is open.
        if (
          String(chatId) !== String(selectedIdRef.current)
        ) {
          return;
        }

        setMessages((previous) => {
          if (mode === "forMe") {
            return previous.filter(
              (item) =>
                String(item._id) !== String(messageId)
            );
          }

          if (mode === "forEveryone") {
            return previous.map((item) =>
              String(item._id) === String(messageId)
                ? {
                    ...item,
                    content: "",
                    messageType: "text",
                    attachment: null,
                    isDeletedForEveryone: true,
                    deletedAt: new Date().toISOString(),
                  }
                : item
            );
          }

          return previous;
        });
      }
    );

    return () => {
      socket.disconnect();
    };
  }, [
    token,
    setChats,
    setMessages,
    setOnlineUsers,
  ]);
}

export default useChatSocket;
