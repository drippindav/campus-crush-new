import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import MatchModal from '../components/MatchModal';
import ProfileCard from '../components/ProfileCard';
import Icon from '../components/Icon';
import DiscoveryFilters from '../components/DiscoveryFilters';
import SafetyActions from '../components/SafetyActions';
import { DEFAULT_FILTERS, GENDER_OPTIONS, activeFilterCount, applyDiscoveryFilters } from '../lib/discoveryFilters';
import { dailyScore, getBlockedIds, sharedInterests } from '../lib/community';
import { readSavedFilters, saveFilters } from '../lib/discoveryFilters';

export default function Discover() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [matchedUser, setMatchedUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [filters, setFilters] = useState(() => readSavedFilters(user?.id));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mode, setMode] = useState('daily');
  const [mine, setMine] = useState([]);
  const [lastPass, setLastPass] = useState(null);
  function updateFilters(next) {
    saveFilters(user?.id, next);
    setFilters(next);
    setLastPass(null);
  }
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data: mine, error: mineError } = await supabase.from('profiles').select('interests').eq('id', user.id).single();
        if (mineError) throw mineError;
        const { data: swipes, error: swipeError } = await supabase.from('swipes').select('swipee_id').eq('swiper_id', user.id);
        if (swipeError) throw swipeError;
        const blocked = await getBlockedIds(supabase, user.id);
        const excluded = [user.id, ...(swipes || []).map(s => s.swipee_id), ...blocked];
        if (filters.sharedOnly && !mine?.interests?.length) {
          if (!cancelled) { setProfiles([]); setIndex(0); }
          return;
        }
        let query = supabase.from('profiles').select('*').not('id', 'in', `(${excluded.join(',')})`);
        query = mode === 'recent' ? query.not('created_at', 'is', null).order('created_at', { ascending: false }).limit(30) : query.order('id').limit(100);
        query = applyDiscoveryFilters(query, filters, mine?.interests || []);
        const { data, error: profilesError } = await query;
        if (profilesError) throw profilesError;
        let photos = [];
        let verified = [];
        if (data?.length) {
          const result = await supabase.from('profile_photos').select('*').in('profile_id', data.map(p => p.id)).order('position');
          photos = result.data || [];
          const reviews = await supabase.from('campus_verification_requests').select('student_id').eq('status', 'approved').in('student_id', data.map(p => p.id));
          verified = (reviews.data || []).map(row => row.student_id);
        }
        if (!cancelled) {
          const ranked = [...(data || [])];
          if (mode === 'daily') ranked.sort((a, b) => dailyScore(b.id, b.interests || [], mine?.interests || []) - dailyScore(a.id, a.interests || [], mine?.interests || []));
          setMine(mine?.interests || []);
          setProfiles(ranked.map(p => ({ ...p, verified: verified.includes(p.id), photoPaths: photos.filter(photo => photo.profile_id === p.id).map(photo => photo.storage_path) })));
          setIndex(0);
        }
      } catch {
        if (!cancelled) { setProfiles([]); setIndex(0); setError('Could not load profiles. Please try again.'); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user, attempt, filters, mode]);

  async function swipe(direction) {
    const profile = profiles[index];
    if (!profile || busy) return;
    setBusy(true);
    setError('');
    try {
      const { error: swipeError } = await supabase.from('swipes').insert({ swiper_id: user.id, swipee_id: profile.id, direction });
      if (swipeError) throw swipeError;
      setLastPass(direction === 'pass' ? profile.id : null);
      setIndex(i => i + 1);
      if (index === profiles.length - 1) setAttempt(n => n + 1);
      if (direction === 'like') {
        const { data: matches } = await supabase.from('matches').select('*')
          .or(`and(user_a.eq.${user.id},user_b.eq.${profile.id}),and(user_a.eq.${profile.id},user_b.eq.${user.id})`);
        if (matches?.length) setMatchedUser(profile);
      }
    } catch {
      setError('Could not save your choice. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function undoPass() {
    if (!lastPass || busy) return;
    setBusy(true);
    const { error: undoError } = await supabase.from('swipes').delete().eq('swiper_id', user.id).eq('swipee_id', lastPass).eq('direction', 'pass');
    if (undoError) setError('Could not undo your pass.');
    else { setLastPass(null); setAttempt(n => n + 1); }
    setBusy(false);
  }

  const profile = profiles[index];
  return <div className="workspace">
    <div className="page-heading discover-heading"><div><div className="eyebrow">LASU COMMUNITY</div><h1>Discover</h1><p>Explore student profiles at your pace.</p></div>
      <button className="button secondary filter-trigger" disabled={busy} onClick={() => setFiltersOpen(true)}>
        <Icon name="filter" size={19}/> Filters{activeFilterCount(filters) > 0 && <span className="filter-count">{activeFilterCount(filters)}</span>}
      </button>
    </div>
    <div className="show-me-bar">
      <div><strong>Show me</strong><p>Choose whose profiles appear in Discover.</p></div>
      <label className="show-me-select">
        <span className="sr-only">Gender preference</span>
        <select value={filters.gender} disabled={busy} onChange={e => updateFilters({ ...filters, gender: e.target.value })}>
          {GENDER_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
    </div>
    <div className="discovery-tools">
      <label>Feed <select value={mode} onChange={e => { setMode(e.target.value); setLastPass(null); }}>
        <option value="daily">Daily recommendations</option><option value="recent">Recently joined</option>
      </select></label>
      {lastPass && <button className="subtle-button" disabled={busy} onClick={undoPass}>Undo last pass</button>}
    </div>
    {error && <div className="error-message" role="alert">{error}</div>}
    {loading ? <div className="empty-panel" role="status">Loading student profiles…</div> : !profile ?
      <div className="empty-panel"><span className="feature-icon"><Icon name="compass"/></span><h2>{activeFilterCount(filters) ? 'No profiles match these filters' : 'You’re all caught up'}</h2>
        <p>{activeFilterCount(filters) ? 'Try broadening your filters to see more students.' : 'There are no more profiles to show right now.'}</p>
        <button className="button primary" onClick={() => activeFilterCount(filters) ? updateFilters({ ...DEFAULT_FILTERS }) : setAttempt(n => n + 1)}>
          {activeFilterCount(filters) ? 'Clear filters' : 'Refresh profiles'}</button>
      </div> :
      <div className="discover-layout">
        <div>
          <ProfileCard key={profile.id} profile={profile} shared={sharedInterests(profile.interests, mine)}/>
          <div className="swipe-actions">
            <button className="button secondary" disabled={busy} onClick={() => swipe('pass')}><Icon name="close" size={20}/> Pass</button>
            <button className="button primary" disabled={busy} onClick={() => swipe('like')}><Icon name="heart" size={20}/> Like</button>
          </div>
          <SafetyActions targetId={profile.id} onBlocked={() => setAttempt(n => n + 1)}/>
        </div>
        <aside className="tip-panel"><span className="feature-icon"><Icon name="spark"/></span>
          <h2>Discover at your pace</h2><p>Like a profile to express interest. If you both like each other, you can start chatting.</p>
          <div className="tip-divider"/><Link className="inline-link" to="/matches">View your matches <Icon name="arrow" size={17}/></Link>
        </aside>
      </div>}
    <MatchModal matchedUser={matchedUser} onClose={() => setMatchedUser(null)}/>
    {filtersOpen && <DiscoveryFilters filters={filters} onClose={() => setFiltersOpen(false)}
      onApply={next => { updateFilters(next); setFiltersOpen(false); }}/>}
  </div>;
}
