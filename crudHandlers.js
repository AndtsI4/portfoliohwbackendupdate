const express = require('express');
const mongoose = require('mongoose');

/**
 * Escapes special RegExp characters for safe case-insensitive query matching.
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Maps Mongoose ValidationError / CastError / duplicate key errors into consistent HTTP responses.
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
 * Builds a MongoDB query filter combining optional exact filterField and keyword search.
 * @param {Object} queryParams Express req.query object
 * @param {string} [filterField] Exact match field name
 * @param {Array<string>} [searchFields] Fields searched with ?search=
 * @returns {Object}
 */
function buildFindFilter(queryParams, filterField, searchFields = []) {
  const filter = {};

  if (filterField && queryParams[filterField]) {
    filter[filterField] = new RegExp(`^${escapeRegex(queryParams[filterField])}$`, 'i');
  }

  if (queryParams.search && searchFields.length > 0) {
    const regex = new RegExp(escapeRegex(String(queryParams.search).trim()), 'i');
    filter.$or = searchFields.map((field) => ({ [field]: regex }));
  }

  return filter;
}

/**
 * Creates reusable Mongoose-backed RESTful CRUD handlers (GET, POST, PUT, PATCH, DELETE).
 * @param {Object} config
 * @param {import('mongoose').Model} config.Model Mongoose model for the resource
 * @param {string} config.resourceLabel Georgian label used in response messages
 * @param {string} config.itemKey JSON key for the returned document
 * @param {Array<string>} config.allowedFields Mutable fields permitted on POST, PUT, and PATCH
 * @param {string} [config.filterField] Optional query parameter name for case-insensitive exact filtering
 * @param {Array<string>} [config.searchFields] Optional fields searched via ?search=
 * @param {Function} [config.normalizePayload] Optional normalizer applied to picked payload fields
 * @param {Function} [config.isConnected] Connection check predicate
 * @returns {Object} Express route handlers
 */
function createCrudHandlers({
  Model,
  resourceLabel,
  itemKey,
  allowedFields,
  filterField,
  searchFields = [],
  normalizePayload = (payload) => payload,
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
    return normalizePayload(payload);
  };

  return {
    async getAll(req, res) {
      if (!ensureConnected(res)) return;
      try {
        const filter = buildFindFilter(req.query, filterField, searchFields);
        const docs = await Model.find(filter);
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
        if (doc.createdAt !== undefined) {
          payload.createdAt = doc.createdAt;
        }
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
        if (Object.keys(payload).length === 0) {
          return res.status(400).json({
            message: 'რედაქტირებისთვის გთხოვთ მიუთითოთ მინიმუმ ერთი ველი',
            statusCode: 400
          });
        }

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
  handleMongooseError,
  buildFindFilter
};
