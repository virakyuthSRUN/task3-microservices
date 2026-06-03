const express = require('express');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const connectDB = require('./dbconnect');
const User = require('./userSchema');

const app = express();
app.use(express.json());

connectDB();

// POST /register - Register a new user (student or teacher)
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
        if (existingUser) {
            return res.status(409).json({ message: 'User already exists with this email' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({ username, email, password: hashedPassword, role });
        await newUser.save();

        res.status(201).json({
            message: 'User registered successfully',
            user: { id: newUser._id, username: newUser.username, email: newUser.email, role: newUser.role }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Registration Service running on http://localhost:${PORT}`);
});
