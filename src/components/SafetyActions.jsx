import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function SafetyActions({ targetId, onBlocked }) {
  const { user } = useAuth();
  const [mode, setMode] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  if (!targetId || !user) return null;
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = mode === 'block'
        ? await supabase.from('campus_blocks').insert({ blocker_id: user.id, blocked_id: targetId })
        : await supabase.from('campus_reports').insert({ reporter_id: user.id, reported_id: targetId, reason, details });
      if (result.error) throw result.error;
      setNotice(mode === 'block' ? 'Student blocked.' : 'Report submitted for review.');
      setMode('');
      setReason('');
      setDetails('');
      if (mode === 'block') onBlocked?.();
    } catch { setNotice('Could not complete this action. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="safety-actions">
    <button className="subtle-button" onClick={() => { setMode('report'); setNotice(''); }}>Report</button>
    <button className="subtle-button" onClick={() => { setMode('block'); setNotice(''); }}>Block</button>
    {notice && <span role="status">{notice}</span>}
    {mode && <div className="inline-safety-form">
      <form className="auth-form" onSubmit={submit}>
        <strong>{mode === 'block' ? 'Block this student?' : 'Report this student'}</strong>
        {mode === 'block' ? <p>Their profile and matches will be hidden from your app.</p> : <>
          <label className="filter-field">Reason<select required value={reason} onChange={e => setReason(e.target.value)}>
            <option value="">Choose a reason</option>{['Harassment','Impersonation','Spam','Inappropriate content','Other'].map(r => <option key={r}>{r}</option>)}
          </select></label>
          <label className="filter-field">Details (optional)<textarea maxLength={500} value={details} onChange={e => setDetails(e.target.value)}/></label>
        </>}
        <div className="filter-actions"><button className="button secondary" type="button" onClick={() => setMode('')}>Cancel</button>
          <button className="button primary" disabled={busy} type="submit">{mode === 'block' ? 'Confirm block' : 'Submit report'}</button></div>
      </form>
    </div>}
  </div>;
}
