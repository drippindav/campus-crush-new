import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useCommunity } from '../context/CommunityContext';
import { getBlockedIds, REACTION_EMOJI, sharedInterests } from '../lib/community';
import SafetyActions from '../components/SafetyActions';

export default function Chat() {
  const { matchId } = useParams();
  const { user } = useAuth();
  const { preferences } = useCommunity();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [other, setOther] = useState(null);
  const [mine, setMine] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [typing, setTyping] = useState(false);
  const [status, setStatus] = useState('loading');
  const [notice, setNotice] = useState('');
  const channelRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTyping = useRef(0);
  const end = useRef(null);

  useEffect(() => {
    if (!user || !matchId) return;
    let active = true;
    async function load() {
      try {
        const { data: match, error } = await supabase.from('matches').select('*').eq('id', matchId).single();
        if (error || !match || ![match.user_a, match.user_b].includes(user.id)) throw new Error('Unavailable');
        const otherId = match.user_a === user.id ? match.user_b : match.user_a;
        if ((await getBlockedIds(supabase, user.id)).includes(otherId)) throw new Error('Unavailable');
        const [profile, self, msgs, reacts, reads] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', otherId).single(),
          supabase.from('profiles').select('interests').eq('id', user.id).single(),
          supabase.from('messages').select('*').eq('match_id', matchId).order('created_at'),
          supabase.from('campus_reactions').select('*').eq('match_id', matchId),
          supabase.from('campus_receipts').select('*').eq('match_id', matchId),
        ]);
        if (profile.error || msgs.error || reacts.error || reads.error) throw new Error('Unavailable');
        if (!active) return;
        setOther(profile.data); setMine(self.data?.interests || []); setMessages(msgs.data || []);
        setReactions(reacts.data || []); setReceipts(reads.data || []); setStatus('ready');
      } catch { if (active) setStatus('error'); }
    }
    load();
    const channel = supabase.channel(`campus-chat-${matchId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` }, payload => {
        setMessages(current => current.some(m => m.id === payload.new.id) ? current : [...current, payload.new]);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campus_reactions', filter: `match_id=eq.${matchId}` }, payload => {
        if (payload.eventType !== 'DELETE') setReactions(current => [
          ...current.filter(r => !(r.message_id === payload.new.message_id && r.user_id === payload.new.user_id)), payload.new,
        ]);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'campus_receipts', filter: `match_id=eq.${matchId}` }, payload => {
        setReceipts(current => [...current.filter(r => !(r.message_id === payload.new.message_id && r.reader_id === payload.new.reader_id)), payload.new]);
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId === user.id) return;
        setTyping(true);
        clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => setTyping(false), 2200);
      }).subscribe();
    channelRef.current = channel;
    return () => {
      active = false; clearTimeout(typingTimer.current); channelRef.current = null; supabase.removeChannel(channel);
    };
  }, [user, matchId]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
    if (!user || !preferences.readReceipts || status !== 'ready' || document.visibilityState !== 'visible') return;
    const unread = messages.filter(m => m.sender_id !== user.id && !receipts.some(r => r.message_id === String(m.id) && r.reader_id === user.id));
    if (!unread.length) return;
    const rows = unread.map(m => ({ message_id: String(m.id), reader_id: user.id, match_id: String(matchId) }));
    supabase.from('campus_receipts').upsert(rows, { onConflict: 'message_id,reader_id', ignoreDuplicates: true })
      .then(({ error }) => {
        if (!error) setReceipts(current => [...current, ...rows]);
      });
  }, [messages, receipts, user, preferences.readReceipts, status, matchId]);

  function changeDraft(value) {
    setDraft(value);
    if (preferences.typing && value && Date.now() - lastTyping.current > 1000) {
      lastTyping.current = Date.now();
      channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { userId: user.id } });
    }
  }
  async function send(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setDraft(''); setNotice('');
    const { data, error } = await supabase.from('messages').insert({ match_id: matchId, sender_id: user.id, content }).select().single();
    if (error) { setDraft(content); setNotice('Could not send your message.'); return; }
    if (data) setMessages(current => current.some(m => m.id === data.id) ? current : [...current, data]);
  }
  async function react(messageId, emoji) {
    const id = String(messageId);
    const { data, error } = await supabase.from('campus_reactions').upsert({
      message_id: id, user_id: user.id, match_id: String(matchId), emoji,
    }, { onConflict: 'message_id,user_id' }).select().single();
    if (error) { setNotice('Could not save reaction.'); return; }
    setReactions(current => [...current.filter(r => !(r.message_id === id && r.user_id === user.id)), data]);
  }
  async function unmatch() {
    if (!window.confirm('Unmatch this conversation? This cannot be undone.')) return;
    const { error } = await supabase.from('matches').delete().eq('id', matchId);
    if (error) setNotice('Could not unmatch.'); else navigate('/matches');
  }
  if (status === 'loading') return <div className="page-center">Loading chat…</div>;
  if (status === 'error') return <div className="page-center"><p>Conversation unavailable.</p><button className="button secondary" onClick={() => navigate('/matches')}>Back to matches</button></div>;
  const shared = sharedInterests(other?.interests, mine);
  return <div className="chat-page">
    <div className="chat-header">
      <button className="icon-button" onClick={() => navigate('/matches')} aria-label="Back to matches">←</button>
      <span className="match-avatar">{(other?.display_name || 'M')[0].toUpperCase()}</span>
      <div className="chat-title"><h2>{other?.display_name || 'Your match'}</h2><p>Campus conversation</p></div>
      <details className="chat-menu"><summary>Options</summary><SafetyActions targetId={other?.id} onBlocked={() => navigate('/matches')}/>
        <button className="subtle-button" onClick={unmatch}>Unmatch</button></details>
    </div>
    <div className="chat-messages">
      {!messages.length && <div className="starter-panel"><p>Start a conversation with {other?.display_name || 'your match'}.</p>
        {[shared.length ? `What do you enjoy about ${shared[0]}?` : 'How has your week on campus been?',
          other?.profile_prompts?.[0]?.answer ? `Tell me more about ${other.profile_prompts[0].answer}.` : 'What is your favourite campus spot?']
          .map(starter => <button className="button secondary" key={starter} onClick={() => setDraft(starter)}>{starter}</button>)}</div>}
      {messages.map(msg => <div className={'message-wrap' + (msg.sender_id === user.id ? ' own' : '')} key={msg.id}>
        <div className={'message-bubble' + (msg.sender_id === user.id ? ' mine' : '')}>{msg.content}</div>
        <div className="message-tools">
          {reactions.filter(r => r.message_id === String(msg.id)).map(r => <span key={r.user_id}>{r.emoji}</span>)}
          <details><summary>React</summary><div className="reaction-options">{REACTION_EMOJI.map(emoji =>
            <button key={emoji} onClick={e => { react(msg.id, emoji); e.currentTarget.closest('details').open = false; }}>{emoji}</button>)}</div></details>
          {msg.sender_id === user.id && receipts.some(r => r.message_id === String(msg.id) && r.reader_id !== user.id) && <small>Read</small>}
        </div>
      </div>)}
      {typing && <p className="typing-label">{other?.display_name || 'Your match'} is typing…</p>}
      {notice && <p role="alert">{notice}</p>}<div ref={end}/>
    </div>
    <form className="chat-compose" onSubmit={send}>
      <input aria-label="Message" value={draft} onChange={e => changeDraft(e.target.value)} placeholder="Write a message…"/>
      <button type="submit" className="button primary" disabled={!draft.trim()}>Send</button>
    </form>
  </div>;
}
