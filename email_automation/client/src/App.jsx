import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Campaigns from './pages/Campaigns';
import AdminProfile from './pages/AdminProfile';
import AdminManagement from './pages/AdminManagement';
import Templates from './pages/Templates';
import StoredData from './pages/StoredData';
import ProtectedRoute from './components/ProtectedRoute';

import WhatsAppContacts from './pages/WhatsAppContacts';
import WhatsAppTemplates from './pages/WhatsAppTemplates';
import WhatsAppData from './pages/WhatsAppData';
import InstagramContacts from './pages/InstagramContacts';
import InstagramTemplates from './pages/InstagramTemplates';
import InstagramData from './pages/InstagramData';
import Settings from './pages/Settings';

// Intelligent Marketing Automation Pages
import TemplateAnalytics from './pages/TemplateAnalytics';
import ABTesting from './pages/ABTesting';
import PitchGenerator from './pages/PitchGenerator';
import AIControl from './pages/AIControl';
import LeadDiscovery from './pages/LeadDiscovery';

// CV Automation Pages
import SendCvEmail from './pages/SendCvEmail';
import SendCvWhatsApp from './pages/SendCvWhatsApp';
import CvEmailData from './pages/CvEmailData';
import CvWhatsAppData from './pages/CvWhatsAppData';

function App() {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />

            {/* Email Automation Routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/users" element={
              <ProtectedRoute>
                <Layout>
                  <Users />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/campaigns" element={
              <ProtectedRoute>
                <Layout>
                  <Campaigns />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/templates" element={
              <ProtectedRoute>
                <Layout>
                  <Templates />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/data" element={
              <ProtectedRoute>
                <Layout>
                  <StoredData />
                </Layout>
              </ProtectedRoute>
            } />

            {/* WhatsApp Routes */}
            <Route path="/whatsapp/contacts" element={
              <ProtectedRoute>
                <Layout>
                  <WhatsAppContacts />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/whatsapp/templates" element={
              <ProtectedRoute>
                <Layout>
                  <WhatsAppTemplates />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/whatsapp/data" element={
              <ProtectedRoute>
                <Layout>
                  <WhatsAppData />
                </Layout>
              </ProtectedRoute>
            } />

            {/* Instagram Routes */}
            <Route path="/instagram/contacts" element={
              <ProtectedRoute>
                <Layout>
                  <InstagramContacts />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/instagram/templates" element={
              <ProtectedRoute>
                <Layout>
                  <InstagramTemplates />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/instagram/data" element={
              <ProtectedRoute>
                <Layout>
                  <InstagramData />
                </Layout>
              </ProtectedRoute>
            } />

            {/* Intelligent Marketing Automation Routes */}
            <Route path="/analytics/templates" element={
              <ProtectedRoute>
                <Layout>
                  <TemplateAnalytics />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/analytics/ab-testing" element={
              <ProtectedRoute>
                <Layout>
                  <ABTesting />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/pitch-generator" element={
              <ProtectedRoute>
                <Layout>
                  <PitchGenerator />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/ai-control" element={
              <ProtectedRoute>
                <Layout>
                  <AIControl />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/discovery" element={
              <ProtectedRoute>
                <Layout>
                  <LeadDiscovery />
                </Layout>
              </ProtectedRoute>
            } />


            {/* CV Automation Routes */}
            <Route path="/cv/send-email" element={
              <ProtectedRoute>
                <Layout>
                  <SendCvEmail />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/cv/send-whatsapp" element={
              <ProtectedRoute>
                <Layout>
                  <SendCvWhatsApp />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/cv/email-data" element={
              <ProtectedRoute>
                <Layout>
                  <CvEmailData />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/cv/whatsapp-data" element={
              <ProtectedRoute>
                <Layout>
                  <CvWhatsAppData />
                </Layout>
              </ProtectedRoute>
            } />

            {/* Admin Routes */}
            <Route path="/settings" element={
              <ProtectedRoute>
                <Layout>
                  <Settings />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/admins" element={
              <ProtectedRoute>
                <Layout>
                  <AdminManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Layout>
                  <AdminProfile />
                </Layout>
              </ProtectedRoute>
            } />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
}

export default App;

