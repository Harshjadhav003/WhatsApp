
import { useRef } from "react";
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
  messages,
  sendMessage,
  message,
  setMessage,
  sending,
  uploading,
  uploadProgress,
  sendAttachment,
  onBack,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size cannot exceed 10 MB");
      event.target.value = "";
      return;
    }

    sendAttachment(file);

    // Allow selecting the same file again later.
    event.target.value = "";
  };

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
              <strong>{getChatName(selectedChat)}</strong>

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

          <div className="message-area">
            <div className="encryption-note">
              Messages are loaded from your WhatsApp backend.
            </div>

            {!loadingMessages &&
              messages.map((item) => {
                const senderId = item.sender?._id || item.sender;

                const mine =
                  String(senderId) === String(currentUserId);

                const readBy = (item.readBy || []).map((user) =>
                  String(user?._id || user)
                );

                const otherUserId = getOtherParticipant(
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
                    <div className="message-bubble">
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
                            <span className="file-icon">📄</span>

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

                      {item.content && <p>{item.content}</p>}

                      <span className="message-meta">
                        {formatTime(item.createdAt)}

                        {mine && (
                          <span
                            className={`ticks ${
                              isRead ? "read" : ""
                            }`}
                            title={isRead ? "Read" : "Sent"}
                          >
                            {isRead ? "✓✓" : "✓"}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}

            {!loadingMessages && messages.length === 0 && (
              <p className="empty-search">
                Start the conversation 👋
              </p>
            )}
          </div>

          {uploading && (
            <div className="upload-status">
              <span>Uploading attachment...</span>
              <span>{uploadProgress}%</span>

              <progress
                value={uploadProgress}
                max="100"
              />
            </div>
          )}

          <form className="composer" onSubmit={sendMessage}>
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
              onClick={() => fileInputRef.current?.click()}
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
              disabled={!message.trim() || sending || uploading}
              aria-label="Send message"
            >
              {sending ? "…" : "➤"}
            </button>
          </form>
        </>
      ) : (
        <div className="empty-conversation">
          {loadingChats ? (
            <div className="empty-state">
              <div className="empty-state-icon loading-icon">
                ◌
              </div>

              <h2>Loading your chats</h2>
              <p>Getting your conversations ready...</p>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">☏</div>

              <h2>Keep your conversations close</h2>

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
