import { Link } from 'react-router-dom';
import { useCommunity } from '../context/CommunityContext';
import Icon from '../components/Icon';

export default function Activity() {
  const { activity, markActivityRead } = useCommunity();
  return <div className="workspace">
    <div className="page-heading"><div className="eyebrow">YOUR SPACE</div><h1>Activity</h1><p>Your recent match notifications on this device.</p></div>
    {!activity.length ? <div className="empty-panel"><span className="feature-icon"><Icon name="bell"/></span><h2>No notifications yet</h2>
      <p>New matches will appear here while the app is open.</p></div> : <>
      <button className="button secondary" onClick={markActivityRead}>Mark all as read</button>
      <div className="match-list activity-list">{activity.map(item => <Link className={'match-row' + (!item.read ? ' unread' : '')} to="/matches" key={item.matchId}>
        <span className="feature-icon"><Icon name="heart"/></span><span className="match-info"><strong>New match</strong>
          <small>{new Date(item.createdAt).toLocaleString()}</small></span><Icon name="arrow" size={18}/>
      </Link>)}</div>
    </>}
  </div>;
}
