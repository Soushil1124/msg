import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./App.css";

const API = `${import.meta.env.VITE_API_URL?.replace(/\/$/, "")}/api`;

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);

    const [name, setName] = useState("");
    const [course, setCourse] = useState("");

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [adding, setAdding] = useState(false);

    const [notification, setNotification] = useState(null);
    const [deleteId, setDeleteId] = useState(null);

    const timerRef = useRef(null);

    // Notification system
    const showAlert = (message, type = "success") => {
        clearTimeout(timerRef.current);

        setNotification({ message, type });

        timerRef.current = setTimeout(() => {
            setNotification(null);
        }, 3500);
    };

    useEffect(() => {
        return () => clearTimeout(timerRef.current);
    }, []);

    // Fetch students
    const fetchStudents = async (jwt = token) => {
        if (!jwt) return;

        setFetching(true);

        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwt}`
                    },
                    timeout: 30000
                }
            );

            setStudents(response.data.students || []);

        } catch (error) {

            if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {
                localStorage.removeItem("token");
                setToken("");
                setStudents([]);
            }

            showAlert(
                error.response?.data?.message ||
                "Unable to load student records.",
                "error"
            );

        } finally {
            setFetching(false);
        }
    };

    // Automatically fetch after login or when an existing token is found
    useEffect(() => {
        if (token) {
            fetchStudents(token);
        }
    }, [token]);

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        setLoading(true);

        try {
            const response = await axios.post(
                `${API}/login`,
                { username, password },
                { timeout: 30000 }
            );

            const jwt = response.data.token;

            if (!jwt) {
                throw new Error("Authentication token not received.");
            }

            localStorage.setItem("token", jwt);
            setToken(jwt);

            showAlert("Welcome back! Login successful.");

        } catch (error) {

            showAlert(
                error.response?.data?.message ||
                error.message ||
                "Login failed. Please try again.",
                "error"
            );

        } finally {
            setLoading(false);
        }
    };

    // Add student
    const addStudent = async (e) => {
        e.preventDefault();

        setAdding(true);

        try {
            const response = await axios.post(
                `${API}/students`,
                {
                    name: name.trim(),
                    course: course.trim()
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setStudents(prev => [
                ...prev,
                response.data.student
            ]);

            setName("");
            setCourse("");

            showAlert("Student added successfully!");

        } catch (error) {

            if (error.response?.status === 409) {
                showAlert(
                    "Duplicate student! This student already exists.",
                    "error"
                );
            } else {
                showAlert(
                    error.response?.data?.message ||
                    "Unable to add student.",
                    "error"
                );
            }

        } finally {
            setAdding(false);
        }
    };

    // Delete student
    const deleteStudent = async () => {
        if (!deleteId) return;

        const id = deleteId;

        try {
            await axios.delete(
                `${API}/students/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setStudents(prev =>
                prev.filter(student => student.id !== id)
            );

            showAlert("Student deleted successfully!");

        } catch (error) {

            showAlert(
                error.response?.data?.message ||
                "Unable to delete student.",
                "error"
            );

        } finally {
            setDeleteId(null);
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setStudents([]);

        setUsername("");
        setPassword("");

        showAlert("You have been logged out.");
    };

    // Search functionality
    const filteredStudents = students.filter(student =>
        `${student.name} ${student.course}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // Dashboard statistics
    const totalStudents = students.length;

    const totalCourses = new Set(
        students.map(s => s.course.toLowerCase())
    ).size;

    // Login screen
    if (!token) {
        return (
            <div className="login-page">

                {notification && (
                    <div className={`toast ${notification.type}`}>
                        {notification.message}
                    </div>
                )}

                <div className="login-box">

                    <div className="login-logo">🎓</div>

                    <h1>Student Portal</h1>

                    <p>Sign in to manage your student records.</p>

                    <form onSubmit={handleLogin}>

                        <label>Username</label>

                        <input
                            type="text"
                            placeholder="Enter username"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            required
                        />

                        <label>Password</label>

                        <input
                            type="password"
                            placeholder="Enter password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />

                        <button
                            className="login-button"
                            disabled={loading}
                        >
                            {loading ? "Authenticating..." : "Sign In →"}
                        </button>

                    </form>

                    <div className="login-footer">
                        🔒 Secure JWT Authentication
                    </div>

                </div>
            </div>
        );
    }

    // Main dashboard
    return (
        <div className="dashboard-layout">

            {/* Sidebar */}

            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-icon">S</div>
                    <h2>Student<span>Hub</span></h2>
                </div>

                <div className="nav-label">MENU</div>

                <nav>

                    <a href="#overview" className="nav-item active">
                        <span>▦</span> Dashboard
                    </a>

                    <a href="#students" className="nav-item">
                        <span>♙</span> Students
                    </a>

                    <a href="#add-student" className="nav-item">
                        <span>＋</span> Add Student
                    </a>

                </nav>

                <div className="sidebar-bottom">

                    <div className="secure-card">
                        <span>🔐</span>
                        <strong>Secure Session</strong>
                        <small>JWT Authentication Active</small>
                    </div>

                    <button
                        className="sidebar-logout"
                        onClick={logout}
                    >
                        ⇥ Logout
                    </button>

                </div>

            </aside>

            {/* Main content */}

            <main className="main-content">

                {/* Header */}

                <header className="topbar">

                    <div>
                        <span className="breadcrumb">
                            Workspace / Dashboard
                        </span>
                        <h2>Overview</h2>
                    </div>

                    <div className="admin-profile">

                        <div className="admin-avatar">
                            A
                        </div>

                        <div>
                            <strong>Administrator</strong>
                            <small>System Admin</small>
                        </div>

                    </div>

                </header>

                {/* Welcome */}

                <section className="welcome-section" id="overview">

                    <div>
                        <span className="welcome-tag">
                            MANAGEMENT PORTAL
                        </span>

                        <h1>Welcome to your Dashboard 👋</h1>

                        <p>
                            Monitor, manage and organize your student
                            information from one place.
                        </p>
                    </div>

                    <div className="welcome-illustration">
                        🎓
                    </div>

                </section>

                {/* Statistics */}

                <section className="stats-grid">

                    <div className="stat-card blue">

                        <div className="stat-top">
                            <span>Total Students</span>
                            <span className="stat-icon">♙</span>
                        </div>

                        <h2>{totalStudents}</h2>

                        <small>Registered students</small>

                    </div>

                    <div className="stat-card purple">

                        <div className="stat-top">
                            <span>Available Courses</span>
                            <span className="stat-icon">▤</span>
                        </div>

                        <h2>{totalCourses}</h2>

                        <small>Unique courses</small>

                    </div>

                    <div className="stat-card green">

                        <div className="stat-top">
                            <span>System Status</span>
                            <span className="stat-icon">✓</span>
                        </div>

                        <h2>Active</h2>

                        <small>Authentication secured</small>

                    </div>

                </section>

                {/* Add student */}

                <section className="content-card" id="add-student">

                    <div className="section-heading">

                        <div>
                            <h2>Add New Student</h2>
                            <p>Enter the details to register a student.</p>
                        </div>

                        <span className="section-icon">＋</span>

                    </div>

                    <form onSubmit={addStudent} className="student-form">

                        <div className="form-group">

                            <label>Student Name</label>

                            <input
                                type="text"
                                placeholder="Enter student name"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                required
                            />

                        </div>

                        <div className="form-group">

                            <label>Course Name</label>

                            <input
                                type="text"
                                placeholder="Enter course name"
                                value={course}
                                onChange={e => setCourse(e.target.value)}
                                required
                            />

                        </div>

                        <button
                            className="add-button"
                            disabled={adding}
                        >
                            {adding ? "Adding..." : "+ Add Student"}
                        </button>

                    </form>

                </section>

                {/* Student records */}

                <section className="content-card" id="students">

                    <div className="records-heading">

                        <div>
                            <h2>Student Records</h2>
                            <p>View and manage registered students.</p>
                        </div>

                        <button
                            className="refresh-button"
                            onClick={() => fetchStudents()}
                            disabled={fetching}
                        >
                            ↻ {fetching ? "Loading..." : "Refresh"}
                        </button>

                    </div>

                    {/* Search */}

                    <div className="search-box">

                        <span>⌕</span>

                        <input
                            type="text"
                            placeholder="Search by student name or course..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                    </div>

                    {/* Table */}

                    <div className="table-wrapper">

                        <table>

                            <thead>
                                <tr>
                                    <th>STUDENT ID</th>
                                    <th>STUDENT NAME</th>
                                    <th>COURSE</th>
                                    <th>STATUS</th>
                                    <th>ACTION</th>
                                </tr>
                            </thead>

                            <tbody>

                                {fetching ? (

                                    <tr>
                                        <td colSpan="5" className="empty-state">
                                            Loading student records...
                                        </td>
                                    </tr>

                                ) : filteredStudents.length > 0 ? (

                                    filteredStudents.map((student, index) => (

                                        <tr key={student.id}>

                                            <td>
                                                <span className="student-id">
                                                    #{student.id}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="student-name">

                                                    <div className="student-avatar">
                                                        {student.name.charAt(0).toUpperCase()}
                                                    </div>

                                                    <strong>{student.name}</strong>

                                                </div>
                                            </td>

                                            <td>
                                                <span className="course-badge">
                                                    {student.course}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="status-badge">
                                                    ● Active
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className="delete-button"
                                                    onClick={() => setDeleteId(student.id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>
                                        <td colSpan="5" className="empty-state">
                                            No matching student records found.
                                        </td>
                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                    <div className="table-footer">
                        Showing {filteredStudents.length} of {totalStudents} students
                    </div>

                </section>

                <footer className="footer">
                    <p>© 2026 StudentHub. All rights reserved.</p>
                    <span>Designed for secure student management.</span>
                </footer>

            </main>

            {/* Custom notification */}

            {notification && (
                <div className={`toast ${notification.type}`}>

                    <div className="toast-symbol">
                        {notification.type === "success" ? "✓" : "!"}
                    </div>

                    <div>
                        <strong>
                            {notification.type === "success"
                                ? "Success"
                                : "Attention"}
                        </strong>

                        <p>{notification.message}</p>
                    </div>

                    <button onClick={() => setNotification(null)}>
                        ×
                    </button>

                </div>
            )}

            {/* Custom delete confirmation */}

            {deleteId && (

                <div className="modal-overlay">

                    <div className="confirm-modal">

                        <div className="warning-icon">!</div>

                        <h2>Delete Student?</h2>

                        <p>
                            Are you sure you want to delete this student?
                            This action cannot be undone.
                        </p>

                        <div className="modal-actions">

                            <button
                                className="cancel-button"
                                onClick={() => setDeleteId(null)}
                            >
                                Cancel
                            </button>

                            <button
                                className="confirm-delete"
                                onClick={deleteStudent}
                            >
                                Yes, Delete
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default App;