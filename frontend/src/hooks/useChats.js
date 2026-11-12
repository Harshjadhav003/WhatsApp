
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

function useChats(token, setToken, setMessages, setOnlineUsers) {
  const [chats, setChats] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loadingChats, setLoadingChats] = useState(false);
  const [error, setError] = useState("");

  const loadChats = useCallback(async () => {
    if (!token) return;

    setLoadingChats(true);
    setError("");

    try {
      const response = await api.get("/chat");
      const fetchedChats = response.data.chats || [];

      setChats(fetchedChats);

      setSelectedId((previousId) => {
        if (
          previousId &&
          fetchedChats.some(
            (chat) => String(chat._id) === String(previousId)
          )
        ) {
          return previousId;
        }

        return fetchedChats[0]?._id || null;
      });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setToken(null);
        return;
      }

      setError(
        err.response?.data?.message || "Could not load your chats."
      );
    } finally {
      setLoadingChats(false);
    }
  }, [token, setToken]);

  useEffect(() => {
    if (!token) {
      setChats([]);
      setSelectedId(null);
      setMessages([]);
      setOnlineUsers(new Set());
      setError("");
      return;
    }

    loadChats();
  }, [token, loadChats, setMessages, setOnlineUsers]);

  return {
    chats,
    setChats,
    selectedId,
    setSelectedId,
    loadingChats,
    error,
    setError,
    loadChats,
  };
}

export default useChats;
