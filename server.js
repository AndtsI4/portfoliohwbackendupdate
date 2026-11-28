const express = require('express');
const { users, projects, skills } = require('./data');
const { createCrudHandlers, buildCrudRouter } = require('./crudHandlers');

const app = express();
const port = process.env.PORT || 3001;

// Parse JSON request bodies
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.originalUrl}`);
  next();
});

// 1. User CRUD handlers (supports both /users and singular /user alias)
const userHandlers = createCrudHandlers({
  resourceName: 'User',
  itemKey: 'user',
  items: users,
  requiredFields: ['name', 'position'],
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
  filterField: 'position',
  sanitizeFields: (fields) => {
    if (fields.age !== undefined) {
      fields.age = Number(fields.age);
    }
    return fields;
  }
});

// 2. Projects CRUD handlers
const projectHandlers = createCrudHandlers({
  resourceName: 'Project',
  itemKey: 'project',
  items: projects,
  requiredFields: ['title', 'category', 'description'],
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

// 3. Skills CRUD handlers
const skillHandlers = createCrudHandlers({
  resourceName: 'Skill',
  itemKey: 'skill',
  items: skills,
  requiredFields: ['title', 'level'],
  allowedFields: ['slug', 'title', 'level', 'tags'],
  filterField: 'level'
});

// Root route: API overview
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Portfolio Backend CRUD API is running',
    author: users[0] ? users[0].name : 'Andria Tsitsishvili',
    endpoints: {
      users: ['GET /users', 'GET /users/:id', 'POST /users', 'PUT /users/:id', 'PATCH /users/:id', 'DELETE /users/:id'],
      userAlias: ['GET /user', 'POST /user', 'PUT /user/:id', 'PATCH /user/:id', 'DELETE /user/:id'],
      projects: ['GET /projects', 'GET /projects/:id', 'POST /projects', 'PUT /projects/:id', 'PATCH /projects/:id', 'DELETE /projects/:id'],
      skills: ['GET /skills', 'GET /skills/:id', 'POST /skills', 'PUT /skills/:id', 'PATCH /skills/:id', 'DELETE /skills/:id']
    }
  });
});

// Mount CRUD routers
app.use('/users', buildCrudRouter(userHandlers));
app.use('/projects', buildCrudRouter(projectHandlers));
app.use('/skills', buildCrudRouter(skillHandlers));

// Singular /user alias (defaults to primary user id=1 when /:id is omitted on GET/PUT/PATCH/DELETE)
const withPrimaryUserId = (req, res, next) => {
  if (!req.params.id) {
    req.params.id = users[0] ? String(users[0].id) : '1';
  }
  next();
};
app.get('/user', withPrimaryUserId, userHandlers.getById);
app.post('/user', userHandlers.create);
app.put('/user', withPrimaryUserId, userHandlers.replace);
app.patch('/user', withPrimaryUserId, userHandlers.patch);
app.delete('/user', withPrimaryUserId, userHandlers.remove);
app.use('/user', buildCrudRouter(userHandlers));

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
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON payload',
      statusCode: 400
    });
  }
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
