import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import illustration from '../assets/campus-illustration.svg';

export default function Home() {
  const { user } = useAuth();
  return <div className="landing">
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot"/> THE LASU COMMUNITY</div>
        <h1>Your next favourite<br/><em>connection is on campus.</em></h1>
        <p>Meet fellow Lagos State University students who share your interests. Discover profiles, make a connection, and start a conversation.</p>
        <div className="hero-actions">
          <Link className="button primary large" to={user ? '/dashboard' : '/register'}>{user ? 'Open Campus Crush' : 'Create account'} <Icon name="arrow" size={20}/></Link>
          {!user && <Link className="button secondary large" to="/login">I already have an account</Link>}
        </div>
        <div className="hero-note"><Icon name="cap" size={21}/> Built for LASU students</div>
      </div>
      <div className="hero-art"><img src={illustration} alt="Illustration of two students framed by campus architecture"/></div>
    </section>
    <section className="how-section" aria-labelledby="how-title">
      <div className="section-heading"><div className="eyebrow">HOW IT WORKS</div><h2 id="how-title">Your campus, your connections</h2></div>
      <div className="feature-grid">
        {[
          ['user', '01', 'Create your profile', 'Share your department, interests and a little about yourself.'],
          ['compass', '02', 'Discover students', 'Explore profiles and like the people you want to know.'],
          ['chat', '03', 'Start chatting', 'When you both like each other, you can open a conversation.'],
        ].map(([icon, number, title, description]) => <article className="feature" key={number}>
          <div className="feature-top"><span className="feature-icon"><Icon name={icon}/></span><span className="feature-number">{number}</span></div>
          <h3>{title}</h3><p>{description}</p>
        </article>)}
      </div>
    </section>
  </div>;
}
