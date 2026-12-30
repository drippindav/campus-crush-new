import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCommunity } from '../context/CommunityContext';
import { supabase } from '../lib/supabase';
import Icon from './Icon';

export function Brand() {
  return <Link to="/" className="brand" aria-label="Campus Crush home">
    <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40" width="40" height="40">
      <circle cx="10" cy="10" r="7" fill="#f45a4e"/><circle cx="30" cy="10" r="7" fill="#382045"/>
      <path d="M3 20c10-1 17 4 17 17C9 37 3 31 3 20Z" fill="#f45a4e"/>
      <path d="M37 20c-10-1-17 4-17 17 11 0 17-6 17-17Z" fill="#382045"/>
      <path d="m20 4 2 6 4 2-4 2-2 6-2-6-4-2 4-2Z" fill="#f3a53b"/>
    </svg></span>
    <span>Campus <strong>Crush</strong></span>
  </Link>;
}

export default function Navbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { activity } = useCommunity();
  const navigate = useNavigate();
  const member = ['/dashboard', '/discover', '/matches', '/my-profile', '/profile-setup', '/settings', '/activity'].includes(pathname);
  if (pathname.startsWith('/chat/')) return null;
  const logout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };
  if (!member) return <header className="public-header">
    <Brand/>
    <div className="header-actions">
      {user ? <Link className="button primary" to="/dashboard">Open app <Icon name="arrow" size={18}/></Link> : <>
        <Link className="text-link" to="/login">Log in</Link>
        <Link className="button primary" to="/register">Get started <Icon name="arrow" size={18}/></Link>
      </>}
    </div>
  </header>;
  const links = [
    ['/dashboard', 'grid', 'Overview'],
    ['/discover', 'compass', 'Discover'],
    ['/matches', 'chat', 'Matches'],
    ['/activity', 'bell', 'Activity'],
    ['/my-profile', 'user', 'My profile'],
    ['/settings', 'settings', 'Settings'],
  ];
  return <aside className="sidebar">
    <Brand/>
    <div className="sidebar-label">YOUR SPACE</div>
    <nav className="member-nav" aria-label="Main navigation">
      {links.map(([path, icon, label]) => <NavLink key={path} to={path} className={({isActive}) => 'nav-item' + (isActive ? ' active' : '')}>
        <Icon name={icon}/><span>{label}</span>{path === '/activity' && activity.some(item => !item.read) && <span className="activity-dot" aria-label="Unread activity"/>}
      </NavLink>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="campus-tag"><Icon name="cap" size={20}/><span>LASU community</span></div>
      <button className="nav-item logout" onClick={logout}><Icon name="logout"/><span>Log out</span></button>
    </div>
  </aside>;
}
