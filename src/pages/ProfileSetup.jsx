import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { INTEREST_OPTIONS } from '../lib/discoveryFilters';
import { BALANCE_RANGES, hasBalanceRange } from '../lib/balanceRanges';
import Icon from '../components/Icon';
import PhotoEditor from '../components/PhotoEditor';
import PromptEditor from '../components/PromptEditor';

const EMPTY = { displayName: '', age: '', gender: '', faculty: '', department: '', level: '', bio: '', balance: '', interests: [], prompts: [] };

export default function ProfileSetup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const balanceRequired = params.get('required') === 'balance';
  const [form, setForm] = useState(EMPTY);
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState([]);
  const [photoPaths, setPhotoPaths] = useState([]);
  const [originalPaths, setOriginalPaths] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (cancelled) return;
      if (data) setForm({
        displayName: data.display_name || '', age: data.age?.toString() || '', gender: data.gender || '',
        faculty: data.faculty || '', department: data.department || '', level: data.academic_level?.toString() || '',
        bio: data.bio || '', balance: data.balance_range?.trim() || '', interests: Array.isArray(data.interests) ? data.interests : [],
        prompts: Array.isArray(data.profile_prompts) ? data.profile_prompts : [],
      });
      const photos = await supabase.from('profile_photos').select('storage_path,position').eq('profile_id', user.id).order('position');
      if (cancelled) return;
      const paths = (photos.data || []).map(photo => photo.storage_path);
      setPhotoPaths(paths);
      setOriginalPaths(paths);
      if (balanceRequired && data?.display_name && data?.age >= 18 && data?.gender && data?.faculty && data?.department && data?.academic_level) setStep(2);
      setFetching(false);
    }
    load().catch(() => { if (!cancelled) { setError('Could not load your profile.'); setFetching(false); } });
    return () => { cancelled = true; };
  }, [user, balanceRequired]);

  async function submit(event) {
    event.preventDefault();
    if (step < 2) { setStep(s => s + 1); setError(''); return; }
    if (!form.displayName.trim() || Number(form.age) < 18 || !form.gender) {
      setStep(0); setError('Complete your personal details first.'); return;
    }
    if (!form.faculty.trim() || !form.department.trim() || !form.level) {
      setStep(1); setError('Complete your campus details first.'); return;
    }
    if (!hasBalanceRange(form.balance)) { setError('Select an account balance range.'); return; }
    setSaving(true);
    setError('');
    try {
      const details = {
        display_name: form.displayName, age: Number(form.age), gender: form.gender, faculty: form.faculty,
        department: form.department, academic_level: Number(form.level), bio: form.bio,
        balance_range: form.balance, interests: form.interests,
        profile_prompts: form.prompts.filter(prompt => prompt?.answer?.trim()).map(prompt => ({ ...prompt, answer: prompt.answer.trim() })),
      };
      const { data: updated, error: updateError } = await supabase.from('profiles').update(details).eq('id', user.id).select('id').maybeSingle();
      if (updateError) throw updateError;
      if (!updated) {
        const { error: insertError } = await supabase.from('profiles').insert({ id: user.id, ...details });
        if (insertError) throw insertError;
      }
      const removed = originalPaths.filter(path => !photoPaths.includes(path));
      if (removed.length) {
        const { error: removeError } = await supabase.from('profile_photos').delete().eq('profile_id', user.id).in('storage_path', removed);
        if (removeError) throw removeError;
      }
      for (let i = 0; i < photoPaths.length; i++) {
        const { error: positionError } = await supabase.from('profile_photos').update({ position: i }).eq('profile_id', user.id).eq('storage_path', photoPaths[i]);
        if (positionError) throw positionError;
      }
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const path = `${user.id}-${Math.random()}.${file.name.split('.').pop()}`;
        const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file);
        if (uploadError) throw uploadError;
        const { error: photoError } = await supabase.from('profile_photos').insert({ profile_id: user.id, storage_path: path, position: photoPaths.length + i });
        if (photoError) throw photoError;
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Could not save your profile. Please try again.');
    } finally { setSaving(false); }
  }

  if (fetching) return <div className="empty-panel">Loading profile…</div>;
  const titles = ['About you', 'Your campus', 'Interests and photo'];
  const descriptions = ['Start with the basics for your profile.', 'Tell students what you study at LASU.', 'Share a little more about yourself.'];
  return <div className="setup-wrap">
    <div className="setup-progress" aria-label={`Step ${step + 1} of 3`}>
      {titles.map((title, i) => <span key={title} className={i <= step ? 'filled' : ''}/>)}
    </div>
    <div className="auth-card setup-card">
      <div className="eyebrow">PROFILE · STEP {step + 1} OF 3</div>
      <h1>{titles[step]}</h1><p>{descriptions[step]}</p>
      {balanceRequired && <div className="required-notice">An account balance range is required to use Campus Crush.</div>}
      {params.get('required') === 'age' && <div className="required-notice">Campus Crush is for students aged 18 and over.</div>}
      {error && <div className="error-message" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={submit}>
        {step === 0 && <>
          <label className="filter-field">Display name<input value={form.displayName} onChange={e => change('displayName', e.target.value)} required placeholder="Name shown on your profile"/></label>
          <label className="filter-field">Age (18+)<input type="number" min="18" max="100" value={form.age} onChange={e => change('age', e.target.value)} required/></label>
          <label className="filter-field">Gender<select value={form.gender} onChange={e => change('gender', e.target.value)} required>
            <option value="">Select gender</option>{['Male','Female','Other'].map(g => <option key={g}>{g}</option>)}
          </select></label>
        </>}
        {step === 1 && <>
          <label className="filter-field">Faculty<input value={form.faculty} onChange={e => change('faculty', e.target.value)} required/></label>
          <label className="filter-field">Department<input value={form.department} onChange={e => change('department', e.target.value)} required/></label>
          <label className="filter-field">Academic level<select value={form.level} onChange={e => change('level', e.target.value)} required>
            <option value="">Select level</option>{[100,200,300,400,500].map(n => <option key={n} value={n}>{n} level</option>)}
          </select></label>
        </>}
        {step === 2 && <>
          <fieldset className="filter-group"><legend>Interests</legend><div className="chips">
            {INTEREST_OPTIONS.map(interest => <button type="button" key={interest} aria-pressed={form.interests.includes(interest)}
              className={'interest-chip' + (form.interests.includes(interest) ? ' selected' : '')}
              onClick={() => change('interests', form.interests.includes(interest) ? form.interests.filter(i => i !== interest) : [...form.interests, interest])}>{interest}</button>)}
          </div></fieldset>
          <label className="filter-field">Short bio<textarea rows="3" value={form.bio} onChange={e => change('bio', e.target.value)} placeholder="Tell students about yourself"/></label>
          <PhotoEditor paths={photoPaths} files={files} onPathsChange={setPhotoPaths} onFilesChange={setFiles}/>
          <PromptEditor value={form.prompts} onChange={value => change('prompts', value)}/>
          <fieldset className="balance-setting">
            <legend><Icon name="wallet" size={19}/> Account balance range</legend>
            <p>Required. Your selected range will be visible to other students on your profile.</p>
            <label className="filter-field">Displayed range<select required value={form.balance} onChange={e => change('balance', e.target.value)}>
              <option value="">Select a range</option>
              {form.balance && !BALANCE_RANGES.includes(form.balance) && <option value={form.balance}>{form.balance}</option>}
              {BALANCE_RANGES.map(value => <option key={value}>{value}</option>)}
            </select></label>
            <small>Self-reported. Do not enter account numbers or banking details.</small>
          </fieldset>
        </>}
        <div className="filter-actions">
          {step > 0 && <button type="button" className="button secondary" onClick={() => setStep(s => s - 1)}><Icon name="back" size={18}/> Back</button>}
          <button className="button primary" disabled={saving} type="submit">{saving ? 'Saving…' : step === 2 ? 'Save profile' : 'Continue'} <Icon name="arrow" size={18}/></button>
        </div>
      </form>
    </div>
  </div>;
}
