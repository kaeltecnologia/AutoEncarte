
import React, { useEffect, useState } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Generator from './pages/Generator';
import History from './pages/History';
import Media from './pages/Media';
import Templates from './pages/Templates';
import Conversations from './pages/Conversations';
import Dispatch from './pages/Dispatch';
import Connections from './pages/Connections';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminNotices from './pages/AdminNotices';
import AdminMedia from './pages/AdminMedia';
import AdminProducts from './pages/AdminProducts';
import AdminInbox from './pages/AdminInbox';
import AdminLayout from './components/AdminLayout';
import { supabase } from './lib/supabase';
import { profileService } from './services/profileService';
import { UserProfile } from './types';
import { PlanProvider } from './context/PlanContext';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<any>(undefined);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        profileService.getMyProfile().then(p => {
          setProfile(p);
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        profileService.getMyProfile().then(setProfile);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading || session === undefined) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600"></i></div>;
  if (!session) return <Navigate to="/login" replace />;
  
  // Check if user is cancelled
  if (profile?.status === 'CANCELADO') {
    supabase.auth.signOut();
    return <Navigate to="/login" replace />;
  }

  // Check demo expiry
  if (profile?.is_demo && profile.demo_expires_at) {
    if (new Date() > new Date(profile.demo_expires_at)) {
      supabase.auth.signOut();
      return <Navigate to="/login" replace />;
    }
  }

  // SUPERADMIN sempre vai para o painel admin
  if (profile?.role === 'SUPERADMIN') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <PlanProvider>
      <Layout>{children}</Layout>
    </PlanProvider>
  );
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    profileService.getMyProfile().then(p => {
      setProfile(p);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600"></i></div>;
  if (!profile || profile.role !== 'SUPERADMIN') return <Navigate to="/" replace />;

  return <AdminLayout>{children}</AdminLayout>;
};

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/signup" element={<Auth />} />
        
        {/* Admin Routes */}
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
        <Route path="/admin/inbox" element={<AdminRoute><AdminInbox /></AdminRoute>} />
        <Route path="/admin/notices" element={<AdminRoute><AdminNotices /></AdminRoute>} />
        <Route path="/admin/templates" element={<AdminRoute><Templates /></AdminRoute>} />
        <Route path="/admin/media" element={<AdminRoute><AdminMedia /></AdminRoute>} />
        <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />

        {/* App Routes */}
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/products" element={<ProtectedRoute><Products /></ProtectedRoute>} />
        <Route path="/generate" element={<ProtectedRoute><Generator /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/media" element={<ProtectedRoute><Media /></ProtectedRoute>} />
        <Route path="/connections" element={<ProtectedRoute><Connections /></ProtectedRoute>} />
        <Route path="/conversations" element={<ProtectedRoute><Conversations /></ProtectedRoute>} />
        <Route path="/dispatch" element={<ProtectedRoute><Dispatch /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
