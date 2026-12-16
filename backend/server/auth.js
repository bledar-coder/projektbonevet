
const jwt = require('jsonwebtoken');
const db = require('./db');

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('A secure JWT_SECRET is required');
  }

  console.warn('WARNING: Using development JWT secret.');
}

const SECRET = JWT_SECRET || 'development-secret-change-before-production';

function signToken(user) {
  return jwt.sign(
    { id: user.id },
    SECRET,
    { expiresIn: '7d' }
  );
}

function readToken(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) return null;

  try {
    return jwt.verify(header.slice(7), SECRET);
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const payload = readToken(req);

  if (!payload || !Number.isInteger(payload.id)) {
    return res.status(401).json({ error: 'Please log in' });
  }

  const user = db.prepare(
    'SELECT id, name, email, is_admin FROM users WHERE id = ?'
  ).get(payload.id);

  if (!user) {
    return res.status(401).json({ error: 'Account not found' });
  }

  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    is_admin: !!user.is_admin
  };

  next();
}

function optionalAuth(req, res, next) {
  const payload = readToken(req);

  req.user = null;

  if (payload && Number.isInteger(payload.id)) {
    const user = db.prepare(
      'SELECT id, name, email, is_admin FROM users WHERE id = ?'
    ).get(payload.id);

    if (user) {
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        is_admin: !!user.is_admin
      };
    }
  }

  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  next();
}

module.exports = {
  signToken,
  requireAuth,
  optionalAuth,
  requireAdmin
};
