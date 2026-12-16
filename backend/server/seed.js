/*
 * Demo data seeder for CampusMarket.
 *
 * Usage: npm run seed   (from the backend folder)
 *
 * WARNING: this wipes all users, listings, favorites and messages, removes
 * every uploaded image and recreates a clean, populated demo database.
 */

require('dotenv').config({
  path: require('path').join(__dirname, '..', '.env'),
  quiet: true
});

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./db');

const uploadsDir = path.join(__dirname, 'uploads');
const seedImagesDir = path.join(__dirname, 'seed-images');

const isoMinutesAgo = (minutes) =>
  new Date(Date.now() - minutes * 60 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');

const USERS = [
  {
    key: 'admin',
    name: 'Alex Morgan',
    email: 'admin@campusmarket.local',
    password: 'admin1234',
    isAdmin: true
  },
  {
    key: 'sara',
    name: 'Sara Seller',
    email: 'demo@campusmarket.local',
    password: 'demo1234',
    isAdmin: false
  },
  {
    key: 'ben',
    name: 'Ben Carter',
    email: 'ben@campusmarket.local',
    password: 'demo1234',
    isAdmin: false
  },
  {
    key: 'maya',
    name: 'Maya Patel',
    email: 'maya@campusmarket.local',
    password: 'demo1234',
    isAdmin: false
  },
  {
    key: 'leo',
    name: 'Leo Fischer',
    email: 'leo@campusmarket.local',
    password: 'demo1234',
    isAdmin: false
  }
];

const LISTINGS = [
  {
    key: 'macbook',
    seller: 'ben',
    title: 'MacBook Air 13" (M1, 2020) — 256 GB',
    description:
      'Selling my MacBook Air M1 because I upgraded to a newer model. Battery health is at 91%, only 180 charge cycles. Comes with the original charger, box and a silicone keyboard cover. No scratches or dents — the screen and body are in excellent shape.\n\nHappy to meet on campus so you can test it before buying.',
    price: 520,
    category: 'Electronics',
    condition: 'Like new',
    image: 'laptop.jpg',
    sold: false,
    minutesAgo: 40
  },
  {
    key: 'calculus',
    seller: 'sara',
    title: 'Calculus: Early Transcendentals (8th Edition)',
    description:
      'Stewart Calculus, 8th edition. Used for one semester — a few pencil notes in the first three chapters, no torn or missing pages. Perfect for Calculus I and II.',
    price: 28,
    category: 'Textbooks',
    condition: 'Like new',
    image: 'textbook-calculus.jpg',
    sold: false,
    minutesAgo: 120
  },
  {
    key: 'iphone',
    seller: 'maya',
    title: 'iPhone 11, 64 GB — unlocked, great battery',
    description:
      'Unlocked iPhone 11 in black. Battery was replaced last spring and still holds a full day easily. Small hairline scratch on the back glass (invisible with a case), screen is flawless. Comes with a clear case and a USB-C cable.',
    price: 190,
    category: 'Electronics',
    condition: 'Good',
    image: 'phone.jpg',
    sold: false,
    minutesAgo: 180
  },
  {
    key: 'headphones',
    seller: 'sara',
    title: 'White wireless headphones',
    description:
      'Comfortable white wireless headphones with about 20 hours of battery life. Used gently for a few months; ear pads are clean and there are no cracks or marks. Charging cable included.',
    price: 35,
    category: 'Electronics',
    condition: 'Good',
    image: 'headphones.jpg',
    sold: false,
    minutesAgo: 300
  },
  {
    key: 'textbook-bundle',
    seller: 'ben',
    title: 'General Chemistry + Calculus textbook bundle',
    description:
      'Two textbooks for the price of one: a General Chemistry textbook and an Anton Calculus book. Both show normal shelf wear, all pages intact. Great value if you are taking science or engineering courses this year.',
    price: 22,
    category: 'Textbooks',
    condition: 'Good',
    image: 'textbook-bundle.jpg',
    sold: false,
    minutesAgo: 480
  },
  {
    key: 'hoodie',
    seller: 'leo',
    title: 'Grey zip-up hoodie (L) — washed once',
    description:
      'Soft fleece-lined hoodie in heather grey, size large. Bought it in the wrong size and only washed it once, never worn outside. Full zip, two front pockets, drawstring hood.',
    price: 22,
    category: 'Clothing',
    condition: 'Good',
    image: null,
    sold: false,
    minutesAgo: 540
  },
  {
    key: 'books-cs',
    seller: 'leo',
    title: 'Computer science book bundle (Algorithms, networks)',
    description:
      'A stack of five computer science books, including Introduction to Algorithms and a computer networking textbook. Covers are a little worn but every copy is perfectly readable — ideal for first and second year CS students.',
    price: 30,
    category: 'Textbooks',
    condition: 'Good',
    image: 'books-cs.jpg',
    sold: false,
    minutesAgo: 720
  },
  {
    key: 'backpack',
    seller: 'maya',
    title: 'Campus backpack, 20L — water resistant',
    description:
      'Sturdy 20L backpack with a padded laptop sleeve (fits up to 15"), two side pockets and a hidden zip pocket on the back. Water resistant fabric, all zips work perfectly.',
    price: 20,
    category: 'Other',
    condition: 'Good',
    image: 'backpack.jpg',
    sold: false,
    minutesAgo: 1320
  },
  {
    key: 'study-desk',
    seller: 'sara',
    title: 'Solid oak study desk, 120 × 60 cm',
    description:
      'Solid oak study desk with a beautiful grain. The legs unscrew so it fits easily in a small car. A couple of light marks on the surface (see photo) but very sturdy — perfect for a dorm room or home office.',
    price: 75,
    category: 'Furniture',
    condition: 'Good',
    image: 'study-desk.jpg',
    sold: false,
    minutesAgo: 1560
  },
  {
    key: 'bookshelf',
    seller: 'leo',
    title: '5-tier bookshelf, white — 180 × 60 cm',
    description:
      'Tall white bookshelf with five shelves. Holds a full semester of textbooks and still looks tidy. Minor scuff on one side, otherwise in great condition. Pick-up only, I can help you carry it to the car.',
    price: 40,
    category: 'Furniture',
    condition: 'Good',
    image: 'bookshelf.jpg',
    sold: false,
    minutesAgo: 1800
  },
  {
    key: 'speaker',
    seller: 'ben',
    title: 'JBL Flip 5 Bluetooth speaker',
    description:
      'Portable Bluetooth speaker with punchy sound and about 10 hours of playtime. Fully waterproof, no scratches or marks. Charging cable included.',
    price: 45,
    category: 'Electronics',
    condition: 'Good',
    image: 'speaker.jpg',
    sold: false,
    minutesAgo: 2880
  },
  {
    key: 'sneakers',
    seller: 'maya',
    title: 'White low-top sneakers (EU 42)',
    description:
      'White leather sneakers, EU size 42. Worn a handful of times indoors — soles are barely touched and there are no creases on the toe box. Comes with the original box.',
    price: 35,
    category: 'Clothing',
    condition: 'Like new',
    image: 'sneakers.jpg',
    sold: false,
    minutesAgo: 2940
  },
  {
    key: 'gaming-mouse',
    seller: 'leo',
    title: 'Razer MMO gaming mouse — 12 side buttons',
    description:
      'Razer gaming mouse with 12 programmable side buttons. Works perfectly, no double-click issues or worn buttons. Great for MMOs and strategy games.',
    price: 25,
    category: 'Electronics',
    condition: 'Like new',
    image: 'gaming-mouse.jpg',
    sold: false,
    minutesAgo: 3000
  },
  {
    key: 'writing-desk',
    seller: 'maya',
    title: 'Compact writing desk with drawer',
    description:
      'Compact wooden writing desk, 90 × 50 cm, with a small drawer. Fits perfectly in a dorm room. Light signs of use on the top, very stable.',
    price: 45,
    category: 'Furniture',
    condition: 'Good',
    image: 'writing-desk.jpg',
    sold: false,
    minutesAgo: 3240
  },
  {
    key: 'denim-jacket',
    seller: 'ben',
    title: "Levi's denim jacket (M) — fleece lined",
    description:
      "Classic denim jacket in a men's medium, lined with soft white fleece — warm enough for autumn evenings. All buttons intact, no rips or stains.",
    price: 25,
    category: 'Clothing',
    condition: 'Good',
    image: 'denim-jacket.jpg',
    sold: false,
    minutesAgo: 4320
  },
  {
    key: 'pink-sweater',
    seller: 'sara',
    title: 'Pink knit sweater (S) — with matching booties',
    description:
      'Hand-knitted pink sweater in size small, never worn. Comes with a matching pair of knitted booties — a lovely gift set. Smoke-free home.',
    price: 18,
    category: 'Clothing',
    condition: 'Like new',
    image: 'pink-sweater.jpg',
    sold: true,
    minutesAgo: 4440
  },
  {
    key: 'desk-fan',
    seller: 'leo',
    title: 'Retro desk fan — 3 speeds, quiet motor',
    description:
      'Vintage-style desk fan with three speeds and a tilting head. Runs quietly and cools a desk area well. Some patina on the metal cage, which gives it character.',
    price: 15,
    category: 'Other',
    condition: 'Like new',
    image: 'desk-fan.jpg',
    sold: true,
    minutesAgo: 4560
  },
  {
    key: 'winter-sweater',
    seller: 'leo',
    title: 'Hand-knitted patterned sweater (M)',
    description:
      'Warm hand-knitted sweater in cream with a traditional pattern. Size medium, fits true to size. Only worn a few times last winter.',
    price: 15,
    category: 'Clothing',
    condition: 'Good',
    image: 'winter-sweater.jpg',
    sold: false,
    minutesAgo: 5760
  },
  {
    key: 'kettle',
    seller: 'sara',
    title: 'Electric kettle, 1.7 L — stainless steel',
    description:
      'Stainless steel electric kettle with a 1.7 L capacity and auto shut-off. Heats up fast, no limescale build-up. Moving out of my flat and selling the kitchen essentials.',
    price: 12,
    category: 'Other',
    condition: 'Like new',
    image: 'kettle.jpg',
    sold: false,
    minutesAgo: 7200
  },
  {
    key: 'film-camera',
    seller: 'maya',
    title: 'Vintage 35 mm film camera — fully working',
    description:
      'Classic 35 mm film camera with a sharp lens and working light meter. Tested with a roll of film last month — photos came out great. Strap included.',
    price: 85,
    category: 'Electronics',
    condition: 'Good',
    image: 'film-camera.jpg',
    sold: true,
    minutesAgo: 8640
  }
];

const FAVORITES = [
  ['sara', 'macbook'],
  ['sara', 'bookshelf'],
  ['sara', 'film-camera'],
  ['ben', 'calculus'],
  ['ben', 'study-desk'],
  ['maya', 'study-desk'],
  ['maya', 'headphones'],
  ['leo', 'macbook'],
  ['leo', 'kettle']
];

const MESSAGES = [
  // Sara (buyer) and Ben (seller) about the MacBook Air.
  {
    listing: 'macbook',
    sender: 'sara',
    receiver: 'ben',
    body: 'Hi Ben! Is the MacBook Air still available?',
    minutesAgo: 120
  },
  {
    listing: 'macbook',
    sender: 'ben',
    receiver: 'sara',
    body: 'Hey Sara, yes it is. It comes with the original charger and box.',
    minutesAgo: 115
  },
  {
    listing: 'macbook',
    sender: 'sara',
    receiver: 'ben',
    body: 'Great! Would you be open to €490?',
    minutesAgo: 110
  },
  {
    listing: 'macbook',
    sender: 'ben',
    receiver: 'sara',
    body: 'I could do €500 if you can pick it up on campus this week.',
    minutesAgo: 100
  },
  {
    listing: 'macbook',
    sender: 'sara',
    receiver: 'ben',
    body: 'Deal — does Thursday afternoon work for you?',
    minutesAgo: 35
  },
  {
    listing: 'macbook',
    sender: 'ben',
    receiver: 'sara',
    body: 'Thursday at 3 pm in the main library lobby works for me.',
    minutesAgo: 30
  },

  // Maya (buyer) and Sara (seller) about the oak study desk.
  {
    listing: 'study-desk',
    sender: 'maya',
    receiver: 'sara',
    body: 'Hi! Is the study desk still available? Would it fit in a small car?',
    minutesAgo: 160
  },
  {
    listing: 'study-desk',
    sender: 'sara',
    receiver: 'maya',
    body: "Hi Maya! Yes, it's still available. The legs unscrew, so it fits easily.",
    minutesAgo: 150
  },
  {
    listing: 'study-desk',
    sender: 'maya',
    receiver: 'sara',
    body: 'Perfect, could I come and see it tomorrow around noon?',
    minutesAgo: 20
  },

  // Leo (buyer) and Sara (seller) about the headphones.
  {
    listing: 'headphones',
    sender: 'leo',
    receiver: 'sara',
    body: 'Are the headphones still under warranty? And do they have noise cancelling?',
    minutesAgo: 260
  },
  {
    listing: 'headphones',
    sender: 'sara',
    receiver: 'leo',
    body: 'No noise cancelling, just good passive isolation. I bought them in March, so the warranty runs until next March.',
    minutesAgo: 240
  },
  {
    listing: 'headphones',
    sender: 'leo',
    receiver: 'sara',
    body: 'Good to know, thanks! I will get back to you after the weekend.',
    minutesAgo: 230
  }
];

function wipeUploads() {
  fs.mkdirSync(uploadsDir, { recursive: true });

  for (const entry of fs.readdirSync(uploadsDir)) {
    if (entry === '.gitkeep') continue;
    fs.rmSync(path.join(uploadsDir, entry), { recursive: true, force: true });
  }
}

function copySeedImage(filename) {
  if (!filename) return null;

  const source = path.join(seedImagesDir, filename);
  const target = path.join(uploadsDir, filename);

  if (!fs.existsSync(source)) {
    console.warn(`  ! Missing seed image "${filename}" — the listing will use a placeholder.`);
    return null;
  }

  fs.copyFileSync(source, target);
  return filename;
}

function main() {
  console.log('Seeding CampusMarket demo data...');

  const hashes = new Map();
  const hashFor = (password) => {
    if (!hashes.has(password)) {
      hashes.set(password, bcrypt.hashSync(password, 10));
    }
    return hashes.get(password);
  };

  const run = db.transaction(() => {
    db.exec('DELETE FROM messages; DELETE FROM favorites; DELETE FROM listings; DELETE FROM users;');
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('messages', 'listings', 'users');");

    const userIds = {};
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, is_admin, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    USERS.forEach((user, index) => {
      const info = insertUser.run(
        user.name,
        user.email,
        hashFor(user.password),
        user.isAdmin ? 1 : 0,
        isoMinutesAgo(60 * 24 * (30 - index * 3))
      );
      userIds[user.key] = Number(info.lastInsertRowid);
    });

    const listingIds = {};
    const insertListing = db.prepare(`
      INSERT INTO listings (
        user_id, title, description, price,
        category, item_condition, image, sold, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Insert oldest first so that higher IDs (and therefore the "newest" sort,
    // which orders by id) line up with more recent timestamps.
    const orderedListings = [...LISTINGS].sort(
      (a, b) => b.minutesAgo - a.minutesAgo
    );

    orderedListings.forEach((listing) => {
      const image = copySeedImage(listing.image);
      const info = insertListing.run(
        userIds[listing.seller],
        listing.title,
        listing.description,
        listing.price,
        listing.category,
        listing.condition,
        image,
        listing.sold ? 1 : 0,
        isoMinutesAgo(listing.minutesAgo)
      );
      listingIds[listing.key] = Number(info.lastInsertRowid);
    });

    const insertFavorite = db.prepare(
      'INSERT INTO favorites (user_id, listing_id) VALUES (?, ?)'
    );

    FAVORITES.forEach(([userKey, listingKey]) => {
      insertFavorite.run(userIds[userKey], listingIds[listingKey]);
    });

    const insertMessage = db.prepare(`
      INSERT INTO messages (listing_id, sender_id, receiver_id, body, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    MESSAGES.forEach((message) => {
      insertMessage.run(
        listingIds[message.listing],
        userIds[message.sender],
        userIds[message.receiver],
        message.body,
        isoMinutesAgo(message.minutesAgo)
      );
    });
  });

  wipeUploads();

  try {
    run();
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
    return;
  }

  console.log(`  ${USERS.length} users, ${LISTINGS.length} listings, ${FAVORITES.length} favorites, ${MESSAGES.length} messages created.`);
  console.log('');
  console.log('Demo accounts:');
  console.log('  Admin:  admin@campusmarket.local / admin1234');
  console.log('  User:   demo@campusmarket.local  / demo1234');
  console.log('  Others: ben@, maya@, leo@campusmarket.local / demo1234');
}

main();
db.close();
