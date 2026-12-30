import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import { defaultPreferences, notificationKey, preferenceKey, readLocal, writeLocal } from '../lib/community';

const CommunityContext = createContext(null);
export const useCommunity = () => useContext(CommunityContext);

export function CommunityProvider({ children }) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [activity, setActivity] = useState([]);
  useEffect(() => {
    setPreferences(user ? { ...defaultPreferences(), ...readLocal(preferenceKey(user.id), {}) } : defaultPreferences());
    setActivity(user ? readLocal(notificationKey(user.id), []) : []);
  }, [user]);
  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
  }, [preferences.theme]);
  function updatePreferences(next) {
    setPreferences(next);
    if (user) writeLocal(preferenceKey(user.id), next);
  }
  function markActivityRead() {
    setActivity(current => {
      const next = current.map(item => ({ ...item, read: true }));
      if (user) writeLocal(notificationKey(user.id), next);
      return next;
    });
  }
  useEffect(() => {
    if (!user || !preferences.matchNotifications) return;
    const receive = payload => {
      const match = payload.new;
      if (match.user_a !== user.id && match.user_b !== user.id) return;
      setActivity(current => {
        if (current.some(item => item.matchId === String(match.id))) return current;
        const next = [{ matchId: String(match.id), createdAt: new Date().toISOString(), read: false }, ...current].slice(0, 100);
        writeLocal(notificationKey(user.id), next);
        return next;
      });
      if (preferences.browserNotifications && 'Notification' in window && Notification.permission === 'granted') {
        try { new Notification('Campus Crush', { body: 'You have a new match.' }); } catch { /* Browser may not support desktop notifications. */ }
      }
    };
    const channel = supabase.channel(`match-activity-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches', filter: `user_a=eq.${user.id}` }, receive)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches', filter: `user_b=eq.${user.id}` }, receive)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, preferences.matchNotifications, preferences.browserNotifications]);
  return <CommunityContext.Provider value={{ preferences, updatePreferences, activity, markActivityRead }}>{children}</CommunityContext.Provider>;
}
