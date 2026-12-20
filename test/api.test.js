const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
const Auth = require('../models/Auth');
const authMiddleware = require('../middleware/auth');
const { createAuthRouter } = require('../routes/auth');
const { createAiRouter } = require('../routes/ai');
const { createCrudHandlers, buildCrudRouter } = require('../crudHandlers');
const app = require('../server');
const seedData = require('../data');

function createMockMongooseModel(RealModel) {
  const store = [];

  const toDoc = (data) => {
    const doc = new RealModel(data);
    doc.save = async () => {
      const err = doc.validateSync();
      if (err) throw err;
      const idx = store.findIndex((d) => String(d._id) === String(doc._id));
      if (idx === -1) store.push(doc);
      else store[idx] = doc;
      return doc;
    };
    return doc;
  };

  const matchQuery = (doc, query) =>
    Object.entries(query).every(([key, condition]) => {
      if (key === '$or' && Array.isArray(condition)) {
        return condition.some((sub) => matchQuery(doc, sub));
      }
      const value = doc[key];
      if (condition instanceof RegExp) {
        if (Array.isArray(value)) return value.some((v) => condition.test(String(v)));
        return condition.test(String(value || ''));
      }
      return value === condition;
    });

  return {
    async find(query = {}) {
      return store
        .filter((doc) => matchQuery(doc, query))
        .map((doc) => toDoc(doc.toObject()));
    },
    async findOne(query = {}) {
      const found = store.find((doc) => matchQuery(doc, query));
      return found ? toDoc(found.toObject()) : null;
    },
    findById(id) {
      const execute = async (excludePassword = false) => {
        if (!mongoose.isValidObjectId(id)) {
          throw new mongoose.Error.CastError('ObjectId', id, '_id');
        }
        const found = store.find((d) => String(d._id) === String(id));
        if (!found) return null;
        const obj = found.toObject();
        if (excludePassword) delete obj.password;
        return toDoc(obj);
      };
      const promise = execute(false);
      promise.select = (fields) => execute(String(fields).includes('-password'));
      return promise;
    },
    async create(payload) {
      const doc = toDoc(payload);
      return doc.save();
    },
    async findByIdAndUpdate(id, update, options = {}) {
      const doc = await this.findById(id);
      if (!doc) return null;
      doc.set(update);
      if (options.runValidators) {
        const err = doc.validateSync();
        if (err) throw err;
      }
      return doc.save();
    },
    async findByIdAndDelete(id) {
      if (!mongoose.isValidObjectId(id)) {
        throw new mongoose.Error.CastError('ObjectId', id, '_id');
      }
      const idx = store.findIndex((d) => String(d._id) === String(id));
      if (idx === -1) return null;
      return store.splice(idx, 1)[0];
    }
  };
}

async function reqJson(baseUrl, path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  return { status: res.status, headers: res.headers, data: await res.json() };
}

describe('Mongoose Models Schema Validation', () => {
  it('validates User, Project, Skill, and Auth schemas', () => {
    assert.equal(new User(seedData.users[0]).validateSync(), undefined);
    assert.equal(new Project(seedData.projects[0]).validateSync(), undefined);
    assert.equal(new Skill(seedData.skills[0]).validateSync(), undefined);
    assert.equal(new Auth({ email: 'dev@geolab.edu.ge', password: 'password123', role: 'admin' }).validateSync(), undefined);
  });

  it('rejects missing required fields and short password on Auth', () => {
    const authErr = new Auth({ email: '', password: '123' }).validateSync();
    assert.equal(authErr.name, 'ValidationError');
    assert.ok(authErr.errors.email && authErr.errors.password);
  });
});

describe('Auth (bcrypt + JWT) & Protected CRUD Endpoints', () => {
  it('enforces JWT auth on CRUD endpoints and supports register, login, /me, and CRUD', async () => {
    const testApp = express();
    testApp.use(express.json());
    const alwaysConnected = () => true;

    const mockAuthModel = createMockMongooseModel(Auth);
    const authRouter = createAuthRouter({
      AuthModel: mockAuthModel,
      authMiddleware,
      isConnected: alwaysConnected
    });

    testApp.use('/api/auth', authRouter);
    testApp.use('/api/users', authMiddleware, buildCrudRouter(createCrudHandlers({
      Model: createMockMongooseModel(User),
      resourceLabel: 'მომხმარებელი',
      itemKey: 'user',
      allowedFields: ['name', 'age', 'position', 'email'],
      filterField: 'position',
      searchFields: ['name', 'position', 'email'],
      isConnected: alwaysConnected
    })));
    testApp.use('/api/projects', authMiddleware, buildCrudRouter(createCrudHandlers({
      Model: createMockMongooseModel(Project),
      resourceLabel: 'პროექტი',
      itemKey: 'project',
      allowedFields: ['title', 'category', 'description', 'technologies'],
      filterField: 'category',
      searchFields: ['title', 'description', 'technologies'],
      isConnected: alwaysConnected
    })));
    testApp.use('/api/skills', authMiddleware, buildCrudRouter(createCrudHandlers({
      Model: createMockMongooseModel(Skill),
      resourceLabel: 'უნარი',
      itemKey: 'skill',
      allowedFields: ['title', 'level', 'tags'],
      filterField: 'level',
      searchFields: ['title', 'level', 'tags'],
      isConnected: alwaysConnected
    })));

    const srv = testApp.listen(0);
    const baseUrl = `http://127.0.0.1:${srv.address().port}`;

    try {
      // Unauthenticated CRUD requests must fail with 401
      let r = await reqJson(baseUrl, '/api/users');
      assert.equal(r.status, 401);
      r = await reqJson(baseUrl, '/api/projects');
      assert.equal(r.status, 401);
      r = await reqJson(baseUrl, '/api/skills');
      assert.equal(r.status, 401);

      // Register rejects short password (<6 chars) with 400
      r = await reqJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'andria@geolab.edu.ge', password: '123' })
      });
      assert.equal(r.status, 400);

      // Register valid user -> 201 + JWT token
      r = await reqJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'andria@geolab.edu.ge', password: 'secret123', role: 'admin' })
      });
      assert.equal(r.status, 201);
      assert.ok(r.data.token);
      assert.equal(r.data.user.role, 'admin');

      // Duplicate register -> 409
      r = await reqJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'andria@geolab.edu.ge', password: 'secret123' })
      });
      assert.equal(r.status, 409);

      // Wrong password -> 401
      r = await reqJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'andria@geolab.edu.ge', password: 'wrongpassword' })
      });
      assert.equal(r.status, 401);

      // Valid login -> 200 + JWT token
      r = await reqJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'andria@geolab.edu.ge', password: 'secret123' })
      });
      assert.equal(r.status, 200);
      const token = r.data.token;
      const authHeaders = { Authorization: `Bearer ${token}` };

      // GET /api/auth/me with Bearer token -> 200
      r = await reqJson(baseUrl, '/api/auth/me', { headers: authHeaders });
      assert.equal(r.status, 200);
      assert.equal(r.data.user.email, 'andria@geolab.edu.ge');
      assert.equal(r.data.user.password, undefined);

      // Protected Users CRUD works with Bearer token
      r = await reqJson(baseUrl, '/api/users', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ name: 'Andria', age: 20, position: 'Developer' })
      });
      assert.equal(r.status, 201);
      const userId = r.data.user._id;

      r = await reqJson(baseUrl, '/api/users?search=andria', { headers: authHeaders });
      assert.equal(r.status, 200);
      assert.equal(r.data.length, 1);

      r = await reqJson(baseUrl, `/api/users/${userId}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ position: 'Systems Developer' })
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.user.position, 'Systems Developer');

      r = await reqJson(baseUrl, `/api/users/${userId}`, {
        method: 'DELETE',
        headers: authHeaders
      });
      assert.equal(r.status, 200);
    } finally {
      srv.close();
    }
  });
});

describe('Gemini AI Endpoints (@google/genai)', () => {
  it('enforces JWT auth, handles missing key (503), validates input (400), and returns AI output (200)', async () => {
    const mockAuthModel = createMockMongooseModel(Auth);
    const alwaysConnected = () => true;

    const testApp = express();
    testApp.use(express.json());
    testApp.use('/api/auth', createAuthRouter({ AuthModel: mockAuthModel, authMiddleware, isConnected: alwaysConnected }));

    let keyPresent = false;
    const mockAiClient = {
      models: {
        async generateContent({ contents }) {
          return { text: `AI_OK: ${contents.slice(0, 30)}` };
        }
      }
    };
    testApp.use('/api/ai', createAiRouter({
      authMiddleware,
      getAiClient: () => (keyPresent ? mockAiClient : null)
    }));

    const srv = testApp.listen(0);
    const baseUrl = `http://127.0.0.1:${srv.address().port}`;
    try {
      // Unauthenticated -> 401
      let r = await reqJson(baseUrl, '/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt: 'hi' })
      });
      assert.equal(r.status, 401);

      // Register to obtain JWT
      r = await reqJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'ai@geolab.edu.ge', password: 'password123' })
      });
      assert.equal(r.status, 201);
      const authHeaders = { Authorization: `Bearer ${r.data.token}` };

      // Missing API key -> 503
      r = await reqJson(baseUrl, '/api/ai/generate-description', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ title: 'Arduino IoT' })
      });
      assert.equal(r.status, 503);

      // Enable mock Gemini client
      keyPresent = true;

      // Missing title -> 400
      r = await reqJson(baseUrl, '/api/ai/generate-description', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ title: '   ' })
      });
      assert.equal(r.status, 400);

      // Valid description generation -> 200
      r = await reqJson(baseUrl, '/api/ai/generate-description', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ title: 'Arduino IoT', type: 'project' })
      });
      assert.equal(r.status, 200);
      assert.ok(r.data.description.startsWith('AI_OK:'));

      // Valid chat -> 200
      r = await reqJson(baseUrl, '/api/ai/chat', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ prompt: 'რა სტეკი გაქვს?' })
      });
      assert.equal(r.status, 200);
      assert.ok(r.data.reply.startsWith('AI_OK:'));
    } finally {
      srv.close();
    }
  });
});

describe('Server App Public Health, CORS, and JWT Guard', () => {
  after(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  it('exposes /api/health, CORS headers, 401 on protected routes, 404, and 400 malformed JSON', async () => {
    const srv = app.listen(0);
    const baseUrl = `http://127.0.0.1:${srv.address().port}`;
    try {
      const health = await reqJson(baseUrl, '/api/health', {
        headers: { Origin: 'http://localhost:3000' }
      });
      assert.equal(health.status, 200);
      assert.equal(health.data.status, 'ok');
      const allowOrigin = health.headers.get('access-control-allow-origin');
      assert.ok(allowOrigin === '*' || allowOrigin === 'http://localhost:3000');

      const usersUnauth = await reqJson(baseUrl, '/api/users');
      assert.equal(usersUnauth.status, 401);

      const seedUnauth = await reqJson(baseUrl, '/api/seed', { method: 'POST' });
      assert.equal(seedUnauth.status, 401);

      const notFound = await reqJson(baseUrl, '/nonexistent');
      assert.equal(notFound.status, 404);

      const badRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json'
      });
      assert.equal(badRes.status, 400);
    } finally {
      srv.close();
    }
  });
});
