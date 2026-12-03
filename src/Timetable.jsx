
import { useEffect, useState } from "react";
import "./Timetable.css";
import { readStorage, writeStorage } from "./storage";

const days = [
  "Monday", "Tuesday", "Wednesday", "Thursday",
  "Friday", "Saturday", "Sunday",
];

function notifyCampusKitDataChanged() {
  window.dispatchEvent(new Event("campuskit-data-updated"));
}

function Timetable() {
  const [classes, setClasses] = useState(() =>
    readStorage("campuskit-timetable", [])
  );

  const [semester, setSemester] = useState(() =>
    readStorage("campuskit-semester", { start: "", end: "" })
  );

  const [excludedDates, setExcludedDates] = useState(() => {
    const saved = readStorage("campuskit-excluded-dates", []);

    return saved.map((item) => ({
      ...item,
      start: item.start || item.date || "",
      end: item.end || item.date || "",
      name: item.name || item.reason || "College Holiday",
      type: item.type || item.reason || "Other",
    }));
  });

  useEffect(() => {
    writeStorage("campuskit-timetable", classes);
    notifyCampusKitDataChanged();
  }, [classes]);

  useEffect(() => {
    writeStorage("campuskit-semester", semester);
    notifyCampusKitDataChanged();
  }, [semester]);

  useEffect(() => {
    writeStorage("campuskit-excluded-dates", excludedDates);
    notifyCampusKitDataChanged();
  }, [excludedDates]);

  function updateSemester(event) {
    event.preventDefault();

    if (semester.end < semester.start) {
      alert("Semester end date must be after the start date.");
      return;
    }

    alert("Semester dates saved!");
  }

  function addClass(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const newClass = {
      id: Date.now(),
      subject: data.get("subject").trim(),
      day: data.get("day"),
      start: data.get("start"),
      end: data.get("end"),
    };

    if (newClass.end <= newClass.start) {
      alert("The ending time must be after the starting time.");
      return;
    }

    setClasses((previous) => [...previous, newClass]);
    form.reset();
  }

  function deleteClass(id) {
    if (!window.confirm("Delete this recurring class?")) return;

    setClasses((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  function addDateRange(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const newRange = {
      id: Date.now(),
      name: data.get("name").trim(),
      type: data.get("type"),
      start: data.get("start"),
      end: data.get("end"),
    };

    if (newRange.end < newRange.start) {
      alert("The end date must be after the start date.");
      return;
    }

    if (
      (semester.start && newRange.start < semester.start) ||
      (semester.end && newRange.end > semester.end)
    ) {
      alert("The date range must be within your semester.");
      return;
    }

    const overlaps = excludedDates.some(
      (item) =>
        newRange.start <= item.end &&
        newRange.end >= item.start
    );

    if (overlaps) {
      alert(
        "This range overlaps an existing holiday or examination period. Please check your existing entries."
      );
      return;
    }

    setExcludedDates((previous) => [...previous, newRange]);
    form.reset();
  }

  const sortedClasses = [...classes].sort((a, b) => {
    const difference = days.indexOf(a.day) - days.indexOf(b.day);
    return difference || a.start.localeCompare(b.start);
  });

  return (
    <div className="timetable-page">
      <div className="timetable-heading">
        <div>
          <p className="eyebrow">PLAN YOUR SEMESTER</p>
          <h1>My Timetable</h1>
          <p>Manage your weekly schedule and academic dates.</p>
        </div>
        <div className="timetable-icon">📅</div>
      </div>

      <section className="semester-settings panel">
        <h2>Semester Settings</h2>
        <p>Set the beginning and end of your semester.</p>

        <form onSubmit={updateSemester}>
          <div className="time-inputs">
            <div>
              <label>Semester Start</label>
              <input
                type="date"
                value={semester.start}
                required
                onChange={(event) =>
                  setSemester((previous) => ({
                    ...previous,
                    start: event.target.value,
                  }))
                }
              />
            </div>

            <div>
              <label>Semester End</label>
              <input
                type="date"
                value={semester.end}
                min={semester.start || undefined}
                required
                onChange={(event) =>
                  setSemester((previous) => ({
                    ...previous,
                    end: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <button className="primary-button" type="submit">
            Save Semester Dates
          </button>
        </form>
      </section>

      <section className="semester-settings panel">
        <h2>Holidays & Examination Periods</h2>
        <p>
          Add a complete date range instead of entering every date separately.
        </p>

        <form onSubmit={addDateRange}>
          <label>Event Name</label>
          <input
            name="name"
            type="text"
            placeholder="e.g. Christmas Holidays"
            required
          />

          <label>Type</label>
          <select name="type" defaultValue="College Holiday">
            <option>College Holiday</option>
            <option>Examination</option>
            <option>Semester Break</option>
            <option>Other</option>
          </select>

          <div className="time-inputs">
            <div>
              <label>Start Date</label>
              <input
                name="start"
                type="date"
                min={semester.start || undefined}
                max={semester.end || undefined}
                required
              />
            </div>

            <div>
              <label>End Date</label>
              <input
                name="end"
                type="date"
                min={semester.start || undefined}
                max={semester.end || undefined}
                required
              />
            </div>
          </div>

          <button className="primary-button" type="submit">
            + Add Date Range
          </button>
        </form>

        <div className="class-list">
          {excludedDates.length === 0 ? (
            <p>No holidays or examination periods added yet.</p>
          ) : (
            excludedDates
              .slice()
              .sort((a, b) => a.start.localeCompare(b.start))
              .map((item) => (
                <div className="class-item" key={item.id}>
                  <div className="class-details">
                    <strong>{item.name}</strong>
                    <small>{item.type}</small>
                    <small>
                      {item.start} to {item.end}
                    </small>
                  </div>

                  <button
                    className="delete-class"
                    type="button"
                    title="Remove date range"
                    onClick={() =>
                      setExcludedDates((previous) =>
                        previous.filter((entry) => entry.id !== item.id)
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              ))
          )}
        </div>
      </section>

      <div className="timetable-layout">
        <section className="timetable-form panel">
          <h2>Add a Class</h2>
          <p>Enter your regular weekly class details.</p>

          <form onSubmit={addClass}>
            <label>Subject Name</label>
            <input
              name="subject"
              type="text"
              placeholder="e.g. Mathematics"
              required
            />

            <label>Day</label>
            <select name="day" required defaultValue="Monday">
              {days.map((day) => (
                <option key={day}>{day}</option>
              ))}
            </select>

            <div className="time-inputs">
              <div>
                <label>Start Time</label>
                <input name="start" type="time" required />
              </div>

              <div>
                <label>End Time</label>
                <input name="end" type="time" required />
              </div>
            </div>

            <button className="primary-button" type="submit">
              + Add to Timetable
            </button>
          </form>
        </section>

        <section className="timetable-list panel">
          <div className="panel-heading">
            <div>
              <h2>Weekly Schedule</h2>
              <p>{classes.length} recurring classes</p>
            </div>
            <span className="calendar-badge">Weekly</span>
          </div>

          {classes.length === 0 ? (
            <div className="empty-schedule">
              <span>📚</span>
              <h3>Your timetable is empty</h3>
              <p>Add your first class using the form.</p>
            </div>
          ) : (
            <div className="class-list">
              {days.map((day) => {
                const dayClasses = sortedClasses.filter(
                  (item) => item.day === day
                );

                if (dayClasses.length === 0) return null;

                return (
                  <div className="day-group" key={day}>
                    <h3>{day}</h3>

                    {dayClasses.map((item) => (
                      <div className="class-item" key={item.id}>
                        <div className="class-time">
                          {item.start}
                          <span>to {item.end}</span>
                        </div>

                        <div className="class-details">
                          <strong>{item.subject}</strong>
                          <small>{item.day}</small>
                        </div>

                        <button
                          className="delete-class"
                          type="button"
                          onClick={() => deleteClass(item.id)}
                          title="Delete recurring class"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Timetable;
