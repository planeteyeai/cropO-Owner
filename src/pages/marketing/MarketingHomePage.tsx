import { Link } from 'react-router-dom';

export function MarketingHomePage() {
  return (
    <div className="page fade-in marketing-page">
      <header className="marketing-hero">
        <p className="dash-eyebrow">Marketing</p>
        <h1>Welcome</h1>
        <p>Notify farmers or update offers.</p>
      </header>

      <div className="marketing-card-grid">
        <Link to="/marketing/notifications" className="marketing-action-card">
          <span className="marketing-card-kicker">Push</span>
          <h2>Send notification</h2>
          <p>Message all farmers instantly.</p>
        </Link>
        <Link to="/marketing/offers" className="marketing-action-card">
          <span className="marketing-card-kicker">Offers</span>
          <h2>Manage offers</h2>
          <p>Edit text, image, and status.</p>
        </Link>
      </div>
    </div>
  );
}
