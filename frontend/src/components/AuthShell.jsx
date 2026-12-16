import { Heart, MessageCircle, ShieldCheck } from 'lucide-react';
import Logo from './Logo.jsx';

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  panelTitle,
  panelText
}) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-form-side">
          <div className="auth-mobile-logo">
            <Logo />
          </div>

          <div className="auth-head">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          {children}

          {footer && <div className="auth-footer">{footer}</div>}
        </div>

        <aside className="auth-panel" aria-hidden="true">
          <div className="auth-panel-blob blob-one" />
          <div className="auth-panel-blob blob-two" />

          <div className="auth-panel-top">
            <Logo light />
          </div>

          <div className="auth-panel-body">
            <h2>{panelTitle}</h2>
            <p>{panelText}</p>

            <ul className="auth-benefits">
              <li>
                <span className="benefit-icon">
                  <Heart size={17} />
                </span>
                <div>
                  <strong>Save your favorites</strong>
                  <small>Bookmark deals and come back to them anytime.</small>
                </div>
              </li>
              <li>
                <span className="benefit-icon">
                  <MessageCircle size={17} />
                </span>
                <div>
                  <strong>Chat with confidence</strong>
                  <small>
                    Message buyers and sellers right inside CampusMarket.
                  </small>
                </div>
              </li>
              <li>
                <span className="benefit-icon">
                  <ShieldCheck size={17} />
                </span>
                <div>
                  <strong>Free to use</strong>
                  <small>
                    No listing fees, no commissions — just campus deals.
                  </small>
                </div>
              </li>
            </ul>
          </div>

          <div className="auth-panel-foot">
            © {new Date().getFullYear()} CampusMarket
          </div>
        </aside>
      </div>
    </div>
  );
}
