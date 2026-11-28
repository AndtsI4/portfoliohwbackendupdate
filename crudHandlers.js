const express = require('express');

/**
 * Finds an item index by numeric/string id or slug.
 * @param {Array<Object>} items
 * @param {string} idParam
 * @returns {number}
 */
function findItemIndex(items, idParam) {
  return items.findIndex(
    (item) => String(item.id) === String(idParam) || (item.slug && item.slug === idParam)
  );
}

/**
 * Generates the next sequential numeric id for a collection.
 * @param {Array<Object>} items
 * @returns {number}
 */
function getNextId(items) {
  const numericIds = items.map((item) => Number(item.id)).filter(Number.isFinite);
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : 1;
}

/**
 * Validates that every required field is present and non-empty on body.
 * @param {Object} body
 * @param {Array<string>} requiredFields
 * @returns {Array<string>}
 */
function findMissingFields(body, requiredFields) {
  return requiredFields.filter(
    (field) => body[field] === undefined || body[field] === null || body[field] === ''
  );
}

/**
 * Creates reusable RESTful CRUD handlers (GET, POST, PUT, PATCH, DELETE) for a resource array.
 * @param {Object} config
 * @param {string} config.resourceName Human-readable singular resource name (e.g. "User")
 * @param {string} config.itemKey JSON key for deleted item response (e.g. "user")
 * @param {Array<Object>} config.items In-memory array backing the resource
 * @param {Array<string>} config.requiredFields Fields required for POST and PUT
 * @param {Array<string>} config.allowedFields Mutable fields permitted on POST, PUT, and PATCH
 * @param {string} [config.filterField] Optional query parameter name for exact case-insensitive filtering
 * @param {Function} [config.sanitizeFields] Optional transform applied to extracted fields
 * @returns {Object} Express route handlers
 */
function createCrudHandlers({
  resourceName,
  itemKey,
  items,
  requiredFields,
  allowedFields,
  filterField,
  sanitizeFields = (fields) => fields
}) {
  const notFound = (res) =>
    res.status(404).json({
      message: `${resourceName} not found`,
      statusCode: 404
    });

  const missingFieldsResponse = (res, missing) =>
    res.status(400).json({
      message: `Missing required fields: ${missing.join(', ')}`,
      statusCode: 400
    });

  const extractFields = (body, includeMissingAsUndefined) => {
    const extracted = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        extracted[field] = body[field];
      } else if (includeMissingAsUndefined) {
        extracted[field] = undefined;
      }
    }
    return sanitizeFields(extracted);
  };

  return {
    getAll(req, res) {
      if (filterField && req.query[filterField]) {
        const expected = String(req.query[filterField]).toLowerCase();
        const filtered = items.filter(
          (item) => item[filterField] && String(item[filterField]).toLowerCase() === expected
        );
        return res.status(200).json(filtered);
      }
      return res.status(200).json(items);
    },

    getById(req, res) {
      const idx = findItemIndex(items, req.params.id);
      if (idx === -1) return notFound(res);
      return res.status(200).json(items[idx]);
    },

    create(req, res) {
      const body = req.body || {};
      const missing = findMissingFields(body, requiredFields);
      if (missing.length > 0) return missingFieldsResponse(res, missing);

      const newItem = {
        id: getNextId(items),
        ...extractFields(body, false)
      };
      items.push(newItem);
      return res.status(201).json(newItem);
    },

    replace(req, res) {
      const idx = findItemIndex(items, req.params.id);
      if (idx === -1) return notFound(res);

      const body = req.body || {};
      const missing = findMissingFields(body, requiredFields);
      if (missing.length > 0) return missingFieldsResponse(res, missing);

      const updated = {
        id: items[idx].id,
        ...extractFields(body, true)
      };
      // Remove keys explicitly left undefined so full replacement doesn't keep stale omitted optional properties
      for (const key of Object.keys(updated)) {
        if (updated[key] === undefined) {
          delete updated[key];
        }
      }
      items[idx] = updated;
      return res.status(200).json(items[idx]);
    },

    patch(req, res) {
      const idx = findItemIndex(items, req.params.id);
      if (idx === -1) return notFound(res);

      const body = req.body || {};
      const patchData = extractFields(body, false);
      Object.assign(items[idx], patchData);
      return res.status(200).json(items[idx]);
    },

    remove(req, res) {
      const idx = findItemIndex(items, req.params.id);
      if (idx === -1) return notFound(res);

      const [deleted] = items.splice(idx, 1);
      return res.status(200).json({
        message: `${resourceName} deleted successfully`,
        [itemKey]: deleted
      });
    }
  };
}

/**
 * Builds an Express Router wired to GET, POST, PUT, PATCH, and DELETE CRUD routes.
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
  buildCrudRouter
};
