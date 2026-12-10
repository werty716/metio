import { Navigate, Route, Routes } from 'react-router-dom';
import { CallOverlay } from './components/CallOverlay';
import { AppShell } from './components/AppShell';
import { RequireAuth } from './components/RequireAuth';
import { Toasts } from './components/Toasts';
import { AuthPage } from './pages/AuthPage';
import { CallsPage } from './pages/CallsPage';
import { ChatsPage } from './pages/ChatsPage';
import { GroupsPage } from './pages/GroupsPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SettingsPage } from './pages/SettingsPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';

export function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/chats" element={<ChatsPage />} />
          <Route path="/chats/:chatId" element={<ChatsPage />} />
          <Route path="/groups" element={<GroupsPage />} />
          <Route path="/calls" element={<CallsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/chats" replace />} />
      </Routes>
      <CallOverlay />
      <Toasts />
    </>
  );
}
