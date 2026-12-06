require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
const Skill = require('./models/Skill');
const { createCrudHandlers, buildCrudRouter } = require('./crudHandlers');
const { seedCollections } = require('./seed');

const app = express();
const port = process.env.PORT || 3001;
const mongoURI = process.env.MONGO_URI;
const dbName = process.env.DB_NAME || 'Portfolio';

app.disable('x-powered-by');

// Enable CORS for React frontend and external clients
const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : '*';
app.use(cors({ origin: corsOrigin }));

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

// Normalizes comma-separated strings into clean string arrays for list fields
const normalizeStringArrayFields = (arrayFields) => (payload) => {
  for (const field of arrayFields) {
    if (typeof payload[field] === 'string') {
      payload[field] = payload[field]
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return payload;
};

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
  filterField: 'position',
  searchFields: ['name', 'nameEn', 'handle', 'position', 'email', 'location']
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
  filterField: 'category',
  searchFields: ['title', 'description', 'category', 'technologies'],
  normalizePayload: normalizeStringArrayFields(['technologies', 'highlights'])
});

// 3. Skills resource CRUD handlers
const skillHandlers = createCrudHandlers({
  Model: Skill,
  resourceLabel: 'უნარი',
  itemKey: 'skill',
  allowedFields: ['slug', 'title', 'level', 'tags'],
  filterField: 'level',
  searchFields: ['title', 'level', 'tags'],
  normalizePayload: normalizeStringArrayFields(['tags'])
});

// Root route: API overview & database connection status
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Portfolio Backend MongoDB CRUD API is running',
    databaseConnected: mongoose.connection.readyState === 1,
    databaseName: dbName,
    endpoints: {
      health: 'GET /api/health',
      seed: 'POST /api/seed',
      users: ['GET /api/users', 'GET /api/users/:id', 'POST /api/users', 'PUT /api/users/:id', 'PATCH /api/users/:id', 'DELETE /api/users/:id'],
      projects: ['GET /api/projects', 'GET /api/projects/:id', 'POST /api/projects', 'PUT /api/projects/:id', 'PATCH /api/projects/:id', 'DELETE /api/projects/:id'],
      skills: ['GET /api/skills', 'GET /api/skills/:id', 'POST /api/skills', 'PUT /api/skills/:id', 'PATCH /api/skills/:id', 'DELETE /api/skills/:id']
    }
  });
});

// Health & collection counts endpoint
app.get('/api/health', async (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  let counts = { users: 0, projects: 0, skills: 0 };

  if (databaseConnected) {
    try {
      const [usersCount, projectsCount, skillsCount] = await Promise.all([
        User.countDocuments(),
        Project.countDocuments(),
        Skill.countDocuments()
      ]);
      counts = { users: usersCount, projects: projectsCount, skills: skillsCount };
    } catch (_) {
      // Keep zeroed counts if count fails
    }
  }

  res.status(200).json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    databaseConnected,
    databaseName: dbName,
    counts
  });
});

// Convenience endpoint to seed demo data into MongoDB for presentations
app.post('/api/seed', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'MongoDB ბაზასთან კავშირი არ არის დამყარებული (შეამოწმეთ MONGO_URI .env ფაილში)',
      statusCode: 503
    });
  }

  try {
    const force = req.query.force === 'true';
    const result = await seedCollections({ force });
    const status = result.seeded ? 201 : 200;
    return res.status(status).json({
      message: result.seeded
        ? 'ბაზა წარმატებით შეივსო საწყისი მონაცემებით'
        : 'ბაზაში მონაცემები უკვე არსებობს (გამოიყენეთ ?force=true განულებისთვის)',
      ...result
    });
  } catch (error) {
    return res.status(500).json({
      message: 'ბაზის შევსების შეცდომა',
      error: error.message,
      statusCode: 500
    });
  }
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
