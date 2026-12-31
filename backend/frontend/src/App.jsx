```jsx
import React, { useState, useEffect } from "react";
import axios from "axios";

import {
    GraduationCap,
    LayoutDashboard,
    Users,
    BookOpen,
    Settings,
    LogOut,
    Menu,
    Search,
    Plus,
    Trash2,
    Eye,
    EyeOff,
    ShieldCheck,
    User,
    ChevronRight,
    Bell,
    Moon,
    Sun,
    Download,
    Activity,
    X,
    RefreshCw,
    Sparkles,
    TrendingUp,
    Database,
    LockKeyhole,
    MoreVertical
} from "lucide-react";

import "./App.css";

const API = `${
    (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "")
}/api`;

function App() {

    // LOGIN STATES

    const [loginData, setLoginData] = useState({
        username: "",
        password: ""
    });

    const [token, setToken] = useState(
        localStorage.getItem("token")
    );

    const [showPassword, setShowPassword] = useState(false);
    const [loginLoading, setLoginLoading] = useState(false);

    // DASHBOARD STATES

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");

    const [loading, setLoading] = useState(false);
    const [adding, setAdding] = useState(false);

    const [search, setSearch] = useState("");
    const [activeTab, setActiveTab] = useState("Dashboard");

    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [mobileMenu, setMobileMenu] = useState(false);

    const [darkMode, setDarkMode] = useState(
        localStorage.getItem("darkMode") === "true"
    );

    const [profileOpen, setProfileOpen] = useState(false);

    // NOTIFICATION AND DELETE STATES

    const [notification, setNotification] = useState(null);
    const [deleteId, setDeleteId] = useState(null);

    // PAGINATION

    const [currentPage, setCurrentPage] = useState(1);
    const recordsPerPage = 6;

    // NOTIFICATION

    const showAlert = (message, type = "success") => {
        setNotification({ message, type });
    };

    useEffect(() => {
        if (notification) {
            const timer = setTimeout(() => {
                setNotification(null);
            }, 3500);

            return () => clearTimeout(timer);
        }
    }, [notification]);

    // DARK MODE

    useEffect(() => {
        document.body.classList.toggle("dark-mode", darkMode);
        localStorage.setItem("darkMode", darkMode);
    }, [darkMode]);

    // FETCH STUDENTS

    const fetchStudents = async () => {

        if (!token) return;

        setLoading(true);

        try {

            const response = await axios.get(`${API}/students`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setStudents(response.data.students || []);

        } catch (error) {

            if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {
                logout();
                showAlert("Session expired. Please login again.", "error");
            } else {
                showAlert("Unable to load student records.", "error");
            }

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchStudents();
        }
        // Fetch when the authentication token changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // LOGIN

    const handleLogin = async (e) => {

        e.preventDefault();

        setLoginLoading(true);

        try {

            const response = await axios.post(`${API}/login`, {
                username: loginData.username,
                password: loginData.password
            });

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);

            setToken(receivedToken);

            setLoginData({
                username: "",
                password: ""
            });

            showAlert("Welcome to StudentHub!");

        } catch (error) {

            showAlert(
                error.response?.data?.message || "Invalid username or password.",
                "error"
            );

        } finally {
            setLoginLoading(false);
        }
    };

    // LOGOUT

    const logout = () => {

        localStorage.removeItem("token");

        setToken(null);
        setStudents([]);
        setActiveTab("Dashboard");
        setMobileMenu(false);
        setProfileOpen(false);

        showAlert("You have been logged out successfully.");

    };

    // ADD STUDENT

    const addStudent = async (e) => {

        e.preventDefault();

        if (!name.trim() || !course.trim()) {
            showAlert("Please enter student name and course.", "error");
            return;
        }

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

            setStudents((previous) => [
                ...previous,
                response.data.student
            ]);

            setName("");
            setCourse("");

            setCurrentPage(1);

            showAlert("Student added successfully!");

        } catch (error) {

            showAlert(
                error.response?.data?.message || "Unable to add student.",
                "error"
            );

        } finally {
            setAdding(false);
        }
    };

    // DELETE STUDENT

    const deleteStudent = async () => {

        if (deleteId === null) return;

        try {

            await axios.delete(
                `${API}/students/${deleteId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setStudents((previous) =>
                previous.filter((student) => student.id !== deleteId)
            );

            showAlert("Student deleted successfully!");

        } catch (error) {

            showAlert(
                error.response?.data?.message || "Unable to delete student.",
                "error"
            );

        } finally {
            setDeleteId(null);
        }
    };

    // FILTER STUDENTS

    const filteredStudents = students.filter((student) => {

        const studentName = student.name || "";
        const studentCourse = student.course || "";

        return (
            studentName.toLowerCase().includes(search.toLowerCase()) ||
            studentCourse.toLowerCase().includes(search.toLowerCase())
        );

    });

    // PAGINATION

    const totalPages = Math.max(
        1,
        Math.ceil(filteredStudents.length / recordsPerPage)
    );

    const startIndex = (currentPage - 1) * recordsPerPage;

    const displayedStudents = filteredStudents.slice(
        startIndex,
        startIndex + recordsPerPage
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [search]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // COURSE STATISTICS

    const courseStats = students.reduce((result, student) => {

        const studentCourse = student.course || "Other";

        result[studentCourse] = (result[studentCourse] || 0) + 1;

        return result;

    }, {});

    const uniqueCourses = Object.keys(courseStats).length;

    const getPercentage = (count) => {
        if (students.length === 0) return 0;

        return Math.round((count / students.length) * 100);
    };

    // EXPORT CSV

    const exportCSV = () => {

        if (students.length === 0) {
            showAlert("There are no student records to export.", "error");
            return;
        }

        const rows = [
            ["ID", "Student Name", "Course"],
            ...students.map((student) => [
                student.id,
                student.name,
                student.course
            ])
        ];

        const csvContent = rows
            .map((row) =>
                row.map((value) =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
                ).join(",")
            )
            .join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "StudentHub_Records.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        showAlert("Student records exported successfully!");

    };

    // NAVIGATION

    const changeTab = (tab) => {

        setActiveTab(tab);
        setMobileMenu(false);
        setProfileOpen(false);

    };

    // LOGIN PAGE

    if (!token) {

        return (

            <div className="login-page">

                <section className="creator-section">

                    <img
                        src="/creator-panel.png"
                        alt="StudentHub creator"
                        className="creator-image"
                    />

                    <div className="creator-overlay">

                        <div className="creator-brand">
                            <GraduationCap size={32} />
                            <span>StudentHub</span>
                        </div>

                        <div className="creator-caption">

                            <span className="creator-tag">
                                <Sparkles size={15} />
                                SMART STUDENT MANAGEMENT
                            </span>

                            <h1>
                                Manage Students.
                                <br />
                                <span>Build Futures.</span>
                            </h1>

                            <p>
                                A smarter way to manage student information,
                                academic records and institutional activities.
                            </p>

                            <div className="creator-credit">
                                <div className="credit-line"></div>
                                <span>DESIGNED & DEVELOPED BY</span>
                                <h3>StudentHub Creator</h3>
                            </div>

                        </div>

                    </div>

                </section>

                <section className="login-section">

                    <div className="login-card">

                        <div className="login-welcome-icon">
                            <GraduationCap size={35} />
                        </div>

                        <span className="login-subtitle">
                            YOUR DIGITAL CAMPUS
                        </span>

                        <h1>Welcome Back!</h1>

                        <p className="login-description">
                            Enter your credentials to access your workspace.
                        </p>

                        <form onSubmit={handleLogin}>

                            <label>Username</label>

                            <div className="login-input-wrapper">

                                <User size={19} />

                                <input
                                    type="text"
                                    placeholder="Enter your username"
                                    value={loginData.username}
                                    onChange={(e) =>
                                        setLoginData({
                                            ...loginData,
                                            username: e.target.value
                                        })
                                    }
                                    required
                                />

                            </div>

                            <label>Password</label>

                            <div className="login-input-wrapper">

                                <LockKeyhole size={19} />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={loginData.password}
                                    onChange={(e) =>
                                        setLoginData({
                                            ...loginData,
                                            password: e.target.value
                                        })
                                    }
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />
                                    }
                                </button>

                            </div>

                            <button
                                type="submit"
                                className="login-button"
                                disabled={loginLoading}
                            >

                                {loginLoading ? (
                                    <>
                                        <span className="button-spinner"></span>
                                        Authenticating...
                                    </>
                                ) : (
                                    <>
                                        Sign In
                                        <ChevronRight size={20} />
                                    </>
                                )}

                            </button>

                        </form>

                        <div className="demo-login">

                            <div className="demo-heading">
                                <ShieldCheck size={17} />
                                Demo Credentials
                            </div>

                            <div className="demo-details">
                                <span>Username: admin</span>
                                <span>Password: admin123</span>
                            </div>

                        </div>

                        <div className="login-security">
                            <span className="security-dot"></span>
                            Protected with JWT Authentication
                        </div>

                        <div className="login-footer">
                            © 2026 StudentHub. All rights reserved.
                        </div>

                    </div>

                </section>

                {notification && (
                    <div className={`toast ${notification.type}`}>
                        {notification.message}
                    </div>
                )}

            </div>

        );
    }

    // DASHBOARD PAGE

    return (

        <div className="app-layout">

            {mobileMenu && (
                <div
                    className="mobile-overlay"
                    onClick={() => setMobileMenu(false)}
                />
            )}

            {/* SIDEBAR */}

            <aside
                className={`sidebar ${
                    sidebarOpen ? "" : "sidebar-closed"
                } ${mobileMenu ? "mobile-visible" : ""}`}
            >

                <div className="brand">
                    <GraduationCap size={30} />
                    {sidebarOpen && <span>StudentHub</span>}
                </div>

                <div className="nav-section">

                    {sidebarOpen && <small>MAIN MENU</small>}

                    <button
                        className={activeTab === "Dashboard" ? "active" : ""}
                        onClick={() => changeTab("Dashboard")}
                    >
                        <LayoutDashboard size={20} />
                        {sidebarOpen && "Dashboard"}
                    </button>

                    <button
                        className={activeTab === "Students" ? "active" : ""}
                        onClick={() => changeTab("Students")}
                    >
                        <Users size={20} />
                        {sidebarOpen && "Students"}
                    </button>

                    <button
                        className={activeTab === "Analytics" ? "active" : ""}
                        onClick={() => changeTab("Analytics")}
                    >
                        <Activity size={20} />
                        {sidebarOpen && "Analytics"}
                    </button>

                    <button
                        className={activeTab === "Settings" ? "active" : ""}
                        onClick={() => changeTab("Settings")}
                    >
                        <Settings size={20} />
                        {sidebarOpen && "Settings"}
                    </button>

                </div>

                <div className="sidebar-bottom">

                    <button onClick={logout}>
                        <LogOut size={20} />
                        {sidebarOpen && "Logout"}
                    </button>

                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="main-content">

                {/* TOPBAR */}

                <header className="topbar">

                    <button
                        className="icon-button menu-toggle"
                        onClick={() => {
                            if (window.innerWidth <= 768) {
                                setMobileMenu(!mobileMenu);
                            } else {
                                setSidebarOpen(!sidebarOpen);
                            }
                        }}
                        aria-label="Toggle sidebar"
                    >
                        <Menu size={21} />
                    </button>

                    <div className="topbar-title">
                        <h2>{activeTab}</h2>
                        <span>Student Management System</span>
                    </div>

                    <div className="topbar-actions">

                        <button
                            className="icon-button"
                            onClick={() => setDarkMode(!darkMode)}
                            aria-label="Toggle dark mode"
                        >
                            {darkMode
                                ? <Sun size={19} />
                                : <Moon size={19} />
                            }
                        </button>

                        <button
                            className="icon-button notification-button"
                            onClick={() =>
                                showAlert("You are all caught up!")
                            }
                            aria-label="Notifications"
                        >
                            <Bell size={19} />
                        </button>

                        <div
                            className="profile"
                            onClick={() => setProfileOpen(!profileOpen)}
                        >

                            <div className="avatar">
                                <User size={19} />
                            </div>

                            <span>Administrator</span>

                            <MoreVertical size={17} />

                        </div>

                        {profileOpen && (

                            <div className="profile-dropdown">

                                <strong>Administrator</strong>
                                <span>System Administrator</span>

                                <button onClick={logout}>
                                    <LogOut size={15} />
                                    Logout
                                </button>

                            </div>

                        )}

                    </div>

                </header>

                <div className="page-content">

                    {/* DASHBOARD */}

                    {activeTab === "Dashboard" && (

                        <>

                            <section className="welcome-banner">

                                <div>
                                    <span className="welcome-label">
                                        OVERVIEW
                                    </span>

                                    <h1>Welcome to StudentHub!</h1>

                                    <p>
                                        Manage your student records and monitor
                                        your institution from one place.
                                    </p>
                                </div>

                                <GraduationCap size={90} />

                            </section>

                            <div className="stats-grid">

                                <div className="stat-card interactive-card">

                                    <div className="stat-icon blue">
                                        <Users size={25} />
                                    </div>

                                    <div>
                                        <span>Total Students</span>
                                        <h2>{students.length}</h2>
                                    </div>

                                </div>

                                <div className="stat-card interactive-card">

                                    <div className="stat-icon purple">
                                        <BookOpen size={25} />
                                    </div>

                                    <div>
                                        <span>Total Courses</span>
                                        <h2>{uniqueCourses}</h2>
                                    </div>

                                </div>

                                <div className="stat-card interactive-card">

                                    <div className="stat-icon green">
                                        <ShieldCheck size={25} />
                                    </div>

                                    <div>
                                        <span>System Status</span>
                                        <h2 className="status-text">Active</h2>
                                    </div>

                                </div>

                                <div className="stat-card interactive-card">

                                    <div className="stat-icon orange">
                                        <TrendingUp size={25} />
                                    </div>

                                    <div>
                                        <span>Registered Records</span>
                                        <h2>{students.length}</h2>
                                    </div>

                                </div>

                            </div>

                            <section className="content-card">

                                <div className="section-heading">

                                    <div>
                                        <h2>Recent Student Records</h2>
                                        <p>Latest student information</p>
                                    </div>

                                    <button
                                        className="secondary-button"
                                        onClick={() => changeTab("Students")}
                                    >
                                        View All
                                        <ChevronRight size={16} />
                                    </button>

                                </div>

                                {loading ? (

                                    <div className="empty-state">
                                        Loading student records...
                                    </div>

                                ) : students.length === 0 ? (

                                    <div className="empty-state">
                                        <Users size={35} />
                                        <p>No student records available.</p>
                                    </div>

                                ) : (

                                    <div className="table-wrapper">

                                        <table>

                                            <thead>
                                                <tr>
                                                    <th>Student</th>
                                                    <th>Course</th>
                                                    <th>ID</th>
                                                </tr>
                                            </thead>

                                            <tbody>

                                                {students.slice(-5).reverse().map(
                                                    (student) => (

                                                        <tr key={student.id}>

                                                            <td>
                                                                <div className="student-cell">
                                                                    <div className="student-avatar">
                                                                        {student.name?.charAt(0).toUpperCase()}
                                                                    </div>
                                                                    {student.name}
                                                                </div>
                                                            </td>

                                                            <td>
                                                                <span className="course-badge">
                                                                    {student.course}
                                                                </span>
                                                            </td>

                                                            <td>{student.id}</td>

                                                        </tr>

                                                    )
                                                )}

                                            </tbody>

                                        </table>

                                    </div>

                                )}

                            </section>

                            <section className="content-card">

                                <div className="section-heading">
                                    <div>
                                        <h2>Course Overview</h2>
                                        <p>Student distribution by course</p>
                                    </div>
                                </div>

                                {Object.entries(courseStats).length === 0 ? (

                                    <div className="empty-state">
                                        No course data available.
                                    </div>

                                ) : (

                                    Object.entries(courseStats).map(
                                        ([courseName, count]) => (

                                            <div className="chart-item" key={courseName}>

                                                <div className="chart-label">
                                                    <strong>{courseName}</strong>
                                                    <span>
                                                        {count} students
                                                    </span>
                                                </div>

                                                <div className="chart-track">
                                                    <div
                                                        className="chart-fill"
                                                        style={{
                                                            width: `${getPercentage(count)}%`
                                                        }}
                                                    />
                                                </div>

                                            </div>

                                        )
                                    )

                                )}

                            </section>

                        </>

                    )}

                    {/* STUDENTS PAGE */}

                    {activeTab === "Students" && (

                        <>

                            <div className="page-heading">

                                <div>
                                    <h1>Student Management</h1>
                                    <p>Add, search and manage student records.</p>
                                </div>

                                <button
                                    className="secondary-button"
                                    onClick={fetchStudents}
                                >
                                    <RefreshCw size={16} />
                                    Refresh
                                </button>

                            </div>

                            <section className="content-card">

                                <div className="section-heading">
                                    <div>
                                        <h2>Add New Student</h2>
                                        <p>Enter the student's details below.</p>
                                    </div>
                                </div>

                                <form
                                    className="student-form"
                                    onSubmit={addStudent}
                                >

                                    <input
                                        type="text"
                                        placeholder="Enter student name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />

                                    <input
                                        type="text"
                                        placeholder="Enter course"
                                        value={course}
                                        onChange={(e) => setCourse(e.target.value)}
                                        required
                                    />

                                    <button
                                        type="submit"
                                        className="primary-button"
                                        disabled={adding}
                                    >
                                        <Plus size={17} />
                                        {adding ? "Adding..." : "Add Student"}
                                    </button>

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
                                        <Download size={16} />
                                        Export CSV
                                    </button>

                                </div>

                                <div className="filter-row">

                                    <div className="search-box">
                                        <Search size={18} />

                                        <input
                                            type="text"
                                            placeholder="Search by name or course..."
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                        />

                                        {search && (
                                            <button
                                                className="clear-search"
                                                onClick={() => setSearch("")}
                                            >
                                                <X size={16} />
                                            </button>
                                        )}

                                    </div>

                                </div>

                                {loading ? (

                                    <div className="empty-state">
                                        Loading records...
                                    </div>

                                ) : (

                                    <div className="table-wrapper">

                                        <table>

                                            <thead>
                                                <tr>
                                                    <th>Student Details</th>
                                                    <th>Course</th>
                                                    <th>Student ID</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>

                                            <tbody>

                                                {displayedStudents.map((student) => (

                                                    <tr key={student.id}>

                                                        <td>
                                                            <div className="student-cell">
                                                                <div className="student-avatar">
                                                                    {student.name?.charAt(0).toUpperCase()}
                                                                </div>

                                                                {student.name}
                                                            </div>
                                                        </td>

                                                        <td>
                                                            <span className="course-badge">
                                                                {student.course}
                                                            </span>
                                                        </td>

                                                        <td>{student.id}</td>

                                                        <td>
                                                            <div className="action-buttons">

                                                                <button
                                                                    className="delete-button"
                                                                    onClick={() =>
                                                                        setDeleteId(student.id)
                                                                    }
                                                                    aria-label="Delete student"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>

                                                            </div>
                                                        </td>

                                                    </tr>

                                                ))}

                                            </tbody>

                                        </table>

                                        {displayedStudents.length === 0 && (
                                            <div className="empty-state">
                                                <Search size={30} />
                                                <p>No matching students found.</p>
                                            </div>
                                        )}

                                    </div>

                                )}

                                <div className="pagination">

                                    <span>
                                        Page {currentPage} of {totalPages}
                                    </span>

                                    <button
                                        disabled={currentPage === 1}
                                        onClick={() =>
                                            setCurrentPage((page) => page - 1)
                                        }
                                    >
                                        Previous
                                    </button>

                                    <button
                                        disabled={currentPage === totalPages}
                                        onClick={() =>
                                            setCurrentPage((page) => page + 1)
                                        }
                                    >
                                        Next
                                    </button>

                                </div>

                            </section>

                        </>

                    )}

                    {/* ANALYTICS PAGE */}

                    {activeTab === "Analytics" && (

                        <>

                            <div className="page-heading">

                                <div>
                                    <h1>Analytics Dashboard</h1>
                                    <p>Insights about student registrations and courses.</p>
                                </div>

                            </div>

                            <div className="stats-grid">

                                <div className="stat-card">
                                    <div className="stat-icon blue">
                                        <Users size={25} />
                                    </div>
                                    <div>
                                        <span>Total Students</span>
                                        <h2>{students.length}</h2>
                                    </div>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-icon purple">
                                        <BookOpen size={25} />
                                    </div>
                                    <div>
                                        <span>Unique Courses</span>
                                        <h2>{uniqueCourses}</h2>
                                    </div>
                                </div>

                            </div>

                            <section className="content-card">

                                <h2>Course Distribution</h2>

                                {Object.entries(courseStats).length === 0 ? (

                                    <div className="empty-state">
                                        No analytics data available yet.
                                    </div>

                                ) : (

                                    Object.entries(courseStats).map(
                                        ([courseName, count]) => (

                                            <div className="chart-item" key={courseName}>

                                                <div className="chart-label">
                                                    <strong>{courseName}</strong>
                                                    <span>
                                                        {count} ({getPercentage(count)}%)
                                                    </span>
                                                </div>

                                                <div className="chart-track">
                                                    <div
                                                        className="chart-fill"
                                                        style={{
                                                            width: `${getPercentage(count)}%`
                                                        }}
                                                    />
                                                </div>

                                            </div>

                                        )
                                    )

                                )}

                            </section>

                        </>

                    )}

                    {/* SETTINGS PAGE */}

                    {activeTab === "Settings" && (

                        <>

                            <div className="page-heading">

                                <div>
                                    <h1>Settings</h1>
                                    <p>Customize your StudentHub experience.</p>
                                </div>

                            </div>

                            <section className="content-card">

                                <h2>Appearance</h2>

                                <div className="setting-row">

                                    <div>
                                        <h3>Dark Mode</h3>
                                        <span>Change the dashboard appearance.</span>
                                    </div>

                                    <button
                                        className="secondary-button"
                                        onClick={() => setDarkMode(!darkMode)}
                                    >
                                        {darkMode
                                            ? <Sun size={17} />
                                            : <Moon size={17} />
                                        }

                                        {darkMode ? "Light Mode" : "Dark Mode"}
                                    </button>

                                </div>

                            </section>

                            <section className="content-card">

                                <h2>Data Management</h2>

                                <div className="setting-row">

                                    <div>
                                        <h3>Export Student Records</h3>
                                        <span>Download student details as a CSV file.</span>
                                    </div>

                                    <button
                                        className="primary-button"
                                        onClick={exportCSV}
                                    >
                                        <Download size={16} />
                                        Export Data
                                    </button>

                                </div>

                                <div className="setting-row">

                                    <div>
                                        <h3>Refresh Records</h3>
                                        <span>Get the latest records from the server.</span>
                                    </div>

                                    <button
                                        className="secondary-button"
                                        onClick={fetchStudents}
                                    >
                                        <RefreshCw size={16} />
                                        Refresh
                                    </button>

                                </div>

                            </section>

                            <section className="content-card">

                                <h2>System Information</h2>

                                <div className="system-info">
                                    <Database size={20} />
                                    <div>
                                        <strong>StudentHub Management System</strong>
                                        <p>JWT-secured student management application.</p>
                                    </div>
                                </div>

                                <div className="system-info">
                                    <ShieldCheck size={20} />
                                    <div>
                                        <strong>Authentication</strong>
                                        <p>JSON Web Token authentication enabled.</p>
                                    </div>
                                </div>

                            </section>

                        </>

                    )}

                </div>

                <footer className="footer">
                    © 2026 StudentHub | Designed for smarter student management.
                </footer>

            </main>

            {/* DELETE CONFIRMATION MODAL */}

            {deleteId !== null && (

                <div
                    className="modal-overlay"
                    onClick={() => setDeleteId(null)}
                >

                    <div
                        className="confirm-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="delete-icon">
                            <Trash2 size={25} />
                        </div>

                        <h2>Delete Student?</h2>

                        <p>
                            Are you sure you want to delete this student record?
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

            {/* NOTIFICATION */}

            {notification && (

                <div className={`toast ${notification.type}`}>
                    <span>{notification.message}</span>

                    <button onClick={() => setNotification(null)}>
                        <X size={16} />
                    </button>
                </div>

            )}

        </div>

    );
}

export default App;
```