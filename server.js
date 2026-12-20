require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const User = require('./models/User');
const Project = require('./models/Project');
const Skill = require('./models/Skill');
const Auth = require('./models/Auth');
const authMiddleware = require('./middleware/auth');
const { createAuthRouter } = require('./routes/auth');
const { createAiRouter } = require('./routes/ai');
const { createCrudHandlers, buildCrudRouter } = require('./crudHandlers');
const { seedCollections } = require('./seed');

const app = express();
const port = process.env.PORT || 3001;
const mongoURI = process.env.MONGO_URI;
const dbName = process.env.DB_NAME || 'Portfolio';

app.disable('x-powered-by');

// Enable CORS for React frontend (Render live site, localhost:3000, localhost:5173, CLIENT_URL, and CORS_ORIGIN)
const defaultAllowedOrigins = [
  'https://portfoliohw.onrender.com',
  'http://localhost:3000',
  'http://localhost:5173'
];
const configuredOrigins = [
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : []),
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : [])
]
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOrigin =
  configuredOrigins.length === 0 || configuredOrigins.includes('*')
    ? '*'
    : Array.from(new Set([...defaultAllowedOrigins, ...configuredOrigins]));

app.use(cors({ origin: corsOrigin }));

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('შენიშვნა: JWT_SECRET არ არის მითითებული გარემოს ცვლადებში!');
}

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

// Avoid 404 log noise on browser favicon requests
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Public root overview
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Portfolio Backend MongoDB CRUD, JWT Auth & Gemini AI API is running',
    databaseConnected: mongoose.connection.readyState === 1,
    databaseName: dbName,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    endpoints: {
      health: 'GET /api/health',
      auth: ['POST /api/auth/register', 'POST /api/auth/login', 'GET /api/auth/me (JWT)'],
      ai: ['POST /api/ai/generate-description (JWT)', 'POST /api/ai/chat (JWT)'],
      seed: 'POST /api/seed (JWT)',
      users: ['GET /api/users (JWT)', 'GET /api/users/:id (JWT)', 'POST /api/users (JWT)', 'PUT /api/users/:id (JWT)', 'PATCH /api/users/:id (JWT)', 'DELETE /api/users/:id (JWT)'],
      projects: ['GET /api/projects (JWT)', 'GET /api/projects/:id (JWT)', 'POST /api/projects (JWT)', 'PUT /api/projects/:id (JWT)', 'PATCH /api/projects/:id (JWT)', 'DELETE /api/projects/:id (JWT)'],
      skills: ['GET /api/skills (JWT)', 'GET /api/skills/:id (JWT)', 'POST /api/skills (JWT)', 'PUT /api/skills/:id (JWT)', 'PATCH /api/skills/:id (JWT)', 'DELETE /api/skills/:id (JWT)']
    }
  });
});

// Public health & collection counts endpoint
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
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    counts
  });
});

// Public Auth routes (register, login) + protected /me
const authRouter = createAuthRouter({ AuthModel: Auth, authMiddleware });
app.use('/api/auth', authRouter);
app.use('/auth', authRouter);

// Protected Gemini AI routes (JWT required)
const aiRouter = createAiRouter({ authMiddleware });
app.use('/api/ai', aiRouter);

// Protected seed endpoint (JWT required)
app.post('/api/seed', authMiddleware, async (req, res) => {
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

// Protected CRUD routers (JWT validation enforced on all resource routes)
const usersRouter = buildCrudRouter(userHandlers);
const projectsRouter = buildCrudRouter(projectHandlers);
const skillsRouter = buildCrudRouter(skillHandlers);

app.use('/api/users', authMiddleware, usersRouter);
app.use('/users', authMiddleware, usersRouter);

app.use('/api/projects', authMiddleware, projectsRouter);
app.use('/projects', authMiddleware, projectsRouter);

app.use('/api/skills', authMiddleware, skillsRouter);
app.use('/skills', authMiddleware, skillsRouter);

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
    const publicUrl = process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`;
    console.log(`Portfolio backend server listening on ${publicUrl}`);
  });
}

module.exports = app;
