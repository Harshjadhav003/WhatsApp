import { useRef, useLayoutEffect, useState } from "react";

import Avatar from "./Avatar";

import {
  formatTime,
  getOtherParticipant,
} from "../utils/chatUtils";

function Conversation({
  selectedChat,
  currentUserId,
  getChatName,
  onlineUsers,
  loadingChats,
  loadingMessages,
  loadingOlder,
  hasMore,
  loadOlderMessages,
  messages,
  sendMessage,
  message,
  setMessage,
  sending,
  uploading,
  uploadProgress,
  sendAttachment,
  deleteMessageForMe,
  deleteMessageForEveryone,
  onBack,
}) {
  const fileInputRef = useRef(null);
  const messageAreaRef = useRef(null);

  // Save scroll position before loading older messages.
  const previousScrollRef = useRef(null);

  // Initial chat positioning.
  const initialScrollPendingRef = useRef(true);

  // Tracks whether the user is near the bottom.
  const isNearBottomRef = useRef(true);

  // Track selected chat.
  const previousChatIdRef = useRef(null);

  // Track previous messages.
  const previousMessagesRef = useRef(messages);

  // Count newly received messages.
  const [newMessagesCount, setNewMessagesCount] = useState(0);

  // Track the currently opened message menu.
  const [activeMessageMenu, setActiveMessageMenu] = useState(null);

  // Reset state when switching chats.
  useLayoutEffect(() => {
    const currentChatId = selectedChat?._id;

    if (
      String(currentChatId) !==
      String(previousChatIdRef.current)
    ) {
      previousChatIdRef.current = currentChatId;

      initialScrollPendingRef.current = true;
      previousScrollRef.current = null;
      isNearBottomRef.current = true;

      previousMessagesRef.current = messages;

      setNewMessagesCount(0);
      setActiveMessageMenu(null);
    }
  }, [selectedChat?._id]);

  // Handle initial scrolling, pagination restoration,
  // and new incoming messages.
  useLayoutEffect(() => {
    const container = messageAreaRef.current;

    if (!container) return;

    const previousMessages = previousMessagesRef.current;

    const messagesChanged =
      previousMessages !== messages;

    const previousFirstId = previousMessages[0]?._id;

    const previousLastId =
      previousMessages[previousMessages.length - 1]?._id;

    const currentFirstId = messages[0]?._id;

    const currentLastId =
      messages[messages.length - 1]?._id;

    // Update previous messages reference.
    previousMessagesRef.current = messages;

    // 1. Restore viewport after older messages are prepended.
    if (previousScrollRef.current && messagesChanged) {
      const previous = previousScrollRef.current;

      if (
        currentFirstId &&
        currentFirstId !== previous.firstMessageId
      ) {
        container.scrollTop =
          container.scrollHeight -
          previous.scrollHeight +
          previous.scrollTop;

        previousScrollRef.current = null;

        return;
      }
    }

    // 2. Clear restoration data if loading finishes
    // without adding older messages.
    if (!loadingOlder && previousScrollRef.current) {
      previousScrollRef.current = null;
    }

    // 3. Initial positioning when opening a chat.
    if (
      !loadingMessages &&
      initialScrollPendingRef.current
    ) {
      container.scrollTop = container.scrollHeight;

      initialScrollPendingRef.current = false;
      isNearBottomRef.current = true;

      return;
    }

    // 4. Detect newly appended messages.
    const newMessagesAppended =
      messagesChanged &&
      previousLastId &&
      currentLastId !== previousLastId &&
      currentFirstId === previousFirstId;

    if (!newMessagesAppended) return;

    const latestMessage = messages[messages.length - 1];

    const latestSenderId =
      latestMessage?.sender?._id ||
      latestMessage?.sender;

    const isOwnMessage =
      String(latestSenderId) === String(currentUserId);

    // 5. Always show our own newly sent messages.
    if (isOwnMessage) {
      container.scrollTop = container.scrollHeight;

      isNearBottomRef.current = true;

      setNewMessagesCount(0);

      return;
    }

    // 6. Automatically scroll when already near bottom.
    if (isNearBottomRef.current) {
      container.scrollTop = container.scrollHeight;

      return;
    }

    // 7. User is reading older messages.
    // Increment the new-message counter.
    const appendedCount = Math.max(
      1,
      messages.length - previousMessages.length
    );

    setNewMessagesCount(
      (count) => count + appendedCount
    );
  }, [
    messages,
    loadingMessages,
    loadingOlder,
    currentUserId,
  ]);

  // Scroll directly to the latest message.
  const handleScrollToLatest = () => {
    const container = messageAreaRef.current;

    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });

    isNearBottomRef.current = true;

    setNewMessagesCount(0);
  };

  // Detect scrolling and load older messages.
  const handleScroll = () => {
    const container = messageAreaRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    isNearBottomRef.current =
      distanceFromBottom <= 120;

    // Clear counter when user reaches the bottom.
    if (
      isNearBottomRef.current &&
      newMessagesCount > 0
    ) {
      setNewMessagesCount(0);
    }

    // Load older messages near the top.
    if (
      container.scrollTop <= 80 &&
      hasMore &&
      !loadingOlder &&
      !loadingMessages &&
      !previousScrollRef.current
    ) {
      previousScrollRef.current = {
        scrollHeight: container.scrollHeight,
        scrollTop: container.scrollTop,
        firstMessageId: messages[0]?._id,
      };

      loadOlderMessages();
    }
  };

  // Delete a message only for the current user.
  const handleDeleteForMe = async (messageId) => {
    const confirmed = window.confirm(
      "Delete this message for you?"
    );

    if (!confirmed) return;

    try {
      await deleteMessageForMe(messageId);
    } catch {
      // The hook handles and displays the API error.
    } finally {
      setActiveMessageMenu(null);
    }
  };

  // Delete a message for both participants.
  const handleDeleteForEveryone = async (messageId) => {
    const confirmed = window.confirm(
      "Delete this message for everyone? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      await deleteMessageForEveryone(messageId);
    } catch {
      // The hook handles and displays the API error.
    } finally {
      setActiveMessageMenu(null);
    }
  };

  // Toggle message action menu.
  const toggleMessageMenu = (messageId) => {
    setActiveMessageMenu((previous) =>
      String(previous) === String(messageId)
        ? null
        : messageId
    );
  };

  // Handle attachment selection.
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size cannot exceed 10 MB");

      event.target.value = "";

      return;
    }

    sendAttachment(file);

    // Allow selecting the same file again.
    event.target.value = "";
  };

  // Format attachment size.
  const formatFileSize = (size) => {
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <section className="conversation">
      {selectedChat ? (
        <>
          {/* Conversation Header */}
          <header className="conversation-header">
            <button
              type="button"
              className="mobile-back-button"
              onClick={onBack}
              aria-label="Back to chats"
            >
              ‹
            </button>

            <Avatar
              name={getChatName(selectedChat)}
              online={onlineUsers.has(
                String(
                  getOtherParticipant(
                    selectedChat,
                    currentUserId
                  )?._id
                )
              )}
            />

            <div className="contact-info">
              <strong>
                {getChatName(selectedChat)}
              </strong>

              <span>
                {onlineUsers.has(
                  String(
                    getOtherParticipant(
                      selectedChat,
                      currentUserId
                    )?._id
                  )
                )
                  ? "online"
                  : "WhatsApp chat"}
              </span>
            </div>
          </header>

          {/* Message Area */}
          <div
            className="message-area"
            ref={messageAreaRef}
            onScroll={handleScroll}
          >
            {/* Older Messages Loader */}
            {loadingOlder && (
              <div className="older-messages-loader">
                Loading older messages...
              </div>
            )}

            {/* End of History */}
            {!hasMore &&
              messages.length > 0 &&
              !loadingMessages && (
                <div className="older-messages-end">
                  No older messages
                </div>
              )}

            <div className="encryption-note">
              Messages are loaded from your WhatsApp backend.
            </div>

            {/* Messages */}
            {!loadingMessages &&
              messages.map((item) => {
                const senderId =
                  item.sender?._id || item.sender;

                const mine =
                  String(senderId) ===
                  String(currentUserId);

                const isDeleted =
                  item.isDeletedForEveryone === true;

                const readBy = (
                  item.readBy || []
                ).map((user) =>
                  String(user?._id || user)
                );

                const otherUserId =
                  getOtherParticipant(
                    selectedChat,
                    currentUserId
                  )?._id;

                const isRead = readBy.includes(
                  String(otherUserId)
                );

                return (
                  <div
                    className={`message-row ${
                      mine ? "outgoing" : "incoming"
                    }`}
                    key={item._id}
                  >
                    <div
                      className={`message-bubble ${
                        isDeleted ? "deleted-message-bubble" : ""
                      }`}
                    >
                      {/* Deleted Message Placeholder */}
                      {isDeleted ? (
                        <p className="deleted-message-text">
                          This message was deleted
                        </p>
                      ) : (
                        <>
                          {/* Image Attachment */}
                          {item.messageType === "image" &&
                            item.attachment?.url && (
                              <a
                                href={item.attachment.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <img
                                  src={item.attachment.url}
                                  alt={
                                    item.attachment.originalName ||
                                    "Shared image"
                                  }
                                  className="message-image"
                                  loading="lazy"
                                />
                              </a>
                            )}

                          {/* Document Attachment */}
                          {item.messageType === "file" &&
                            item.attachment && (
                              <a
                                href={item.attachment.url}
                                target="_blank"
                                rel="noreferrer"
                                className="message-file"
                                download={
                                  item.attachment.originalName
                                }
                              >
                                <span className="file-icon">
                                  📄
                                </span>

                                <span className="file-details">
                                  <strong>
                                    {item.attachment.originalName}
                                  </strong>

                                  <small>
                                    {formatFileSize(
                                      item.attachment.size
                                    )}
                                  </small>
                                </span>
                              </a>
                            )}

                          {/* Text Content */}
                          {item.content && (
                            <p>{item.content}</p>
                          )}
                        </>
                      )}

                      {/* Message Actions */}
                      {/* Message Actions */}
{!isDeleted && (
  <div className="message-actions">
    <button
      type="button"
      className="message-menu-button"
      onClick={() => toggleMessageMenu(item._id)}
      aria-label="Message options"
      aria-expanded={
        String(activeMessageMenu) === String(item._id)
      }
      title="Message options"
    >
      ⋮
    </button>

    {String(activeMessageMenu) === String(item._id) && (
      <div className="message-action-menu">
        <button
          type="button"
          onClick={() => handleDeleteForMe(item._id)}
        >
          Delete for me
        </button>

        {mine && (
          <button
            type="button"
            className="delete-everyone-option"
            onClick={() =>
              handleDeleteForEveryone(item._id)
            }
          >
            Delete for everyone
          </button>
        )}
      </div>
    )}
  </div>
)}

                      {/* Message Time and Read Receipts */}
                      <span className="message-meta">
                        {formatTime(item.createdAt)}

                        {mine && !isDeleted && (
                          <span
                            className={`ticks ${
                              isRead ? "read" : ""
                            }`}
                            title={
                              isRead ? "Read" : "Sent"
                            }
                          >
                            {isRead ? "✓✓" : "✓"}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}

            {/* New Messages Indicator */}
            {newMessagesCount > 0 && (
              <button
                type="button"
                className="new-messages-indicator"
                onClick={handleScrollToLatest}
              >
                ↓ {newMessagesCount} new{" "}
                {newMessagesCount === 1
                  ? "message"
                  : "messages"}
              </button>
            )}

            {/* Empty Conversation */}
            {!loadingMessages &&
              messages.length === 0 && (
                <p className="empty-search">
                  Start the conversation 👋
                </p>
              )}
          </div>

          {/* Upload Progress */}
          {uploading && (
            <div className="upload-status">
              <span>
                Uploading attachment...
              </span>

              <span>{uploadProgress}%</span>

              <progress
                value={uploadProgress}
                max="100"
              />
            </div>
          )}

          {/* Message Composer */}
          <form
            className="composer"
            onSubmit={sendMessage}
          >
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt"
              onChange={handleFileChange}
            />

            <button
              type="button"
              className="attachment-button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              disabled={uploading || sending}
              aria-label="Attach a file"
              title="Attach image or document"
            >
              📎
            </button>

            <input
              aria-label="Type a message"
              placeholder="Type a message"
              value={message}
              maxLength={5000}
              onChange={(event) =>
                setMessage(event.target.value)
              }
            />

            <button
              type="submit"
              className="send-button"
              disabled={
                !message.trim() ||
                sending ||
                uploading
              }
              aria-label="Send message"
            >
              {sending ? "…" : "➤"}
            </button>
          </form>
        </>
      ) : (
        /* Empty Conversation Screen */
        <div className="empty-conversation">
          {loadingChats ? (
            <div className="empty-state">
              <div className="empty-state-icon loading-icon">
                ◌
              </div>

              <h2>Loading your chats</h2>

              <p>
                Getting your conversations ready...
              </p>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                ☏
              </div>

              <h2>
                Keep your conversations close
              </h2>

              <p>
                Select a chat from the sidebar or start a new
                conversation.
              </p>

              <span className="empty-state-note">
                Your conversations, all in one place.
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default Conversation;