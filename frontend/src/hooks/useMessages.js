
import { useCallback, useEffect, useState } from "react";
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
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
const [uploadProgress, setUploadProgress] = useState(0);

  // Load messages whenever the selected chat changes
  useEffect(() => {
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

        if (!cancelled) {
          setMessages(response.data.messages || []);

          api
            .patch(`/message/${selectedId}/read`)
            .catch((err) =>
              console.error("Read receipt failed:", err)
            );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Could not load messages."
          );
          setMessages([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingMessages(false);
        }
      }
    }

    loadMessages();

    return () => {
      cancelled = true;
    };
  }, [token, selectedId, setError, setMessages]);

  // Send a message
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

  return {
  message,
  setMessage,
  loadingMessages,
  sending,
  sendMessage,
  uploading,
  uploadProgress,
  sendAttachment,
};
}

export default useMessages;
