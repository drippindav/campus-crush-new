import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { hasBalanceRange } from '../lib/balanceRanges';

export default function RequireBalanceRange({ children }) {
  const { user } = useAuth();
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function check() {
      setStatus('loading');
      try {
        const { data, error } = await supabase.from('profiles').select('balance_range,age').eq('id', user.id).maybeSingle();
        if (error) throw error;
        if (!Number.isInteger(Number(data?.age)) || Number(data?.age) < 18 || Number(data?.age) > 100) {
          if (!cancelled) setStatus('age'); return;
        }
        if (!hasBalanceRange(data.balance_range)) { if (!cancelled) setStatus('required'); return; }
        const review = await supabase.from('campus_verification_requests').select('status').eq('student_id', user.id).maybeSingle();
        if (review.error) throw review.error;
        if (!cancelled) setStatus(review.data?.status === 'approved' ? 'ready' : 'verification');
      } catch {
        if (!cancelled) setStatus('error');
      }
    }
    check();
    return () => { cancelled = true; };
  }, [user, attempt]);
  if (status === 'required') return <Navigate to="/profile-setup?required=balance" replace/>;
  if (status === 'age') return <Navigate to="/profile-setup?required=age" replace/>;
  if (status === 'verification') return <Navigate to="/settings?required=verification" replace/>;
  if (status === 'error') return <div className="empty-panel" role="alert">
    <p>Could not load your profile requirements.</p>
    <button className="button primary" onClick={() => setAttempt(n => n + 1)}>Try again</button>
  </div>;
  if (status !== 'ready') return <div className="empty-panel" role="status">Loading profile…</div>;
  return children;
}
