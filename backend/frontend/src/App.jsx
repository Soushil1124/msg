import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
    LayoutDashboard,
    Users,
    BookOpen,
    Settings,
    LogOut,
    Plus,
    Search,
    Edit,
    Trash2,
    Download,
    Moon,
    Sun,
    Menu,
    X,
    RefreshCw,
    Upload,
    GraduationCap,
    TrendingUp,
    Bell
} from "lucide-react";

import "./App.css";

const API = `${import.meta.env.VITE_API_URL?.replace(/\/$/, "")}/api`;

function App() {

    const [token, setToken] = useState(localStorage.getItem("token"));
    const [username, setUsername] = useState(localStorage.getItem("username") || "Admin");

    const [students, setStudents] = useState([]);

    const [name, setName] = useState("");
    const [course, setCourse] = useState("");

    const [editingId, setEditingId] = useState(null);

    const [search, setSearch] = useState("");
    const [filterCourse, setFilterCourse] = useState("All");

    const [page, setPage] = useState(1);
    const pageSize = 6;

    const [darkMode, setDarkMode] = useState(
        localStorage.getItem("darkMode") === "true"
    );

    const [sidebarOpen, setSidebarOpen] = useState(true);

    const [notification, setNotification] = useState(null);
    const [deleteId, setDeleteId] = useState(null);

    const [loading, setLoading] = useState(false);

    const [loginData, setLoginData] = useState({
        username: "",
        password: ""
    });

    const [activeTab, setActiveTab] = useState("Dashboard");

    const [showProfile, setShowProfile] = useState(false);

    const [selectedFile, setSelectedFile] = useState(null);

    const showAlert = (message, type = "success") => {

        setNotification({ message, type });

        setTimeout(() => {
            setNotification(null);
        }, 3500);

    };

    // Dark mode
    useEffect(() => {

        document.body.classList.toggle("dark-mode", darkMode);

        localStorage.setItem("darkMode", darkMode);

    }, [darkMode]);

    // API configuration
    const authConfig = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    // Fetch students
    const fetchStudents = async () => {

        if (!token) return;

        try {

            setLoading(true);

            const response = await axios.get(
                `${API}/students`,
                authConfig
            );

            setStudents(response.data.students || []);

        } catch (error) {

            if (error.response?.status === 401 ||
                error.response?.status === 403) {

                logout();

            } else {

                showAlert("Unable to load student records", "error");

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

    // Login
    const handleLogin = async (e) => {

        e.preventDefault();

        try {

            const response = await axios.post(
                `${API}/login`,
                loginData
            );

            localStorage.setItem("token", response.data.token);
            localStorage.setItem("username", response.data.username);

            setToken(response.data.token);
            setUsername(response.data.username);

            showAlert("Welcome back!");

        } catch (error) {

            showAlert(
                error.response?.data?.message || "Login failed",
                "error"
            );

        }

    };

    // Logout
    const logout = () => {

        localStorage.removeItem("token");
        localStorage.removeItem("username");

        setToken(null);
        setStudents([]);

        setLoginData({
            username: "",
            password: ""
        });

        showAlert("Logged out successfully");

    };

    // Add / Update student
    const saveStudent = async (e) => {

        e.preventDefault();

        if (!name.trim() || !course.trim()) {
            showAlert("Please fill in all fields", "error");
            return;
        }

        try {

            if (editingId) {

                await axios.put(
                    `${API}/students/${editingId}`,
                    { name, course },
                    authConfig
                );

                showAlert("Student updated successfully");

            } else {

                await axios.post(
                    `${API}/students`,
                    { name, course },
                    authConfig
                );

                showAlert("Student added successfully");

            }

            setName("");
            setCourse("");
            setEditingId(null);

            fetchStudents();

        } catch (error) {

            showAlert(
                error.response?.data?.message || "Operation failed",
                "error"
            );

        }

    };

    // Edit student
    const editStudent = (student) => {

        setEditingId(student.id);

        setName(student.name);
        setCourse(student.course);

        setActiveTab("Students");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };

    // Delete student
    const deleteStudent = async () => {

        try {

            await axios.delete(
                `${API}/students/${deleteId}`,
                authConfig
            );

            setStudents(prev =>
                prev.filter(student => student.id !== deleteId)
            );

            showAlert("Student deleted successfully");

        } catch {

            showAlert("Unable to delete student", "error");

        } finally {

            setDeleteId(null);

        }

    };

    // CSV Export
    const exportCSV = () => {

        if (students.length === 0) {
            showAlert("No records available to export", "error");
            return;
        }

        const rows = [
            ["ID", "Student Name", "Course", "Registration Date"],
            ...students.map(student => [
                student.id,
                student.name,
                student.course,
                student.createdAt || ""
            ])
        ];

        const csv = rows.map(row =>
            row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "student_records.csv";

        link.click();

        URL.revokeObjectURL(url);

        showAlert("CSV downloaded successfully");

    };

    // CSV Import
    const importCSV = async () => {

        if (!selectedFile) {
            showAlert("Please select a CSV file", "error");
            return;
        }

        try {

            const text = await selectedFile.text();

            const lines = text.split(/\r?\n/).filter(Boolean);

            const records = lines.slice(1).map(line => {

                const columns = line.split(",").map(value =>
                    value.trim().replace(/^"|"$/g, "")
                );

                return {
                    name: columns[0],
                    course: columns[1]
                };

            }).filter(student => student.name && student.course);

            if (!records.length) {
                showAlert("No valid student records found", "error");
                return;
            }

            const response = await axios.post(
                `${API}/students/bulk`,
                { students: records },
                authConfig
            );

            showAlert(
                `${response.data.added} added, ${response.data.skipped} skipped`
            );

            setSelectedFile(null);

            fetchStudents();

        } catch {

            showAlert("CSV import failed", "error");

        }

    };

    // Unique courses
    const courses = useMemo(() => {

        return [...new Set(students.map(s => s.course))];

    }, [students]);

    // Search and filter
    const filteredStudents = useMemo(() => {

        return students.filter(student => {

            const matchesSearch =
                student.name.toLowerCase().includes(search.toLowerCase()) ||
                student.course.toLowerCase().includes(search.toLowerCase());

            const matchesCourse =
                filterCourse === "All" ||
                student.course === filterCourse;

            return matchesSearch && matchesCourse;

        });

    }, [students, search, filterCourse]);

    // Pagination
    const totalPages = Math.ceil(filteredStudents.length / pageSize);

    const displayedStudents = filteredStudents.slice(
        (page - 1) * pageSize,
        page * pageSize
    );

    useEffect(() => {
        setPage(1);
    }, [search, filterCourse]);

    // Course statistics
    const courseStats = courses.map(courseName => ({
        name: courseName,
        count: students.filter(s => s.course === courseName).length
    }));

    if (!token) {

        return (

            <div className="login-page">

                <div className="login-card">

                    <div className="login-logo">
                        <GraduationCap size={40} />
                    </div>

                    <h1>StudentHub</h1>

                    <p>Secure Student Management System</p>

                    <form onSubmit={handleLogin}>

                        <label>Username</label>

                        <input
                            type="text"
                            placeholder="Enter username"
                            value={loginData.username}
                            onChange={e =>
                                setLoginData({
                                    ...loginData,
                                    username: e.target.value
                                })
                            }
                            required
                        />

                        <label>Password</label>

                        <input
                            type="password"
                            placeholder="Enter password"
                            value={loginData.password}
                            onChange={e =>
                                setLoginData({
                                    ...loginData,
                                    password: e.target.value
                                })
                            }
                            required
                        />

                        <button className="login-button">
                            Sign In
                        </button>

                    </form>

                    <div className="demo-login">
                        Demo: admin / admin123
                    </div>

                </div>

                {notification && (
                    <div className={`toast ${notification.type}`}>
                        {notification.message}
                    </div>
                )}

            </div>

        );

    }

    return (

        <div className="app-layout">

            {/* Sidebar */}

            <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>

                <div className="brand">

                    <GraduationCap size={30} />

                    {sidebarOpen && <span>StudentHub</span>}

                </div>

                <div className="nav-section">

                    <small>MENU</small>

                    <button
                        className={activeTab === "Dashboard" ? "active" : ""}
                        onClick={() => setActiveTab("Dashboard")}
                    >
                        <LayoutDashboard size={19} />
                        {sidebarOpen && "Dashboard"}
                    </button>

                    <button
                        className={activeTab === "Students" ? "active" : ""}
                        onClick={() => setActiveTab("Students")}
                    >
                        <Users size={19} />
                        {sidebarOpen && "Students"}
                    </button>

                    <button
                        className={activeTab === "Analytics" ? "active" : ""}
                        onClick={() => setActiveTab("Analytics")}
                    >
                        <TrendingUp size={19} />
                        {sidebarOpen && "Analytics"}
                    </button>

                    <button
                        className={activeTab === "Settings" ? "active" : ""}
                        onClick={() => setActiveTab("Settings")}
                    >
                        <Settings size={19} />
                        {sidebarOpen && "Settings"}
                    </button>

                </div>

                <div className="sidebar-bottom">

                    <button onClick={logout}>
                        <LogOut size={19} />
                        {sidebarOpen && "Logout"}
                    </button>

                </div>

            </aside>

            {/* Main content */}

            <main className="main-content">

                {/* Topbar */}

                <header className="topbar">

                    <button
                        className="icon-button"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? <X /> : <Menu />}
                    </button>

                    <div className="topbar-title">
                        <h2>{activeTab}</h2>
                        <span>Welcome to your workspace</span>
                    </div>

                    <div className="topbar-actions">

                        <button
                            className="icon-button"
                            onClick={() => setDarkMode(!darkMode)}
                        >
                            {darkMode ? <Sun /> : <Moon />}
                        </button>

                        <button className="icon-button">
                            <Bell />
                        </button>

                        <div
                            className="profile"
                            onClick={() => setShowProfile(!showProfile)}
                        >

                            <div className="avatar">
                                {username.charAt(0).toUpperCase()}
                            </div>

                            <span>{username}</span>

                        </div>

                        {showProfile && (
                            <div className="profile-dropdown">
                                <strong>{username}</strong>
                                <span>Administrator</span>
                                <button onClick={logout}>Sign out</button>
                            </div>
                        )}

                    </div>

                </header>

                <div className="page-content">

                    {/* Dashboard */}

                    {activeTab === "Dashboard" && (

                        <>

                            <section className="welcome-banner">

                                <div>
                                    <h1>Welcome back, {username}! 👋</h1>

                                    <p>
                                        Manage your student records and monitor
                                        your institution's performance.
                                    </p>
                                </div>

                                <GraduationCap size={90} />

                            </section>

                            <section className="stats-grid">

                                <div className="stat-card">

                                    <div className="stat-icon blue">
                                        <Users />
                                    </div>

                                    <div>
                                        <span>Total Students</span>
                                        <h2>{students.length}</h2>
                                    </div>

                                </div>

                                <div className="stat-card">

                                    <div className="stat-icon purple">
                                        <BookOpen />
                                    </div>

                                    <div>
                                        <span>Total Courses</span>
                                        <h2>{courses.length}</h2>
                                    </div>

                                </div>

                                <div className="stat-card">

                                    <div className="stat-icon green">
                                        <TrendingUp />
                                    </div>

                                    <div>
                                        <span>System Status</span>
                                        <h2 className="status-text">Active</h2>
                                    </div>

                                </div>

                                <div className="stat-card">

                                    <div className="stat-icon orange">
                                        <GraduationCap />
                                    </div>

                                    <div>
                                        <span>Filtered Records</span>
                                        <h2>{filteredStudents.length}</h2>
                                    </div>

                                </div>

                            </section>

                            <section className="content-card">

                                <div className="section-heading">

                                    <div>
                                        <h2>Recent Students</h2>
                                        <p>Latest registered student records</p>
                                    </div>

                                    <button
                                        className="primary-button"
                                        onClick={() => setActiveTab("Students")}
                                    >
                                        <Plus size={17} />
                                        Manage Students
                                    </button>

                                </div>

                                <StudentTable
                                    students={students.slice(-5).reverse()}
                                    onEdit={editStudent}
                                    onDelete={setDeleteId}
                                />

                            </section>

                        </>

                    )}

                    {/* Students */}

                    {activeTab === "Students" && (

                        <>

                            <div className="page-heading">

                                <div>
                                    <h1>Student Management</h1>
                                    <p>Add, update and manage student records.</p>
                                </div>

                                <button
                                    className="secondary-button"
                                    onClick={fetchStudents}
                                >
                                    <RefreshCw size={17} />
                                    Refresh
                                </button>

                            </div>

                            <section className="content-card">

                                <h2>
                                    {editingId ? "Edit Student" : "Add New Student"}
                                </h2>

                                <form
                                    className="student-form"
                                    onSubmit={saveStudent}
                                >

                                    <input
                                        type="text"
                                        placeholder="Student name"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                    />

                                    <input
                                        type="text"
                                        placeholder="Course"
                                        value={course}
                                        onChange={e => setCourse(e.target.value)}
                                    />

                                    <button className="primary-button">
                                        <Plus size={17} />
                                        {editingId ? "Update Student" : "Add Student"}
                                    </button>

                                    {editingId && (
                                        <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={() => {
                                                setEditingId(null);
                                                setName("");
                                                setCourse("");
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    )}

                                </form>

                            </section>

                            <section className="content-card">

                                <div className="section-heading">

                                    <div>
                                        <h2>Student Records</h2>
                                        <p>
                                            {filteredStudents.length} records found
                                        </p>
                                    </div>

                                    <button
                                        className="secondary-button"
                                        onClick={exportCSV}
                                    >
                                        <Download size={17} />
                                        Export CSV
                                    </button>

                                </div>

                                <div className="filter-row">

                                    <div className="search-box">

                                        <Search size={18} />

                                        <input
                                            type="text"
                                            placeholder="Search students..."
                                            value={search}
                                            onChange={e => setSearch(e.target.value)}
                                        />

                                    </div>

                                    <select
                                        value={filterCourse}
                                        onChange={e => setFilterCourse(e.target.value)}
                                    >

                                        <option value="All">All Courses</option>

                                        {courses.map(c => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}

                                    </select>

                                </div>

                                <StudentTable
                                    students={displayedStudents}
                                    onEdit={editStudent}
                                    onDelete={setDeleteId}
                                    loading={loading}
                                />

                                <div className="pagination">

                                    <button
                                        disabled={page <= 1}
                                        onClick={() => setPage(page - 1)}
                                    >
                                        Previous
                                    </button>

                                    <span>
                                        Page {page} of {Math.max(totalPages, 1)}
                                    </span>

                                    <button
                                        disabled={page >= totalPages}
                                        onClick={() => setPage(page + 1)}
                                    >
                                        Next
                                    </button>

                                </div>

                            </section>

                            <section className="content-card">

                                <h2>Bulk Student Import</h2>

                                <p className="muted">
                                    Upload a CSV file containing student names and courses.
                                    The first two columns should be Name and Course.
                                </p>

                                <div className="import-row">

                                    <input
                                        type="file"
                                        accept=".csv"
                                        onChange={e =>
                                            setSelectedFile(e.target.files[0])
                                        }
                                    />

                                    <button
                                        className="primary-button"
                                        onClick={importCSV}
                                    >
                                        <Upload size={17} />
                                        Import CSV
                                    </button>

                                </div>

                            </section>

                        </>

                    )}

                    {/* Analytics */}

                    {activeTab === "Analytics" && (

                        <>

                            <div className="page-heading">
                                <div>
                                    <h1>Analytics Overview</h1>
                                    <p>Understand your student distribution.</p>
                                </div>
                            </div>

                            <section className="stats-grid">

                                <div className="stat-card">
                                    <div className="stat-icon blue">
                                        <Users />
                                    </div>
                                    <div>
                                        <span>Total Students</span>
                                        <h2>{students.length}</h2>
                                    </div>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-icon purple">
                                        <BookOpen />
                                    </div>
                                    <div>
                                        <span>Available Courses</span>
                                        <h2>{courses.length}</h2>
                                    </div>
                                </div>

                            </section>

                            <section className="content-card">

                                <h2>Course Distribution</h2>

                                {courseStats.length === 0 ? (

                                    <p className="muted">
                                        No student data available.
                                    </p>

                                ) : (

                                    courseStats.map(item => {

                                        const percentage =
                                            students.length
                                                ? item.count / students.length * 100
                                                : 0;

                                        return (

                                            <div className="chart-item" key={item.name}>

                                                <div className="chart-label">
                                                    <span>{item.name}</span>
                                                    <strong>
                                                        {item.count} students
                                                    </strong>
                                                </div>

                                                <div className="chart-track">

                                                    <div
                                                        className="chart-fill"
                                                        style={{
                                                            width: `${percentage}%`
                                                        }}
                                                    />

                                                </div>

                                            </div>

                                        );

                                    })

                                )}

                            </section>

                        </>

                    )}

                    {/* Settings */}

                    {activeTab === "Settings" && (

                        <section className="content-card settings-card">

                            <h1>Settings</h1>

                            <p>Customize your StudentHub experience.</p>

                            <div className="setting-row">

                                <div>
                                    <h3>Dark Mode</h3>
                                    <span>Change dashboard appearance</span>
                                </div>

                                <button
                                    className="primary-button"
                                    onClick={() => setDarkMode(!darkMode)}
                                >
                                    {darkMode ? "Enable Light Mode" : "Enable Dark Mode"}
                                </button>

                            </div>

                            <div className="setting-row">

                                <div>
                                    <h3>Export Records</h3>
                                    <span>Download all student records</span>
                                </div>

                                <button
                                    className="secondary-button"
                                    onClick={exportCSV}
                                >
                                    <Download size={17} />
                                    Export
                                </button>

                            </div>

                            <div className="setting-row">

                                <div>
                                    <h3>Logout</h3>
                                    <span>End your current session</span>
                                </div>

                                <button
                                    className="danger-button"
                                    onClick={logout}
                                >
                                    <LogOut size={17} />
                                    Logout
                                </button>

                            </div>

                        </section>

                    )}

                    <footer className="footer">
                        © 2026 StudentHub. Secure Student Management System.
                    </footer>

                </div>

            </main>

            {/* Notifications */}

            {notification && (

                <div className={`toast ${notification.type}`}>
                    <span>{notification.type === "success" ? "✓" : "!"}</span>
                    {notification.message}
                </div>

            )}

            {/* Delete confirmation */}

            {deleteId !== null && (

                <div className="modal-overlay">

                    <div className="confirm-modal">

                        <div className="delete-icon">
                            <Trash2 size={27} />
                        </div>

                        <h2>Delete Student?</h2>

                        <p>
                            Are you sure you want to delete this student?
                            This action cannot be undone.
                        </p>

                        <div className="modal-actions">

                            <button
                                className="secondary-button"
                                onClick={() => setDeleteId(null)}
                            >
                                Cancel
                            </button>

                            <button
                                className="danger-button"
                                onClick={deleteStudent}
                            >
                                Delete
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

// Student table component
function StudentTable({ students, onEdit, onDelete, loading }) {

    if (loading) {
        return <div className="empty-state">Loading records...</div>;
    }

    if (!students.length) {
        return <div className="empty-state">No student records found.</div>;
    }

    return (

        <div className="table-wrapper">

            <table>

                <thead>

                    <tr>
                        <th>ID</th>
                        <th>Student Name</th>
                        <th>Course</th>
                        <th>Registration Date</th>
                        <th>Actions</th>
                    </tr>

                </thead>

                <tbody>

                    {students.map(student => (

                        <tr key={student.id}>

                            <td>#{student.id}</td>

                            <td>
                                <div className="student-cell">

                                    <div className="student-avatar">
                                        {student.name.charAt(0).toUpperCase()}
                                    </div>

                                    {student.name}

                                </div>
                            </td>

                            <td>
                                <span className="course-badge">
                                    {student.course}
                                </span>
                            </td>

                            <td>
                                {student.createdAt
                                    ? new Date(student.createdAt).toLocaleDateString()
                                    : "—"}
                            </td>

                            <td>

                                <div className="action-buttons">

                                    <button
                                        className="edit-button"
                                        onClick={() => onEdit(student)}
                                        title="Edit student"
                                    >
                                        <Edit size={17} />
                                    </button>

                                    <button
                                        className="delete-button"
                                        onClick={() => onDelete(student.id)}
                                        title="Delete student"
                                    >
                                        <Trash2 size={17} />
                                    </button>

                                </div>

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}

export default App;