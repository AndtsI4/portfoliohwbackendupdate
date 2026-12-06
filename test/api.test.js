const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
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
    async findById(id) {
      if (!mongoose.isValidObjectId(id)) {
        throw new mongoose.Error.CastError('ObjectId', id, '_id');
      }
      const found = store.find((d) => String(d._id) === String(id));
      return found ? toDoc(found.toObject()) : null;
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
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  return { status: res.status, headers: res.headers, data: await res.json() };
}

describe('Mongoose Models Schema Validation', () => {
  it('validates User, Project, and Skill seed documents', () => {
    assert.equal(new User(seedData.users[0]).validateSync(), undefined);
    assert.equal(new Project(seedData.projects[0]).validateSync(), undefined);
    assert.equal(new Skill(seedData.skills[0]).validateSync(), undefined);
  });

  it('rejects missing required fields and negative age', () => {
    const userErr = new User({ age: -2 }).validateSync();
    assert.equal(userErr.name, 'ValidationError');
    assert.ok(userErr.errors.name && userErr.errors.position && userErr.errors.age);

    const projErr = new Project({ title: 'No category' }).validateSync();
    assert.equal(projErr.name, 'ValidationError');
    assert.ok(projErr.errors.category && projErr.errors.description);

    const skillErr = new Skill({}).validateSync();
    assert.equal(skillErr.name, 'ValidationError');
    assert.ok(skillErr.errors.title && skillErr.errors.level);
  });
});

describe('MongoDB CRUD Handlers & Search', () => {
  it('supports GET, POST, PUT, PATCH, DELETE and search across all 3 resources', async () => {
    const testApp = express();
    testApp.use(express.json());
    const alwaysConnected = () => true;

    testApp.use('/api/users', buildCrudRouter(createCrudHandlers({
      Model: createMockMongooseModel(User),
      resourceLabel: 'მომხმარებელი',
      itemKey: 'user',
      allowedFields: ['name', 'age', 'position', 'email'],
      filterField: 'position',
      searchFields: ['name', 'position', 'email'],
      isConnected: alwaysConnected
    })));

    testApp.use('/api/projects', buildCrudRouter(createCrudHandlers({
      Model: createMockMongooseModel(Project),
      resourceLabel: 'პროექტი',
      itemKey: 'project',
      allowedFields: ['title', 'category', 'description', 'technologies'],
      filterField: 'category',
      searchFields: ['title', 'description', 'technologies'],
      normalizePayload: (p) => {
        if (typeof p.technologies === 'string') {
          p.technologies = p.technologies.split(',').map((s) => s.trim()).filter(Boolean);
        }
        return p;
      },
      isConnected: alwaysConnected
    })));

    testApp.use('/api/skills', buildCrudRouter(createCrudHandlers({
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
      // Users CRUD
      let r = await reqJson(baseUrl, '/api/users', { method: 'POST', body: JSON.stringify({}) });
      assert.equal(r.status, 400);

      r = await reqJson(baseUrl, '/api/users', {
        method: 'POST',
        body: JSON.stringify({ name: 'Andria', age: 20, position: 'Developer', email: 'a@b.ge' })
      });
      assert.equal(r.status, 201);
      const userId = r.data.user._id;

      r = await reqJson(baseUrl, '/api/users?search=andria');
      assert.equal(r.status, 200);
      assert.equal(r.data.length, 1);

      r = await reqJson(baseUrl, `/api/users/${userId}`, { method: 'PATCH', body: JSON.stringify({}) });
      assert.equal(r.status, 400);

      r = await reqJson(baseUrl, `/api/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ position: 'Systems Engineer' })
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.user.position, 'Systems Engineer');

      r = await reqJson(baseUrl, `/api/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ name: 'Andria T.', position: 'Architect' })
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.user.email, undefined);

      r = await reqJson(baseUrl, `/api/users/${userId}`, { method: 'DELETE' });
      assert.equal(r.status, 200);
      r = await reqJson(baseUrl, `/api/users/${userId}`);
      assert.equal(r.status, 404);

      // Projects normalization + search + CastError
      r = await reqJson(baseUrl, '/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Express API',
          category: 'web',
          description: 'Mongo CRUD',
          technologies: 'Node.js, Express, MongoDB'
        })
      });
      assert.equal(r.status, 201);
      assert.deepEqual(r.data.project.technologies, ['Node.js', 'Express', 'MongoDB']);

      r = await reqJson(baseUrl, '/api/projects/invalid-id');
      assert.equal(r.status, 400);

      // Skills CRUD
      r = await reqJson(baseUrl, '/api/skills', {
        method: 'POST',
        body: JSON.stringify({ title: 'C++20', level: 'Advanced', tags: ['STL'] })
      });
      assert.equal(r.status, 201);
      const skillId = r.data.skill._id;

      r = await reqJson(baseUrl, `/api/skills/${skillId}`, {
        method: 'PATCH',
        body: JSON.stringify({ level: 'Expert' })
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.skill.level, 'Expert');

      r = await reqJson(baseUrl, `/api/skills/${skillId}`, { method: 'DELETE' });
      assert.equal(r.status, 200);
    } finally {
      srv.close();
    }
  });
});

describe('Server App Health, CORS, and Error Handling', () => {
  it('exposes /api/health, CORS headers, 404, 400 malformed JSON, and 503 when disconnected', async () => {
    const srv = app.listen(0);
    const baseUrl = `http://127.0.0.1:${srv.address().port}`;
    try {
      const health = await reqJson(baseUrl, '/api/health');
      assert.equal(health.status, 200);
      assert.equal(health.data.status, 'ok');
      assert.equal(health.headers.get('access-control-allow-origin'), '*');

      const disconnected = await reqJson(baseUrl, '/api/users');
      assert.equal(disconnected.status, 503);

      const seedDisconnected = await reqJson(baseUrl, '/api/seed', { method: 'POST' });
      assert.equal(seedDisconnected.status, 503);

      const notFound = await reqJson(baseUrl, '/nonexistent');
      assert.equal(notFound.status, 404);

      const badRes = await fetch(`${baseUrl}/api/projects`, {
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
