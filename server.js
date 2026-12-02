require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
const Skill = require('./models/Skill');
const { createCrudHandlers, buildCrudRouter } = require('./crudHandlers');

const app = express();
const port = process.env.PORT || 3001;
const mongoURI = process.env.MONGO_URI;
const dbName = process.env.DB_NAME || 'Portfolio';

if (mongoURI) {
  mongoose
    .connect(mongoURI, { dbName })
    .then(() => {
      console.log(`MongoDB ${dbName} ბაზასთან დაკავშირება წარმატებით განხორციელდა`);
    })
    .catch((err) => {
      console.error('MongoDB-სთან დაკავშირების შეცდომა:', err.message);
    });
} else {
  console.warn('შენიშვნა: MONGO_URI არ არის მითითებული .env ფაილში');
}

// Parse JSON request bodies
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.originalUrl}`);
  next();
});

// 1. Users resource CRUD handlers
const userHandlers = createCrudHandlers({
  Model: User,
  resourceLabel: 'მომხმარებელი',
  itemKey: 'user',
  allowedFields: [
    'name',
    'nameEn',
    'handle',
    'age',
    'position',
    'status',
    'location',
    'email',
    'github',
    'academy',
    'systemSpecs',
    'bio'
  ],
  filterField: 'position'
});

// 2. Projects resource CRUD handlers
const projectHandlers = createCrudHandlers({
  Model: Project,
  resourceLabel: 'პროექტი',
  itemKey: 'project',
  allowedFields: [
    'slug',
    'category',
    'title',
    'description',
    'technologies',
    'githubUrl',
    'highlights'
  ],
  filterField: 'category'
});

// 3. Skills resource CRUD handlers
const skillHandlers = createCrudHandlers({
  Model: Skill,
  resourceLabel: 'უნარი',
  itemKey: 'skill',
  allowedFields: ['slug', 'title', 'level', 'tags'],
  filterField: 'level'
});

// Root route: API overview & database connection status
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Portfolio Backend MongoDB CRUD API is running',
    databaseConnected: mongoose.connection.readyState === 1,
    databaseName: dbName,
    endpoints: {
      users: ['GET /api/users', 'GET /api/users/:id', 'POST /api/users', 'PUT /api/users/:id', 'PATCH /api/users/:id', 'DELETE /api/users/:id'],
      projects: ['GET /api/projects', 'GET /api/projects/:id', 'POST /api/projects', 'PUT /api/projects/:id', 'PATCH /api/projects/:id', 'DELETE /api/projects/:id'],
      skills: ['GET /api/skills', 'GET /api/skills/:id', 'POST /api/skills', 'PUT /api/skills/:id', 'PATCH /api/skills/:id', 'DELETE /api/skills/:id']
    }
  });
});

// Mount CRUD routers on both /api/* (lecture convention) and root paths
const usersRouter = buildCrudRouter(userHandlers);
const projectsRouter = buildCrudRouter(projectHandlers);
const skillsRouter = buildCrudRouter(skillHandlers);

app.use('/api/users', usersRouter);
app.use('/users', usersRouter);

app.use('/api/projects', projectsRouter);
app.use('/projects', projectsRouter);

app.use('/api/skills', skillsRouter);
app.use('/skills', skillsRouter);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: 'მარშრუტი ვერ მოიძებნა',
    path: req.originalUrl,
    statusCode: 404
  });
});

// Global error handler (including malformed JSON body)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'არასწორი JSON ფორმატი',
      statusCode: 400
    });
  }
  console.error(err.stack);
  res.status(500).json({
    message: 'სერვერის შიდა შეცდომა',
    statusCode: 500
  });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Portfolio backend server listening on http://localhost:${port}`);
  });
}

module.exports = app;
