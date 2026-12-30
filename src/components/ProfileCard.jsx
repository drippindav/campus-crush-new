import { useState } from 'react';
import Icon from './Icon';
import { supabase } from '../lib/supabase';

export default function ProfileCard({ profile, shared = [] }) {
  const [failed, setFailed] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = profile.photoPaths?.length ? profile.photoPaths : profile.photoUrl ? [profile.photoUrl] : [];
  const url = photos[photoIndex] ? supabase.storage.from('avatars').getPublicUrl(photos[photoIndex]).data.publicUrl : null;
  function movePhoto(direction) {
    setFailed(false);
    setPhotoIndex(i => (i + direction + photos.length) % photos.length);
  }
  const initials = (profile.display_name || 'Student').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return <article className="profile-card">
    <div className="profile-visual">
      {url && !failed ? <img src={url} alt={profile.display_name || 'Student profile'} onError={() => setFailed(true)}/> :
        <div className="avatar-placeholder"><span>{initials}</span></div>}
      <div className="photo-label"><Icon name="cap" size={17}/> {profile.verified ? 'LASU verified' : 'Campus profile'}</div>
      {photos.length > 1 && <div className="gallery-controls">
        <button onClick={() => movePhoto(-1)} aria-label="Previous photo">←</button>
        <span>{photoIndex + 1} / {photos.length}</span>
        <button onClick={() => movePhoto(1)} aria-label="Next photo">→</button>
      </div>}
    </div>
    <div className="profile-details">
      <h2>{profile.display_name || 'Student'}{profile.age ? `, ${profile.age}` : ''}</h2>
      {(profile.department || profile.academic_level) && <p className="profile-meta">{[profile.department, profile.academic_level && `${profile.academic_level} level`].filter(Boolean).join(' · ')}</p>}
      {profile.bio && <p className="profile-bio">{profile.bio}</p>}
      {shared.length > 0 && <div className="shared-badge"><Icon name="spark" size={15}/> {shared.length} shared {shared.length === 1 ? 'interest' : 'interests'}</div>}
      {Array.isArray(profile.profile_prompts) && profile.profile_prompts.map((prompt, i) => prompt?.answer &&
        <div className="profile-prompt" key={i}><strong>{prompt.question}</strong><p>{prompt.answer}</p></div>)}
      {profile.balance_range && <section className="balance-display" aria-label="Account balance range">
        <span className="balance-icon"><Icon name="wallet" size={20}/></span>
        <div><span>Account balance range</span><strong>{profile.balance_range}</strong><small>Self-reported</small></div>
      </section>}
      {Array.isArray(profile.interests) && profile.interests.length > 0 && <div className="chips">
        {profile.interests.map((interest, index) => <span className="chip" key={index}>{interest}</span>)}
      </div>}
    </div>
  </article>;
}
