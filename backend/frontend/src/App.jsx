import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  LogOut,
  Plus,
  Trash2,
  Search,
  Menu,
  X,
  ShieldCheck,
  BookOpen,
  Eye,
  EyeOff,
  Activity,
} from "lucide-react";

import "./App.css";

// Correct API URL
const API =
  (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "") +
  "/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [username, setUsername] = useState(
    localStorage.getItem("username") || ""
  );

  const [loginData, setLoginData] = useState({
    username: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("dashboard");
  const [notification, setNotification] = useState("");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const notify = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(""), 3000);
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();

    if (!loginData.username || !loginData.password) {
      notify("Please enter username and password");
      return;
    }

    try {
      setLoginLoading(true);

      const response = await axios.post(`${API}/login`, loginData);

      const receivedToken = response.data.token;
      const receivedUsername =
        response.data.username || loginData.username;

      localStorage.setItem("token", receivedToken);
      localStorage.setItem("username", receivedUsername);

      setToken(receivedToken);
      setUsername(receivedUsername);

      notify("Welcome! Login successful.");
    } catch (error) {
      notify(
        error.response?.data?.message || "Invalid username or password"
      );
    } finally {
      setLoginLoading(false);
    }
  };

  // FETCH STUDENTS
  const fetchStudents = async () => {
    try {
      setLoading(true);

      const response = await axios.get(`${API}/students`, authConfig);

      setStudents(response.data.students || []);
    } catch (error) {
      if (error.response?.status === 401) {
        handleLogout();
      } else {
        notify("Unable to load student records");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudents();
    }
  }, [token]);

  // ADD STUDENT
  const addStudent = async (e) => {
    e.preventDefault();

    if (!name.trim() || !course.trim()) {
      notify("Please fill in all fields");
      return;
    }

    try {
      await axios.post(
        `${API}/students`,
        {
          name: name.trim(),
          course: course.trim(),
        },
        authConfig
      );

      setName("");
      setCourse("");

      await fetchStudents();

      notify("Student added successfully!");
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to add student"
      );
    }
  };

  // DELETE STUDENT
  const deleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) {
      return;
    }

    try {
      await axios.delete(`${API}/students/${id}`, authConfig);

      await fetchStudents();

      notify("Student deleted successfully!");
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to delete student"
      );
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");

    setToken("");
    setUsername("");
    setStudents([]);

    notify("Logged out successfully");
  };

  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();

    return (
      student.name?.toLowerCase().includes(query) ||
      student.course?.toLowerCase().includes(query)
    );
  });

  // LOGIN PAGE
  if (!token) {
    return (
      <div className="login-page">
        <div className="login-background"></div>

        <div className="login-card">
          <div className="login-logo">
            <GraduationCap size={35} />
          </div>

          <h1>StudentHub</h1>

          <p className="login-subtitle">
            Secure Student Management Portal
          </p>

          <div className="creator-image">
            <img
              src="/creator-panel.png"
              alt="StudentHub creator"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          <h2>Welcome Back!</h2>

          <p className="login-description">
            Sign in to access your student dashboard.
          </p>

          <form onSubmit={handleLogin}>
            <label>Username</label>

            <input
              type="text"
              placeholder="Enter username"
              value={loginData.username}
              onChange={(e) =>
                setLoginData({
                  ...loginData,
                  username: e.target.value,
                })
              }
            />

            <label>Password</label>

            <div className="password-box">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={loginData.password}
                onChange={(e) =>
                  setLoginData({
                    ...loginData,
                    password: e.target.value,
                  })
                }
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="password-toggle"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <button
              className="login-button"
              type="submit"
              disabled={loginLoading}
            >
              {loginLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="secure-message">
            <ShieldCheck size={17} />
            Secure authentication enabled
          </div>

          <p className="copyright">
            © 2026 StudentHub. All rights reserved.
          </p>
        </div>

        {notification && (
          <div className="toast">{notification}</div>
        )}
      </div>
    );
  }

  // MAIN DASHBOARD
  return (
    <div className="app-container">

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <GraduationCap size={30} />
          <span>StudentHub</span>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <p className="menu-heading">MAIN MENU</p>

        <button
          className={`nav-item ${
            activePage === "dashboard" ? "active" : ""
          }`}
          onClick={() => {
            setActivePage("dashboard");
            setSidebarOpen(false);
          }}
        >
          <LayoutDashboard size={19} />
          Dashboard
        </button>

        <button
          className={`nav-item ${
            activePage === "students" ? "active" : ""
          }`}
          onClick={() => {
            setActivePage("students");
            setSidebarOpen(false);
          }}
        >
          <Users size={19} />
          Students
        </button>

        <div className="sidebar-bottom">
          <div className="admin-profile">
            <div className="profile-avatar">
              {username.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{username}</strong>
              <small>Administrator</small>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={24} />
          </button>

          <div>
            <h2>
              {activePage === "dashboard"
                ? "Dashboard Overview"
                : "Student Management"}
            </h2>

            <p>Welcome back, {username}!</p>
          </div>

          <div className="topbar-right">
            <div className="status-indicator">
              <span></span>
              System Active
            </div>

            <div className="top-avatar">
              {username.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <section className="page-content">

          {activePage === "dashboard" && (
            <>
              <div className="welcome-banner">
                <div>
                  <span className="banner-label">
                    STUDENT MANAGEMENT SYSTEM
                  </span>

                  <h1>Manage Your Students Smarter.</h1>

                  <p>
                    Organize student information and manage records
                    from one secure dashboard.
                  </p>

                  <button
                    className="banner-button"
                    onClick={() => setActivePage("students")}
                  >
                    Manage Students →
                  </button>
                </div>

                <div className="banner-icon">
                  <GraduationCap size={100} />
                </div>
              </div>

              <div className="stats-grid">

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Users size={25} />
                  </div>

                  <div>
                    <p>Total Students</p>
                    <h2>{students.length}</h2>
                    <small>Registered records</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">
                    <BookOpen size={25} />
                  </div>

                  <div>
                    <p>Courses</p>
                    <h2>
                      {
                        new Set(
                          students.map((student) => student.course)
                        ).size
                      }
                    </h2>
                    <small>Available courses</small>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <Activity size={25} />
                  </div>

                  <div>
                    <p>System Status</p>
                    <h2>Active</h2>
                    <small>System operational</small>
                  </div>
                </div>

              </div>

              <div className="section-card">
                <div className="section-heading">
                  <div>
                    <h3>Recent Students</h3>
                    <p>Recently registered student records</p>
                  </div>

                  <button
                    className="view-all"
                    onClick={() => setActivePage("students")}
                  >
                    View All →
                  </button>
                </div>

                {students.length === 0 ? (
                  <div className="empty-state">
                    <Users size={40} />
                    <h3>No student records found</h3>
                    <p>Add students to see their information here.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Student Name</th>
                          <th>Course</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {students.slice(0, 5).map((student) => (
                          <tr key={student.id}>
                            <td>
                              <div className="student-name">
                                <div className="student-avatar">
                                  {student.name.charAt(0).toUpperCase()}
                                </div>

                                {student.name}
                              </div>
                            </td>

                            <td>{student.course}</td>

                            <td>
                              <span className="active-badge">
                                Active
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {activePage === "students" && (
            <>
              <div className="student-page-heading">
                <div>
                  <h1>Student Records</h1>
                  <p>Add, search and manage student information.</p>
                </div>
              </div>

              <div className="section-card add-student-card">
                <h3>
                  <Plus size={20} />
                  Add New Student
                </h3>

                <form onSubmit={addStudent} className="student-form">
                  <div className="form-group">
                    <label>Student Name</label>

                    <input
                      type="text"
                      placeholder="Enter student name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Course</label>

                    <input
                      type="text"
                      placeholder="Enter course name"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="add-button">
                    <Plus size={18} />
                    Add Student
                  </button>
                </form>
              </div>

              <div className="section-card">
                <div className="section-heading">
                  <div>
                    <h3>All Students</h3>
                    <p>
                      Total registered students: {students.length}
                    </p>
                  </div>

                  <div className="search-box">
                    <Search size={18} />

                    <input
                      type="text"
                      placeholder="Search students..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                {loading ? (
                  <div className="loading-state">
                    Loading student records...
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="empty-state">
                    <Users size={40} />
                    <h3>No students found</h3>
                    <p>Try another search or add a new student.</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Course</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredStudents.map((student) => (
                          <tr key={student.id}>
                            <td>
                              <div className="student-name">
                                <div className="student-avatar">
                                  {student.name.charAt(0).toUpperCase()}
                                </div>

                                {student.name}
                              </div>
                            </td>

                            <td>{student.course}</td>

                            <td>
                              <span className="active-badge">
                                Active
                              </span>
                            </td>

                            <td>
                              <button
                                className="delete-button"
                                onClick={() => deleteStudent(student.id)}
                                title="Delete student"
                              >
                                <Trash2 size={17} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

        </section>

        <footer className="footer">
          © 2026 StudentHub | Secure Student Management System
        </footer>

      </main>

      {notification && (
        <div className="toast">
          {notification}
        </div>
      )}

    </div>
  );
}

export default App;