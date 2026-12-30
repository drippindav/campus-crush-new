import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCommunity } from '../context/CommunityContext';
import { supabase } from '../lib/supabase';
import { DEFAULT_FILTERS, readSavedFilters, saveFilters } from '../lib/discoveryFilters';
import DiscoveryFilters from '../components/DiscoveryFilters';
import Icon from '../components/Icon';

export default function Settings() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { preferences, updatePreferences } = useCommunity();
  const [verification, setVerification] = useState('loading');
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(() => readSavedFilters(user.id));
  const [blocked, setBlocked] = useState([]);
  useEffect(() => {
    let active = true;
    async function load() {
      const [request, blocks] = await Promise.all([
        supabase.from('campus_verification_requests').select('status').eq('student_id', user.id).maybeSingle(),
        supabase.from('campus_blocks').select('blocked_id').eq('blocker_id', user.id),
      ]);
      if (!active) return;
      setVerification(request.error ? 'error' : request.data?.status || 'none');
      if (!blocks.error) setBlocked(blocks.data || []);
    }
    load().catch(() => { if (active) setVerification('error'); });
    return () => { active = false; };
  }, [user.id, refresh]);
  async function requestVerification() {
    const result = verification === 'rejected'
      ? await supabase.from('campus_verification_requests').update({ status: 'pending' }).eq('student_id', user.id)
      : await supabase.from('campus_verification_requests').insert({ student_id: user.id });
    const { error } = result;
    if (error) setNotice('Could not submit the request. Please try again.');
    else { setVerification('pending'); setNotice('Your request was submitted for campus review.'); }
  }
  async function unblock(id) {
    const { error } = await supabase.from('campus_blocks').delete().eq('blocker_id', user.id).eq('blocked_id', id);
    if (error) setNotice('Could not unblock this student.');
    else { setBlocked(rows => rows.filter(row => row.blocked_id !== id)); setNotice('Student unblocked.'); }
  }
  function toggle(key, value) { updatePreferences({ ...preferences, [key]: value }); }
  async function browserNotifications(enabled) {
    if (!enabled) { toggle('browserNotifications', false); return; }
    if (!('Notification' in window)) { setNotice('Browser notifications are unavailable here.'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') toggle('browserNotifications', true);
    else setNotice('Browser notifications were not enabled.');
  }
  async function logout() {
    await supabase.auth.signOut();
    navigate('/login');
  }
  return <div className="workspace">
    <div className="page-heading"><div className="eyebrow">YOUR SPACE</div><h1>Settings</h1><p>Manage your community and conversation preferences.</p></div>
    {params.get('required') === 'verification' && verification !== 'approved' &&
      <div className="required-notice">Campus review is required before you can open Discover. Request a review below or refresh your pending status.</div>}
    {notice && <div className="notice-panel" role="status">{notice} <button className="subtle-button" onClick={() => setNotice('')}>Dismiss</button></div>}
    <div className="settings-grid">
      <section className="settings-card"><span className="feature-icon"><Icon name="cap"/></span><h2>LASU verification</h2>
        <p>Request a campus review of your student affiliation.</p>
        {verification === 'none' || verification === 'rejected' ? <button className="button primary" onClick={requestVerification}>Request review</button> :
          <strong>{({ loading: 'Loading…', pending: 'Review pending', approved: 'Verified', error: 'Status unavailable' })[verification] || verification}</strong>}
        {verification === 'pending' && <button className="button secondary" onClick={() => setRefresh(n => n + 1)}>Refresh status</button>}
        {verification === 'approved' && <Link className="button primary" to="/discover">Open Discover</Link>}
      </section>
      <section className="settings-card"><span className="feature-icon"><Icon name="filter"/></span><h2>Match preferences</h2>
        <p>Set your age, gender, department, level and interest preferences.</p>
        <button className="button secondary" onClick={() => setFiltersOpen(true)}>Edit preferences</button>
      </section>
      <section className="settings-card"><span className="feature-icon"><Icon name="spark"/></span><h2>Appearance</h2>
        <label className="filter-field">Theme<select value={preferences.theme} onChange={e => toggle('theme', e.target.value)}>
          <option value="light">Light</option><option value="dark">Dark</option></select></label>
      </section>
      <section className="settings-card"><span className="feature-icon"><Icon name="chat"/></span><h2>Notifications and chat</h2>
        {[['matchNotifications','In-app match notifications'],['readReceipts','Share read receipts'],['typing','Show typing indicators']].map(([key,label]) =>
          <label className="check-field" key={key}><input type="checkbox" checked={preferences[key]} onChange={e => toggle(key, e.target.checked)}/> {label}</label>)}
        <label className="check-field"><input type="checkbox" checked={preferences.browserNotifications} onChange={e => browserNotifications(e.target.checked)}/> Browser notifications</label>
      </section>
      <section className="settings-card"><h2>Blocked students</h2>
        {!blocked.length ? <p>No students blocked.</p> : blocked.map(row => <div className="blocked-row" key={row.blocked_id}>
          <span>Blocked student</span><button className="button secondary" onClick={() => unblock(row.blocked_id)}>Unblock</button></div>)}
      </section>
      <section className="settings-card"><h2>Account</h2><button className="button secondary" onClick={logout}>Log out</button></section>
    </div>
    {filtersOpen && <DiscoveryFilters filters={{ ...DEFAULT_FILTERS, ...filters }} onClose={() => setFiltersOpen(false)}
      onApply={next => { setFilters(next); saveFilters(user.id, next); setFiltersOpen(false); setNotice('Match preferences saved.'); }}/>}
  </div>;
}
