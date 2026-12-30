import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CommunityProvider } from './context/CommunityContext';
import ProtectedRoute from './components/ProtectedRoute';
import RequireBalanceRange from './components/RequireBalanceRange';
import Navbar from './components/Navbar'; // <-- Navbar imported here
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProfileSetup from './pages/ProfileSetup';
import Discover from './pages/Discover';
import Matches from './pages/Matches';
import Chat from './pages/Chat';
import MyProfile from './pages/MyProfile';
import Settings from './pages/Settings';
import Activity from './pages/Activity';
import './styles/global.css';

function MemberRoute({ children }) {
  return <ProtectedRoute><RequireBalanceRange>{children}</RequireBalanceRange></ProtectedRoute>;
}

function AppContent() {
  const { pathname } = useLocation();
  const member = ['/dashboard', '/discover', '/matches', '/my-profile', '/profile-setup', '/settings', '/activity'].includes(pathname);
  return <>
    <Navbar />
    <main className={member ? 'member-content' : 'public-content'}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<MemberRoute><Dashboard /></MemberRoute>} />
        <Route path="/profile-setup" element={<ProtectedRoute><ProfileSetup /></ProtectedRoute>} />
        <Route path="/discover" element={<MemberRoute><Discover /></MemberRoute>} />
        <Route path="/matches" element={<MemberRoute><Matches /></MemberRoute>} />
        <Route path="/chat/:matchId" element={<MemberRoute><Chat /></MemberRoute>} />
        <Route path="/my-profile" element={<MemberRoute><MyProfile /></MemberRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/activity" element={<ProtectedRoute><Activity /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  </>;
}

function App() {
  return <BrowserRouter><AuthProvider><CommunityProvider><AppContent /></CommunityProvider></AuthProvider></BrowserRouter>;
}

export default App;
