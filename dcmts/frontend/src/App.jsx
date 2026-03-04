import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import RoleGuard from './components/RoleGuard';
import Navbar from './components/Navbar';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AllCases from './pages/AllCases';
import ComplaintRegistration from './pages/ComplaintRegistration';
import CaseDetail from './pages/CaseDetail';
import EnquiryModule from './pages/EnquiryModule';
import DCAction from './pages/DCAction';
import AppealManagement from './pages/AppealManagement';
import NoticeManagement from './pages/NoticeManagement';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Protected Routes with Layout */}
          <Route
            path="/*"
            element={
              <RoleGuard>
                <div className="flex min-h-screen bg-slate-950">
                  <Navbar />
                  <main className="flex-1 p-4 md:p-8 overflow-y-auto relative h-screen">
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[100px] pointer-events-none -z-10" />
                    <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-violet-900/10 rounded-full blur-[100px] pointer-events-none -z-10" />
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />

                      <Route path="/dashboard" element={<Dashboard />} />

                      <Route path="/complaints" element={<AllCases />} />

                      <Route path="/complaints/new" element={
                        <RoleGuard allowedRoles={['cmd', 'disciplinary_authority']}>
                          <ComplaintRegistration />
                        </RoleGuard>
                      } />

                      <Route path="/cases/:id" element={<CaseDetail />} />

                      <Route path="/cases/:id/enquiry" element={
                        <RoleGuard allowedRoles={['cmd', 'enquiry_officer']}>
                          <EnquiryModule />
                        </RoleGuard>
                      } />

                      <Route path="/cases/:id/dc" element={
                        <RoleGuard allowedRoles={['cmd', 'disciplinary_authority']}>
                          <DCAction />
                        </RoleGuard>
                      } />

                      <Route path="/cases/:id/appeal" element={
                        <RoleGuard allowedRoles={['cmd', 'disciplinary_authority', 'employee']}>
                          <AppealManagement />
                        </RoleGuard>
                      } />

                      <Route path="/cases/:id/notices" element={<NoticeManagement />} />

                      <Route path="*" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                  </main>
                </div>
              </RoleGuard>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
