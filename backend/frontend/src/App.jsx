import React, { useState } from "react";
import axios from "axios";
import "./App.css";

const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const API = `${BASE_URL}/api`;

const api = axios.create({
    timeout: 120000
});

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

    // Custom popup state
    const [popup, setPopup] = useState({
        show: false,
        type: "success",
        title: "",
        message: "",
        confirmAction: null
    });

    // Display custom popup
    const showPopup = (type, title, message, confirmAction = null) => {

        setPopup({
            show: true,
            type,
            title,
            message,
            confirmAction
        });

    };

    // Close popup
    const closePopup = () => {

        setPopup({
            show: false,
            type: "success",
            title: "",
            message: "",
            confirmAction: null
        });

    };

    // Error message handler
    const getErrorMessage = (error, defaultMessage) => {

        if (error.code === "ECONNABORTED") {
            return "Server is taking too long to respond. Please try again.";
        }

        if (!error.response) {
            return "Unable to connect to the server. Please check your connection.";
        }

        return error.response.data?.message || defaultMessage;

    };

    // LOGIN
    const handleLogin = async (e) => {

        e.preventDefault();

        setLoading(true);

        try {

            const response = await api.post(
                `${API}/login`,
                {
                    username: username.trim(),
                    password
                }
            );

            const receivedToken = response.data.token;

            if (!receivedToken) {
                throw new Error("Authentication token not received.");
            }

            localStorage.setItem("token", receivedToken);

            setToken(receivedToken);
            setPassword("");

            showPopup(
                "success",
                "Login Successful!",
                "Welcome to Secure Student Management. You are now logged in successfully."
            );

            await fetchStudents(receivedToken);

        } catch (error) {

            showPopup(
                "error",
                "Login Failed!",
                getErrorMessage(error, "Invalid username or password.")
            );

        } finally {

            setLoading(false);

        }

    };

    // FETCH STUDENTS
    const fetchStudents = async (jwtToken = token) => {

        try {

            const response = await api.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students);

            return true;

        } catch (error) {

            showPopup(
                "error",
                "Unable to Fetch Students!",
                getErrorMessage(error, "Something went wrong.")
            );

            if (
                error.response?.status === 401 ||
                error.response?.status === 403
            ) {

                localStorage.removeItem("token");

                setToken("");
                setStudents([]);

            }

            return false;

        }

    };

    // ADD STUDENT
    const addStudent = async (e) => {

        e.preventDefault();

        try {

            await api.post(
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

            showPopup(
                "success",
                "Student Added Successfully!",
                `${name.trim()} has been successfully added to the student list.`
            );

            await fetchStudents();

        } catch (error) {

            if (error.response?.status === 409) {

                showPopup(
                    "error",
                    "Duplicate Student Detected!",
                    "A student with the same name and course already exists. Please enter different student details."
                );

            } else {

                showPopup(
                    "error",
                    "Unable to Add Student!",
                    getErrorMessage(error, "Please try again.")
                );

            }

        }

    };

    // DELETE STUDENT
    const deleteStudent = async (id) => {

        const student = students.find(s => s.id === id);

        showPopup(
            "confirm",
            "Confirm Deletion",
            `Are you sure you want to delete ${student?.name || "this student"}?`,
            async () => {

                closePopup();

                try {

                    await api.delete(
                        `${API}/students/${id}`,
                        {
                            headers: {
                                Authorization: `Bearer ${token}`
                            }
                        }
                    );

                    await fetchStudents();

                    showPopup(
                        "success",
                        "Student Deleted!",
                        "The student has been successfully removed from the student list."
                    );

                } catch (error) {

                    showPopup(
                        "error",
                        "Deletion Failed!",
                        getErrorMessage(error, "Unable to delete student.")
                    );

                }

            }
        );

    };

    // LOGOUT
    const logout = () => {

        localStorage.removeItem("token");

        setToken("");
        setStudents([]);
        setUsername("");
        setPassword("");

        showPopup(
            "success",
            "Logged Out Successfully!",
            "You have been safely logged out of Secure Student Management."
        );

    };

    // POPUP ICON
    const getPopupIcon = () => {

        if (popup.type === "success") return "✓";

        if (popup.type === "error") return "✕";

        if (popup.type === "confirm") return "?";

        return "i";

    };

    return (

        <div className="container">

            <h1>Secure Student Management</h1>

            {!token ? (

                <form onSubmit={handleLogin} className="login">

                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit" disabled={loading}>

                        {loading ? "Connecting..." : "Login"}

                    </button>

                </form>

            ) : (

                <div>

                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>
                        Logout
                    </button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    <form onSubmit={addStudent} className="add-form">

                        <h3>Add New Student</h3>

                        <input
                            type="text"
                            placeholder="Student Name"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                        />

                        <input
                            type="text"
                            placeholder="Course"
                            value={course}
                            onChange={e => setCourse(e.target.value)}
                            required
                        />

                        <button type="submit">
                            Add Student
                        </button>

                    </form>

                    <h3>Student List</h3>

                    <table>

                        <thead>

                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>

                        </thead>

                        <tbody>

                            {students.map(student => (

                                <tr key={student.id}>

                                    <td>{student.id}</td>

                                    <td>{student.name}</td>

                                    <td>{student.course}</td>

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

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

            {/* CUSTOM POPUP */}

            {popup.show && (

                <div className="popup-overlay">

                    <div className={`popup-box ${popup.type}`}>

                        <button
                            className="popup-close"
                            onClick={closePopup}
                        >
                            ×
                        </button>

                        <div className="popup-icon">

                            {getPopupIcon()}

                        </div>

                        <h2>{popup.title}</h2>

                        <p>{popup.message}</p>

                        {popup.type === "confirm" ? (

                            <div className="popup-actions">

                                <button
                                    className="cancel-btn"
                                    onClick={closePopup}
                                >
                                    Cancel
                                </button>

                                <button
                                    className="confirm-btn"
                                    onClick={popup.confirmAction}
                                >
                                    Yes, Delete
                                </button>

                            </div>

                        ) : (

                            <button
                                className="popup-ok"
                                onClick={closePopup}
                            >
                                OK
                            </button>

                        )}

                    </div>

                </div>

            )}

        </div>

    );

}

export default App;