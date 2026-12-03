
import { useState } from "react";

function NotificationDropdown({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onOpenNotification,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  function handleNotificationClick(item) {
    onMarkRead(item.id);
    setIsOpen(false);

    if (onOpenNotification) {
      onOpenNotification(item);
    }
  }

  return (
    <div className="notification-wrapper">
      <button
        className="notification-bell"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Notifications"
      >
        🔔

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div
            className="notification-backdrop"
            onClick={() => setIsOpen(false)}
          />

          <div className="notification-dropdown">
            <div className="notification-header">
              <div>
                <h3>Notifications</h3>
                <p>
                  {unreadCount > 0
                    ? `${unreadCount} unread notifications`
                    : "You're all caught up!"}
                </p>
              </div>

              <div className="notification-actions">
                {unreadCount > 0 && (
                  <button
                    className="mark-all-read"
                    onClick={onMarkAllRead}
                  >
                    Mark all read
                  </button>
                )}

                {notifications.length > 0 && (
                  <button
                    className="clear-all"
                    onClick={onClearAll}
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>

            <div className="notification-list">
              {notifications.length === 0 ? (
                <div className="notification-empty">
                  <span>🎉</span>
                  <p>No notifications yet.</p>
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    className={`notification-item ${
                      item.read ? "read" : "unread"
                    }`}
                    onClick={() =>
                      handleNotificationClick(item)
                    }
                  >
                    <span className="notification-item-icon">
                      {item.category === "Attendance"
                        ? "📊"
                        : item.category === "Timetable"
                        ? "📅"
                        : "🎓"}
                    </span>

                    <span className="notification-item-content">
                      <strong>{item.title}</strong>
                      <small>{item.message}</small>
                      <small className="notification-category">
                        {item.category}
                      </small>
                    </span>

                    {!item.read && (
                      <span className="unread-dot" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationDropdown;
