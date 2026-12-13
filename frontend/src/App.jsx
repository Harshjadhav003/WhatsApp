import { useCallback, useState } from "react";

import NewChatModal from "./components/NewChatModal";
import Sidebar from "./components/Sidebar";
import Conversation from "./components/Conversation";

import AuthScreen from "./AuthScreen";
import VerifyEmail from "./VerifyEmail";

import api from "./services/api";

import useChatSocket from "./hooks/useChatSocket";
import useCurrentUser from "./hooks/useCurrentUser";
import useChats from "./hooks/useChats";
import useMessages from "./hooks/useMessages";

import {
  getUserId,
  getOtherParticipant,
  sortChatsByRecent,
} from "./utils/chatUtils";

import "./App.css";

function App() {
  if (window.location.pathname === "/verify-email") {
    return <VerifyEmail />;
  }

  return <ChatApp />;
}

function ChatApp() {
  // Authentication
  const [token, setToken] = useState(
    () => localStorage.getItem("token")
  );

  // Current user profile
  const {
    currentUser,
    setCurrentUser,
    loadingProfile,
  } = useCurrentUser(token);

  // Message state
  const [messages, setMessages] = useState([]);

  // Online users
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  // Chat management
  const {
    chats,
    setChats,
    selectedId,
    setSelectedId,
    loadingChats,
    error,
    setError,
    loadChats,
  } = useChats(token, setToken, setMessages, setOnlineUsers);

  // Current user ID
  const currentUserId = token ? getUserId(token) : null;

  // Selected chat
  const selectedChat = chats.find(
    (chat) => String(chat._id) === String(selectedId)
  );

  // Message management
  const {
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
  } = useMessages({
    token,
    selectedId,
    selectedChat,
    currentUserId,
    messages,
    setMessages,
    setChats,
    setError,
  });

  // New chat modal
  const [showNewChat, setShowNewChat] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [searchedUsers, setSearchedUsers] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);
  const [userSearchError, setUserSearchError] = useState("");

  // Chat search
  const [search, setSearch] = useState("");

  // Get the other participant's name
  const getChatName = useCallback(
    (chat) => {
      const other = getOtherParticipant(chat, currentUserId);
      return other?.name || "Unknown user";
    },
    [currentUserId]
  );

  // Delete chat for current user
  const handleDeleteChat = async (chatId) => {
    try {
      const response = await api.delete(`/chat/${chatId}`);

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Could not delete chat."
        );
      }

      setChats((previousChats) =>
        previousChats.filter(
          (chat) => String(chat._id) !== String(chatId)
        )
      );

      if (String(selectedId) === String(chatId)) {
        setSelectedId(null);
        setMessages([]);
      }

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not delete chat."
      );
    }
  };

  // Search registered users
  const searchRegisteredUsers = useCallback(async (query) => {
    if (query.trim().length < 2) {
      setSearchedUsers([]);
      setUserSearchError("");
      setSearchingUsers(false);
      return;
    }

    setSearchingUsers(true);
    setUserSearchError("");

    try {
      const response = await api.get("/chat/users/search", {
        params: { search: query.trim() },
      });

      setSearchedUsers(response.data.users || []);
    } catch (err) {
      setUserSearchError(
        err.response?.data?.message || "Could not search users."
      );

      setSearchedUsers([]);
    } finally {
      setSearchingUsers(false);
    }
  }, []);

  // Create a new chat or open an existing chat
  const handleCreateChat = async (userId) => {
    if (creatingChat) return;

    setCreatingChat(true);
    setUserSearchError("");

    try {
      const response = await api.post("/chat", { userId });
      const newChat = response.data.chat;

      if (!newChat?._id) {
        throw new Error("The server did not return a valid chat.");
      }

      const chatsResponse = await api.get("/chat");
      const fetchedChats = chatsResponse.data.chats || [];

      setChats(fetchedChats);

      const matchingChat = fetchedChats.find(
        (chat) => String(chat._id) === String(newChat._id)
      );

      if (matchingChat) {
        setSelectedId(matchingChat._id);
      } else {
        setChats((previousChats) =>
          sortChatsByRecent([newChat, ...previousChats])
        );

        setSelectedId(newChat._id);
      }

      setShowNewChat(false);
      setUserSearch("");
      setSearchedUsers([]);
    } catch (err) {
      setUserSearchError(
        err.response?.data?.message ||
          err.message ||
          "Could not create or open this chat."
      );
    } finally {
      setCreatingChat(false);
    }
  };

  // Socket.IO
  useChatSocket({
    token,
    selectedId,
    currentUserId,
    loadChats,
    setChats,
    setMessages,
    setOnlineUsers,
  });

  // Authentication screen
  if (!token) {
    return <AuthScreen onLogin={setToken} />;
  }

  // Filter chats
  const filteredChats = chats.filter((chat) =>
    getChatName(chat).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="app-shell">
      <Sidebar
        setShowNewChat={setShowNewChat}
        setUserSearch={setUserSearch}
        setSearchedUsers={setSearchedUsers}
        setUserSearchError={setUserSearchError}
        setToken={setToken}
        search={search}
        setSearch={setSearch}
        error={error}
        loadingChats={loadingChats}
        filteredChats={filteredChats}
        currentUserId={currentUserId}
        getChatName={getChatName}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        onlineUsers={onlineUsers}
        currentUser={currentUser}
        loadingProfile={loadingProfile}
        setCurrentUser={setCurrentUser}
        onDeleteChat={handleDeleteChat}
      />

      <Conversation
        selectedChat={selectedChat}
        currentUserId={currentUserId}
        getChatName={getChatName}
        onlineUsers={onlineUsers}
        loadingChats={loadingChats}
        loadingMessages={loadingMessages}
        messages={messages}
        sendMessage={sendMessage}
        message={message}
        setMessage={setMessage}
        sending={sending}
        onBack={() => setSelectedId(null)}
        uploading={uploading}
        uploadProgress={uploadProgress}
        sendAttachment={sendAttachment}
        loadingOlder={loadingOlder}
        hasMore={hasMore}
        loadOlderMessages={loadOlderMessages}
        deleteMessageForMe={deleteMessageForMe}
        deleteMessageForEveryone={deleteMessageForEveryone}
      />

      <NewChatModal
        showNewChat={showNewChat}
        setShowNewChat={setShowNewChat}
        userSearch={userSearch}
        setUserSearch={setUserSearch}
        searchRegisteredUsers={searchRegisteredUsers}
        searchingUsers={searchingUsers}
        userSearchError={userSearchError}
        searchedUsers={searchedUsers}
        creatingChat={creatingChat}
        handleCreateChat={handleCreateChat}
      />
    </main>
  );
}

export default ChatApp;