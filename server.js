const express = require('express');
const { userInfo, projects, skills } = require('./data');

const app = express();
const port = process.env.PORT || 3001;

// Parse JSON bodies
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.originalUrl}`);
  next();
});

// Root route: API overview
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Portfolio Backend API is running',
    author: userInfo.name,
    endpoints: {
      user: 'GET /user',
      projects: 'GET /projects',
      projectById: 'GET /projects/:id',
      skills: 'GET /skills'
    }
  });
});

// 1st GET method: return user information
app.get('/user', (req, res) => {
  res.status(200).json(userInfo);
});

// 2nd GET method: return projects array (with optional ?category= filter)
app.get('/projects', (req, res) => {
  const { category } = req.query;

  if (category) {
    const filtered = projects.filter(
      (project) => project.category.toLowerCase() === String(category).toLowerCase()
    );
    return res.status(200).json(filtered);
  }

  res.status(200).json(projects);
});

// Optional helper GET route: single project by numeric id or slug
app.get('/projects/:id', (req, res) => {
  const { id } = req.params;
  const project = projects.find(
    (item) => String(item.id) === id || item.slug === id
  );

  if (!project) {
    return res.status(404).json({
      error: 'Project not found',
      statusCode: 404
    });
  }

  res.status(200).json(project);
});

// 3rd GET method (custom): return developer specializations/skills array
app.get('/skills', (req, res) => {
  res.status(200).json(skills);
});

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    statusCode: 404
  });
});

// 500 server error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    statusCode: 500
  });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Portfolio backend server listening on http://localhost:${port}`);
  });
}

module.exports = app;
