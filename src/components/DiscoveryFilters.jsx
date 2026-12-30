import { useEffect, useRef, useState } from 'react';
import { DEFAULT_FILTERS, GENDER_OPTIONS, INTEREST_OPTIONS, validateFilters } from '../lib/discoveryFilters';
import Icon from './Icon';

export default function DiscoveryFilters({ filters, onApply, onClose }) {
  const dialog = useRef(null);
  const [draft, setDraft] = useState(() => ({ ...filters, interests: [...filters.interests] }));
  const [error, setError] = useState('');
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  const change = (key, value) => setDraft(current => ({ ...current, [key]: value }));
  function submit(event) {
    event.preventDefault();
    const message = validateFilters(draft);
    if (message) { setError(message); return; }
    onApply({ ...draft, department: draft.department.trim() });
  }
  return <dialog className="filter-dialog" ref={dialog} onCancel={onClose} aria-labelledby="filter-title">
    <div className="filter-header"><div><div className="eyebrow">DISCOVER</div><h2 id="filter-title">Discovery filters</h2></div>
      <button className="icon-button" type="button" onClick={onClose} aria-label="Close filters"><Icon name="close" size={20}/></button></div>
    <form onSubmit={submit} className="auth-form">
      <p>Choose who appears in your discovery feed.</p>
      <fieldset className="filter-group"><legend>Age range</legend><div className="filter-pair">
        <label>Minimum<input type="number" min="18" max="100" placeholder="18" value={draft.minAge} onChange={e => change('minAge', e.target.value)}/></label>
        <label>Maximum<input type="number" min="18" max="100" placeholder="100" value={draft.maxAge} onChange={e => change('maxAge', e.target.value)}/></label>
      </div></fieldset>
      <label className="filter-field">Show me<select value={draft.gender} onChange={e => change('gender', e.target.value)}>
        {GENDER_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
      <label className="filter-field">Academic level<select value={draft.level} onChange={e => change('level', e.target.value)}>
        <option value="">Any level</option>{[100,200,300,400,500].map(level => <option key={level} value={level}>{level} level</option>)}
      </select></label>
      <label className="filter-field">Faculty<input value={draft.faculty || ''} placeholder="Any faculty" maxLength={100} onChange={e => change('faculty', e.target.value)}/></label>
      <label className="filter-field">Department<input value={draft.department} placeholder="Any department" maxLength={100} onChange={e => change('department', e.target.value)}/></label>
      <fieldset className="filter-group"><legend>Interests</legend><div className="chips">
        {INTEREST_OPTIONS.map(interest => <button type="button" key={interest} className={'interest-chip' + (draft.interests.includes(interest) ? ' selected' : '')}
          aria-pressed={draft.interests.includes(interest)} onClick={() => change('interests', draft.interests.includes(interest)
            ? draft.interests.filter(i => i !== interest) : [...draft.interests, interest])}>{interest}</button>)}
      </div><small>Show students with any selected interest.</small></fieldset>
      <label className="check-field"><input type="checkbox" checked={draft.sharedOnly} onChange={e => change('sharedOnly', e.target.checked)}/> Share at least one of my interests</label>
      {error && <div className="error-message" role="alert">{error}</div>}
      <div className="filter-actions"><button type="button" className="button secondary" onClick={() => { setDraft({ ...DEFAULT_FILTERS, interests: [] }); setError(''); }}>Reset</button>
        <button type="submit" className="button primary">Apply filters</button></div>
    </form>
  </dialog>;
}
