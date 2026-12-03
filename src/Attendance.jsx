import { useEffect, useRef, useState } from "react";
import "./Attendance.css";
import { readStorage, writeStorage } from "./storage";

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

function parseDate(key) {
  return new Date(`${key}T12:00:00`);
}

function getWeekDates(offset) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const monday = new Date(today);
  monday.setDate(
    today.getDate() - ((today.getDay() + 6) % 7) + offset * 7
  );

  return days.map((_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
}

function getMonthDates(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = mondayOffset + lastDay.getDate();

  const totalWeeks = Math.ceil(totalDays / 7);

  const start = new Date(firstDay);
  start.setDate(firstDay.getDate() - mondayOffset);

  return Array.from({ length: totalWeeks * 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function notifyCampusKitDataChanged() {
  window.dispatchEvent(new Event("campuskit-data-updated"));
}

function Attendance() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [calendarView, setCalendarView] = useState("week");

  const [monthDate, setMonthDate] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [classes] = useState(() =>
    readStorage("campuskit-timetable", [])
  );

  const [semester] = useState(() =>
    readStorage("campuskit-semester", { start: "", end: "" })
  );

  const [excludedDates, setExcludedDates] = useState(() =>
  readStorage("campuskit-excluded-dates", [])
);

const [academicEvents, setAcademicEvents] = useState(() =>
  readStorage("campuskit-academic-events", [])
);

  const [specialClasses, setSpecialClasses] = useState(() =>
    readStorage("campuskit-special-classes", [])
  );

  const [cancelledSessions, setCancelledSessions] = useState(() =>
    readStorage("campuskit-cancelled-sessions", [])
  );

  const [records, setRecords] = useState(() =>
    readStorage("campuskit-attendance", {})
  );

  const [subjectTargets, setSubjectTargets] = useState(() =>
    readStorage("campuskit-subject-targets", {})
  );

  const [selectedDate, setSelectedDate] = useState(
    getDateKey(new Date())
  );

  const managementRef = useRef(null);
  const subjectAttendanceRef = useRef(null);

  useEffect(() => {
  writeStorage("campuskit-attendance", records);
  notifyCampusKitDataChanged();
}, [records]);

useEffect(() => {
  writeStorage("campuskit-special-classes", specialClasses);
  notifyCampusKitDataChanged();
}, [specialClasses]);

useEffect(() => {
  writeStorage("campuskit-cancelled-sessions", cancelledSessions);
  notifyCampusKitDataChanged();
}, [cancelledSessions]);

useEffect(() => {
  function refreshAcademicEvents() {
    setExcludedDates(
      readStorage("campuskit-excluded-dates", [])
    );

    setAcademicEvents(
      readStorage("campuskit-academic-events", [])
    );
  }

  window.addEventListener(
    "campuskit-data-updated",
    refreshAcademicEvents
  );

  window.addEventListener("storage", refreshAcademicEvents);

  return () => {
    window.removeEventListener(
      "campuskit-data-updated",
      refreshAcademicEvents
    );

    window.removeEventListener("storage", refreshAcademicEvents);
  };
}, []);

useEffect(() => {
  writeStorage("campuskit-subject-targets", subjectTargets);
  notifyCampusKitDataChanged();
}, [subjectTargets]);

  const weekDates = getWeekDates(weekOffset);
  const monthDates = getMonthDates(monthDate);

  // A date is inside the semester if it satisfies both configured boundaries.
  // If a boundary has not been entered, that boundary is not restricted.
  function isWithinSemester(dateKey) {
    if (semester.start && dateKey < semester.start) return false;
    if (semester.end && dateKey > semester.end) return false;
    return true;
  }

  function getHoliday(dateKey) {
    return excludedDates.find(
      (item) =>
        dateKey >= (item.start || item.date) &&
        dateKey <= (item.end || item.date)
    );
  }

  function getAcademicEvents(dateKey) {
  return academicEvents.filter((item) => {
    const start = item.start || item.date;
    const end = item.end || item.date;

    return start && dateKey >= start && dateKey <= end;
  });
}

  function isRegularCancelled(classId, dateKey) {
    return cancelledSessions.some(
      (item) =>
        item.classId === classId &&
        item.date === dateKey
    );
  }

  function getSessions(date) {
    const dateKey = getDateKey(date);

    // Never display any class outside the semester.
    if (!isWithinSemester(dateKey)) return [];

    const dayName = getDayName(date);
    const holiday = getHoliday(dateKey);

    const regularSessions = holiday
      ? []
      : classes
          .filter((item) => item.day === dayName)
          .map((item) => {
            const cancellation = cancelledSessions.find(
              (entry) =>
                entry.classId === item.id &&
                entry.date === dateKey
            );

            const key = `${dateKey}-${item.id}`;

            return {
              ...item,
              sessionId: String(item.id),
              dateKey,
              isSpecial: false,
              status: cancellation
                ? "Cancelled"
                : records[key] || "Not marked",
              cancellationReason: cancellation?.reason || "",
            };
          });

    const additionalSessions = specialClasses
      .filter((item) => item.date === dateKey)
      .map((item) => {
        const cancellation = cancelledSessions.find(
          (entry) =>
            entry.specialClassId === item.id &&
            entry.date === dateKey
        );

        return {
          ...item,
          sessionId: `special-${item.id}`,
          dateKey,
          isSpecial: true,
          status: cancellation
            ? "Cancelled"
            : records[`${dateKey}-special-${item.id}`] || "Not marked",
        };
      });

    return [...regularSessions, ...additionalSessions].sort(
      (a, b) => a.start.localeCompare(b.start)
    );
  }

  function updateStatus(session, status) {
    const recordKey = `${session.dateKey}-${session.sessionId}`;

    if (status === "Cancelled") {
      setCancelledSessions((previous) => {
        const alreadyCancelled = previous.some((item) =>
          session.isSpecial
            ? item.specialClassId === session.id &&
              item.date === session.dateKey
            : item.classId === session.id &&
              item.date === session.dateKey
        );

        if (alreadyCancelled) return previous;

        return [
          ...previous,
          session.isSpecial
            ? {
                id: Date.now(),
                specialClassId: session.id,
                date: session.dateKey,
                reason: "Cancelled",
              }
            : {
                id: Date.now(),
                classId: session.id,
                date: session.dateKey,
                reason: "Cancelled",
              },
        ];
      });

      setRecords((previous) => {
        const next = { ...previous };
        delete next[recordKey];
        return next;
      });

      return;
    }

    // Changing a cancelled class back to another status restores it.
    setCancelledSessions((previous) =>
      previous.filter((item) =>
        session.isSpecial
          ? !(
              item.specialClassId === session.id &&
              item.date === session.dateKey
            )
          : !(
              item.classId === session.id &&
              item.date === session.dateKey
            )
      )
    );

    if (status === "Not marked") {
      setRecords((previous) => {
        const next = { ...previous };
        delete next[recordKey];
        return next;
      });
    } else {
      setRecords((previous) => ({
        ...previous,
        [recordKey]: status,
      }));
    }
  }

  function handleManageDate(dateKey) {
    setSelectedDate(dateKey);

    if (calendarView === "month") {
      const selected = parseDate(dateKey);
      setMonthDate(
        new Date(selected.getFullYear(), selected.getMonth(), 1)
      );
    }

    requestAnimationFrame(() => {
      managementRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function addExtraClass(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    if (!isWithinSemester(selectedDate)) {
      alert("You can only add classes within your semester dates.");
      return;
    }

    const newClass = {
      id: Date.now(),
      type: "Extra class",
      subject: data.get("subject").trim(),
      date: selectedDate,
      start: data.get("start"),
      end: data.get("end"),
    };

    if (newClass.end <= newClass.start) {
      alert("The ending time must be after the starting time.");
      return;
    }

    setSpecialClasses((previous) => [...previous, newClass]);
    form.reset();
  }

  function rescheduleClass(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const originalClass = classes.find(
      (item) => String(item.id) === data.get("classId")
    );

    if (!originalClass) {
      alert("Please select a regular class.");
      return;
    }

    if (!isWithinSemester(selectedDate)) {
      alert("The original class date must be within your semester.");
      return;
    }

    if (getHoliday(selectedDate)) {
      alert("Select a regular teaching day, not a holiday.");
      return;
    }

    if (getDayName(parseDate(selectedDate)) !== originalClass.day) {
      alert("This class does not normally occur on the selected date.");
      return;
    }

    const replacementDate = data.get("replacementDate");
    const start = data.get("start");
    const end = data.get("end");

    if (!replacementDate || !isWithinSemester(replacementDate)) {
      alert("Choose a replacement date within your semester.");
      return;
    }

    if (replacementDate === selectedDate) {
      alert("Choose a different replacement date.");
      return;
    }

    if (end <= start) {
      alert("The ending time must be after the starting time.");
      return;
    }

    if (isRegularCancelled(originalClass.id, selectedDate)) {
      alert("This class has already been cancelled or rescheduled.");
      return;
    }

    const alreadyChanged = specialClasses.some(
      (item) =>
        item.type === "Rescheduled class" &&
        item.originalClassId === originalClass.id &&
        item.originalDate === selectedDate
    );

    if (alreadyChanged) {
      alert("This class has already been rescheduled.");
      return;
    }

    const newClass = {
      id: Date.now(),
      type: "Rescheduled class",
      subject: originalClass.subject,
      date: replacementDate,
      start,
      end,
      originalClassId: originalClass.id,
      originalDate: selectedDate,
    };

    setCancelledSessions((previous) => [
      ...previous,
      {
        id: Date.now() + 1,
        classId: originalClass.id,
        date: selectedDate,
        reason: "Rescheduled",
      },
    ]);

    setSpecialClasses((previous) => [...previous, newClass]);
    form.reset();
  }

  function removeSpecialClass(item) {
    if (!window.confirm("Remove this one-time class?")) return;

    setSpecialClasses((previous) =>
      previous.filter((entry) => entry.id !== item.id)
    );

    setCancelledSessions((previous) =>
      previous.filter(
        (entry) =>
          entry.specialClassId !== item.id &&
          !(
            item.type === "Rescheduled class" &&
            entry.classId === item.originalClassId &&
            entry.date === item.originalDate &&
            entry.reason === "Rescheduled"
          )
      )
    );

    setRecords((previous) => {
      const next = { ...previous };
      delete next[`${item.date}-special-${item.id}`];
      return next;
    });
  }

  // Build a subject lookup for attendance records and the attendance planner.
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

  // Include every subject in the timetable, even before attendance is marked.
  classes.forEach((item) => ensureSubject(item.subject));
  specialClasses.forEach((item) => ensureSubject(item.subject));

  const todayKey = getDateKey(new Date());
  const hasValidSemester =
    Boolean(semester.start && semester.end) &&
    semester.end >= semester.start;

  // Count regular timetable sessions across the semester.
  // Holiday/exam ranges and cancelled or rescheduled original sessions are excluded.
  if (hasValidSemester) {
    const cursor = parseDate(semester.start);
    const finalDate = parseDate(semester.end);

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
            if (dateKey >= todayKey && !records[recordKey]) {
              stats.futurePlanned += 1;
            } else if (dateKey < todayKey && !records[recordKey]) {
              stats.unmarkedPast += 1;
            }
          });
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    // Extra and replacement sessions count as planned classes, including
    // sessions held during an excluded period (the calendar allows these).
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
      if (item.date >= todayKey && !records[recordKey]) {
        stats.futurePlanned += 1;
      } else if (item.date < todayKey && !records[recordKey]) {
        stats.unmarkedPast += 1;
      }
    });
  }

  // Count actual attendance records for the current semester only.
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

    // Ignore stale records for sessions that were later cancelled, moved,
    // removed from the timetable, or covered by an excluded date range.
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
        getDayName(parseDate(dateKey)) !== regularSession.day ||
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
    const minimumRequired = Math.ceil((item.planned * target) / 100);
    const mustAttend = Math.max(0, minimumRequired - item.attended);
    const canMiss = Math.max(0, item.futurePlanned - mustAttend);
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

  function updateSubjectTarget(subject, value) {
    const targetKey = normalizedSubjectKey(subject);
    const parsed = Number(value);

    if (!targetKey || !Number.isFinite(parsed)) return;

    setSubjectTargets((previous) => ({
      ...previous,
      [targetKey]: Math.min(100, Math.max(1, parsed)),
    }));
  }

  const firstDate = weekDates[0];
  const lastDate = weekDates[6];

  const dateRange = `${firstDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })} – ${lastDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

  const selectedDateObject = parseDate(selectedDate);
  const selectedDateIsInSemester = isWithinSemester(selectedDate);
  const selectedSessions = getSessions(selectedDateObject);

  const selectedHoliday = selectedDateIsInSemester
    ? getHoliday(selectedDate)
    : null;

  const selectedAcademicEvents = getAcademicEvents(selectedDate);  

  const selectedRegularClasses = classes.filter(
    (item) =>
      selectedDateIsInSemester &&
      item.day === getDayName(selectedDateObject) &&
      !selectedHoliday &&
      !isRegularCancelled(item.id, selectedDate)
  );

  const selectedDateLabel = selectedDateObject.toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  const monthLabel = monthDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const currentMonth = monthDate.getMonth();

  return (
    <div className="attendance-page">
      <div className="attendance-heading">
        <div>
          <p className="eyebrow">TRACK YOUR PROGRESS</p>
          <h1>Attendance Calendar</h1>
          <p>Manage classes and attendance date by date.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            className="primary-button"
            onClick={() =>
              subjectAttendanceRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
          >
            Go to Subject-wise Attendance ↓
          </button>
          <div className="attendance-icon">📊</div>
        </div>
      </div>

      <section className="attendance-calendar panel">
        <div className="calendar-heading">
          <div>
            <h2>
              {calendarView === "week"
                ? "Weekly Calendar"
                : "Full Calendar"}
            </h2>
            <p>
              {calendarView === "week" ? dateRange : monthLabel}
            </p>
          </div>

          <div className="calendar-view-controls">
            <button
              className={calendarView === "week" ? "view-active" : ""}
              onClick={() => setCalendarView("week")}
            >
              Weekly
            </button>
            <button
              className={calendarView === "month" ? "view-active" : ""}
              onClick={() => setCalendarView("month")}
            >
              View Full Calendar
            </button>
          </div>
        </div>

        {calendarView === "week" ? (
          <div className="week-controls calendar-navigation">
            <button onClick={() => setWeekOffset((value) => value - 1)}>
              ←
            </button>
            <button
              onClick={() => {
                setWeekOffset(0);
                setSelectedDate(getDateKey(new Date()));
              }}
            >
              Today
            </button>
            <button onClick={() => setWeekOffset((value) => value + 1)}>
              →
            </button>
          </div>
        ) : (
          <div className="week-controls calendar-navigation">
            <button
              onClick={() =>
                setMonthDate(
                  new Date(
                    monthDate.getFullYear(),
                    monthDate.getMonth() - 1,
                    1
                  )
                )
              }
            >
              ←
            </button>
            <button
              onClick={() => {
                const today = new Date();
                setMonthDate(
                  new Date(today.getFullYear(), today.getMonth(), 1)
                );
                setSelectedDate(getDateKey(today));
              }}
            >
              This month
            </button>
            <button
              onClick={() =>
                setMonthDate(
                  new Date(
                    monthDate.getFullYear(),
                    monthDate.getMonth() + 1,
                    1
                  )
                )
              }
            >
              →
            </button>
          </div>
        )}

        <div
          className={
            calendarView === "week"
              ? "attendance-days"
              : "attendance-month-grid"
          }
        >
          {calendarView === "month" &&
            days.map((day) => (
              <div className="month-weekday" key={day}>
                {day.slice(0, 3)}
              </div>
            ))}

          {(calendarView === "week" ? weekDates : monthDates).map(
            (date) => {
              const dateKey = getDateKey(date);
              const withinSemester = isWithinSemester(dateKey);
              const sessions = getSessions(date);
              const holiday = withinSemester
                ? getHoliday(dateKey)
                : null;
              const dateEvents = getAcademicEvents(dateKey);
              const isOutsideMonth =
                calendarView === "month" &&
                date.getMonth() !== currentMonth;

              return (
                <div
                  className={[
                    calendarView === "week"
                      ? "attendance-day"
                      : "month-day",
                    selectedDate === dateKey ? "selected-day" : "",
                    isOutsideMonth ? "outside-month" : "",
                    !withinSemester ? "outside-semester" : "",
                  ].join(" ")}
                  key={dateKey}
                  onClick={() => setSelectedDate(dateKey)}
                >
                  <div className="attendance-day-heading">
                    <strong>
                      {calendarView === "week"
                        ? getDayName(date).slice(0, 3)
                        : ""}
                    </strong>
                    <span>{date.getDate()}</span>
                  </div>

                  {!withinSemester && (
                    <small className="outside-semester-label">
                      Outside semester
                    </small>
                  )}

                  {holiday && (
                    <div className="calendar-event">
                      <strong>{holiday.name}</strong>
                      <small>{holiday.type}</small>
                    </div>
                  )}

                  {dateEvents.map((event) => (
  <div
    className="calendar-event academic-info-event"
    key={event.id}
  >
    <strong>{event.name}</strong>
    <small>{event.type}</small>
  </div>
))}

                  {sessions.map((item) => (
                    <div
                      className={`attendance-class status-${item.status
                        .toLowerCase()
                        .replace(" ", "-")}`}
                      key={item.sessionId}
                    >
                      <strong>{item.subject}</strong>
                      <small>
                        {item.start} – {item.end}
                      </small>

                      {item.isSpecial && (
                        <small className="session-type">
                          {item.type}
                        </small>
                      )}

                      {item.cancellationReason === "Rescheduled" ? (
                        <small>Moved to another date</small>
                      ) : (
                        <select
                          aria-label={`Attendance for ${item.subject}`}
                          value={item.status}
                          onClick={(event) => event.stopPropagation()}
                          onChange={(event) =>
                            updateStatus(item, event.target.value)
                          }
                        >
                          <option>Not marked</option>
                          <option>Attended</option>
                          <option>Absent</option>
                          <option>Cancelled</option>
                        </select>
                      )}
                    </div>
                  ))}

                  {sessions.length === 0 &&
                    withinSemester &&
                    !holiday && (
                      <p className="no-classes">
                        {calendarView === "week" ? "No classes" : ""}
                      </p>
                    )}

                  {withinSemester && (
                    <button
                      type="button"
                      className="manage-day-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleManageDate(dateKey);
                      }}
                    >
                      Manage date
                    </button>
                  )}
                </div>
              );
            }
          )}
        </div>
      </section>

      <section
        className="date-management panel"
        ref={managementRef}
        id="calendar-management"
      >
        <div className="attendance-section-heading">
          <div>
            <p className="eyebrow">CALENDAR MANAGEMENT</p>
            <h2>{selectedDateLabel}</h2>
            <p>Add, cancel or reschedule classes on this date.</p>
          </div>
        </div>

        {!selectedDateIsInSemester && (
          <div className="calendar-event selected-event">
            <strong>Outside semester dates</strong>
            <p>
              This date is outside your semester. Classes cannot be added
              or rescheduled here.
            </p>
          </div>
        )}

        {selectedHoliday && (
          <div className="calendar-event selected-event">
            <strong>{selectedHoliday.name}</strong>
            <small>{selectedHoliday.type}</small>
            <p>This date falls within an excluded academic period.</p>
          </div>
        )}

        {selectedAcademicEvents.map((event) => (
  <div
    className="calendar-event selected-event academic-info-event"
    key={event.id}
  >
    <strong>{event.name}</strong>
    <small>{event.type}</small>
  </div>
))}

        <div className="date-management-grid">
          <div className="date-action-card">
            <h3>+ Add Extra Class</h3>
            <p>Add a class that isn't in your weekly timetable.</p>

            <form onSubmit={addExtraClass}>
              <label>Subject Name</label>
              <input
                name="subject"
                type="text"
                placeholder="e.g. Mathematics"
                required
                disabled={!selectedDateIsInSemester}
              />

              <div className="time-inputs">
                <div>
                  <label>Start Time</label>
                  <input
                    name="start"
                    type="time"
                    required
                    disabled={!selectedDateIsInSemester}
                  />
                </div>
                <div>
                  <label>End Time</label>
                  <input
                    name="end"
                    type="time"
                    required
                    disabled={!selectedDateIsInSemester}
                  />
                </div>
              </div>

              <button
                className="primary-button"
                type="submit"
                disabled={!selectedDateIsInSemester}
              >
                Add Extra Class
              </button>
            </form>
          </div>

          <div className="date-action-card">
            <h3>↗ Reschedule a Class</h3>
            <p>Move a regular class from this date to another date.</p>

            <form onSubmit={rescheduleClass}>
              <label>Regular Class</label>
              <select
                name="classId"
                required
                defaultValue=""
                disabled={
                  !selectedDateIsInSemester ||
                  selectedRegularClasses.length === 0
                }
              >
                <option value="" disabled>
                  Select a class
                </option>
                {selectedRegularClasses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.subject} ({item.start})
                  </option>
                ))}
              </select>

              <label>Replacement Date</label>
              <input
                name="replacementDate"
                type="date"
                min={semester.start || undefined}
                max={semester.end || undefined}
                required
                disabled={
                  !selectedDateIsInSemester ||
                  selectedRegularClasses.length === 0
                }
              />

              <div className="time-inputs">
                <div>
                  <label>New Start</label>
                  <input
                    name="start"
                    type="time"
                    required
                    disabled={!selectedDateIsInSemester}
                  />
                </div>
                <div>
                  <label>New End</label>
                  <input
                    name="end"
                    type="time"
                    required
                    disabled={!selectedDateIsInSemester}
                  />
                </div>
              </div>

              <button
                className="primary-button"
                type="submit"
                disabled={
                  !selectedDateIsInSemester ||
                  selectedRegularClasses.length === 0
                }
              >
                Reschedule Class
              </button>
            </form>
          </div>
        </div>

        <div className="special-class-management">
          <h3>One-Time Classes</h3>

          {selectedSessions.filter((item) => item.isSpecial).length === 0 ? (
            <p>No extra or rescheduled classes on this date.</p>
          ) : (
            selectedSessions
              .filter((item) => item.isSpecial)
              .map((item) => (
                <div className="class-item" key={item.id}>
                  <div className="class-details">
                    <strong>{item.subject}</strong>
                    <small>
                      {item.type} · {item.start}–{item.end}
                    </small>
                    <small>Status: {item.status}</small>
                    {item.originalDate && (
                      <small>
                        Original date: {item.originalDate}
                      </small>
                    )}
                  </div>

                  <div className="special-class-actions">
                    {item.status !== "Cancelled" && (
                      <button
                        type="button"
                        className="cancel-session-button"
                        onClick={() => updateStatus(item, "Cancelled")}
                      >
                        Cancel class
                      </button>
                    )}

                    <button
                      className="delete-class"
                      type="button"
                      onClick={() => removeSpecialClass(item)}
                      title="Remove this one-time class"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      </section>

      <section
        className="subject-attendance"
        id="subject-wise-attendance"
        ref={subjectAttendanceRef}
        style={{ scrollMarginTop: 24 }}
      >
        <div className="attendance-section-heading">
          <div>
            <p className="eyebrow">PERFORMANCE & PLANNING</p>
            <h2>Subject-wise Attendance Planner</h2>
            <p>
              Set a target for each subject and see how many upcoming classes
              you need to attend.
            </p>
          </div>
        </div>

        {!hasValidSemester && (
          <div className="attendance-empty panel" style={{ marginBottom: 18 }}>
            <h3>Set your semester dates first</h3>
            <p>
              Add both the semester start and end dates in My Timetable to
              calculate planned classes and your attendance plan.
            </p>
          </div>
        )}

        <div className="subject-attendance-grid">
          {subjectStats.length === 0 ? (
            <div className="attendance-empty panel">
              <h3>Your timetable is empty</h3>
              <p>
                Add your subjects and weekly classes in My Timetable. They will
                appear here automatically.
              </p>
            </div>
          ) : (
            subjectStats.map((item) => (
              <div className="subject-attendance-card" key={item.subject}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <h3 style={{ margin: 0 }}>{item.subject}</h3>
                  {(() => {
                    const statusLabel = !item.targetReachable
                      ? "Target Unreachable"
                      : item.total && item.percentage >= item.target
                        ? "On Track"
                        : "At Risk";
                    const statusStyle =
                      statusLabel === "On Track"
                        ? { background: "#eaf7ef", color: "#176b37" }
                        : statusLabel === "At Risk"
                          ? { background: "#fff4df", color: "#8a5b13" }
                          : { background: "#fdecea", color: "#b42318" };

                    return (
                      <span
                        style={{
                          ...statusStyle,
                          borderRadius: 999,
                          padding: "6px 10px",
                          fontSize: 12,
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {statusLabel}
                      </span>
                    );
                  })()}
                </div>

                <div className="subject-percentage">
                  {item.total ? `${item.percentage}%` : "—"}
                </div>
                <p style={{ marginTop: 0 }}>
                  Current attendance · {item.attended} attended, {item.absent} absent
                </p>

                <div className="subject-progress">
                  <div
                    className="subject-progress-fill"
                    style={{
                      width: `${item.percentage}%`,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    margin: "18px 0 12px",
                  }}
                >
                  <label
                    htmlFor={`target-${normalizedSubjectKey(item.subject).replace(/[^a-z0-9]/g, "-")}`}
                    style={{ fontWeight: 600 }}
                  >
                    Your attendance target
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <input
                      id={`target-${normalizedSubjectKey(item.subject).replace(/[^a-z0-9]/g, "-")}`}
                      type="number"
                      min="1"
                      max="100"
                      step="1"
                      value={item.target}
                      onChange={(event) =>
                        updateSubjectTarget(item.subject, event.target.value)
                      }
                      aria-label={`Attendance target for ${item.subject}`}
                      style={{
                        width: 66,
                        padding: "7px 8px",
                        border: "1px solid #d8dce5",
                        borderRadius: 8,
                        font: "inherit",
                      }}
                    />
                    <strong>%</strong>
                  </div>
                </div>

                {hasValidSemester ? (
                  <>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: 10,
                        marginTop: 12,
                      }}
                    >
                      <div
                        style={{
                          background: "#f3f6ff",
                          borderRadius: 10,
                          padding: 12,
                        }}
                      >
                        <small style={{ display: "block", color: "#596579" }}>
                          Total planned
                        </small>
                        <strong style={{ fontSize: 22 }}>{item.planned}</strong>
                      </div>
                      <div
                        style={{
                          background: "#f3f6ff",
                          borderRadius: 10,
                          padding: 12,
                        }}
                      >
                        <small style={{ display: "block", color: "#596579" }}>
                          Upcoming classes
                        </small>
                        <strong style={{ fontSize: 22 }}>
                          {item.futurePlanned}
                        </strong>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: 10,
                        marginTop: 10,
                      }}
                    >
                      <div
                        style={{
                          background: "#edf8f1",
                          borderRadius: 10,
                          padding: 12,
                        }}
                      >
                        <small style={{ display: "block", color: "#42634d" }}>
                          Must attend
                        </small>
                        <strong style={{ fontSize: 22, color: "#176b37" }}>
                          {item.mustAttend}
                        </strong>
                      </div>
                      <div
                        style={{
                          background: "#fff7e8",
                          borderRadius: 10,
                          padding: 12,
                        }}
                      >
                        <small style={{ display: "block", color: "#755b2c" }}>
                          Can miss
                        </small>
                        <strong style={{ fontSize: 22, color: "#986400" }}>
                          {item.canMiss}
                        </strong>
                      </div>
                    </div>

                    {!item.targetReachable && (
                      <p
                        style={{
                          color: "#b42318",
                          fontWeight: 600,
                          marginTop: 12,
                        }}
                      >
                        Your {item.target}% target cannot currently be reached
                        using the remaining {item.futurePlanned} planned
                        classes.
                      </p>
                    )}

                    {item.unmarkedPast > 0 && (
                      <p style={{ color: "#8a5b13", marginTop: 10 }}>
                        {item.unmarkedPast} past class
                        {item.unmarkedPast === 1 ? " is" : "es are"} not marked.
                        Update those dates for a more accurate estimate.
                      </p>
                    )}

                    <p style={{ marginTop: 12 }}>
                      Minimum classes to attend this semester:{" "}
                      <strong>{item.minimumRequired}</strong> of{" "}
                      <strong>{item.planned}</strong>.
                    </p>
                  </>
                ) : (
                  <p style={{ marginTop: 12 }}>
                    Your target is saved. Semester dates are needed to calculate
                    the class plan.
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default Attendance;