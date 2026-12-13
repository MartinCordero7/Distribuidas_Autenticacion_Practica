import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AdminDashboard, AdminTasks, AdminUsers } from './admin';
import { AuthPage, Denied, Home } from './public';
import { SessionProvider } from './session';
import { Dashboard, EditTask, NewTask, ProfilePage, TaskList } from './tasks';
import { RequireAdmin, RequireSession, Workspace } from './workspace';
import './styles.css';

createRoot(document.getElementById('root')!).render(<BrowserRouter><SessionProvider>
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/ingresar" element={<AuthPage key="login" view="login" />} />
    <Route path="/registro" element={<AuthPage key="register" view="register" />} />
    <Route path="/recuperar" element={<AuthPage key="reset" view="reset" />} />
    <Route path="/acceso-denegado" element={<Denied />} />
    <Route element={<RequireSession />}>
      <Route element={<Workspace />}>
        <Route path="/panel" element={<Dashboard />} />
        <Route path="/panel/tareas" element={<TaskList />} />
        <Route path="/panel/tareas/nueva" element={<NewTask />} />
        <Route path="/panel/tareas/:id/editar" element={<EditTask />} />
        <Route path="/panel/perfil" element={<ProfilePage />} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/usuarios" element={<AdminUsers />} />
          <Route path="/admin/tareas" element={<AdminTasks />} />
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<main className="standalone"><h1>Página no encontrada</h1><Link className="button primary" to="/">Volver al inicio</Link></main>} />
  </Routes>
</SessionProvider></BrowserRouter>);
