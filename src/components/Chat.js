
import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import MessageList from "./MessageList";
import EmojiPicker from "emoji-picker-react";


const socket = io("https://chat-app-backend-ruby-eta.vercel.app");

export const Chat = ({ user }) => {
  const [users, setUsers] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [typingUser, setTypingUser] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const bottomRef = useRef(null);
  // Handle emoji selection
  const handleEmojiClick = (emojiData) => {
    setCurrentMessage((prev) => prev + emojiData.emoji);
    setShowEmojiPicker(false);
  };

  // Register user with Socket.IO
  useEffect(() => {
    const registerUser = () => {
      socket.emit("register_user", user.username);
    };

    socket.on("connect", registerUser);

    if (socket.connected) {
      registerUser();
    }

    return () => {
      socket.off("connect", registerUser);
    };
  }, [user.username]);

  // Main useEffect
  useEffect(() => {
    // Fetch all users excluding the current user
    const fetchUsers = async () => {
      try {
        const { data } = await axios.get(
          "https://chat-app-backend-ruby-eta.vercel.app/users",
          {
            params: { currentUser: user.username },
          }
        );

        setUsers(data);
      } catch (error) {
        console.error("Error fetching users", error);
      }
    };

    fetchUsers();

    // Listen for incoming messages
    const handleReceiveMessage = (data) => {
      socket.emit("message_delivered", {
        messageId: data._id,
      });

      if (
        data.sender === currentChat &&
        data.receiver === user.username
      ) {
        setMessages((prev) => [...prev, data]);

        socket.emit("mark_messages_read", {
          sender: data.sender,
          receiver: user.username,
        });
      }
    };

    socket.on("receive_message", handleReceiveMessage);

    // Receive saved message
    const handleMessageSaved = (data) => {
      if (data.receiver === currentChat) {
        setMessages((prev) => [...prev, data]);
      }
    };

    socket.on("message_saved", handleMessageSaved);

    // Update delivered status
    const handleMessageStatus = (data) => {
      setMessages((prev) =>
        prev.map((msg) =>
          String(msg._id) === String(data.messageId)
            ? { ...msg, status: data.status }
            : msg
        )
      );
    };

    socket.on("message_status", handleMessageStatus);

    // Update read status
    const handleMessagesRead = (data) => {
      setMessages((prev) =>
        prev.map((msg) =>
          data.messageIds.some(
            (id) => String(id) === String(msg._id)
          )
            ? { ...msg, status: "read" }
            : msg
        )
      );
    };

    socket.on("messages_read", handleMessagesRead);

    // Typing indicator
    let typingTimeout;

    const handleTyping = (data) => {
      if (
        data.sender === currentChat &&
        data.receiver === user.username
      ) {
        setTypingUser(data.sender);

        clearTimeout(typingTimeout);

        typingTimeout = setTimeout(() => {
          setTypingUser("");
        }, 1000);
      }
    };

    socket.on("user_typing", handleTyping);

    return () => {
      socket.off("receive_message", handleReceiveMessage);
      socket.off("message_saved", handleMessageSaved);
      socket.off("message_status", handleMessageStatus);
      socket.off("messages_read", handleMessagesRead);
      socket.off("user_typing", handleTyping);

      clearTimeout(typingTimeout);
    };
  }, [currentChat, user.username]);

  // Fetch messages
  const fetchMessages = async (receiver) => {
    try {
      const { data } = await axios.get(
        "https://chat-app-backend-ruby-eta.vercel.app/messages",
        {
          params: {
            sender: user.username,
            receiver,
          },
        }
      );

      setMessages(data);
      setCurrentChat(receiver);

      // Mark received messages as read
      socket.emit("mark_messages_read", {
        sender: receiver,
        receiver: user.username,
      });
    } catch (error) {
      console.error("Error fetching messages", error);
    }
  };

  // Send message
  const sendMessage = () => {
    if (!currentMessage.trim() || !currentChat) return;

    const messageData = {
      sender: user.username,
      receiver: currentChat,
      message: currentMessage.trim(),
    };

    socket.emit("send_message", messageData);

    setCurrentMessage("");
  };
  return (
    <div className="container-fluid py-3">
      <h2 className="text-center mb-4">
        Welcome, {user.username}
      </h2>

      <div className="row g-3">

        {/* Chat Users */}
        <div className="col-12 col-md-4 col-lg-3">
          <div className="card shadow-sm h-100">
            <div className="card-header bg-primary text-white text-center">
              <h5 className="mb-0">Chats</h5>
            </div>

            <div className="list-group list-group-flush">
              {users.map((u) => (
                <button
                  type="button"
                  key={u._id}
                  className={`list-group-item list-group-item text-center ${
                    currentChat === u.username ? "fw-bold text-primary" : ""
                  }`}
                  onClick={() => fetchMessages(u.username)}
                >
                  {u.username}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Window */}
        <div className="col-12 col-md-8 col-lg-9">
          <div className="card shadow-sm">

            {currentChat ? (
              <>
                <div className="card-header bg-primary text-white">
                  <h5 className="mb-0">
                    Chatting with {currentChat}
                  </h5>
                </div>

                <div
                  className="card-body overflow-auto"
                  style={{ height: "60vh" }}
                >
                  <MessageList
                    messages={messages}
                    user={user}
                  />

                  {/* Scroll anchor for auto-scroll */}
                  <div ref={bottomRef} />
                </div>

                {/* Typing indicator: outside the scroll area so it is always visible.
                    minHeight reserves space so the layout doesn't jump. */}
                <div className="px-3" style={{ minHeight: "24px" }}>
                  {typingUser && (
                    <small className="text-danger fst-italic">
                      {typingUser} is typing...
                    </small>
                  )}
                </div>

                {/* Message Input */}
                <div className="card-footer">
                  <div className="d-flex align-items-center gap-2">

                    <div className="position-relative">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() =>
                          setShowEmojiPicker((prev) => !prev)
                        }
                      >
                        😊
                      </button>

                      {showEmojiPicker && (
                        <div className="position-absolute bottom-100 start-0 mb-2 z-3">
                          <EmojiPicker
                            onEmojiClick={handleEmojiClick}
                            width={320}
                            height={400}
                          />
                        </div>
                      )}
                    </div>

                    <input
                      type="text"
                      className="form-control"
                      placeholder="Type a message..."
                      value={currentMessage}
                      onChange={(e) => {
                        setCurrentMessage(e.target.value);

                        socket.emit("typing", {
                          sender: user.username,
                          receiver: currentChat,
                        });
                      }}
                    />

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={sendMessage}
                    >
                      Send
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="card-body text-center py-5">
                <h5 className="text-secondary">
                  Select a user to start chatting
                </h5>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};
