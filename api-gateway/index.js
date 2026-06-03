const express = require('express');
const jwt = require('jsonwebtoken');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const app = express();

// NOTE: We deliberately do NOT use express.json() here. Parsing the body would
// consume the request stream and break proxied POST requests. The JWT lives in
// the Authorization header, so the gateway never needs the body.

// ---- Service targets ----
const REGISTRATION_URL = process.env.REGISTRATION_URL || 'http://localhost:5001';
const AUTH_URL         = process.env.AUTH_URL         || 'http://localhost:5002';
const STUDENT_URL      = process.env.STUDENT_URL      || 'http://localhost:3001';
const TEACHER_URL      = process.env.TEACHER_URL      || 'http://localhost:3002';

// ---- JWT authentication middleware ----
function authenticate(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (error) {
        return res.status(403).json({ message: 'Invalid or expired token' });
    }
}

// ---- Role-based authorization middleware ----
const requireRole = (role) => (req, res, next) => {
    if (req.user.role !== role) {
        return res.status(403).json({
            message: `Forbidden: ${role} role required, but your role is '${req.user.role}'`
        });
    }
    next();
};

// ---- Public routes (no token required) ----
// Registration: POST /register  ->  registration service /register
app.use(createProxyMiddleware({
    pathFilter: '/register',
    target: REGISTRATION_URL,
    changeOrigin: true,
}));

// Login: POST /login  ->  authentication service /login
app.use(createProxyMiddleware({
    pathFilter: '/login',
    target: AUTH_URL,
    changeOrigin: true,
}));

// ---- Protected, role-based routes ----
// Student APIs: require a valid token with role 'student'
app.use('/student', authenticate, requireRole('student'));
app.use(createProxyMiddleware({
    pathFilter: '/student',
    target: STUDENT_URL,
    changeOrigin: true,
    pathRewrite: { '^/student': '' },
}));

// Teacher APIs: require a valid token with role 'teacher'
app.use('/teacher', authenticate, requireRole('teacher'));
app.use(createProxyMiddleware({
    pathFilter: '/teacher',
    target: TEACHER_URL,
    changeOrigin: true,
    pathRewrite: { '^/teacher': '' },
}));

// ---- Gateway info ----
app.get('/', (req, res) => {
    res.json({
        service: 'API Gateway',
        routes: {
            'POST /register': 'public  -> registration service (5001)',
            'POST /login': 'public  -> authentication service (5002)',
            '/student/*': "requires 'student' token -> student service (3001)",
            '/teacher/*': "requires 'teacher' token -> teacher service (3002)",
        },
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`API Gateway running on http://localhost:${PORT}`);
});