import { Link } from 'react-router-dom';
import { MapPin, MessagesSquare, ShieldCheck } from 'lucide-react';
import Logo from './Logo.jsx';
import { CATEGORIES } from '../lib/constants.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo light />
          <p>
            The student marketplace for textbooks, electronics, furniture and
            everything in between.
          </p>
        </div>

        <div className="footer-col">
          <h2>Explore</h2>
          <Link to="/browse">Browse all listings</Link>
          <Link to="/sell">Sell an item</Link>
          <Link to="/favorites">Favorites</Link>
          <Link to="/messages">Messages</Link>
        </div>

        <div className="footer-col">
          <h2>Categories</h2>
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/browse?category=${encodeURIComponent(category)}`}
            >
              {category}
            </Link>
          ))}
        </div>

        <div className="footer-col footer-safety">
          <h2>Stay safe on campus</h2>
          <p>
            <ShieldCheck size={16} aria-hidden="true" /> Meet in busy, public
            campus spots.
          </p>
          <p>
            <MapPin size={16} aria-hidden="true" /> Inspect items before you
            pay.
          </p>
          <p>
            <MessagesSquare size={16} aria-hidden="true" /> Keep chats inside
            CampusMarket.
          </p>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} CampusMarket. Built for students.</span>
        <span>Buy smart. Sell easy. Live well.</span>
      </div>
    </footer>
  );
}
