const express = require('express');
const mongoose = require('mongoose');

/**
 * Escapes special RegExp characters for safe case-insensitive exact query matching.
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Maps Mongoose ValidationError / CastError / unexpected errors into consistent HTTP responses.
 * @param {import('express').Response} res
 * @param {Error} error
 * @param {string} fallbackMessage
 */
function handleMongooseError(res, error, fallbackMessage) {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      message: 'ვალიდაციის შეცდომა',
      errors,
      statusCode: 400
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      message: 'არასწორი ID ფორმატი',
      statusCode: 400
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'მონაცემი უკვე არსებობს',
      statusCode: 409
    });
  }

  return res.status(500).json({
    message: fallbackMessage,
    error: error.message,
    statusCode: 500
  });
}

/**
 * Creates reusable Mongoose-backed RESTful CRUD handlers (GET, POST, PUT, PATCH, DELETE).
 * @param {Object} config
 * @param {import('mongoose').Model} config.Model Mongoose model for the resource
 * @param {string} config.resourceLabel Georgian label used in response messages
 * @param {string} config.itemKey JSON key for the returned document
 * @param {Array<string>} config.allowedFields Mutable fields permitted on POST, PUT, and PATCH
 * @param {string} [config.filterField] Optional query parameter name for case-insensitive filtering
 * @param {Function} [config.isConnected] Connection check predicate (defaults to mongoose.connection.readyState === 1)
 * @returns {Object} Express route handlers
 */
function createCrudHandlers({
  Model,
  resourceLabel,
  itemKey,
  allowedFields,
  filterField,
  isConnected = () => mongoose.connection.readyState === 1
}) {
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

  const notFound = (res) =>
    res.status(404).json({
      message: `${resourceLabel} ვერ მოიძებნა`,
      statusCode: 404
    });

  const pickAllowedFields = (body) => {
    const payload = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        payload[field] = body[field];
      }
    }
    return payload;
  };

  return {
    async getAll(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const query = {};
        if (filterField && req.query[filterField]) {
          query[filterField] = new RegExp(`^${escapeRegex(req.query[filterField])}$`, 'i');
        }
        const docs = await Model.find(query);
        return res.status(200).json(docs);
      } catch (error) {
        return handleMongooseError(res, error, 'მონაცემების წამოღების შეცდომა');
      }
    },

    async getById(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const doc = await Model.findById(req.params.id);
        if (!doc) return notFound(res);
        return res.status(200).json(doc);
      } catch (error) {
        return handleMongooseError(res, error, 'მონაცემის წამოღების შეცდომა');
      }
    },

    async create(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const payload = pickAllowedFields(req.body || {});
        const created = await Model.create(payload);
        return res.status(201).json({
          message: `${resourceLabel} წარმატებით შეინახა ბაზაში`,
          [itemKey]: created
        });
      } catch (error) {
        return handleMongooseError(res, error, 'მონაცემის შენახვის შეცდომა');
      }
    },

    async replace(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const doc = await Model.findById(req.params.id);
        if (!doc) return notFound(res);

        const payload = pickAllowedFields(req.body || {});
        doc.overwrite(payload);
        const updated = await doc.save();

        return res.status(200).json({
          message: `${resourceLabel} წარმატებით განახლდა`,
          [itemKey]: updated
        });
      } catch (error) {
        return handleMongooseError(res, error, 'მონაცემის განახლების შეცდომა');
      }
    },

    async patch(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const payload = pickAllowedFields(req.body || {});
        const updated = await Model.findByIdAndUpdate(
          req.params.id,
          payload,
          { new: true, runValidators: true }
        );
        if (!updated) return notFound(res);

        return res.status(200).json({
          message: `${resourceLabel} წარმატებით დარედაქტირდა`,
          [itemKey]: updated
        });
      } catch (error) {
        return handleMongooseError(res, error, 'მონაცემის რედაქტირების შეცდომა');
      }
    },

    async remove(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const deleted = await Model.findByIdAndDelete(req.params.id);
        if (!deleted) return notFound(res);

        return res.status(200).json({
          message: `${resourceLabel} წარმატებით წაიშალა`,
          [itemKey]: deleted
        });
      } catch (error) {
        return handleMongooseError(res, error, 'მონაცემის წაშლის შეცდომა');
      }
    }
  };
}

/**
 * Builds an Express Router wired to GET, POST, PUT, PATCH, and DELETE routes.
 * @param {Object} handlers Handlers produced by createCrudHandlers
 * @returns {import('express').Router}
 */
function buildCrudRouter(handlers) {
  const router = express.Router();

  router.get('/', handlers.getAll);
  router.get('/:id', handlers.getById);
  router.post('/', handlers.create);
  router.put('/:id', handlers.replace);
  router.patch('/:id', handlers.patch);
  router.delete('/:id', handlers.remove);

  return router;
}

module.exports = {
  createCrudHandlers,
  buildCrudRouter,
  handleMongooseError
};
