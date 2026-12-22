import { Navigate, Route, Routes } from 'react-router';
import Layout from './src/components/Layout.jsx';
import { AuthProvider, useAuth } from './src/contexts/AuthContext.jsx';
import { NotificationProvider } from './src/contexts/NotificationContext.jsx';
import Alerts from './src/pages/Alerts.jsx';
import Audit from './src/pages/Audit.jsx';
import Commands from './src/pages/Commands.jsx';
import Compare from './src/pages/Compare.jsx';
import Dashboard from './src/pages/Dashboard.jsx';
import Devices from './src/pages/Devices.jsx';
import Explain from './src/pages/Explain.jsx';
import Login from './src/pages/Login.jsx';
import Profile from './src/pages/Profile.jsx';
import Users from './src/pages/Users.jsx';
import ZoneDetail from './src/pages/ZoneDetail.jsx';
import Zones from './src/pages/Zones.jsx';

function Pages() {
  const { user, attente } = useAuth();
  if (attente) return <p className="plein-ecran" role="status">{attente}</p>;
  if (!user) return <Login />;
  const admin = user.role === 'ADMIN';
  return (
    <NotificationProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="zones/:id" element={<ZoneDetail />} />
          <Route path="comparaison" element={<Compare />} />
          <Route path="comprendre" element={<Explain />} />
          <Route path="alertes" element={<Alerts />} />
          <Route path="commandes" element={<Commands />} />
          <Route path="profil" element={<Profile />} />
          {/* Cacher ces pages est un confort : la vraie protection est dans le serveur */}
          {admin && <Route path="admin/zones" element={<Zones />} />}
          {admin && <Route path="admin/esp32" element={<Devices />} />}
          {admin && <Route path="admin/utilisateurs" element={<Users />} />}
          {admin && <Route path="admin/journal" element={<Audit />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </NotificationProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Pages />
    </AuthProvider>
  );
}
