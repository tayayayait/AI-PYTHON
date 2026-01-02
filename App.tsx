import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CustomerLayout } from './components/CustomerLayout';
import { Dashboard } from './components/Dashboard';
import { CaseDetail } from './components/CaseDetail';
import { OCRReview } from './components/OCRReview';
import { CustomerChat } from './components/CustomerChat';
import { CustomerStatus } from './components/CustomerStatus';
import { AdminAIPolicy } from './components/AdminAIPolicy';
import { Analytics } from './components/Analytics';
import { Settings } from './components/Settings';
import { CasesList } from './components/CasesList';
import { CaseCreate } from './components/CaseCreate';
import { RequireRole } from './components/RequireRole';
import { ROLE_HOME } from './routes';
import { Role } from './types';
import { useAppStore } from './store/useAppStore';

const RoleHomeRedirect: React.FC = () => {
  const role = useAppStore((state) => state.role);
  return <Navigate to={ROLE_HOME[role]} replace />;
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<RoleHomeRedirect />} />

      <Route element={<Layout />}>
        <Route
          path="dashboard"
          element={
            <RequireRole roles={[Role.ADMIN, Role.OPERATOR]}>
              <Dashboard />
            </RequireRole>
          }
        />
        <Route
          path="cases"
          element={
            <RequireRole roles={[Role.ADMIN, Role.OPERATOR]}>
              <CasesList />
            </RequireRole>
          }
        />
        <Route
          path="cases/new"
          element={
            <RequireRole roles={[Role.ADMIN, Role.OPERATOR]}>
              <CaseCreate />
            </RequireRole>
          }
        />
        <Route
          path="cases/:caseId"
          element={
            <RequireRole roles={[Role.ADMIN, Role.OPERATOR]}>
              <CaseDetail />
            </RequireRole>
          }
        />
        <Route
          path="ocr"
          element={
            <RequireRole roles={[Role.ADMIN, Role.OPERATOR]}>
              <OCRReview />
            </RequireRole>
          }
        />
        <Route
          path="ai"
          element={
            <RequireRole roles={[Role.ADMIN]}>
              <AdminAIPolicy />
            </RequireRole>
          }
        />
        <Route
          path="analytics"
          element={
            <RequireRole roles={[Role.ADMIN]}>
              <Analytics />
            </RequireRole>
          }
        />
        <Route
          path="settings"
          element={
            <RequireRole roles={[Role.ADMIN]}>
              <Settings />
            </RequireRole>
          }
        />
      </Route>

      <Route path="/customer" element={<CustomerLayout />}>
        <Route index element={<Navigate to="chat" replace />} />
        <Route
          path="chat"
          element={
            <RequireRole roles={[Role.CUSTOMER]}>
              <CustomerChat />
            </RequireRole>
          }
        />
        <Route
          path="status"
          element={
            <RequireRole roles={[Role.CUSTOMER]}>
              <CustomerStatus />
            </RequireRole>
          }
        />
      </Route>

      <Route path="*" element={<RoleHomeRedirect />} />
    </Routes>
  );
}

export default App;
