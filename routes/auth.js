const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { handleMongooseError } = require('../crudHandlers');

function signJwtToken(authDoc) {
  return jwt.sign(
    { id: authDoc._id, email: authDoc.email, role: authDoc.role },
    process.env.JWT_SECRET || 'default_jwt_secret',
    { expiresIn: '7d' }
  );
}

/**
 * Builds an Express Router for /register, /login, and /me authentication endpoints.
 * @param {Object} config
 * @param {import('mongoose').Model} config.AuthModel
 * @param {import('express').RequestHandler} config.authMiddleware
 * @param {Function} [config.isConnected]
 * @returns {import('express').Router}
 */
function createAuthRouter({
  AuthModel,
  authMiddleware,
  isConnected = () => mongoose.connection.readyState === 1
}) {
  const router = express.Router();

  const ensureConnected = (res) => {
    if (!isConnected()) {
      res.status(503).json({
        message: 'MongoDB ბაზასთან კავშირი არ არის დამყარებული (შეამოწმეთ MONGO_URI .env ფაილში)',
        statusCode: 503
      });
      return false;
    }
    return true;
  };

  // POST /api/auth/register
  router.post('/register', async (req, res) => {
    if (!ensureConnected(res)) return;
    try {
      const { email, password, role } = req.body || {};

      if (!email || !password) {
        return res.status(400).json({
          message: 'იმეილი და პაროლი სავალდებულოა',
          statusCode: 400
        });
      }

      if (String(password).length < 6) {
        return res.status(400).json({
          message: 'პაროლი უნდა შედგებოდეს მინიმუმ 6 სიმბოლოსგან',
          statusCode: 400
        });
      }

      const normalizedEmail = String(email).toLowerCase().trim();
      const existing = await AuthModel.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({
          message: 'მომხმარებელი ამ იმეილით უკვე არსებობს',
          statusCode: 409
        });
      }

      const hashedPassword = await bcrypt.hash(String(password), 10);
      const created = await AuthModel.create({
        email: normalizedEmail,
        password: hashedPassword,
        ...(role ? { role: String(role).trim() } : {})
      });

      const token = signJwtToken(created);

      return res.status(201).json({
        message: 'რეგისტრაცია წარმატებით განხორციელდა',
        token,
        user: {
          id: created._id,
          email: created.email,
          role: created.role
        }
      });
    } catch (error) {
      return handleMongooseError(res, error, 'სერვერის შეცდომა რეგისტრაციისას');
    }
  });

  // POST /api/auth/login
  router.post('/login', async (req, res) => {
    if (!ensureConnected(res)) return;
    try {
      const { email, password } = req.body || {};

      if (!email || !password) {
        return res.status(400).json({
          message: 'იმეილი და პაროლი სავალდებულოა',
          statusCode: 400
        });
      }

      const normalizedEmail = String(email).toLowerCase().trim();
      const user = await AuthModel.findOne({ email: normalizedEmail });
      if (!user) {
        return res.status(401).json({
          message: 'არასწორი იმეილი ან პაროლი',
          statusCode: 401
        });
      }

      const isPasswordValid = await bcrypt.compare(String(password), user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          message: 'არასწორი იმეილი ან პაროლი',
          statusCode: 401
        });
      }

      const token = signJwtToken(user);

      return res.status(200).json({
        message: 'ავტორიზაცია წარმატებით განხორციელდა',
        token,
        user: {
          id: user._id,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      return handleMongooseError(res, error, 'სერვერის შეცდომა ავტორიზაციისას');
    }
  });

  // GET /api/auth/me (JWT protected)
  router.get('/me', authMiddleware, async (req, res) => {
    if (!ensureConnected(res)) return;
    try {
      const found = await AuthModel.findById(req.user.id).select('-password');
      if (!found) {
        return res.status(404).json({
          message: 'მომხმარებელი ვერ მოიძებნა',
          statusCode: 404
        });
      }

      return res.status(200).json({
        user: {
          id: found._id,
          email: found.email,
          role: found.role
        }
      });
    } catch (error) {
      return handleMongooseError(res, error, 'სერვერის შეცდომა');
    }
  });

  return router;
}

module.exports = {
  createAuthRouter,
  signJwtToken
};
