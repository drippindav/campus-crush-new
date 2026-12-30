import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';

export default function MatchModal({ matchedUser, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (matchedUser && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [matchedUser]);
  if (!matchedUser) return null;
  return <dialog className="match-dialog" ref={dialog} onCancel={onClose}>
    <span className="feature-icon"><Icon name="heart"/></span>
    <h2>It’s a match!</h2>
    <p>You and {matchedUser.display_name || 'another student'} liked each other. Your conversation is ready in Matches.</p>
    <Link className="button primary" to="/matches" onClick={onClose}>View matches <Icon name="arrow" size={18}/></Link>
    <button className="subtle-button" onClick={onClose}>Keep discovering</button>
  </dialog>;
}
