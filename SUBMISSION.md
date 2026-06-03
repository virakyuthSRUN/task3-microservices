# Task 2 — Authentication & Role-Based Routing using API Gateway
### Node.js · Express · MongoDB · http-proxy-middleware

**Name:** _____________________   **Date:** June 2, 2026

---

## How to use this document
Take each screenshot described below and **paste it under its matching heading** into your
Word document, then export to a single PDF for Canvas. Keep every heading — the rubric
awards **4 points for good, visible screenshots with headings**.

Before screenshotting the Postman tests, make sure all 5 services are running. In 5
separate terminal tabs (or ask Claude to start them):
```
cd api-gateway-project/registration   && npm start
cd api-gateway-project/authentication && npm start
cd api-gateway-project/student        && npm start
cd api-gateway-project/teacher        && npm start
cd api-gateway-project/api-gateway    && npm start
```

---

## 1. Project Architecture Overview

Five Node.js microservices. The **API Gateway (port 3000)** is the single entry point.
It verifies the JWT and routes by **role** to the correct service.

| Microservice | Port | Purpose | Key dependencies |
|---|---|---|---|
| Registration | 5001 | Register a user (with role) | express, mongoose, dotenv, bcryptjs |
| Authentication / Login | 5002 | Validate login, issue JWT with role | express, mongoose, dotenv, bcryptjs, jsonwebtoken |
| Student | 3001 | Student-only APIs | express |
| Teacher | 3002 | Teacher-only APIs | express |
| **API Gateway** | **3000** | JWT auth + role-based routing | express, http-proxy-middleware, jsonwebtoken, dotenv |

| Route (on :3000) | Token required | Forwards to |
|---|---|---|
| `POST /register` | none (public) | Registration 5001 |
| `POST /login` | none (public) | Authentication 5002 |
| `/student/*` | valid JWT, **role = student** | Student 3001 |
| `/teacher/*` | valid JWT, **role = teacher** | Teacher 3002 |

> Failures: no token → **401**, tampered/invalid token → **403**, wrong role → **403**.

---

## [SCREENSHOT 1] Steps 1–4 · Project Folder Structure & Node Projects

Show the **main project folder** with the **5 microservice subfolders**, and that each is
a Node project (has `package.json` + `node_modules`).

**What to capture:** the VS Code Explorer sidebar expanded to show:
```
api-gateway-project/
├── registration/     (index.js, dbconnect.js, userSchema.js, .env, package.json)
├── authentication/   (index.js, dbconnect.js, userSchema.js, .env, package.json)
├── student/          (index.js, package.json)
├── teacher/          (index.js, package.json)
└── api-gateway/      (index.js, .env, package.json)
```
> _Tip:_ also expand one `package.json` to show `express` / `mongoose` in `dependencies`
> (proves Step 3 “convert to Node project” and Step 4 “install Express/Mongoose”).

---

## [SCREENSHOT 2] Step 5 · DBconnect File + Connection Working

**Capture two things:**
1. The **`registration/dbconnect.js`** (or `authentication/dbconnect.js`) file open in VS Code.
2. The **terminal** where the service printed `MongoDB connected successfully` on startup.

`dbconnect.js`:
```js
const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverApi: { version: '1', strict: true, deprecationErrors: true }
        });
        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
```

---

## [SCREENSHOT 3] Step 6 · Student Microservice Code (`student/index.js`)

```js
const express = require('express');
const app = express();
const port = 3001;
app.use(express.json());

app.post('/studentlogin', (req, res) => {
  const { studentId, password } = req.body;
  if (!studentId || !password) {
    return res.status(400).json({ message: 'studentId and password are required' });
  }
  return res.json({ message: 'Student login successful', studentId });
});

app.get('/viewassignment', (req, res) => {
  res.json({
    message: 'Assignments retrieved successfully',
    assignments: [
      { id: 1, title: 'Cloud Native Basics', status: 'open' },
      { id: 2, title: 'Microservice Implementation', status: 'open' },
    ],
  });
});

app.put('/studentupdateprofile', (req, res) => {
  const { studentId, name, email } = req.body;
  if (!studentId || !name || !email) {
    return res.status(400).json({ message: 'studentId, name, and email are required' });
  }
  return res.json({ message: 'Student profile updated successfully',
    updatedProfile: { studentId, name, email } });
});

app.listen(port, () => console.log(`Student microservice running at http://localhost:${port}`));
```

---

## [SCREENSHOT 4] Step 6 · Teacher Microservice Code (`teacher/index.js`)

```js
const express = require('express');
const app = express();
const port = 3002;
app.use(express.json());

app.post('/addassignment', (req, res) => {
  const { title, description } = req.body;
  if (!title || !description) {
    return res.status(400).json({ message: 'title and description are required' });
  }
  return res.status(201).json({ message: 'Assignment added successfully',
    assignment: { id: Date.now(), title, description } });
});

app.get('/searchstudent', (req, res) => {
  const { studentId } = req.query;
  if (!studentId) {
    return res.status(400).json({ message: 'studentId query parameter is required' });
  }
  return res.json({ message: 'Student found successfully',
    student: { studentId, name: 'Sample Student', course: 'Cloud Native Development' } });
});

app.delete('/removeassignment', (req, res) => {
  const { assignmentId } = req.body;
  if (!assignmentId) return res.status(400).json({ message: 'assignmentId is required' });
  return res.json({ message: 'Assignment removed successfully', assignmentId });
});

app.listen(port, () => console.log(`Teacher microservice running at http://localhost:${port}`));
```

---

## [SCREENSHOT 5] Step 7 · Registration Microservice Code

Capture **`registration/userSchema.js`** (note the `role` field) and **`registration/index.js`**.

`userSchema.js` (role enum):
```js
const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role:     { type: String, enum: ['student', 'teacher'], required: true }
}, { timestamps: true });
module.exports = mongoose.model('User', userSchema);
```

`index.js`:
```js
const express = require('express');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const connectDB = require('./dbconnect');
const User = require('./userSchema');

const app = express();
app.use(express.json());
connectDB();

app.post('/register', async (req, res) => {
    try {
        const { username, email, password, role } = req.body;
        if (!username || !email || !password || !role) {
            return res.status(400).json({ message: 'username, email, password and role are required' });
        }
        if (!['student', 'teacher'].includes(role)) {
            return res.status(400).json({ message: "role must be either 'student' or 'teacher'" });
        }
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(409).json({ message: 'User already exists with this email' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = new User({ username, email, password: hashedPassword, role });
        await newUser.save();

        res.status(201).json({ message: 'User registered successfully',
            user: { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Registration Service running on http://localhost:${PORT}`));
```

---

## [SCREENSHOT 6] Step 7 · Authentication / Login Microservice Code (`authentication/index.js`)

The JWT payload includes **`role`** so the gateway can authorize by role.
```js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const connectDB = require('./dbconnect');
const User = require('./userSchema');

const app = express();
app.use(express.json());
connectDB();

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: 'Invalid credentials' });

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) return res.status(401).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );
        res.status(200).json({ message: 'Login successful', token,
            user: { id: user._id, username: user.username, email: user.email, role: user.role } });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`Authentication Service running on http://localhost:${PORT}`));
```

---

## [SCREENSHOT 7] Step 8 · API Gateway Code (`api-gateway/index.js`)

This is the core of the assignment: **JWT authentication + role-based routing**.
```js
const express = require('express');
const jwt = require('jsonwebtoken');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const app = express();
// No express.json() here — parsing the body would break proxied POSTs.
// The JWT is read from the Authorization header only.

const REGISTRATION_URL = 'http://localhost:5001';
const AUTH_URL = 'http://localhost:5002';
const STUDENT_URL = 'http://localhost:3001';
const TEACHER_URL = 'http://localhost:3002';

function authenticate(req, res, next) {
    const token = (req.headers['authorization'] || '').split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Invalid or expired token' });
    }
}

const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== role) {
        return res.status(403).json({ message: `Forbidden: ${role} role required, but your role is '${req.user.role}'` });
    }
    next();
};

// Public routes
app.use(createProxyMiddleware({ pathFilter: '/register', target: REGISTRATION_URL, changeOrigin: true }));
app.use(createProxyMiddleware({ pathFilter: '/login',    target: AUTH_URL,         changeOrigin: true }));

// Protected, role-based routes
app.use('/student', authenticate, requireRole('student'));
app.use(createProxyMiddleware({ pathFilter: '/student', target: STUDENT_URL, changeOrigin: true,
    pathRewrite: { '^/student': '' } }));

app.use('/teacher', authenticate, requireRole('teacher'));
app.use(createProxyMiddleware({ pathFilter: '/teacher', target: TEACHER_URL, changeOrigin: true,
    pathRewrite: { '^/teacher': '' } }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API Gateway running on http://localhost:${PORT}`));
```

---

## [SCREENSHOT 8] Step 9.1 · Register a STUDENT (Postman)

**Method:** POST  **URL:** `http://localhost:3000/register`
**Body → raw → JSON:**
```json
{
  "username": "Alice Student",
  "email": "alice.student@example.com",
  "password": "pass123",
  "role": "student"
}
```
**Expected:** `201 Created`
```json
{ "message": "User registered successfully",
  "user": { "id": "...", "username": "Alice Student", "email": "alice.student@example.com", "role": "student" } }
```
> Capture the **URL bar + body + response** in one screenshot.

---

## [SCREENSHOT 9] Step 9.1 · Register a TEACHER (Postman)

**Method:** POST  **URL:** `http://localhost:3000/register`
**Body → raw → JSON:**
```json
{
  "username": "Bob Teacher",
  "email": "bob.teacher@example.com",
  "password": "pass123",
  "role": "teacher"
}
```
**Expected:** `201 Created` with `"role": "teacher"`.

---

## [SCREENSHOT 10] Step 9.2 · MongoDB Database

Open **MongoDB Compass** (or Atlas → Browse Collections), go to
**`jwt_microservices` → `users`**, and capture the two documents you just created.
Make visible: the **hashed `password`** and the **`role`** field for both the student and teacher.

---

## [SCREENSHOT 11] Step 10 · Login STUDENT → get token (Postman)

**Method:** POST  **URL:** `http://localhost:3000/login`
**Body → raw → JSON:**
```json
{ "email": "alice.student@example.com", "password": "pass123" }
```
**Expected:** `200 OK` with a `token`. **Copy this STUDENT token** — you’ll use it in Step 11.1.

---

## [SCREENSHOT 12] Step 10 · Login TEACHER → get token (Postman)

**Method:** POST  **URL:** `http://localhost:3000/login`
**Body → raw → JSON:**
```json
{ "email": "bob.teacher@example.com", "password": "pass123" }
```
**Expected:** `200 OK` with a different `token`. **Copy this TEACHER token** — used in Steps 11.2 & 12.

> The two tokens are different because each encodes its user’s role. Showing both
> distinct tokens satisfies “SAVE 2 Different GENERATED Tokens”.

---

## [SCREENSHOT 13] Step 11.1 · Student API with STUDENT token → SUCCESS

**Method:** GET  **URL:** `http://localhost:3000/student/viewassignment`
**Authorization tab → Type: Bearer Token →** paste the **student** token.
**Expected:** `200 OK`
```json
{ "message": "Assignments retrieved successfully", "assignments": [ ... ] }
```
> Capture the **URL, the Authorization/Bearer token, and the 200 response**.

---

## [SCREENSHOT 14] Step 11.2 · Student API with TEACHER token → FORBIDDEN

**Method:** GET  **URL:** `http://localhost:3000/student/viewassignment`
**Authorization → Bearer Token →** paste the **teacher** token.
**Expected:** `403 Forbidden`
```json
{ "message": "Forbidden: student role required, but your role is 'teacher'" }
```

---

## [SCREENSHOT 15] Step 11.3 · Student API with NO token → UNAUTHORIZED

**Method:** GET  **URL:** `http://localhost:3000/student/viewassignment`
**No Authorization header** (Authorization → No Auth).
**Expected:** `401 Unauthorized`
```json
{ "message": "No token provided" }
```

---

## [SCREENSHOT 16] Step 12.1 · Teacher API with TEACHER token → SUCCESS

**Method:** GET  **URL:** `http://localhost:3000/teacher/searchstudent?studentId=S001`
**Authorization → Bearer Token →** paste the **teacher** token.
**Expected:** `200 OK`
```json
{ "message": "Student found successfully",
  "student": { "studentId": "S001", "name": "Sample Student", "course": "Cloud Native Development" } }
```

---

## [SCREENSHOT 17] Step 12.2 · Teacher API with WRONG (tampered) token → FORBIDDEN

**Method:** GET  **URL:** `http://localhost:3000/teacher/searchstudent?studentId=S001`
**Authorization → Bearer Token →** paste the teacher token but **change/delete a few characters**
at the end so the signature is invalid.
**Expected:** `403 Forbidden`
```json
{ "message": "Invalid or expired token" }
```

---

## Submission checklist (17 screenshots)
- [ ] 1 — Folder structure (5 services, Node projects)
- [ ] 2 — dbconnect.js + “MongoDB connected” terminal
- [ ] 3 — student/index.js
- [ ] 4 — teacher/index.js
- [ ] 5 — registration (userSchema.js + index.js)
- [ ] 6 — authentication/index.js
- [ ] 7 — api-gateway/index.js
- [ ] 8 — Register student (201)
- [ ] 9 — Register teacher (201)
- [ ] 10 — MongoDB users collection
- [ ] 11 — Login student (token)
- [ ] 12 — Login teacher (token)
- [ ] 13 — Student API + student token → 200
- [ ] 14 — Student API + teacher token → 403
- [ ] 15 — Student API + no token → 401
- [ ] 16 — Teacher API + teacher token → 200
- [ ] 17 — Teacher API + wrong token → 403

**Final step:** paste all screenshots (with these headings) into Word → export to a **single PDF** →
upload to Canvas. (Convert images at https://www.ilovepdf.com/jpg_to_pdf if needed.)
