import React from "react";

const MessageList = ({ messages, user }) => {
  return (
    <div className="container-fluid px-2 px-md-3">
      <div className="d-flex flex-column gap-2">
        {messages.map((msg, index) => {
          const isSent = msg.sender === user.username;

          return (
            <div
              key={msg._id || index}
              className={`row mx-0 ${
                isSent ? "justify-content-end" : "justify-content-start"
              }`}
            >
              <div
                className={`col-10 col-md-8 col-lg-6 px-0 d-flex ${
                  isSent ? "justify-content-end" : "justify-content-start"
                }`}
              >
                <div
                  className={`p-2 px-4 rounded-3 shadow-sm mw-100 text-break ${
                    isSent
                      ? "bg-primary text-white"
                      : "bg-light text-dark"
                  }`}
                >
                  <div className="small fw-bold mb-1">
                    {msg.sender}
                  </div>

                  <div className="message-text">
                    {msg.message}
                  </div>

                  <div className="d-flex justify-content-end align-items-center gap-1 mt-1">
                    <small
                      className={`small ${
                        isSent ? "text-white-50" : "text-secondary"
                      }`}
                    >
                      {msg.createdAt
                        ? new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </small>

                    {isSent && (
                      <span
                        className={`small ${
                          msg.status === "read"
                            ? "text-success"
                            : "text-dark"
                        }`}
                      >
                        {msg.status === "delivered" ||
                        msg.status === "read"
                          ? "✓✓"
                          : "✓"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MessageList;