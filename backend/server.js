const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");

dotenv.config();

const app = express();

app.use(helmet());

app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://jwt-student-app-nine.vercel.app",
        "https://msg-nu-ten.vercel.app"
    ]
}));

app.use(express.json({ limit: "2mb" }));

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        message: "Too many login attempts. Please try again later."
    }
});

// Demo data
let users = [];
let students = [];

async function initializeUser() {
    const hashedPassword = await bcrypt.hash("admin123", 10);

    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword,
        role: "admin"
    });
}

// Authentication
function verifyToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication required"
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

// Login
app.post("/api/login", loginLimiter, async (req, res) => {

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
            username: user.username,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1h"
        }
    );

    res.json({
        message: "Login successful",
        token,
        username: user.username,
        role: user.role
    });

});

// Get all students
app.get("/api/students", verifyToken, (req, res) => {

    res.json({
        message: "Students retrieved successfully",
        students
    });

});

// Add student
app.post("/api/students", verifyToken, (req, res) => {

    const { name, course } = req.body;

    if (!name?.trim() || !course?.trim()) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const duplicate = students.some(student =>
        student.name.toLowerCase() === name.trim().toLowerCase() &&
        student.course.toLowerCase() === course.trim().toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "Student already exists"
        });
    }

    const newStudent = {
        id: Date.now(),
        name: name.trim(),
        course: course.trim(),
        createdAt: new Date().toISOString()
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });

});

// Update student
app.put("/api/students/:id", verifyToken, (req, res) => {

    const id = Number(req.params.id);

    const { name, course } = req.body;

    if (!name?.trim() || !course?.trim()) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const student = students.find(s => s.id === id);

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    const duplicate = students.some(s =>
        s.id !== id &&
        s.name.toLowerCase() === name.trim().toLowerCase() &&
        s.course.toLowerCase() === course.trim().toLowerCase()
    );

    if (duplicate) {
        return res.status(409).json({
            message: "Another student with these details already exists"
        });
    }

    student.name = name.trim();
    student.course = course.trim();

    res.json({
        message: "Student updated successfully",
        student
    });

});

// Delete student
app.delete("/api/students/:id", verifyToken, (req, res) => {

    const id = Number(req.params.id);

    const exists = students.some(s => s.id === id);

    if (!exists) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    students = students.filter(s => s.id !== id);

    res.json({
        message: "Student deleted successfully"
    });

});

// Bulk upload
app.post("/api/students/bulk", verifyToken, (req, res) => {

    const { students: uploadedStudents } = req.body;

    if (!Array.isArray(uploadedStudents) || uploadedStudents.length === 0) {
        return res.status(400).json({
            message: "No student records provided"
        });
    }

    let added = 0;
    let skipped = 0;

    uploadedStudents.forEach(item => {

        const name = String(item.name || "").trim();
        const course = String(item.course || "").trim();

        if (!name || !course) {
            skipped++;
            return;
        }

        const duplicate = students.some(s =>
            s.name.toLowerCase() === name.toLowerCase() &&
            s.course.toLowerCase() === course.toLowerCase()
        );

        if (duplicate) {
            skipped++;
            return;
        }

        students.push({
            id: Date.now() + added,
            name,
            course,
            createdAt: new Date().toISOString()
        });

        added++;

    });

    res.json({
        message: "Bulk upload completed",
        added,
        skipped
    });

});

// Dashboard statistics
app.get("/api/dashboard", verifyToken, (req, res) => {

    const courseCounts = {};

    students.forEach(student => {
        courseCounts[student.course] =
            (courseCounts[student.course] || 0) + 1;
    });

    res.json({
        totalStudents: students.length,
        totalCourses: Object.keys(courseCounts).length,
        courseCounts
    });

});

// Server
const PORT = process.env.PORT || 5000;

initializeUser().then(() => {

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });

});