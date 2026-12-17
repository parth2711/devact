import { lazy, Suspense } from 'react';
import { GenericPageSkeleton } from './components/SkeletonLoaders';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WorkspaceDock from './components/WorkspaceDock';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import OAuthCallback from './pages/OAuthCallback';
const DashboardExperience = lazy(() => import('./pages/DashboardExperience'));
const Profile = lazy(() => import('./pages/Profile'));
const CPTracker = lazy(() => import('./pages/CPTracker'));
const GitHubTracker = lazy(() => import('./pages/GitHubTracker'));
const RepoVisualizer = lazy(() => import('./pages/RepoVisualizer'));
const PracticeReview = lazy(() => import('./pages/PracticeReview'));
const ManageAccount = lazy(() => import('./pages/ManageAccount'));
const PublicProfile = lazy(() => import('./pages/PublicProfile'));
import NotFound from './pages/NotFound';
const Contests = lazy(() => import('./pages/Contests'));
const Journal = lazy(() => import('./pages/Journal'));
import './App.css';
import './styles/workspace.css';
import './styles/pointer.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Suspense fallback={<GenericPageSkeleton />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/preview/temple" element={<DashboardExperience preview />} />
              <Route path="/preview/workspace" element={<DashboardExperience preview />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgotpassword" element={<ForgotPassword />} />
              <Route path="/resetpassword/:token" element={<ResetPassword />} />
              <Route path="/oauth/callback" element={<OAuthCallback />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardExperience />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/github"
                element={
                  <ProtectedRoute>
                    <GitHubTracker />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cp"
                element={
                  <ProtectedRoute>
                    <CPTracker />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/repos"
                element={
                  <ProtectedRoute>
                    <RepoVisualizer />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/practice"
                element={
                  <ProtectedRoute>
                    <PracticeReview />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <ManageAccount />
                  </ProtectedRoute>
                }
              />
              <Route path="/u/:username" element={<PublicProfile />} />
              <Route
                path="/contests"
                element={<ProtectedRoute><Contests /></ProtectedRoute>}
              />
              <Route
                path="/journal"
                element={<ProtectedRoute><Journal /></ProtectedRoute>}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </main>
          <Footer />
          <WorkspaceDock />
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
