const express = require('express');

const app = express();
const port = 3002;

app.use(express.json());

app.post('/addassignment', (req, res) => {
  const { title, description } = req.body;

  if (!title || !description) {
    return res.status(400).json({
      message: 'title and description are required',
    });
  }

  return res.status(201).json({
    message: 'Assignment added successfully',
    assignment: {
      id: Date.now(),
      title,
      description,
    },
  });
});

app.get('/searchstudent', (req, res) => {
  const { studentId } = req.query;

  if (!studentId) {
    return res.status(400).json({
      message: 'studentId query parameter is required',
    });
  }

  return res.json({
    message: 'Student found successfully',
    student: {
      studentId,
      name: 'Sample Student',
      course: 'Cloud Native Development',
    },
  });
});

app.delete('/removeassignment', (req, res) => {
  const { assignmentId } = req.body;

  if (!assignmentId) {
    return res.status(400).json({
      message: 'assignmentId is required',
    });
  }

  return res.json({
    message: 'Assignment removed successfully',
    assignmentId,
  });
});

app.get('/', (req, res) => {
  res.json({
    service: 'teacher microservice',
    endpoints: ['/addassignment', '/searchstudent', '/removeassignment'],
  });
});

app.listen(port, () => {
  console.log(`Teacher microservice running at http://localhost:${port}`);
});
