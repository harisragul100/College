import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, BookOpen, Check, CircleHelp,
  GraduationCap, LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, Trash2, Users, X,
} from "lucide-react";

const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "students", label: "Students", icon: Users },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "enrollments", label: "Enrollments", icon: GraduationCap },
];

const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") ?? "";
const backendNeedsSetup = import.meta.env.PROD &&
  window.location.hostname.endsWith(".github.io") &&
  !apiBaseUrl;

async function api(path, { token, ...options } = {}) {
  if (backendNeedsSetup) {
    throw new Error("Connect your backend by setting the API_BASE_URL GitHub Actions variable, then redeploy.");
  }
  const response = await fetch(`${apiBaseUrl}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem("college-session") || "null"); } catch { return null; }
  });
  const [page, setPage] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const signOut = () => {
    localStorage.removeItem("college-session");
    setSession(null);
  };
  if (!session?.token) return <Login onLogin={(next) => {
    localStorage.setItem("college-session", JSON.stringify(next));
    setSession(next);
  }} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={22} strokeWidth={2.2} /></div>
          <span>campusly<span className="brand-dot">.</span></span>
          <button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => { setPage(id); setMenuOpen(false); }}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
              {id === "overview" && page === id && <span className="nav-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17} /></div>
            <strong>Need a hand?</strong>
            <p>Your campus, all in one place.</p>
            <button onClick={() => window.open("https://github.com/harisragul100/College", "_blank", "noopener,noreferrer")}>Project guide <ArrowUpRight size={14} /></button>
          </div>
          <div className="profile">
            <div className="avatar">{initials(session.user?.name)}</div>
            <div className="profile-copy"><strong>{session.user?.name || "Administrator"}</strong><span>Administrator</span></div>
            <button className="icon-button logout-button" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Campus</span><span className="crumb-slash">/</span><strong>{navItems.find((item) => item.id === page)?.label}</strong></div>
          <div className="topbar-right"><span className="live-pill"><span /> System online</span><div className="topbar-avatar">{initials(session.user?.name)}</div></div>
        </header>
        <section className="page-content">
          {page === "overview" ? <Dashboard token={session.token} onNavigate={setPage} /> :
            <Records key={page} page={page} token={session.token} />}
        </section>
        <footer className="footer"><span>© {new Date().getFullYear()} Campusly</span><span>Made for better campus days <Sparkles size={13} /></span></footer>
      </main>
    </div>
  );
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      onLogin(await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="login-page">
      <div className="login-art">
        <div className="login-brand"><span className="brand-mark"><GraduationCap size={22} /></span>campusly<span className="brand-dot">.</span></div>
        <div className="art-copy">
          <div className="eyebrow"><span /> YOUR CAMPUS, CONNECTED</div>
          <h1>Better campus days<br />start <em>right here.</em></h1>
          <p>One calm, clear space to keep your college running smoothly.</p>
        </div>
        <div className="art-bottom"><div className="art-stat"><span className="art-stat-icon"><Users size={17} /></span><span><strong>One campus.</strong><small>Every detail in sync.</small></span></div><div className="art-sparkle">✳</div></div>
        <div className="art-orb orb-one" /><div className="art-orb orb-two" />
      </div>
      <div className="login-form-side">
        <div className="login-mobile-brand"><span className="brand-mark"><GraduationCap size={22} /></span>campusly<span className="brand-dot">.</span></div>
        <div className="login-form-wrap">
          <div className="login-heading"><span className="welcome-tag">WELCOME BACK</span><h2>Sign in to Campusly</h2><p>Enter your administrator credentials to continue.</p></div>
          <form onSubmit={submit} className="login-form">
            <label>Email address<input type="email" placeholder="you@college.edu" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Password<input type="password" placeholder="Enter your password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            {backendNeedsSetup && <div className="backend-notice">The frontend is hosted on GitHub Pages. Connect your API using the <strong>API_BASE_URL</strong> repository variable to enable sign-in.</div>}
            <button className="primary-button login-submit" disabled={loading}>{loading ? "Signing in..." : "Sign in"}<ArrowUpRight size={17} /></button>
          </form>
          <div className="secure-note"><ShieldCheck size={15} /> Secure access for college staff</div>
        </div>
        <div className="login-footer">© {new Date().getFullYear()} Campusly · College administration, simplified</div>
      </div>
    </div>
  );
}

function Dashboard({ token, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api("/dashboard", { token }).then(setData).catch((err) => setError(err.message)), [token]);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <div className="page-heading">
        <div><div className="welcome-tag">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</div><h1>Good morning<span className="heading-period">.</span></h1><p>Here&apos;s what&apos;s happening around your campus.</p></div>
        <button className="secondary-button" onClick={load}><SlidersHorizontal size={15} /> Refresh data</button>
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="stats-grid">
        <StatCard label="Active students" value={data?.stats.active_students} icon={Users} color="violet" note="Currently enrolled" />
        <StatCard label="Available courses" value={data?.stats.courses} icon={BookOpen} color="blue" note="Across all departments" />
        <StatCard label="Total enrollments" value={data?.stats.enrollments} icon={GraduationCap} color="orange" note="Course registrations" />
        <StatCard label="New this month" value={Number(data?.stats.new_students ?? 0) + Number(data?.stats.new_courses ?? 0)} icon={Activity} color="green" note="Students & courses" />
      </div>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="panel-heading"><div><h2>Recent enrollments</h2><p>The latest student course registrations</p></div><button className="text-button" onClick={() => onNavigate("enrollments")}>View all <ArrowUpRight size={14} /></button></div>
          {!data ? <Loading /> : data.recentEnrollments.length ? <div className="table-scroll"><table><thead><tr><th>STUDENT</th><th>COURSE</th><th>TERM</th><th>STATUS</th></tr></thead><tbody>{data.recentEnrollments.map((item) => <tr key={item.id}><td><div className="student-cell"><div className="mini-avatar">{initials(item.studentName)}</div><span><strong>{item.studentName}</strong><small>{item.studentNumber}</small></span></div></td><td><span className="course-code">{item.courseCode}</span><span className="sub-cell">{item.courseTitle}</span></td><td>{item.semester}<span className="sub-cell">{item.academicYear}</span></td><td><span className="status-badge status-active"><span /> Enrolled</span></td></tr>)}</tbody></table></div> : <EmptyState title="No enrollments yet" text="Add a student and course enrollment to see activity here." action="Create enrollment" onClick={() => onNavigate("enrollments")} /> }
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading"><div><h2>Quick actions</h2><p>Jump into your daily tasks</p></div><div className="quick-spark"><Sparkles size={16} /></div></div>
          <button className="quick-action" onClick={() => onNavigate("students")}><span className="quick-icon quick-violet"><Users size={18} /></span><span><strong>Add a student</strong><small>Create a student record</small></span><ArrowUpRight size={16} /></button>
          <button className="quick-action" onClick={() => onNavigate("courses")}><span className="quick-icon quick-blue"><BookOpen size={18} /></span><span><strong>Add a course</strong><small>Build your course catalog</small></span><ArrowUpRight size={16} /></button>
          <button className="quick-action" onClick={() => onNavigate("enrollments")}><span className="quick-icon quick-orange"><GraduationCap size={18} /></span><span><strong>Manage enrollments</strong><small>Register students for courses</small></span><ArrowUpRight size={16} /></button>
          <div className="tip-card"><div className="tip-icon"><Sparkles size={15} /></div><p><strong>A little tip</strong><br />Keep student and course details up to date for smoother enrollment.</p></div>
        </section>
      </div>
    </>
  );
}

function StatCard({ label, value, icon: Icon, color, note }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${color}`}><Icon size={18} /></span></div><div className="stat-value">{value ?? <span className="skeleton-number" />}</div><div className="stat-note"><span className="trend-icon"><ArrowUpRight size={13} /></span>{note}</div><div className={`stat-accent ${color}`} /></article>;
}

function Records({ page, token }) {
  const config = {
    students: { title: "Students", description: "Manage student records and academic details.", button: "Add student" },
    courses: { title: "Courses", description: "Keep your course catalog organized and up to date.", button: "Add course" },
    enrollments: { title: "Enrollments", description: "Register students for courses and manage terms.", button: "New enrollment" },
  }[page];
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const results = await Promise.all([
        page === "students" || page === "enrollments" ? api("/students", { token }) : Promise.resolve([]),
        page === "courses" || page === "enrollments" ? api("/courses", { token }) : Promise.resolve([]),
        page === "enrollments" ? api("/enrollments", { token }) : Promise.resolve([]),
      ]);
      setStudents(results[0]);
      setCourses(results[1]);
      setEnrollments(results[2]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, token]);
  useEffect(() => { load(); }, [load]);
  const filter = (items, text) => items.filter((item) => Object.values(item).some((value) => String(value ?? "").toLowerCase().includes(text.toLowerCase())));
  const filtered = useMemo(() => page === "students" ? filter(students, query) : page === "courses" ? filter(courses, query) : filter(enrollments, query), [page, students, courses, enrollments, query]);
  async function remove(kind, id, label) {
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`)) return;
    try {
      await api(`/${kind}/${id}`, { token, method: "DELETE" });
      setNotice(`${label} deleted.`);
      await load();
    } catch (err) { setError(err.message); }
  }
  async function save(endpoint, body) {
    await api(`/${endpoint}`, { token, method: "POST", body: JSON.stringify(body) });
    setModal(false);
    setNotice(`${endpoint === "students" ? "Student" : endpoint === "courses" ? "Course" : "Enrollment"} saved successfully.`);
    await load();
  }
  return (
    <>
      <div className="page-heading">
        <div><div className="welcome-tag">CAMPUS DIRECTORY</div><h1>{config.title}<span className="heading-period">.</span></h1><p>{config.description}</p></div>
        <button className="primary-button" onClick={() => { setError(""); setModal(true); }}><Plus size={17} /> {config.button}</button>
      </div>
      {error && <div className="form-error inline-message" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
      {notice && <div className="success-message inline-message" role="status"><Check size={15} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss message"><X size={15} /></button></div>}
      <section className="panel records-panel">
        <div className="records-toolbar"><div><h2>{config.title} directory</h2><p>{loading ? "Loading records..." : `${filtered.length} ${filtered.length === 1 ? "record" : "records"} found`}</p></div><label className="search-box"><Search size={16} /><input aria-label={`Search ${config.title.toLowerCase()}`} placeholder={`Search ${config.title.toLowerCase()}...`} value={query} onChange={(e) => setQuery(e.target.value)} /></label></div>
        {loading ? <Loading /> : page === "students" ? <StudentsTable items={filtered} onDelete={(item) => remove("students", item.id, item.firstName + " " + item.lastName)} /> :
          page === "courses" ? <CoursesTable items={filtered} onDelete={(item) => remove("courses", item.id, item.code)} /> :
            <EnrollmentsTable items={filtered} onDelete={(item) => remove("enrollments", item.id, `${item.courseCode} enrollment`)} />}
      </section>
      {modal && <Modal title={page === "students" ? "Add a student" : page === "courses" ? "Add a course" : "Create an enrollment"} onClose={() => setModal(false)}>
        {page === "students" ? <StudentForm onSave={(body) => save("students", body)} onCancel={() => setModal(false)} /> :
          page === "courses" ? <CourseForm onSave={(body) => save("courses", body)} onCancel={() => setModal(false)} /> :
            <EnrollmentForm students={students} courses={courses} onSave={(body) => save("enrollments", body)} onCancel={() => setModal(false)} />}
      </Modal>}
    </>
  );
}

function StudentsTable({ items, onDelete }) {
  if (!items.length) return <EmptyState title="No students found" text="Add your first student, or try changing your search." />;
  return <div className="table-scroll"><table><thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>DEPARTMENT</th><th>YEAR</th><th>STATUS</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="student-cell"><div className="mini-avatar">{initials(item.firstName + " " + item.lastName)}</div><span><strong>{item.firstName} {item.lastName}</strong><small>{item.email}</small></span></div></td><td><span className="course-code">{item.studentNumber}</span></td><td>{item.department}</td><td>Year {item.yearOfStudy}</td><td><StatusBadge status={item.status} /></td><td><DeleteButton onClick={() => onDelete(item)} /></td></tr>)}</tbody></table></div>;
}

function CoursesTable({ items, onDelete }) {
  if (!items.length) return <EmptyState title="No courses found" text="Add your first course, or try changing your search." />;
  return <div className="table-scroll"><table><thead><tr><th>COURSE</th><th>DEPARTMENT</th><th>CREDITS</th><th>INSTRUCTOR</th><th>ENROLLED</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><span className="course-code">{item.code}</span><span className="sub-cell">{item.title}</span></td><td>{item.department}</td><td>{item.credits} credits</td><td>{item.instructor}</td><td><span className="enrolled-pill">{item.enrollmentCount}</span></td><td><DeleteButton onClick={() => onDelete(item)} /></td></tr>)}</tbody></table></div>;
}

function EnrollmentsTable({ items, onDelete }) {
  if (!items.length) return <EmptyState title="No enrollments found" text="Create an enrollment to register a student for a course." />;
  return <div className="table-scroll"><table><thead><tr><th>STUDENT</th><th>COURSE</th><th>TERM</th><th>ACADEMIC YEAR</th><th>ENROLLED</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="student-cell"><div className="mini-avatar">{initials(item.studentName)}</div><span><strong>{item.studentName}</strong><small>{item.studentNumber}</small></span></div></td><td><span className="course-code">{item.courseCode}</span><span className="sub-cell">{item.courseTitle}</span></td><td>{item.semester}</td><td>{item.academicYear}</td><td>{new Date(item.enrolledAt).toLocaleDateString()}</td><td><DeleteButton onClick={() => onDelete(item)} /></td></tr>)}</tbody></table></div>;
}

function StatusBadge({ status }) {
  const className = status === "Active" ? "status-active" : status === "Graduated" ? "status-graduated" : "status-leave";
  return <span className={`status-badge ${className}`}><span />{status}</span>;
}

function DeleteButton({ onClick }) {
  return <button className="delete-button" onClick={onClick} aria-label="Delete record" title="Delete record"><Trash2 size={15} /></button>;
}

function EmptyState({ title, text, action, onClick }) {
  return <div className="empty-state"><div className="empty-icon"><GraduationCap size={22} /></div><h3>{title}</h3><p>{text}</p>{action && <button className="text-button" onClick={onClick}>{action} <ArrowUpRight size={14} /></button>}</div>;
}

function Loading() {
  return <div className="loading-state"><span className="loader" /> Loading your campus data...</div>;
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const close = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-header"><div><span className="welcome-tag">CAMPUS DIRECTORY</span><h2 id="modal-title">{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></header>{children}</section></div>;
}

function Form({ children, onSave, onCancel, submitLabel = "Save record" }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { await onSave(body); } catch (err) { setError(err.message); } finally { setSaving(false); }
  }
  return <form className="record-form" onSubmit={submit}>{children}{error && <div className="form-error" role="alert">{error}</div>}<div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? "Saving..." : submitLabel}<ArrowUpRight size={15} /></button></div></form>;
}

function Field({ label, name, required = true, type = "text", placeholder = "", min, max, defaultValue, options, wide = false, autoFocus = false }) {
  return <label className={`field ${wide ? "field-wide" : ""}`}>{label}{options ? <select name={name} defaultValue={defaultValue} required={required}><option value="" disabled>Select {label.toLowerCase()}</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input name={name} type={type} placeholder={placeholder} min={min} max={max} required={required} defaultValue={defaultValue} autoFocus={autoFocus} />}</label>;
}

function StudentForm({ onSave, onCancel }) {
  return <Form onSave={onSave} onCancel={onCancel}><div className="form-grid">
    <Field label="Student ID" name="studentNumber" placeholder="e.g. STU-2025-001" autoFocus />
    <Field label="Email address" name="email" type="email" placeholder="student@college.edu" />
    <Field label="First name" name="firstName" placeholder="First name" />
    <Field label="Last name" name="lastName" placeholder="Last name" />
    <Field label="Phone" name="phone" placeholder="+1 (555) 000-0000" required={false} />
    <Field label="Department" name="department" placeholder="e.g. Computer Science" />
    <Field label="Year of study" name="yearOfStudy" type="number" min="1" max="8" defaultValue="1" />
    <Field label="Status" name="status" defaultValue="Active" options={["Active", "On leave", "Graduated"].map((value) => ({ value, label: value }))} />
  </div></Form>;
}

function CourseForm({ onSave, onCancel }) {
  return <Form onSave={onSave} onCancel={onCancel}><div className="form-grid">
    <Field label="Course code" name="code" placeholder="e.g. CS101" autoFocus />
    <Field label="Course title" name="title" placeholder="Introduction to Computing" />
    <Field label="Department" name="department" placeholder="e.g. Computer Science" />
    <Field label="Credits" name="credits" type="number" min="1" max="30" defaultValue="3" />
    <Field label="Instructor" name="instructor" placeholder="Instructor name" wide />
  </div></Form>;
}

function EnrollmentForm({ students, courses, onSave, onCancel }) {
  const now = new Date();
  const year = now.getFullYear();
  return <Form onSave={onSave} onCancel={onCancel} submitLabel="Create enrollment"><div className="form-grid">
    <Field label="Student" name="studentId" options={students.map((student) => ({ value: student.id, label: `${student.firstName} ${student.lastName} · ${student.studentNumber}` }))} autoFocus />
    <Field label="Course" name="courseId" options={courses.map((course) => ({ value: course.id, label: `${course.code} · ${course.title}` }))} />
    <Field label="Semester" name="semester" defaultValue="Fall" options={["Fall", "Spring", "Summer"].map((value) => ({ value, label: value }))} />
    <Field label="Academic year" name="academicYear" defaultValue={`${year}-${year + 1}`} placeholder="2025-2026" />
  </div>{(!students.length || !courses.length) && <p className="form-hint">Add at least one student and one course before creating an enrollment.</p>}</Form>;
}

function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";
}

export default App;
