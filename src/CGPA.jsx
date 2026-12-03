
import { useEffect, useState } from "react";
import "./CGPA.css";
import { readStorage, writeStorage } from "./storage";

function CGPA() {
  const [semesters, setSemesters] = useState(() =>
    readStorage("campuskit-cgpa", [])
  );

  const [expandedSemesterId, setExpandedSemesterId] = useState(null);
  const [semesterName, setSemesterName] = useState("");
  const [editingSemesterId, setEditingSemesterId] = useState(null);

  const [subjects, setSubjects] = useState([
    { id: 1, name: "", grade: "", credits: "" },
  ]);

  useEffect(() => {
    writeStorage("campuskit-cgpa", semesters);
    window.dispatchEvent(new Event("campuskit-data-updated"));
  }, [semesters]);

  const resetForm = () => {
    setSemesterName("");
    setSubjects([{ id: Date.now(), name: "", grade: "", credits: "" }]);
    setEditingSemesterId(null);
  };

  const updateSubject = (id, field, value) => {
    setSubjects((current) =>
      current.map((subject) =>
        subject.id === id ? { ...subject, [field]: value } : subject
      )
    );
  };

  const addSubject = () => {
    setSubjects((current) => [
      ...current,
      { id: Date.now() + Math.random(), name: "", grade: "", credits: "" },
    ]);
  };

  const removeSubject = (id) => {
    setSubjects((current) =>
      current.length > 1
        ? current.filter((subject) => subject.id !== id)
        : current
    );
  };

  const calculateSGPA = () => {
    const normalizedName = semesterName.trim().toLowerCase();

    if (!normalizedName) {
      alert("Please enter a semester name.");
      return;
    }

    const duplicate = semesters.some(
      (semester) =>
        semester.name.trim().toLowerCase() === normalizedName &&
        semester.id !== editingSemesterId
    );

    if (duplicate) {
      alert("This semester already exists. Please use a different name.");
      return;
    }

    const validSubjects = subjects.filter(
      (subject) =>
        subject.name.trim() !== "" &&
        subject.grade !== "" &&
        subject.credits !== "" &&
        Number.isFinite(Number(subject.grade)) &&
        Number.isFinite(Number(subject.credits)) &&
        Number(subject.grade) >= 0 &&
        Number(subject.credits) > 0
    );

    if (validSubjects.length !== subjects.length) {
      alert("Please enter valid details for every subject.");
      return;
    }

    const totalCredits = validSubjects.reduce(
      (sum, subject) => sum + Number(subject.credits),
      0
    );

    const weightedPoints = validSubjects.reduce(
      (sum, subject) =>
        sum + Number(subject.grade) * Number(subject.credits),
      0
    );

    const sgpa = weightedPoints / totalCredits;

    const semesterData = {
      id: editingSemesterId ?? Date.now(),
      name: semesterName.trim(),
      subjects: validSubjects,
      sgpa,
      totalCredits,
    };

    if (editingSemesterId !== null) {
      setSemesters((current) =>
        current.map((semester) =>
          semester.id === editingSemesterId ? semesterData : semester
        )
      );
    } else {
      setSemesters((current) => [...current, semesterData]);
    }

    resetForm();
  };

  const editSemester = (semester) => {
    setEditingSemesterId(semester.id);
    setSemesterName(semester.name);
    setSubjects(
      semester.subjects.map((subject) => ({
        ...subject,
        id: subject.id ?? Date.now() + Math.random(),
      }))
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteSemester = (id) => {
    if (!window.confirm("Are you sure you want to delete this semester?")) {
      return;
    }

    setSemesters((current) =>
      current.filter((semester) => semester.id !== id)
    );

    if (editingSemesterId === id) {
      resetForm();
    }

    if (expandedSemesterId === id) {
      setExpandedSemesterId(null);
    }
  };

  const sortedSemesters = [...semesters].sort((a, b) => {
    const getNumber = (name) => {
      const match = name.match(/\d+/);
      return match ? Number(match[0]) : Infinity;
    };

    const numberA = getNumber(a.name);
    const numberB = getNumber(b.name);

    if (numberA !== numberB) {
      return numberA - numberB;
    }

    return a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

  const totalCredits = semesters.reduce(
    (sum, semester) => sum + semester.totalCredits,
    0
  );

  const overallPoints = semesters.reduce(
    (sum, semester) => sum + semester.sgpa * semester.totalCredits,
    0
  );

  const cgpa = totalCredits > 0 ? overallPoints / totalCredits : 0;

  return (
    <div className="cgpa-page">
      <div className="cgpa-heading">
        <p className="eyebrow">ACADEMIC PERFORMANCE</p>
        <h1>CGPA Calculator</h1>
        <p>Calculate your semester GPA and overall CGPA.</p>
      </div>

      <div className="cgpa-overview">
        <div className="cgpa-overview-card">
          <span>Overall CGPA</span>
          <strong>{cgpa.toFixed(2)}</strong>
          <small>Across all saved semesters</small>
        </div>

        <div className="cgpa-overview-card">
          <span>Completed Semesters</span>
          <strong>{semesters.length}</strong>
          <small>Semesters added</small>
        </div>

        <div className="cgpa-overview-card">
          <span>Total Credits</span>
          <strong>{totalCredits.toFixed(2)}</strong>
          <small>Credits completed</small>
        </div>
      </div>

      <div className="cgpa-panel">
        <h2>
          {editingSemesterId !== null
            ? "Edit Semester Results"
            : "Add Semester Results"}
        </h2>

        <p>Enter each subject's grade point and credits.</p>

        <label>Semester name</label>
        <input
          type="text"
          placeholder="e.g. Semester 1"
          value={semesterName}
          onChange={(event) => setSemesterName(event.target.value)}
        />

        <div className="cgpa-subject-heading">
          <span>Subject</span>
          <span>Grade point</span>
          <span>Credits</span>
          <span></span>
        </div>

        {subjects.map((subject) => (
          <div className="cgpa-subject-row" key={subject.id}>
            <input
              type="text"
              placeholder="Subject name"
              value={subject.name}
              onChange={(event) =>
                updateSubject(subject.id, "name", event.target.value)
              }
            />

            <input
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 8.5"
              value={subject.grade}
              onChange={(event) =>
                updateSubject(subject.id, "grade", event.target.value)
              }
            />

            <input
              type="number"
              min="0.01"
              step="any"
              placeholder="e.g. 4"
              value={subject.credits}
              onChange={(event) =>
                updateSubject(subject.id, "credits", event.target.value)
              }
            />

            <button
              className="remove-subject"
              onClick={() => removeSubject(subject.id)}
              title="Remove subject"
              aria-label="Remove subject"
            >
              ×
            </button>
          </div>
        ))}

        <button className="add-subject-button" onClick={addSubject}>
          + Add Subject
        </button>

        <button className="calculate-sgpa-button" onClick={calculateSGPA}>
          {editingSemesterId !== null
            ? "Update Semester Results"
            : "Save Semester Results"}
        </button>

        {editingSemesterId !== null && (
          <button className="add-subject-button" onClick={resetForm}>
            Cancel Editing
          </button>
        )}
      </div>

      <div className="cgpa-panel">
        <h2>Semester History</h2>
        <p>Your saved semester results.</p>

        {sortedSemesters.length === 0 ? (
          <div className="cgpa-empty">
            No semester results yet. Add your first semester above.
          </div>
        ) : (
          sortedSemesters.map((semester) => (
            <div className="semester-history-item" key={semester.id}>
              <div className="semester-result">
                <div>
                  <strong>{semester.name}</strong>
                  <small>
                    {semester.subjects.length} subjects ·{" "}
                    {semester.totalCredits.toFixed(2)} credits
                  </small>
                </div>

                <div className="semester-result-right">
                  <strong>{semester.sgpa.toFixed(2)}</strong>

                  <button onClick={() => editSemester(semester)}>
                    Edit
                  </button>

                  <button onClick={() => deleteSemester(semester.id)}>
                    Delete
                  </button>

                  <button
                    onClick={() =>
                      setExpandedSemesterId(
                        expandedSemesterId === semester.id
                          ? null
                          : semester.id
                      )
                    }
                  >
                    {expandedSemesterId === semester.id
                      ? "Hide Details"
                      : "View Details"}
                  </button>
                </div>
              </div>

              {expandedSemesterId === semester.id && (
                <div className="semester-details">
                  <h3>Subject-wise Results</h3>

                  <div className="semester-details-heading">
                    <span>Subject</span>
                    <span>Grade Point</span>
                    <span>Credits</span>
                    <span>Weighted Points</span>
                  </div>

                  {semester.subjects.map((subject, index) => (
                    <div
                      className="semester-details-row"
                      key={subject.id ?? index}
                    >
                      <span>{subject.name}</span>
                      <span>{Number(subject.grade).toFixed(2)}</span>
                      <span>{Number(subject.credits).toFixed(2)}</span>
                      <span>
                        {(
                          Number(subject.grade) * Number(subject.credits)
                        ).toFixed(2)}
                      </span>
                    </div>
                  ))}

                  <div className="semester-details-total">
                    <strong>Semester SGPA</strong>
                    <strong>{semester.sgpa.toFixed(2)}</strong>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default CGPA;
