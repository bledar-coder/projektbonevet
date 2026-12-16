require('dotenv').config({ quiet: true });

const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const db = require('./db');
const { signToken, requireAuth, optionalAuth, requireAdmin } = require('./auth');

const app = express();
const PORT = process.env.PORT || 4000;

const PAGE_SIZE = 12;

const CATEGORIES = [
  'Textbooks',
  'Electronics',
  'Furniture',
  'Clothing',
  'Other'
];

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

const SORTS = {
  newest: 'l.id DESC',
  price_asc: 'l.price ASC, l.id DESC',
  price_desc: 'l.price DESC, l.id DESC'
};

// ---------- Security ----------

app.disable('x-powered-by');

app.use(helmet({
  // Uploaded images are public and are also loaded from the Vite dev server origin.
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      // Only upgrade to HTTPS when actually deployed behind HTTPS.
      'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
      'img-src': ["'self'", 'data:', 'blob:']
    }
  }
}));

app.use(express.json({ limit: '100kb' }));

const limiterOptions = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again later.' }
};

// Generous enough for normal browsing and live chat polling.
const generalLimiter = rateLimit({ ...limiterOptions, limit: 1000 });

// Failed logins and all registrations are throttled per IP.
const loginLimiter = rateLimit({
  ...limiterOptions,
  limit: 10,
  skipSuccessfulRequests: true
});

const registerLimiter = rateLimit({ ...limiterOptions, limit: 10 });

app.use('/api', generalLimiter);

// ---------- Image uploads ----------

const uploadDir = path.join(__dirname, 'uploads');

fs.mkdirSync(uploadDir, { recursive: true });

const IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,

    filename: (req, file, cb) => {
      cb(
        null,
        crypto.randomUUID() + IMAGE_TYPES[file.mimetype]
      );
    }
  }),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },

  fileFilter: (req, file, cb) => {
    if (!IMAGE_TYPES[file.mimetype]) {
      return cb(new Error('Only JPG, PNG, WEBP and GIF images are allowed'));
    }

    cb(null, true);
  }
});

function removeImage(name) {
  if (!name) return;

  const filename = path.basename(name);

  fs.unlink(
    path.join(uploadDir, filename),
    () => {}
  );
}

function verifyImage(req, res, next) {
  if (!req.file) return next();

  const buffer = fs.readFileSync(req.file.path);

  const signatures = {
    'image/jpeg': buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,

    'image/png': buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ),

    'image/gif': buffer.length >= 6 &&
      ['GIF87a', 'GIF89a'].includes(
        buffer.subarray(0, 6).toString()
      ),

    'image/webp': buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
  };

  if (!signatures[req.file.mimetype]) {
    removeImage(req.file.filename);
    req.file = null;

    return res.status(400).json({
      error: 'Invalid image file'
    });
  }

  next();
}

app.use('/uploads', express.static(uploadDir, {
  dotfiles: 'deny',
  index: false,
  maxAge: '1d'
}));

// ---------- Helpers ----------

const publicUser = user => ({
  id: user.id,
  name: user.name,
  email: user.email,
  is_admin: !!user.is_admin
});

const LISTING_SELECT = `
  SELECT l.*, u.name AS seller_name,
  EXISTS(
    SELECT 1 FROM favorites f
    WHERE f.listing_id = l.id AND f.user_id = ?
  ) AS favorited
  FROM listings l
  JOIN users u ON u.id = l.user_id
`;

const shape = row => row && ({
  ...row,
  sold: !!row.sold,
  favorited: !!row.favorited
});

function getListing(id, userId = 0) {
  return shape(
    db.prepare(
      LISTING_SELECT + ' WHERE l.id = ?'
    ).get(userId, id)
  );
}

function validId(value) {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function readListing(body) {
  const title = String(body.title || '').trim().replace(/\s+/g, ' ');
  const description = String(body.description || '').trim();

  const rawPrice = body.price;
  const price =
    (typeof rawPrice === 'number' || typeof rawPrice === 'string') &&
    String(rawPrice).trim() !== ''
      ? Math.round(Number(rawPrice) * 100) / 100
      : NaN;

  const category = body.category;
  const item_condition = body.item_condition;

  if (title.length < 3 || title.length > 80) {
    return { error: 'Title must be 3 to 80 characters' };
  }

  if (description.length < 10 || description.length > 2000) {
    return { error: 'Description must be 10 to 2000 characters' };
  }

  if (
    !Number.isFinite(price) ||
    price < 0 ||
    price > 1000000
  ) {
    return { error: 'Enter a valid price' };
  }

  if (!CATEGORIES.includes(category)) {
    return { error: 'Choose a category' };
  }

  if (!CONDITIONS.includes(item_condition)) {
    return { error: 'Choose a condition' };
  }

  return {
    value: {
      title,
      description,
      price,
      category,
      item_condition
    }
  };
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

// ---------- Authentication ----------

app.post('/api/auth/register', registerLimiter, (req, res) => {
  const body = req.body || {};

  const name = String(body.name || '').trim().replace(/\s+/g, ' ');
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (name.length < 2 || name.length > 60) {
    return res.status(400).json({ error: 'Invalid name' });
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return res.status(400).json({ error: 'Invalid email' });
  }

  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({
      error: 'Password must be 8 to 72 characters'
    });
  }

  const adminEmail = (
    process.env.ADMIN_EMAIL || ''
  ).trim().toLowerCase();

  const isAdmin = adminEmail && email === adminEmail ? 1 : 0;

  try {
    const info = db.prepare(`
      INSERT INTO users (name, email, password_hash, is_admin)
      VALUES (?, ?, ?, ?)
    `).run(
      name,
      email,
      bcrypt.hashSync(password, 12),
      isAdmin
    );

    const user = db.prepare(
      'SELECT * FROM users WHERE id = ?'
    ).get(info.lastInsertRowid);

    res.status(201).json({
      token: signToken(user),
      user: publicUser(user)
    });

  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'That email is already registered'
      });
    }

    throw err;
  }
});

app.post('/api/auth/login', loginLimiter, (req, res) => {
  const body = req.body || {};

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const user = db.prepare(
    'SELECT * FROM users WHERE email = ?'
  ).get(email);

  if (
    !user ||
    !bcrypt.compareSync(password, user.password_hash)
  ) {
    return res.status(401).json({
      error: 'Wrong email or password'
    });
  }

  res.json({
    token: signToken(user),
    user: publicUser(user)
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({
    user: publicUser(req.user)
  });
});

// ---------- Metadata ----------

app.get('/api/meta', (req, res) => {
  res.json({
    categories: CATEGORIES,
    conditions: CONDITIONS
  });
});

// ---------- Listings ----------

app.get('/api/listings', optionalAuth, (req, res) => {
  const {
    q = '',
    category = '',
    sort = 'newest',
    mine,
    favorites
  } = req.query;

  const me = req.user ? req.user.id : 0;
  const onlyMine = mine === '1' || mine === 'true';
  const onlyFavorites = favorites === '1' || favorites === 'true';

  if ((onlyMine || onlyFavorites) && !me) {
    return res.status(401).json({
      error: 'Please log in'
    });
  }

  const where = [];
  const params = [];

  const term = String(q).trim().slice(0, 100);

  if (term) {
    where.push(
      "(l.title LIKE ? ESCAPE '\\' OR l.description LIKE ? ESCAPE '\\')"
    );

    const pattern = '%' + escapeLike(term) + '%';

    params.push(pattern, pattern);
  }

  if (CATEGORIES.includes(category)) {
    where.push('l.category = ?');
    params.push(category);
  }

  if (onlyMine) {
    where.push('l.user_id = ?');
    params.push(me);
  } else if (onlyFavorites) {
    where.push(`
      l.id IN (
        SELECT listing_id FROM favorites
        WHERE user_id = ?
      )
    `);

    params.push(me);
  } else {
    where.push('l.sold = 0');
  }

  const requestedPage = Math.max(
    1,
    Math.min(100000, parseInt(req.query.page, 10) || 1)
  );

  const whereSql = ' WHERE ' + where.join(' AND ');
  const orderSql = ' ORDER BY ' +
    (SORTS[sort] || SORTS.newest);

  const total = db.prepare(
    'SELECT COUNT(*) AS n FROM listings l' + whereSql
  ).get(...params).n;

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);

  const rows = db.prepare(
    LISTING_SELECT +
    whereSql +
    orderSql +
    ' LIMIT ? OFFSET ?'
  ).all(
    me,
    ...params,
    PAGE_SIZE,
    (page - 1) * PAGE_SIZE
  );

  res.json({
    items: rows.map(shape),
    page,
    pages,
    total
  });
});

app.get('/api/listings/:id', optionalAuth, (req, res) => {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({ error: 'Invalid listing ID' });
  }

  const listing = getListing(
    id,
    req.user ? req.user.id : 0
  );

  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }

  res.json(listing);
});

app.post(
  '/api/listings',
  requireAuth,
  upload.single('image'),
  verifyImage,
  (req, res) => {
    const { error, value } = readListing(req.body || {});

    if (error) {
      if (req.file) removeImage(req.file.filename);

      return res.status(400).json({ error });
    }

    try {
      const info = db.prepare(`
        INSERT INTO listings (
          user_id, title, description, price,
          category, item_condition, image
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        req.user.id,
        value.title,
        value.description,
        value.price,
        value.category,
        value.item_condition,
        req.file ? req.file.filename : null
      );

      res.status(201).json(
        getListing(info.lastInsertRowid, req.user.id)
      );
    } catch (err) {
      if (req.file) removeImage(req.file.filename);
      throw err;
    }
  }
);

app.put(
  '/api/listings/:id',
  requireAuth,
  upload.single('image'),
  verifyImage,
  (req, res) => {
    const id = validId(req.params.id);

    const fail = (status, error) => {
      if (req.file) removeImage(req.file.filename);

      return res.status(status).json({ error });
    };

    if (!id) return fail(400, 'Invalid listing ID');

    const existing = db.prepare(
      'SELECT * FROM listings WHERE id = ?'
    ).get(id);

    if (!existing) {
      return fail(404, 'Listing not found');
    }

    if (existing.user_id !== req.user.id && !req.user.is_admin) {
      return fail(403, 'You cannot edit this listing');
    }

    const { error, value } = readListing(req.body || {});

    if (error) return fail(400, error);

    const removeOld = req.body.remove_image === 'true';

    const newImage = req.file
      ? req.file.filename
      : removeOld ? null : existing.image;

    try {
      db.prepare(`
        UPDATE listings
        SET title = ?,
            description = ?,
            price = ?,
            category = ?,
            item_condition = ?,
            image = ?
        WHERE id = ?
      `).run(
        value.title,
        value.description,
        value.price,
        value.category,
        value.item_condition,
        newImage,
        id
      );
    } catch (err) {
      if (req.file) removeImage(req.file.filename);
      throw err;
    }

    if ((req.file || removeOld) && existing.image) {
      removeImage(existing.image);
    }

    res.json(getListing(id, req.user.id));
  }
);

app.patch('/api/listings/:id/sold', requireAuth, (req, res) => {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({ error: 'Invalid listing ID' });
  }

  const existing = db.prepare(
    'SELECT * FROM listings WHERE id = ?'
  ).get(id);

  if (!existing) {
    return res.status(404).json({ error: 'Listing not found' });
  }

  if (existing.user_id !== req.user.id && !req.user.is_admin) {
    return res.status(403).json({
      error: 'You cannot change this listing'
    });
  }

  const sold = req.body?.sold === true ||
    req.body?.sold === 1 ||
    req.body?.sold === 'true' ? 1 : 0;

  db.prepare(
    'UPDATE listings SET sold = ? WHERE id = ?'
  ).run(sold, id);

  res.json(getListing(id, req.user.id));
});

app.delete('/api/listings/:id', requireAuth, (req, res) => {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({ error: 'Invalid listing ID' });
  }

  const existing = db.prepare(
    'SELECT * FROM listings WHERE id = ?'
  ).get(id);

  if (!existing) {
    return res.status(404).json({ error: 'Listing not found' });
  }

  if (existing.user_id !== req.user.id && !req.user.is_admin) {
    return res.status(403).json({
      error: 'You cannot delete this listing'
    });
  }

  db.prepare(
    'DELETE FROM listings WHERE id = ?'
  ).run(id);

  removeImage(existing.image);

  res.json({ ok: true });
});

// ---------- Favorites ----------

const toggleFavorite = db.transaction((userId, listingId) => {
  const existing = db.prepare(`
    SELECT 1 FROM favorites
    WHERE user_id = ? AND listing_id = ?
  `).get(userId, listingId);

  if (existing) {
    db.prepare(`
      DELETE FROM favorites
      WHERE user_id = ? AND listing_id = ?
    `).run(userId, listingId);
  } else {
    db.prepare(`
      INSERT INTO favorites (user_id, listing_id)
      VALUES (?, ?)
    `).run(userId, listingId);
  }

  return !existing;
});

app.post('/api/listings/:id/favorite', requireAuth, (req, res) => {
  const id = validId(req.params.id);

  if (!id) {
    return res.status(400).json({ error: 'Invalid listing ID' });
  }

  const listing = db.prepare(
    'SELECT id FROM listings WHERE id = ?'
  ).get(id);

  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }

  const favorited = toggleFavorite(req.user.id, id);

  res.json({ favorited });
});

// ---------- Messages ----------

const CONVERSATIONS_SQL = `
  SELECT
    m.listing_id,
    l.title AS listing_title,
    CASE
      WHEN m.sender_id = @me THEN m.receiver_id
      ELSE m.sender_id
    END AS other_id,
    u.name AS other_name,
    m.body AS last_body,
    m.created_at AS last_at
  FROM messages m
  JOIN listings l ON l.id = m.listing_id
  JOIN users u ON u.id = CASE
    WHEN m.sender_id = @me THEN m.receiver_id
    ELSE m.sender_id
  END
  WHERE m.id IN (
    SELECT MAX(id)
    FROM messages
    WHERE sender_id = @me OR receiver_id = @me
    GROUP BY
      listing_id,
      CASE
        WHEN sender_id = @me THEN receiver_id
        ELSE sender_id
      END
  )
  ORDER BY m.id DESC
`;

app.get('/api/conversations', requireAuth, (req, res) => {
  const conversations = db.prepare(
    CONVERSATIONS_SQL
  ).all({ me: req.user.id });

  res.json(conversations);
});

app.get('/api/messages', requireAuth, (req, res) => {
  const listingId = validId(req.query.listing_id);
  const otherId = validId(req.query.other_id);

  if (!listingId || !otherId || otherId === req.user.id) {
    return res.status(400).json({
      error: 'Invalid conversation'
    });
  }

  const listing = db.prepare(
    'SELECT id, user_id FROM listings WHERE id = ?'
  ).get(listingId);

  if (!listing) {
    return res.status(404).json({
      error: 'Listing not found'
    });
  }

  if (
    listing.user_id !== req.user.id &&
    listing.user_id !== otherId
  ) {
    return res.status(403).json({
      error: 'Invalid conversation'
    });
  }

  const exists = db.prepare(`
    SELECT 1 FROM messages
    WHERE listing_id = ?
    AND (
      (sender_id = ? AND receiver_id = ?)
      OR
      (sender_id = ? AND receiver_id = ?)
    )
    LIMIT 1
  `).get(
    listingId,
    req.user.id,
    otherId,
    otherId,
    req.user.id
  );

  if (!exists) {
    return res.status(403).json({
      error: 'Conversation not found'
    });
  }

  const messages = db.prepare(`
    SELECT id, sender_id, receiver_id, body, created_at
    FROM messages
    WHERE listing_id = ?
    AND (
      (sender_id = ? AND receiver_id = ?)
      OR
      (sender_id = ? AND receiver_id = ?)
    )
    ORDER BY id ASC
    LIMIT 500
  `).all(
    listingId,
    req.user.id,
    otherId,
    otherId,
    req.user.id
  );

  res.json(messages);
});

app.post('/api/messages', requireAuth, (req, res) => {
  const body = req.body || {};

  const listingId = validId(body.listing_id);
  const receiverId = validId(body.receiver_id);
  const message = String(body.body || '').trim();

  if (
    !listingId ||
    !receiverId ||
    receiverId === req.user.id
  ) {
    return res.status(400).json({
      error: 'Invalid conversation'
    });
  }

  if (!message || message.length > 1000) {
    return res.status(400).json({
      error: 'Message must be 1 to 1000 characters'
    });
  }

  const listing = db.prepare(
    'SELECT id, user_id FROM listings WHERE id = ?'
  ).get(listingId);

  if (!listing) {
    return res.status(404).json({
      error: 'Listing not found'
    });
  }

  // A conversation must always involve the seller.
  if (
    listing.user_id !== req.user.id &&
    listing.user_id !== receiverId
  ) {
    return res.status(400).json({
      error: 'Invalid conversation'
    });
  }

  const receiver = db.prepare(
    'SELECT id FROM users WHERE id = ?'
  ).get(receiverId);

  if (!receiver) {
    return res.status(404).json({
      error: 'User not found'
    });
  }

  const info = db.prepare(`
    INSERT INTO messages (
      listing_id, sender_id, receiver_id, body
    )
    VALUES (?, ?, ?, ?)
  `).run(
    listingId,
    req.user.id,
    receiverId,
    message
  );

  const saved = db.prepare(
    'SELECT * FROM messages WHERE id = ?'
  ).get(info.lastInsertRowid);

  res.status(201).json(saved);
});

// ---------- Admin ----------

// List all users (admin only).
app.get('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
  const users = db.prepare(`
    SELECT id, name, email, is_admin, created_at
    FROM users
    ORDER BY id DESC
    LIMIT 500
  `).all();

  res.json(users);
});

// List all listings, including sold ones (admin only).
app.get('/api/admin/listings', requireAuth, requireAdmin, (req, res) => {
  const listings = db.prepare(
    LISTING_SELECT + ' ORDER BY l.id DESC LIMIT 500'
  ).all(req.user.id);

  res.json(listings.map(shape));
});

// ---------- Frontend (production build) ----------

const clientDir = path.join(__dirname, '..', '..', 'frontend', 'dist');

if (fs.existsSync(path.join(clientDir, 'index.html'))) {
  app.use(express.static(clientDir, {
    index: false,
    maxAge: '1h'
  }));

  // Single-page app fallback for client-side routes.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }

    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

// ---------- Errors ----------

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image must be under 5 MB'
      : err.message;

    return res.status(400).json({ error: message });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request is too large'
    });
  }

  if (err.status === 400 && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON'
    });
  }

  if (err.message && (
    err.message.startsWith('Only JPG') ||
    err.message.startsWith('Invalid')
  )) {
    return res.status(400).json({
      error: err.message
    });
  }

  console.error(err);

  res.status(500).json({
    error: 'Something went wrong'
  });
});

// ---------- Start server ----------

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
  });
}

module.exports = app;
