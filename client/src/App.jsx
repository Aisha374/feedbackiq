import { useEffect, useState } from "react";
import "./index.css";

// These keys MUST match the field names your server expects.
const ASPECTS = [
  { key: "ratingClarity", label: "Clarity of explanation" },
  { key: "ratingPace", label: "Pace of the class" },
  { key: "ratingBehavior", label: "Doubt solving" },
  { key: "ratingPunctuality", label: "Assignments and notes" },
];

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || "Something went wrong");
  return data;
}

function initials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// Shows the teacher photo; falls back to initials if there is no photo or it fails to load
function Avatar({ name, photoUrl }) {
  const [failed, setFailed] = useState(false);
  if (photoUrl && !failed) {
    return (
      <img className="avatar" src={photoUrl} alt={name} onError={() => setFailed(true)} />
    );
  }
  return <div className="avatar">{initials(name)}</div>;
}

function getSavedTheme() {
  try {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default function App() {
  const [theme, setTheme] = useState(getSavedTheme);
  const [classCode, setClassCode] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [teachers, setTeachers] = useState([]);
  const [done, setDone] = useState([]);
  const [selected, setSelected] = useState(null);
  const [ratings, setRatings] = useState({});
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  const visibleTeachers = teachers.filter((t) =>
    t.teacher.toLowerCase().includes(search.trim().toLowerCase())
  );

  // apply and remember the theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // storage can be blocked; the theme still works for this visit
    }
  }, [theme]);

  function toggleTheme() {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }

  useEffect(() => {
    document.title = !signedIn
      ? "Anonymous Teacher Feedback | FeedbackIQ"
      : selected
      ? `Feedback for ${selected.teacher} | FeedbackIQ`
      : "Your teachers | FeedbackIQ";
  }, [signedIn, selected]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function signIn(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const ids = await post("/api/feedback/status", {
        classCode: classCode.trim(),
        rollNo: rollNo.trim(),
      });
      const list = await post("/api/feedback/assignments", {
        classCode: classCode.trim(),
      });
      setTeachers(
        list.map((a) => ({
          id: a.id ?? a.assignment_id,
          teacher: a.teacher ?? a.teacher_name ?? "",
          subject: a.subject ?? a.subject_name ?? "",
          photoUrl: a.photoUrl || "",
        }))
      );
      setDone(ids);
      setSearch("");
      setSignedIn(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    setSignedIn(false);
    setRollNo("");
    setSelected(null);
    setDone([]);
    setSearch("");
    setError("");
    setNotice("");
  }

  function openForm(t) {
    setSelected(t);
    setRatings({});
    setComment("");
    setError("");
    setNotice("");
  }

  async function submit(e) {
    e.preventDefault();
    if (ASPECTS.some((a) => !ratings[a.key])) {
      setError("Please rate all four aspects.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await post("/api/feedback", {
        classCode: classCode.trim(),
        rollNo: rollNo.trim(),
        assignmentId: selected.id,
        ...ratings,
        comment: comment.trim(),
      });
      setDone((d) => [...d, selected.id]);
      setNotice(`Feedback for ${selected.teacher} was submitted. Thank you!`);
      setSelected(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="topbar">
        <div>
          <h1>Teacher Feedback</h1>
          <p className="muted">Anonymous. Rate each teacher once.</p>
        </div>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "🌙" : "☀️"}
        </button>
      </div>

      {!signedIn && (
        <form className="card" onSubmit={signIn}>
          <h2>Sign in</h2>
          <label>
            Class code
            <input value={classCode} onChange={(e) => setClassCode(e.target.value)} required />
          </label>
          <label>
            Roll number
            <input value={rollNo} onChange={(e) => setRollNo(e.target.value)} required />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn" disabled={busy}>
            {busy ? "Checking..." : "Continue"}
          </button>
        </form>
      )}

      {signedIn && !selected && (
        <section className="card">
          <div className="row">
            <h2>Your teachers</h2>
            <button className="btn ghost" onClick={signOut}>Sign out</button>
          </div>

          {notice && <p className="toast" role="status">{notice}</p>}

          <p className="muted">
            {done.length} of {teachers.length} done
          </p>
          {done.length === teachers.length && teachers.length > 0 && (
            <p className="success">All done. Thank you!</p>
          )}

          <label>
            Search teacher
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type a teacher name"
            />
          </label>

          {visibleTeachers.length === 0 && (
            <p className="muted">No teacher found.</p>
          )}

          <div className="grid">
            {visibleTeachers.map((t) => {
              const finished = done.includes(t.id);
              return (
                <div className="teacher" key={t.id}>
                  <Avatar name={t.teacher} photoUrl={t.photoUrl} />
                  <div>
                    <strong>{t.teacher}</strong>
                    <div className="muted">{t.subject}</div>
                  </div>
                  <span className={finished ? "pill ok" : "pill"}>
                    {finished ? "Submitted" : "Open"}
                  </span>
                  <button className="btn" disabled={finished} onClick={() => openForm(t)}>
                    Give feedback
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {signedIn && selected && (
        <form className="card" onSubmit={submit}>
          <h2>
            {selected.teacher} <span className="muted">({selected.subject})</span>
          </h2>
          <p className="muted">Rate from 1 (poor) to 5 (excellent).</p>

          {ASPECTS.map((a) => (
            <div className="row rate" key={a.key}>
              <span>{a.label}</span>
              <div className="nums">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    className={ratings[a.key] === n ? "num on" : "num"}
                    onClick={() => setRatings({ ...ratings, [a.key]: n })}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <label>
            Comment (optional)
            <textarea
              rows="4"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write in English or Hinglish"
            />
          </label>

          {error && <p className="error">{error}</p>}
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setSelected(null)}>
              Back
            </button>
            <button className="btn" disabled={busy}>
              {busy ? "Sending..." : "Submit anonymously"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}