
import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import Timetable from "./Timetable";
import Attendance from "./Attendance";
import CGPA from "./CGPA";
import NotificationDropdown from "./NotificationDropdown";
import {
  readStorage,
  writeStorage,
  setActiveUser,
  clearActiveUser,
  getAllUserData,
  replaceAllUserData,
} from "./storage";
import {
  signUp,
  signIn,
  signOut,
  getCurrentSession,
  resetPassword,
  listenToAuthChanges,
} from "./auth";
import { loadCloudData, saveCloudData } from "./cloudStorage";
import { supabase } from "./supabase";
import PublicSite from "./PublicSite";

const days = [
  "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday",
];

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDayName(date) {
  return days[(date.getDay() + 6) % 7];
}

function getDashboardData() {
  const classes = readStorage("campuskit-timetable", []);
  const semester = readStorage("campuskit-semester", {
    start: "",
    end: "",
  });
  const excludedDates = readStorage("campuskit-excluded-dates", []);
  const specialClasses = readStorage("campuskit-special-classes", []);
  const cancelledSessions = readStorage(
    "campuskit-cancelled-sessions",
    []
  );
  const records = readStorage("campuskit-attendance", {});
  const semesters = readStorage("campuskit-cgpa", []);
  const subjectTargets = readStorage("campuskit-subject-targets", {});

  const today = new Date();
  const todayKey = getDateKey(today);
  const todayName = getDayName(today);

  const isWithinSemester = (dateKey) => {
    if (semester.start && dateKey < semester.start) return false;
    if (semester.end && dateKey > semester.end) return false;
    return true;
  };

  const getHoliday = (dateKey) =>
    excludedDates.find((item) => {
      const start = item.start || item.date;
      const end = item.end || item.date;
      return start && end && dateKey >= start && dateKey <= end;
    });

  let todaySchedule = [];

  if (isWithinSemester(todayKey)) {
    const holiday = getHoliday(todayKey);

    if (!holiday) {
      todaySchedule = classes
        .filter((item) => item.day === todayName)
        .map((item) => {
          const cancellation = cancelledSessions.find(
            (entry) =>
              entry.classId === item.id &&
              entry.date === todayKey
          );

          return {
            id: `regular-${item.id}`,
            subject: item.subject,
            start: item.start,
            end: item.end,
            type: "Regular class",
            status: cancellation
              ? "Cancelled"
              : records[`${todayKey}-${item.id}`] || "Not marked",
          };
        });
    }

    const additionalClasses = specialClasses
      .filter((item) => item.date === todayKey)
      .map((item) => {
        const cancellation = cancelledSessions.find(
          (entry) =>
            entry.specialClassId === item.id &&
            entry.date === todayKey
        );

        return {
          id: `special-${item.id}`,
          subject: item.subject,
          start: item.start,
          end: item.end,
          type: item.type || "Extra class",
          status: cancellation
            ? "Cancelled"
            : records[`${todayKey}-special-${item.id}`] ||
              "Not marked",
        };
      });

    todaySchedule = [...todaySchedule, ...additionalClasses];
  }

  todaySchedule.sort((a, b) =>
    a.start.localeCompare(b.start)
  );

  let attended = 0;
  let absent = 0;

  const hasValidSemester =
    Boolean(semester.start && semester.end) &&
    semester.end >= semester.start;

  Object.entries(records).forEach(([recordKey, status]) => {
    if (status !== "Attended" && status !== "Absent") return;

    const dateKey = recordKey.slice(0, 10);

    if (
      hasValidSemester &&
      (dateKey < semester.start || dateKey > semester.end)
    ) {
      return;
    }

    const sessionId = recordKey.slice(11);

    if (sessionId.startsWith("special-")) {
      const specialId = sessionId.slice("special-".length);

      const specialSession = specialClasses.find(
        (item) =>
          String(item.id) === specialId &&
          item.date === dateKey
      );

      const isCancelled = cancelledSessions.some(
        (entry) =>
          String(entry.specialClassId) === specialId &&
          entry.date === dateKey
      );

      if (!specialSession || isCancelled) return;
    } else {
      const regularSession = classes.find(
        (item) => String(item.id) === sessionId
      );

      const isCancelled = cancelledSessions.some(
        (entry) =>
          String(entry.classId) === sessionId &&
          entry.date === dateKey
      );

      const date = new Date(`${dateKey}T12:00:00`);

      if (
        !regularSession ||
        getHoliday(dateKey) ||
        getDayName(date) !== regularSession.day ||
        isCancelled
      ) {
        return;
      }
    }

    if (status === "Attended") {
      attended += 1;
    } else {
      absent += 1;
    }
  });

  const markedSessions = attended + absent;

  const attendancePercentage = markedSessions
    ? Math.round((attended / markedSessions) * 100)
    : null;

  const totalCredits = semesters.reduce(
    (sum, semester) =>
      sum + Number(semester.totalCredits || 0),
    0
  );

  const overallPoints = semesters.reduce(
    (sum, semester) =>
      sum +
      Number(semester.sgpa || 0) *
        Number(semester.totalCredits || 0),
    0
  );

  const cgpa =
    totalCredits > 0 ? overallPoints / totalCredits : null;

  const subjectLookup = {};

  classes.forEach((item) => {
    subjectLookup[String(item.id)] = item.subject;
  });

  specialClasses.forEach((item) => {
    subjectLookup[`special-${item.id}`] = item.subject;
  });

  const subjectMap = {};

  const normalizedSubjectKey = (subject) =>
    String(subject || "").trim().toLowerCase();

  function ensureSubject(subject) {
    const cleanName = String(subject || "").trim();
    const key = normalizedSubjectKey(cleanName);

    if (!key) return null;

    if (!subjectMap[key]) {
      subjectMap[key] = {
        subject: cleanName,
        attended: 0,
        absent: 0,
        planned: 0,
        futurePlanned: 0,
        unmarkedPast: 0,
      };
    }

    return subjectMap[key];
  }

  classes.forEach((item) => ensureSubject(item.subject));
  specialClasses.forEach((item) => ensureSubject(item.subject));

  if (hasValidSemester) {
    const cursor = new Date(`${semester.start}T12:00:00`);
    const finalDate = new Date(`${semester.end}T12:00:00`);

    while (cursor <= finalDate) {
      const dateKey = getDateKey(cursor);
      const isHoliday = Boolean(getHoliday(dateKey));

      if (!isHoliday) {
        const dayName = getDayName(cursor);

        classes
          .filter((item) => item.day === dayName)
          .forEach((item) => {
            const cancelled = cancelledSessions.some(
              (entry) =>
                entry.classId === item.id &&
                entry.date === dateKey
            );

            if (cancelled) return;

            const stats = ensureSubject(item.subject);
            if (!stats) return;

            stats.planned += 1;

            const recordKey = `${dateKey}-${item.id}`;

            if (!records[recordKey] && dateKey >= todayKey) {
              stats.futurePlanned += 1;
            } else if (
              !records[recordKey] &&
              dateKey < todayKey
            ) {
              stats.unmarkedPast += 1;
            }
          });
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    specialClasses.forEach((item) => {
      if (
        !item.date ||
        item.date < semester.start ||
        item.date > semester.end
      ) {
        return;
      }

      const cancelled = cancelledSessions.some(
        (entry) =>
          entry.specialClassId === item.id &&
          entry.date === item.date
      );

      if (cancelled) return;

      const stats = ensureSubject(item.subject);
      if (!stats) return;

      stats.planned += 1;

      const recordKey = `${item.date}-special-${item.id}`;

      if (!records[recordKey] && item.date >= todayKey) {
        stats.futurePlanned += 1;
      } else if (!records[recordKey] && item.date < todayKey) {
        stats.unmarkedPast += 1;
      }
    });
  }

  Object.entries(records).forEach(([recordKey, status]) => {
    if (status !== "Attended" && status !== "Absent") return;

    const dateKey = recordKey.slice(0, 10);

    if (
      hasValidSemester &&
      (dateKey < semester.start || dateKey > semester.end)
    ) {
      return;
    }

    const sessionId = recordKey.slice(11);
    const subject = subjectLookup[sessionId];

    if (!subject) return;

    if (sessionId.startsWith("special-")) {
      const specialId = sessionId.slice("special-".length);

      const specialSession = specialClasses.find(
        (item) =>
          String(item.id) === specialId &&
          item.date === dateKey
      );

      const isCancelled = cancelledSessions.some(
        (entry) =>
          String(entry.specialClassId) === specialId &&
          entry.date === dateKey
      );

      if (!specialSession || isCancelled) return;
    } else {
      const regularSession = classes.find(
        (item) => String(item.id) === sessionId
      );

      const isCancelled = cancelledSessions.some(
        (entry) =>
          String(entry.classId) === sessionId &&
          entry.date === dateKey
      );

      if (
        !regularSession ||
        getHoliday(dateKey) ||
        getDayName(new Date(`${dateKey}T12:00:00`)) !==
          regularSession.day ||
        isCancelled
      ) {
        return;
      }
    }

    const stats = ensureSubject(subject);
    if (!stats) return;

    if (status === "Attended") {
      stats.attended += 1;
    } else {
      stats.absent += 1;
    }
  });

  const subjectStats = Object.values(subjectMap).map((item) => {
    const total = item.attended + item.absent;
    const targetKey = normalizedSubjectKey(item.subject);

    const target = Math.min(
      100,
      Math.max(1, Number(subjectTargets[targetKey] ?? 75) || 75)
    );

    const minimumRequired = Math.ceil(
      (item.planned * target) / 100
    );

    const mustAttend = Math.max(
      0,
      minimumRequired - item.attended
    );

    const canMiss = Math.max(
      0,
      item.futurePlanned - mustAttend
    );

    const targetReachable = mustAttend <= item.futurePlanned;

    return {
      ...item,
      total,
      target,
      minimumRequired,
      mustAttend,
      canMiss,
      targetReachable,
      percentage: total
        ? Math.round((item.attended / total) * 100)
        : 0,
    };
  });

  const alerts = [];

  subjectStats.forEach((item) => {
    if (item.total > 0 && item.percentage < item.target) {
      alerts.push({
        id: `below-${normalizedSubjectKey(item.subject)}`,
        category: "Attendance",
        type: "warning",
        title: `${item.subject} is below target`,
        message: `Current attendance is ${item.percentage}%. Your target is ${item.target}%.`,
      });
    }

    if (hasValidSemester && item.planned > 0) {
      if (!item.targetReachable) {
        alerts.push({
          id: `unreachable-${normalizedSubjectKey(item.subject)}`,
          category: "Attendance",
          type: "danger",
          title: `${item.subject}: Target unreachable`,
          message: `Your ${item.target}% target cannot currently be reached, even if you attend all ${item.futurePlanned} remaining classes.`,
        });
      } else if (item.mustAttend > 0) {
        alerts.push({
          id: `must-${normalizedSubjectKey(item.subject)}`,
          category: "Attendance",
          type: "warning",
          title: `${item.subject}: Must attend upcoming classes`,
          message: `Attend the next ${item.mustAttend} classes to reach your ${item.target}% target.`,
        });
      }
    }

    if (item.unmarkedPast > 0) {
      alerts.push({
        id: `unmarked-${normalizedSubjectKey(item.subject)}`,
        category: "Attendance",
        type: "info",
        title: `${item.subject}: Attendance not updated`,
        message: `${item.unmarkedPast} past class${item.unmarkedPast === 1 ? " is" : "es are"} still unmarked.`,
      });
    }
  });

  if (hasValidSemester) {
    const endDate = new Date(`${semester.end}T12:00:00`);
    const todayDate = new Date(`${todayKey}T12:00:00`);

    const daysRemaining = Math.round(
      (endDate - todayDate) / (1000 * 60 * 60 * 24)
    );

    if (daysRemaining >= 0 && daysRemaining <= 7) {
      alerts.push({
        id: "semester-ending",
        category: "Semester",
        type: "info",
        title: "Semester ending soon",
        message:
          daysRemaining === 0
            ? "Your semester ends today."
            : `Your semester ends in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"}.`,
      });
    }
  }

  return {
    attendancePercentage,
    cgpa,
    semesterCount: semesters.length,
    todaySchedule,
    alerts,
    todayLabel: today.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  };
}

function CampusKitDashboard({ user, onLogout, onDataChanged, syncError }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [dashboardData, setDashboardData] = useState(
    () => getDashboardData()
  );

  const [notifications, setNotifications] = useState(() =>
    readStorage("campuskit-notifications", [])
  );

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);

    if (activePage === "Dashboard") {
      setDashboardData(getDashboardData());
    }
  }, [activePage]);

  // Refresh dashboard when data changes.
  useEffect(() => {
    const refreshDashboard = () => {
      setDashboardData(getDashboardData());
    };

    window.addEventListener("storage", refreshDashboard);
    window.addEventListener("campuskit-data-updated", refreshDashboard);

    return () => {
      window.removeEventListener("storage", refreshDashboard);
      window.removeEventListener("campuskit-data-updated", refreshDashboard);
    };
  }, []);

  // Listen for the request to open the Attendance page.
  useEffect(() => {
    const openAttendance = () => {
      setActivePage("Attendance");
    };

    window.addEventListener(
      "campuskit-open-attendance",
      openAttendance
    );

    return () => {
      window.removeEventListener(
        "campuskit-open-attendance",
        openAttendance
      );
    };
  }, []);

  // Turn current alerts into persistent notification history.
  // Dismissed alerts will not immediately return after clearing.
  useEffect(() => {
    const currentAlerts = dashboardData.alerts;
    const saved = readStorage("campuskit-notifications", []);
    const dismissed = readStorage(
      "campuskit-dismissed-notifications",
      []
    );

    const currentIds = currentAlerts.map((alert) => alert.id);

    // Remove dismissed IDs once their alerts are no longer active.
    const remainingDismissed = dismissed.filter((id) =>
      currentIds.includes(id)
    );

    const updated = saved.map((item) => ({
      ...item,
      active: currentIds.includes(item.id),
    }));

    currentAlerts.forEach((alert) => {
      if (remainingDismissed.includes(alert.id)) return;

      const existing = updated.find(
        (item) => item.id === alert.id
      );

      if (existing) {
        existing.active = true;
        existing.title = alert.title;
        existing.message = alert.message;
      } else {
        updated.unshift({
          ...alert,
          read: false,
          active: true,
          createdAt: new Date().toISOString(),
        });
      }
    });

    updated.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

    const limited = updated.slice(0, 50);

    writeStorage("campuskit-notifications", limited);
    writeStorage("campuskit-dismissed-notifications", remainingDismissed);

    setNotifications(limited);
  }, [dashboardData.alerts]);

  function markNotificationRead(id) {
    setNotifications((previous) => {
      const updated = previous.map((item) =>
        item.id === id ? { ...item, read: true } : item
      );

      writeStorage("campuskit-notifications", updated);
      onDataChanged();
      return updated;
    });
  }

  function markAllNotificationsRead() {
    setNotifications((previous) => {
      const updated = previous.map((item) => ({
        ...item,
        read: true,
      }));

      writeStorage("campuskit-notifications", updated);
      onDataChanged();
      return updated;
    });
  }

  // Clear notification history without deleting academic data.
  function clearAllNotifications() {
    const confirmed = window.confirm(
      "Are you sure you want to clear all notifications?"
    );

    if (!confirmed) return;

    const currentAlertIds = dashboardData.alerts.map(
      (alert) => alert.id
    );

    const previousDismissed = readStorage(
      "campuskit-dismissed-notifications",
      []
    );

    const updatedDismissed = [
      ...new Set([
        ...previousDismissed,
        ...currentAlertIds,
      ]),
    ];

    writeStorage("campuskit-notifications", []);
    writeStorage("campuskit-dismissed-notifications", updatedDismissed);
    onDataChanged();
    setNotifications([]);
  }

  function openNotification(item) {
    if (item.category === "Attendance") {
      setActivePage("Attendance");
    } else if (
      item.category === "Timetable" ||
      item.category === "Semester"
    ) {
      setActivePage("Timetable");
    }
  }

  const navigation = [
    { name: "Dashboard", icon: "⌂" },
    { name: "Attendance", icon: "▦" },
    { name: "Timetable", icon: "▤" },
    { name: "CGPA Calculator", icon: "▥" },
  ];

  const openPage = (page) => setActivePage(page);

  const alertStyles = {
    danger: {
      background: "#fff0ef",
      border: "1px solid #f3c3bf",
      icon: "!",
      color: "#b42318",
    },
    warning: {
      background: "#fff8e9",
      border: "1px solid #f1dfb4",
      icon: "⚠",
      color: "#95620a",
    },
    info: {
      background: "#eef5ff",
      border: "1px solid #cbdcf5",
      icon: "i",
      color: "#2459a6",
    },
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>CampusKit</span>
        </div>

        <p className="nav-label">MENU</p>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => openPage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">S</div>
          <div>
            <strong>{user?.email || "Student Account"}</strong>
            <small>My CampusKit</small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">CampusKit / </span>
            <strong>{activePage}</strong>
          </div>

          <div className="top-profile">
            <NotificationDropdown
              notifications={notifications}
              onMarkRead={markNotificationRead}
              onMarkAllRead={markAllNotificationsRead}
              onClearAll={clearAllNotifications}
              onOpenNotification={openNotification}
            />

            <span title={syncError || "Your changes sync to your account"}>{syncError ? "Sync issue" : "Welcome back!"}</span>
            <button
              type="button"
              onClick={onLogout}
              style={{
                border: "1px solid #e1e5ee",
                background: "#fff",
                borderRadius: 9,
                padding: "8px 12px",
                cursor: "pointer",
                color: "#39445a",
                fontWeight: 600,
              }}
            >
              Log out
            </button>
            <div className="profile-avatar">
              {(user?.email?.[0] || "S").toUpperCase()}
            </div>
          </div>
        </header>

        <section className="content">
          {activePage === "Dashboard" && (
            <>
              <div className="welcome">
                <div>
                  <p className="eyebrow">YOUR STUDENT SPACE</p>
                  <h1>Good day, Student! 👋</h1>
                  <p>Let's make today productive.</p>
                </div>

                <div className="welcome-decoration">✦</div>
              </div>

              <h2 className="section-title">Your overview</h2>

              <div className="stats-grid">
                <button
                  className="stat-card"
                  onClick={() => openPage("Attendance")}
                >
                  <span className="stat-icon purple">▦</span>
                  <span className="stat-label">Attendance</span>
                  <strong>
                    {dashboardData.attendancePercentage === null
                      ? "—"
                      : `${dashboardData.attendancePercentage}%`}
                  </strong>
                  <small>Based on marked sessions →</small>
                </button>

                <button
                  className="stat-card"
                  onClick={() => openPage("CGPA Calculator")}
                >
                  <span className="stat-icon blue">▥</span>
                  <span className="stat-label">Overall CGPA</span>
                  <strong>
                    {dashboardData.cgpa === null
                      ? "—"
                      : dashboardData.cgpa.toFixed(2)}
                  </strong>
                  <small>
                    {dashboardData.semesterCount} semesters saved →
                  </small>
                </button>

                <button
                  className="stat-card"
                  onClick={() => openPage("Timetable")}
                >
                  <span className="stat-icon orange">▤</span>
                  <span className="stat-label">Today's Classes</span>
                  <strong>{dashboardData.todaySchedule.length}</strong>
                  <small>Scheduled for today →</small>
                </button>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Today's Schedule</h2>
                      <p>{dashboardData.todayLabel}</p>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => openPage("Timetable")}
                    >
                      View all →
                    </button>
                  </div>

                  {dashboardData.todaySchedule.length === 0 ? (
                    <p>No classes scheduled for today.</p>
                  ) : (
                    dashboardData.todaySchedule.map((item, index) => (
                      <div className="schedule-item" key={item.id}>
                        <div className="schedule-time">
                          {item.start}
                        </div>

                        <div
                          className={`schedule-color ${
                            ["purple-bg", "blue-bg", "orange-bg"][
                              index % 3
                            ]
                          }`}
                        ></div>

                        <div className="schedule-info">
                          <strong>{item.subject}</strong>
                          <small>
                            {item.start} – {item.end} · {item.type}
                          </small>
                          <small>Status: {item.status}</small>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="panel quick-panel">
                  <h2>Quick Access</h2>
                  <p>Jump straight into your tools.</p>

                  <button onClick={() => openPage("Attendance")}>
                    <span>▦</span>
                    Attendance Tracker
                    <b>→</b>
                  </button>

                  <button onClick={() => openPage("Timetable")}>
                    <span>▤</span>
                    My Timetable
                    <b>→</b>
                  </button>

                  <button onClick={() => openPage("CGPA Calculator")}>
                    <span>▥</span>
                    CGPA Calculator
                    <b>→</b>
                  </button>
                </div>
              </div>

              <section
                className="panel"
                style={{ marginTop: 24, padding: 24 }}
              >
                <div className="panel-heading">
                  <div>
                    <h2>🔔 Alerts & Reminders</h2>
                    <p>
                      Important updates about your academic progress.
                    </p>
                  </div>

                  <span
                    style={{
                      background: dashboardData.alerts.length
                        ? "#fff4df"
                        : "#eaf7ef",
                      color: dashboardData.alerts.length
                        ? "#8a5b13"
                        : "#176b37",
                      borderRadius: 20,
                      padding: "6px 12px",
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    {dashboardData.alerts.length} alerts
                  </span>
                </div>

                {dashboardData.alerts.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "28px 12px",
                    }}
                  >
                    <div style={{ fontSize: 32 }}>🎉</div>
                    <h3 style={{ marginBottom: 6 }}>
                      You're all caught up!
                    </h3>
                    <p style={{ margin: 0, color: "#687386" }}>
                      No attendance or semester alerts right now.
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gap: 12,
                      marginTop: 18,
                    }}
                  >
                    {dashboardData.alerts.map((alert) => {
                      const style = alertStyles[alert.type];

                      return (
                        <div
                          key={alert.id}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 12,
                            padding: 15,
                            borderRadius: 12,
                            background: style.background,
                            border: style.border,
                          }}
                        >
                          <div
                            style={{
                              width: 28,
                              height: 28,
                              flexShrink: 0,
                              display: "grid",
                              placeItems: "center",
                              borderRadius: "50%",
                              background: "#ffffff",
                              color: style.color,
                              fontWeight: 800,
                            }}
                          >
                            {style.icon}
                          </div>

                          <div>
                            <strong style={{ color: style.color }}>
                              {alert.title}
                            </strong>
                            <p
                              style={{
                                margin: "4px 0 0",
                                color: "#495466",
                                lineHeight: 1.5,
                              }}
                            >
                              {alert.message}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  className="text-button"
                  style={{ marginTop: 18 }}
                  onClick={() => openPage("Attendance")}
                >
                  Open Attendance Planner →
                </button>
              </section>
            </>
          )}

          {activePage === "Attendance" && <Attendance />}
          {activePage === "Timetable" && <Timetable />}
          {activePage === "CGPA Calculator" && <CGPA />}
        </section>
      </main>
    </div>
  );
}


const LEGACY_KEYS_PREFIX = "campuskit-";
const USER_DATA_PREFIX = "campuskit-user:";

function getLegacyCampusKitData() {
  const legacyData = {};

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);

    if (
      !key ||
      !key.startsWith(LEGACY_KEYS_PREFIX) ||
      key.startsWith(USER_DATA_PREFIX)
    ) {
      continue;
    }

    try {
      legacyData[key] = JSON.parse(localStorage.getItem(key));
    } catch {
      // Ignore malformed legacy entries rather than blocking sign-in.
    }
  }

  return legacyData;
}

function AuthScreen() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      if (mode === "signup") {
        const { error: authError, data } = await signUp(email.trim(), password);
        if (authError) throw authError;

        if (data?.session) {
          setMessage("Your account has been created. Loading CampusKit…");
        } else {
          setMessage(
            "Account created! Check your email and confirm your address, then return here to sign in."
          );
          setMode("signin");
          setPassword("");
        }
      } else if (mode === "signin") {
        const { error: authError } = await signIn(email.trim(), password);
        if (authError) throw authError;
      } else {
        const { error: authError } = await resetPassword(email.trim());
        if (authError) throw authError;
        setMessage("Password reset email sent. Check your inbox.");
      }
    } catch (authError) {
      setError(authError?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const heading =
    mode === "signup"
      ? "Create your account"
      : mode === "reset"
        ? "Reset your password"
        : "Welcome to CampusKit";

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "linear-gradient(135deg, #f4f1ff 0%, #f7f9ff 55%, #eef5ff 100%)",
        fontFamily: "inherit",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 430,
          background: "#fff",
          border: "1px solid #e8eaf2",
          borderRadius: 20,
          padding: 32,
          boxShadow: "0 18px 55px rgba(35, 42, 75, 0.10)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 28 }}>
          <div
            style={{
              width: 42,
              height: 42,
              display: "grid",
              placeItems: "center",
              borderRadius: 13,
              background: "#6c55d9",
              color: "#fff",
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            C
          </div>
          <strong style={{ fontSize: 22, color: "#242b3b" }}>CampusKit</strong>
        </div>

        <h1 style={{ margin: "0 0 8px", color: "#242b3b", fontSize: 27 }}>
          {heading}
        </h1>
        <p style={{ margin: "0 0 24px", color: "#687386", lineHeight: 1.5 }}>
          {mode === "reset"
            ? "Enter the email address linked to your account."
            : "Your timetable, attendance and CGPA — together in one place."}
        </p>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <label style={{ display: "grid", gap: 7, color: "#39445a", fontWeight: 600 }}>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              style={{
                boxSizing: "border-box",
                width: "100%",
                padding: "12px 13px",
                border: "1px solid #d9deea",
                borderRadius: 10,
                font: "inherit",
              }}
            />
          </label>

          {mode !== "reset" && (
            <label style={{ display: "grid", gap: 7, color: "#39445a", fontWeight: 600 }}>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={6}
                required
                style={{
                  boxSizing: "border-box",
                  width: "100%",
                  padding: "12px 13px",
                  border: "1px solid #d9deea",
                  borderRadius: 10,
                  font: "inherit",
                }}
              />
            </label>
          )}

          {error && (
            <p role="alert" style={{ margin: 0, color: "#b42318", lineHeight: 1.45 }}>
              {error}
            </p>
          )}
          {message && (
            <p role="status" style={{ margin: 0, color: "#176b37", lineHeight: 1.45 }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            style={{
              marginTop: 5,
              padding: "13px 16px",
              border: 0,
              borderRadius: 10,
              background: busy ? "#9b91d9" : "#6c55d9",
              color: "#fff",
              font: "inherit",
              fontWeight: 700,
              cursor: busy ? "wait" : "pointer",
            }}
          >
            {busy
              ? "Please wait…"
              : mode === "signup"
                ? "Create account"
                : mode === "reset"
                  ? "Send reset email"
                  : "Sign in"}
          </button>
        </form>

        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
          {mode === "signin" && (
            <>
              <button type="button" onClick={() => { setMode("signup"); setError(""); setMessage(""); }} style={authTextButtonStyle}>
                Create account
              </button>
              <button type="button" onClick={() => { setMode("reset"); setError(""); setMessage(""); }} style={authTextButtonStyle}>
                Forgot password?
              </button>
            </>
          )}
          {mode !== "signin" && (
            <button type="button" onClick={() => { setMode("signin"); setError(""); setMessage(""); }} style={authTextButtonStyle}>
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const authTextButtonStyle = {
  padding: 0,
  border: 0,
  background: "transparent",
  color: "#5b49c7",
  font: "inherit",
  fontWeight: 600,
  cursor: "pointer",
};

function PasswordRecoveryScreen({ onComplete }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) throw updateError;
      setMessage("Password updated successfully.");
      window.setTimeout(onComplete, 900);
    } catch (updateError) {
      setError(updateError?.message || "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "#f7f8fc",
        fontFamily: "inherit",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: 430,
          boxSizing: "border-box",
          display: "grid",
          gap: 15,
          padding: 32,
          background: "#fff",
          border: "1px solid #e8eaf2",
          borderRadius: 20,
          boxShadow: "0 18px 55px rgba(35, 42, 75, 0.10)",
        }}
      >
        <h1 style={{ margin: 0, color: "#242b3b" }}>Choose a new password</h1>
        <p style={{ margin: 0, color: "#687386", lineHeight: 1.5 }}>
          Enter a new password for your CampusKit account.
        </p>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="New password (at least 6 characters)"
          minLength={6}
          autoComplete="new-password"
          required
          style={{
            boxSizing: "border-box",
            width: "100%",
            padding: "12px 13px",
            border: "1px solid #d9deea",
            borderRadius: 10,
            font: "inherit",
          }}
        />
        {error && <p role="alert" style={{ margin: 0, color: "#b42318" }}>{error}</p>}
        {message && <p role="status" style={{ margin: 0, color: "#176b37" }}>{message}</p>}
        <button
          type="submit"
          disabled={busy}
          style={{
            padding: "13px 16px",
            border: 0,
            borderRadius: 10,
            background: "#6c55d9",
            color: "#fff",
            font: "inherit",
            fontWeight: 700,
            cursor: busy ? "wait" : "pointer",
          }}
        >
          {busy ? "Updating…" : "Update password"}
        </button>
      </form>
    </div>
  );
}

function CampusKitApp() {
  useEffect(() => {
    document.title = "CampusKit Student Dashboard";
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = "noindex, nofollow";
  }, []);
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState("");
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [hydratedUserId, setHydratedUserId] = useState(null);
  const [syncError, setSyncError] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const saveTimer = useRef(null);
  const [accountLoadAttempt, setAccountLoadAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;

    getCurrentSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) setAuthError(error.message);
        setSession(data?.session ?? null);
        setAuthChecked(true);
      })
      .catch((error) => {
        if (!mounted) return;
        setAuthError(error?.message || "Unable to check your sign-in session.");
        setAuthChecked(true);
      });

    const { data } = listenToAuthChanges((event, nextSession) => {
      if (mounted) {
        if (event === "PASSWORD_RECOVERY") {
          setRecoveryMode(true);
        }
        setSession(nextSession);
        setAuthError("");
      }
    });

    return () => {
      mounted = false;
      data?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function prepareAccount() {
      if (!session?.user?.id) {
        clearActiveUser();
        setUser(null);
        setAuthReady(false);
        setHydratedUserId(null);
        return;
      }

      setAuthReady(false);
      setAuthError("");
      setSyncError("");

      try {
        setActiveUser(session.user.id);

        const cloudData = await loadCloudData(session.user.id);
        if (cancelled) return;

        if (cloudData !== null) {
          // Cloud data is authoritative whenever a cloud row already exists.
          replaceAllUserData(cloudData);
        } else {
          const existingAccountData = getAllUserData();

          if (Object.keys(existingAccountData).length > 0) {
            // Preserve data already stored locally for this same account.
            await saveCloudData(session.user.id, existingAccountData);
          } else {
            const legacyData = getLegacyCampusKitData();
            const hasLegacyData = Object.keys(legacyData).length > 0;

            if (
              hasLegacyData &&
              window.confirm(
                "We found CampusKit data saved in this browser. Would you like to import it into this account? Choose Cancel to start with an empty account."
              )
            ) {
              replaceAllUserData(legacyData);
              await saveCloudData(session.user.id, legacyData);
            } else {
              replaceAllUserData({});
            }
          }
        }

        if (cancelled) return;
        setUser(session.user);
        setHydratedUserId(session.user.id);
        setAuthReady(true);
      } catch (error) {
        if (cancelled) return;
        clearActiveUser();
        setUser(null);
        setAuthReady(false);
        setHydratedUserId(null);
        setAuthError(
          error?.message ||
            "CampusKit could not load your account data. Please refresh and try again."
        );
      }
    }

    prepareAccount();

    return () => {
      cancelled = true;
    };
  }, [session, accountLoadAttempt]);

  const scheduleCloudSave = useCallback(() => {
    if (!authReady || !session?.user?.id) return;

    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        await saveCloudData(session.user.id, getAllUserData());
        setSyncError("");
      } catch (error) {
        setSyncError(error?.message || "Cloud save failed");
      }
    }, 800);
  }, [authReady, session]);

  useEffect(() => {
    if (!authReady) return;

    const handleDataChanged = () => scheduleCloudSave();
    window.addEventListener("campuskit-data-updated", handleDataChanged);

    return () => {
      window.removeEventListener("campuskit-data-updated", handleDataChanged);
    };
  }, [authReady, scheduleCloudSave]);

  useEffect(() => {
    return () => window.clearTimeout(saveTimer.current);
  }, []);

  async function handleLogout() {
    if (!session?.user?.id) return;

    window.clearTimeout(saveTimer.current);

    try {
      await saveCloudData(session.user.id, getAllUserData());
      const { error } = await signOut();
      if (error) throw error;
      setSyncError("");
    } catch (error) {
      setSyncError(
        error?.message ||
          "Could not safely save and sign out. Please try again."
      );
    }
  }

  if (session && authError && !authReady) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "#f7f8fc",
      }}
    >
      <div
        style={{
          maxWidth: 440,
          padding: 28,
          background: "#fff",
          border: "1px solid #e8eaf2",
          borderRadius: 16,
          textAlign: "center",
        }}
      >
        <h2>Couldn't load your CampusKit data</h2>

        <p role="alert" style={{ color: "#b42318" }}>
          {authError}
        </p>

        <button
          type="button"
          onClick={() => {
            setAuthError("");
            setAccountLoadAttempt((n) => n + 1);
          }}
          style={{
            padding: "11px 18px",
            border: 0,
            borderRadius: 9,
            background: "#6c55d9",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </div>
    </div>
  );
}

  if (
    !authChecked ||
    (session && (!authReady || hydratedUserId !== session.user.id))
  ) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          color: "#596579",
          background: "#f7f8fc",
          fontFamily: "inherit",
        }}
      >
        Loading your CampusKit account…
      </div>
    );
  }

  if (recoveryMode) {
    return (
      <PasswordRecoveryScreen
        onComplete={() => setRecoveryMode(false)}
      />
    );
  }

  if (!session || !authReady) {
    return (
      <>
        {authError && (
          <p
            role="alert"
            style={{
              margin: 0,
              padding: "10px 16px",
              background: "#fff0ef",
              color: "#b42318",
              textAlign: "center",
            }}
          >
            {authError}
          </p>
        )}
        <AuthScreen />
      </>
    );
  }

  return (
    <CampusKitDashboard
      user={user}
      onLogout={handleLogout}
      onDataChanged={scheduleCloudSave}
      syncError={syncError}
    />
  );
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const isApplicationPath = path === "/app" || path === "/app/";
  return isApplicationPath ? <CampusKitApp /> : <PublicSite />;
}

export default App;
