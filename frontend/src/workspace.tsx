import { ClipboardList, LayoutDashboard, ListTodo, LogOut, ShieldCheck, UserRound, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Brand, Loading, Notice, RoleTag } from './components';
import { isEmulator } from './firebase';
import { endSession, useAccount, useSession } from './session';

export function RequireSession() {
  const session = useSession();
  const location = useLocation();
  if (session.state === 'loading') return <main className="standalone"><Loading /></main>;
  if (session.state === 'error') return <main className="standalone"><Notice>No se pudo cargar tu sesión. Revisa Firebase y recarga la página.</Notice></main>;
  if (session.state === 'authenticated') return <Outlet key={session.user.uid} />;
  return <Navigate replace to="/ingresar" state={{ from: location.pathname }} />;
}

export function RequireAdmin() {
  return useAccount().role === 'ADMIN' ? <Outlet /> : <Navigate replace to="/acceso-denegado" />;
}

export function Workspace() {
  const { user, role } = useAccount();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const name = user.displayName || user.email || 'Mi cuenta';

  async function logout() {
    setPending(true);
    setError(false);
    try {
      await endSession();
      navigate('/ingresar', { replace: true, state: { signedOut: true } });
    } catch {
      setError(true);
      setPending(false);
    }
  }

  return <div className="workspace">
    <aside className="sidebar">
      <Brand to="/panel" />
      <nav aria-label="Menú del panel">
        <div className="nav-group">
          <span className="nav-label">Mi espacio</span>
          <NavLink end to="/panel"><LayoutDashboard size={18} /> Resumen</NavLink>
          <NavLink to="/panel/tareas"><ListTodo size={18} /> Mis tareas</NavLink>
          <NavLink to="/panel/perfil"><UserRound size={18} /> Mi perfil</NavLink>
        </div>
        {role === 'ADMIN' && <div className="nav-group">
          <span className="nav-label">Administración</span>
          <NavLink end to="/admin"><ShieldCheck size={18} /> Resumen del sistema</NavLink>
          <NavLink to="/admin/usuarios"><UsersRound size={18} /> Usuarios</NavLink>
          <NavLink to="/admin/tareas"><ClipboardList size={18} /> Tareas del sistema</NavLink>
        </div>}
      </nav>
      {isEmulator && <div className="environment sidebar-mode"><i /> Emulador local</div>}
    </aside>
    <div className="workspace-body">
      <header className="account-header">
        <div className="account-info"><span className="avatar" aria-hidden="true">{name[0].toUpperCase()}</span>
          <span className="account-name" title={name}>{name}</span><RoleTag role={role} /></div>
        <button type="button" className="button quiet logout" onClick={() => void logout()} disabled={pending}>
          <LogOut size={17} /> Cerrar sesión
        </button>
      </header>
      <main className="workspace-content" id="contenido">
        {error && <Notice>No se pudo cerrar la sesión. Intenta de nuevo.</Notice>}
        <Outlet />
      </main>
    </div>
  </div>;
}
