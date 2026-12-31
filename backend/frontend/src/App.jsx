import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API = `${import.meta.env.VITE_API_URL}/api`;

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");

    const [loading, setLoading] = useState(false);

    const [notification, setNotification] = useState({
        show: false,
        message: "",
        type: "success"
    });

    // Customized notification
    const showAlert = (message, type = "success") => {
        setNotification({
            show: true,
            message,
            type
        });

        setTimeout(() => {
            setNotification(prev => ({
                ...prev,
                show: false
            }));
        }, 3500);
    };

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        setLoading(true);

        try {
            const response = await axios.post(
                `${API}/login`,
                { username, password }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);

            showAlert("Welcome! Login successful.", "success");

            await fetchStudents(receivedToken);

        } catch (error) {
            showAlert(
                error.response?.data?.message || "Login failed!",
                "error"
            );
        } finally {
            setLoading(false);
        }
    };

    // Fetch students
    const fetchStudents = async (jwtToken = token) => {
        setLoading(true);

        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students);

        } catch (error) {
            showAlert(
                error.response?.data?.message ||
                "Unable to fetch students!",
                "error"
            );
        } finally {
            setLoading(false);
        }
    };

    // Automatically fetch students after login
    useEffect(() => {
        if (token) {
            fetchStudents(token);
        }
    }, []);

    // Add student
    const addStudent = async (e) => {
        e.preventDefault();

        setLoading(true);

        try {
            await axios.post(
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

            setName("");
            setCourse("");

            showAlert(
                "Student added successfully!",
                "success"
            );

            await fetchStudents();

        } catch (error) {
            if (error.response?.status === 409) {
                showAlert(
                    "Duplicate student! This name and course already exist.",
                    "error"
                );
            } else {
                showAlert(
                    error.response?.data?.message ||
                    "Unable to add student!",
                    "error"
                );
            }
        } finally {
            setLoading(false);
        }
    };

    // Delete student
    const deleteStudent = async (id) => {
        if (!window.confirm("Are you sure you want to delete this student?")) {
            return;
        }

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

            showAlert(
                "Student deleted successfully!",
                "success"
            );

        } catch (error) {
            showAlert(
                error.response?.data?.message ||
                "Delete failed!",
                "error"
            );
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setStudents([]);

        showAlert("Logged out successfully!", "success");
    };

    return (
        <div className="app-wrapper">

            {/* Notification */}
            {notification.show && (
                <div className={`toast ${notification.type}`}>
                    <span className="toast-icon">
                        {notification.type === "success" ? "✓" : "!"}
                    </span>

                    <span>{notification.message}</span>

                    <button
                        className="toast-close"
                        onClick={() =>
                            setNotification(prev => ({
                                ...prev,
                                show: false
                            }))
                        }
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="container">

                <header className="header">
                    <div>
                        <h1>🎓 Secure Student Management</h1>
                        <p>Smart. Simple. Secure Student Administration.</p>
                    </div>

                    <span className="security-badge">
                        🔒 JWT Protected
                    </span>
                </header>

                {!token ? (

                    <section className="login-card">

                        <h2>Welcome Back!</h2>

                        <p className="subtitle">
                            Login to access your student dashboard.
                        </p>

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
                                type="submit"
                                className="primary-btn"
                                disabled={loading}
                            >
                                {loading ? "Logging in..." : "Login →"}
                            </button>

                        </form>

                    </section>

                ) : (

                    <main className="dashboard">

                        <div className="dashboard-heading">
                            <div>
                                <h2>Student Dashboard</h2>
                                <p>Manage your students efficiently.</p>
                            </div>

                            <button
                                className="logout-btn"
                                onClick={logout}
                            >
                                Logout ↗
                            </button>
                        </div>

                        <div className="stats-container">

                            <div className="stat-card">
                                <span>👨‍🎓</span>
                                <h3>{students.length}</h3>
                                <p>Total Students</p>
                            </div>

                            <div className="stat-card">
                                <span>🔐</span>
                                <h3>Active</h3>
                                <p>Authentication Status</p>
                            </div>

                            <div className="stat-card">
                                <span>📚</span>
                                <h3>{new Set(students.map(s => s.course)).size}</h3>
                                <p>Available Courses</p>
                            </div>

                        </div>

                        <section className="form-card">

                            <h3>➕ Add New Student</h3>

                            <form onSubmit={addStudent}>

                                <input
                                    type="text"
                                    placeholder="Enter student name"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    required
                                />

                                <input
                                    type="text"
                                    placeholder="Enter course name"
                                    value={course}
                                    onChange={e => setCourse(e.target.value)}
                                    required
                                />

                                <button
                                    type="submit"
                                    className="primary-btn"
                                    disabled={loading}
                                >
                                    {loading ? "Processing..." : "Add Student"}
                                </button>

                            </form>

                        </section>

                        <section className="table-card">

                            <div className="table-heading">
                                <h3>📋 Student Records</h3>

                                <button
                                    className="refresh-btn"
                                    onClick={() => fetchStudents()}
                                    disabled={loading}
                                >
                                    ↻ Refresh
                                </button>
                            </div>

                            {loading ? (

                                <div className="loader-container">
                                    <div className="loader"></div>
                                    <p>Loading student records...</p>
                                </div>

                            ) : (

                                <div className="table-responsive">

                                    <table>

                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Student Name</th>
                                                <th>Course</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {students.length > 0 ? (

                                                students.map(student => (

                                                    <tr key={student.id}>

                                                        <td>{student.id}</td>

                                                        <td>{student.name}</td>

                                                        <td>{student.course}</td>

                                                        <td>
                                                            <span className="active-status">
                                                                Active
                                                            </span>
                                                        </td>

                                                        <td>
                                                            <button
                                                                className="delete-btn"
                                                                onClick={() =>
                                                                    deleteStudent(student.id)
                                                                }
                                                            >
                                                                Delete
                                                            </button>
                                                        </td>

                                                    </tr>

                                                ))

                                            ) : (

                                                <tr>
                                                    <td colSpan="5" className="empty-message">
                                                        No students found.
                                                    </td>
                                                </tr>

                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                        <footer>
                            <p>© 2026 Secure Student Management System | All Rights Reserved</p>
                        </footer>

                    </main>

                )}

            </div>
        </div>
    );
}

export default App;