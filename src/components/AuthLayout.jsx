import illustration from '../assets/campus-illustration.svg';
import { Brand } from './Navbar';

export default function AuthLayout({ children }) {
  return <div className="auth-layout">
    <div className="auth-visual">
      <Brand/>
      <img src={illustration} alt=""/>
      <p>Connections start on campus.</p>
    </div>
    {children}
  </div>;
}
