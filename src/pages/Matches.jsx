import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import { getBlockedIds } from '../lib/community';

export default function Matches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      try {
        const blocked = await getBlockedIds(supabase, user.id);
        const { data: rows, error } = await supabase.from('matches').select('*').or(`user_a.eq.${user.id},user_b.eq.${user.id}`);
        if (error) throw error;
        const visibleRows = (rows || []).filter(m => !blocked.includes(m.user_a === user.id ? m.user_b : m.user_a));
        const ids = visibleRows.map(m => m.user_a === user.id ? m.user_b : m.user_a);
        const result = ids.length ? await supabase.from('profiles').select('*').in('id', ids) : { data: [] };
        if (result.error) throw result.error;
        if (!cancelled) {
          setMatches(visibleRows.map((m, i) => ({ ...m, profile: result.data?.find(p => p.id === ids[i]) })).filter(m => m.profile));
          setStatus('ready');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user]);
  return <div className="workspace">
    <div className="page-heading"><div className="eyebrow">YOUR SPACE</div><h1>Matches</h1><p>People you’ve connected with on campus.</p></div>
    {status === 'loading' ? <div className="empty-panel">Loading matches…</div> : status === 'error' ?
      <div className="empty-panel" role="alert">Could not load your matches. Please refresh the page.</div> : !matches.length ?
      <div className="empty-panel"><span className="feature-icon"><Icon name="chat"/></span><h2>No matches yet</h2><p>When you and another student like each other, you’ll see them here.</p>
        <Link className="button primary" to="/discover">Discover students <Icon name="arrow" size={18}/></Link></div> :
      <div className="match-list">{matches.map(m => <Link className="match-row" to={`/chat/${m.id}`} key={m.id}>
        <span className="match-avatar">{(m.profile.display_name || 'S')[0].toUpperCase()}</span>
        <span className="match-info"><strong>{m.profile.display_name || 'Student'}</strong><small>{[m.profile.department, m.profile.academic_level && `${m.profile.academic_level} level`].filter(Boolean).join(' · ')}</small></span>
        <span className="inline-link">Message <Icon name="arrow" size={17}/></span>
      </Link>)}</div>}
  </div>;
}
