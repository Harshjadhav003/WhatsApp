
import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
import { sortChatsByRecent } from "../utils/chatUtils";

function useMessages({
  token,
  selectedId,
  selectedChat,
  currentUserId,
  messages,
  setMessages,
  setChats,
  setError,
}) {
  const [message, setMessage] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);

  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Prevent duplicate pagination requests
  const loadingOlderRef = useRef(false);

  // Prevent outdated requests from updating a newly selected chat
  const requestVersionRef = useRef(0);

  // Load latest messages whenever selected chat changes
  useEffect(() => {
    const requestVersion = ++requestVersionRef.current;

    loadingOlderRef.current = false;
    setLoadingOlder(false);
    setHasMore(false);
    setNextCursor(null);

    if (!token || !selectedId) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    let cancelled = false;

    async function loadMessages() {
      setLoadingMessages(true);
      setError("");

      try {
        const response = await api.get(`/message/${selectedId}`);

        if (cancelled || requestVersion !== requestVersionRef.current) {
          return;
        }

        setMessages(response.data.messages || []);
        setHasMore(response.data.hasMore);
        setNextCursor(response.data.nextCursor);

        // Mark messages as read
        api
          .patch(`/message/${selectedId}/read`)
          .catch((err) =>
            console.error("Read receipt failed:", err)
          );
      } catch (err) {
        if (!cancelled && requestVersion === requestVersionRef.current) {
          setError(
            err.response?.data?.message || "Could not load messages."
          );
          setMessages([]);
        }
      } finally {
        if (!cancelled && requestVersion === requestVersionRef.current) {
          setLoadingMessages(false);
        }
      }
    }

    loadMessages();

    return () => {
      cancelled = true;
    };
  }, [token, selectedId, setError, setMessages]);

  // Load older messages using cursor-based pagination
  const loadOlderMessages = useCallback(async () => {
    if (
      !selectedId ||
      !hasMore ||
      !nextCursor ||
      loadingOlderRef.current
    ) {
      return;
    }

    const requestVersion = requestVersionRef.current;
    const chatId = selectedId;
    const cursor = nextCursor;

    loadingOlderRef.current = true;
    setLoadingOlder(true);

    try {
      const response = await api.get(`/message/${chatId}`, {
        params: {
          beforeCreatedAt: cursor.createdAt,
          beforeId: cursor.id,
        },
      });

      // Ignore response if user switched chats
      if (requestVersion !== requestVersionRef.current) {
        return;
      }

      const olderMessages = response.data.messages || [];

      // Prepend older messages without duplicating existing messages
      setMessages((previous) => {
        const existingIds = new Set(
          previous.map((item) => String(item._id))
        );

        const uniqueOlderMessages = olderMessages.filter(
          (item) => !existingIds.has(String(item._id))
        );

        return [...uniqueOlderMessages, ...previous];
      });

      setHasMore(response.data.hasMore);
      setNextCursor(response.data.nextCursor);
    } catch (err) {
      if (requestVersion === requestVersionRef.current) {
        console.error("Older messages loading failed:", err);

        setError(
          err.response?.data?.message ||
            "Could not load older messages."
        );
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        loadingOlderRef.current = false;
        setLoadingOlder(false);
      }
    }
  }, [
    selectedId,
    hasMore,
    nextCursor,
    setMessages,
    setError,
  ]);

  // Send a text message
  const sendMessage = useCallback(
    async (event) => {
      event.preventDefault();

      const content = message.trim();

      if (!content || !selectedChat || sending) return;

      setSending(true);
      setError("");

      try {
        const response = await api.post("/message/sendMessage", {
          chatId: selectedChat._id,
          content,
        });

        const savedMessage = response.data.data;

        setMessages((previous) => {
          if (
            previous.some(
              (item) => String(item._id) === String(savedMessage._id)
            )
          ) {
            return previous;
          }

          return [...previous, savedMessage];
        });

        setChats((previous) =>
          sortChatsByRecent(
            previous.map((chat) =>
              String(chat._id) === String(selectedChat._id)
                ? {
                    ...chat,
                    latestMessage: {
                      ...savedMessage,
                      sender: {
                        _id: currentUserId,
                        name: "You",
                      },
                    },
                    updatedAt: savedMessage.createdAt,
                  }
                : chat
            )
          )
        );

        setMessage("");
      } catch (err) {
        setError(
          err.response?.data?.message || "Message could not be sent."
        );
      } finally {
        setSending(false);
      }
    },
    [
      message,
      selectedChat,
      sending,
      currentUserId,
      setChats,
      setError,
      setMessages,
    ]
  );

  // Upload an image or document
  const sendAttachment = useCallback(
    async (file, caption = "") => {
      if (!file || !selectedChat || uploading) return;

      setUploading(true);
      setUploadProgress(0);
      setError("");

      try {
        const formData = new FormData();

        formData.append("chatId", selectedChat._id);
        formData.append("caption", caption);
        formData.append("file", file);

        const response = await api.post(
          "/message/upload",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
            onUploadProgress: (event) => {
              if (event.total) {
                const progress = Math.round(
                  (event.loaded * 100) / event.total
                );

                setUploadProgress(progress);
              }
            },
          }
        );

        const savedMessage = response.data.data;

        setMessages((previous) => {
          if (
            previous.some(
              (item) => String(item._id) === String(savedMessage._id)
            )
          ) {
            return previous;
          }

          return [...previous, savedMessage];
        });

        setChats((previous) =>
          sortChatsByRecent(
            previous.map((chat) =>
              String(chat._id) === String(selectedChat._id)
                ? {
                    ...chat,
                    latestMessage: {
                      ...savedMessage,
                      sender: {
                        _id: currentUserId,
                        name: "You",
                      },
                    },
                    updatedAt: savedMessage.createdAt,
                  }
                : chat
            )
          )
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Attachment could not be uploaded."
        );
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    },
    [
      selectedChat,
      uploading,
      currentUserId,
      setChats,
      setError,
      setMessages,
    ]
  );

  // Delete a message only for the current user
  const deleteMessageForMe = useCallback(
    async (messageId) => {
      try {
        await api.delete(`/message/${messageId}`);

        setMessages((previous) =>
          previous.filter(
            (item) => String(item._id) !== String(messageId)
          )
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Could not delete this message."
        );
        throw err;
      }
    },
    [setMessages, setError]
  );

  // Delete a message for everyone
  const deleteMessageForEveryone = useCallback(
    async (messageId) => {
      try {
        await api.delete(`/message/${messageId}/everyone`);

        setMessages((previous) =>
          previous.map((item) =>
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
          )
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Could not delete this message for everyone."
        );
        throw err;
      }
    },
    [setMessages, setError]
  );

  return {
    message,
    setMessage,

    loadingMessages,
    loadingOlder,
    hasMore,
    loadOlderMessages,

    sending,
    sendMessage,

    uploading,
    uploadProgress,
    sendAttachment,

    deleteMessageForMe,
    deleteMessageForEveryone,
  };
}

export default useMessages;
