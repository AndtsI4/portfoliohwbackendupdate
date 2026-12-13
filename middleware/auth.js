const jwt = require('jsonwebtoken');

/**
 * Verifies the Bearer JWT token in Authorization header and attaches decoded payload to req.user.
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'ავტორიზაცია საჭიროა (JWT ტოკენი არ არის მოწოდებული)',
      statusCode: 401
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_jwt_secret');
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'არასწორი ან ვადაგასული JWT ტოკენი',
      statusCode: 401
    });
  }
}

module.exports = authMiddleware;
