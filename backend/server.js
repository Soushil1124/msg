const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors({
origin: [
"http://localhost:5173",
"https://jwt-student-app-nine.vercel.app",
"https://msg-nu-ten.vercel.app"
],
methods: ["GET", "POST", "DELETE", "OPTIONS"],
allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Check environment variables
if (!process.env.JWT_SECRET) {
console.error("ERROR: JWT_SECRET is missing in environment variables.");
process.exit(1);
}

// Demo user store
let users = [];

let students = [
{ id: 1, name: "Ravi", course: "Java Full Stack" },
{ id: 2, name: "Kiran", course: "ReactJS" },
{ id: 3, name: "Suresh", course: "Angular" }
];

// Initialize admin user
async function initializeUser() {

const hashedPassword = await bcrypt.hash("admin123", 10);

users.push({
    id: 1,
    username: "admin",
    password: hashedPassword
});

}

// Health check route
app.get("/", (req, res) => {

res.status(200).send(
    "JWT Student Backend is Running Successfully!"
);

});

app.get("/health", (req, res) => {

res.status(200).json({
    status: "OK",
    message: "Backend is working successfully"
});

});

// POST /api/login
app.post("/api/login", async (req, res) => {

try {

    const { username, password } = req.body;

    if (!username || !password) {

        return res.status(400).json({
            message: "Username and password are required"
        });

    }

    const user = users.find(
        u => u.username === username.trim()
    );

    if (!user) {

        return res.status(401).json({
            message: "Invalid username or password"
        });

    }

    const validPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!validPassword) {

        return res.status(401).json({
            message: "Invalid username or password"
        });

    }

    const token = jwt.sign(
        {
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1h"
        }
    );

    res.status(200).json({

        message: "Login successful",
        token: token,
        username: user.username

    });

} catch (error) {

    console.error("Login error:", error);

    res.status(500).json({
        message: "Internal server error during login"
    });

}

});

// JWT Authentication Middleware
function verifyToken(req, res, next) {

const authHeader = req.headers.authorization;

if (!authHeader || !authHeader.startsWith("Bearer ")) {

    return res.status(401).json({
        message: "Access denied. Token missing."
    });

}

const token = authHeader.split(" ")[1];

try {

    const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
    );

    req.user = decoded;

    next();

} catch (error) {

    return res.status(403).json({
        message: "Invalid or expired token"
    });

}

}

// GET /api/students
app.get("/api/students", verifyToken, (req, res) => {

res.status(200).json({

    message: "Students retrieved successfully",
    user: req.user.username,
    students: students

});

});

// POST /api/students
app.post("/api/students", verifyToken, (req, res) => {

const { name, course } = req.body;

if (
    typeof name !== "string" ||
    typeof course !== "string" ||
    !name.trim() ||
    !course.trim()
) {

    return res.status(400).json({
        message: "Valid student name and course are required"
    });

}

// Check duplicate student
const duplicate = students.some(student =>

    student.name.trim().toLowerCase() === name.trim().toLowerCase() &&

    student.course.trim().toLowerCase() === course.trim().toLowerCase()

);

if (duplicate) {

    return res.status(409).json({

        message: "Student with the same name and course already exists!"

    });

}

// Create new student
const newStudent = {

    id: Date.now(),
    name: name.trim(),
    course: course.trim()

};

students.push(newStudent);

res.status(201).json({

    message: "Student added successfully",
    student: newStudent

});

});

// DELETE /api/students/:id
app.delete("/api/students/:id", verifyToken, (req, res) => {

const id = Number(req.params.id);

const initialLength = students.length;

students = students.filter(
    student => student.id !== id
);

if (students.length === initialLength) {

    return res.status(404).json({
        message: "Student not found"
    });

}

res.status(200).json({

    message: "Student deleted successfully"

});

});

// Handle unknown routes
app.use((req, res) => {

res.status(404).json({
    message: "API route not found"
});

});

// Start server
const PORT = process.env.PORT || 5000;

initializeUser()
.then(() => {

    app.listen(PORT, "0.0.0.0", () => {

        console.log(`Server running on port ${PORT}`);
        console.log("Admin username: admin");
        console.log("JWT authentication enabled");

    });

})
.catch(error => {

    console.error("Server initialization failed:", error);
    process.exit(1);

});