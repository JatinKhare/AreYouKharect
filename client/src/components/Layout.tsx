import { Link, useLocation } from 'react-router-dom';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="nav-container">
          <div className="nav-logo-container">
            <Link to="/" className="nav-logo">
              AreYouKharect?
            </Link>
            <span className="nav-tagline">Think fast. Be Kharect.</span>
          </div>
          <div className="nav-links">
            <Link
              to="/bank"
              className={location.pathname.startsWith('/bank') ? 'active' : ''}
            >
              Question Bank
            </Link>
            <Link
              to="/sessions"
              className={location.pathname.startsWith('/sessions') ? 'active' : ''}
            >
              Sessions
            </Link>
          </div>
        </div>
      </nav>
      <main className="main-content">{children}</main>
    </div>
  );
}
