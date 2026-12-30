import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import illustration from '../assets/campus-illustration.svg';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { completionPercent } from '../lib/community';

export default function Dashboard() {
  const { user } = useAuth();
  const [completion, setCompletion] = useState(null);
  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase.from('profiles').select('*, profile_photos(storage_path)').eq('id', user.id).single()
      .then(({ data }) => { if (active && data) setCompletion(completionPercent(data)); });
    return () => { active = false; };
  }, [user]);
  return <div className="workspace">
    <div className="page-heading"><div className="eyebrow">YOUR SPACE</div><h1>Campus overview</h1><p>Welcome to your Campus Crush community.</p></div>
    <section className="dashboard-banner">
      <div><div className="eyebrow">DISCOVER</div><h2>Meet your campus community</h2><p>Explore student profiles and find people with interests like yours.</p>
        <Link to="/discover" className="button primary">Discover students <Icon name="arrow" size={18}/></Link></div>
      <img src={illustration} alt="" />
    </section>
    {completion !== null && <section className="completion-card">
      <div><strong>Profile completion</strong><span>{completion}%</span></div>
      <progress value={completion} max="100">{completion}%</progress>
      <Link className="inline-link" to="/profile-setup">Edit profile <Icon name="arrow" size={16}/></Link>
    </section>}
    <div className="quick-grid">
      {[['/matches', 'chat', 'Your matches', 'Open your conversations.'], ['/my-profile', 'user', 'My profile', 'Review and edit your details.']].map(([path, icon, title, desc]) =>
        <Link to={path} className="quick-card" key={path}><span className="feature-icon"><Icon name={icon}/></span><h3>{title}</h3><p>{desc}</p><span className="inline-link">Open <Icon name="arrow" size={16}/></span></Link>)}
    </div>
  </div>;
}
