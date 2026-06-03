const express = require('express');

const app = express();
const port = 3001;

app.use(express.json());

app.post('/studentlogin', (req, res) => {
  const { studentId, password } = req.body;

  if (!studentId || !password) {
    return res.status(400).json({
      message: 'studentId and password are required',
    });
  }

  return res.json({
    message: 'Student login successful',
    studentId,
  });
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
    return res.status(400).json({
      message: 'studentId, name, and email are required',
    });
  }

  return res.json({
    message: 'Student profile updated successfully',
    updatedProfile: {
      studentId,
      name,
      email,
    },
  });
});

app.get('/', (req, res) => {
  res.json({
    service: 'student microservice',
    endpoints: ['/studentlogin', '/viewassignment', '/studentupdateprofile'],
  });
});

app.listen(port, () => {
  console.log(`Student microservice running at http://localhost:${port}`);
});
