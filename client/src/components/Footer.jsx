import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Footer() {
  const { user } = useAuth();
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">DevAct</div>
        <div className="footer-links">
          <a href="/#workflow">Workflow</a>
          <Link to={user ? '/dashboard' : '/preview/workspace'}>Workspace</Link>
          <Link to={user ? '/profile' : '/login'}>{user ? 'Profile' : 'Sign in'}</Link>
        </div>
        <p className="footer-copy">Copyright {new Date().getFullYear()} DevAct. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
