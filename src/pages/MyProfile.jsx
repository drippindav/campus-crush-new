import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import ProfileCard from '../components/ProfileCard';

export default function MyProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([
      supabase.from('profiles').select('*, profile_photos (storage_path,position)').eq('id', user.id).single(),
      supabase.from('campus_verification_requests').select('status').eq('student_id', user.id).maybeSingle(),
    ]).then(([{data}, review]) => {
        if (!cancelled) {
          setProfile(data ? { ...data, verified: review.data?.status === 'approved',
            photoPaths: [...(data.profile_photos || [])].sort((a,b) => a.position - b.position).map(p => p.storage_path) } : null);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [user]);
  async function logout() {
    await supabase.auth.signOut();
    navigate('/login');
  }
  return <div className="workspace">
    <div className="page-heading"><div className="eyebrow">YOUR SPACE</div><h1>My profile</h1><p>See how your profile appears to other students.</p></div>
    {loading ? <div className="empty-panel">Loading profile…</div> : profile ? <div className="profile-column">
      <ProfileCard profile={profile}/>
      <div className="swipe-actions"><Link className="button primary" to="/profile-setup">Edit profile</Link>
        <button className="button secondary mobile-logout" onClick={logout}>Log out</button></div>
    </div> : <div className="empty-panel"><h2>Profile unavailable</h2><Link className="button primary" to="/profile-setup">Set up profile</Link></div>}
  </div>;
}
