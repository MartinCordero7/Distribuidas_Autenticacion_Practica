import { ArrowLeft, ArrowRight, CheckCircle2, Circle, ClipboardList, KeyRound, ListChecks, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createUserWithEmailAndPassword, GoogleAuthProvider, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Brand, Loading, Notice } from './components';
import { auth, isEmulator } from './firebase';
import { authMessage } from './messages';
import { useSession } from './session';

function PublicHeader() {
  const { state } = useSession();
  return <header className="public-header">
    <div className="public-header-inner">
      <Brand />
      <nav aria-label="Navegación pública">
        {isEmulator && <span className="environment"><i /> Emulador local</span>}
        {state === 'authenticated'
          ? <Link className="button primary" to="/panel">Ir a mi panel <ArrowRight size={16} /></Link>
          : <Link className="button quiet" to="/ingresar">Iniciar sesión <ArrowRight size={16} /></Link>}
      </nav>
    </div>
  </header>;
}

function TaskIllustration() {
  return <div className="task-illustration" aria-hidden="true">
    <div className="illustration-orbit orbit-one" /><div className="illustration-orbit orbit-two" />
    <div className="illustration-card">
      <div className="illustration-heading"><span><ClipboardList size={24} /></span><div><b>Mis tareas</b><small>Espacio personal</small></div></div>
      <div className="illustration-row"><CheckCircle2 /><strong>Completada</strong><span /></div>
      <div className="illustration-row"><Circle className="in-progress-icon" /><strong>En progreso</strong><span /></div>
      <div className="illustration-row"><Circle /><strong>Pendiente</strong><span /></div>
    </div>
    <span className="illustration-shield"><ShieldCheck size={29} /></span>
  </div>;
}

export function Home() {
  const { state } = useSession();
  return <><PublicHeader /><main className="landing">
    <section className="landing-hero">
      <div className="landing-copy">
        <h1>Tus tareas.<br /><em>Tu espacio.</em></h1>
        <p>Organiza pendientes, cambia prioridades y sigue tu progreso desde un panel personal.</p>
        <div className="button-row">
          <Link className="button primary" to={state === 'authenticated' ? '/panel' : '/registro'}>
            {state === 'authenticated' ? 'Abrir mi panel' : 'Crear mi cuenta'} <ArrowRight size={18} />
          </Link>
          {state !== 'authenticated' && <Link className="button secondary" to="/ingresar">Iniciar sesión</Link>}
        </div>
      </div>
      <TaskIllustration />
    </section>
    <section className="landing-features" aria-label="Funciones de SecureTask">
      <div><ListChecks /><h2>Gestiona tus pendientes</h2><p>Registra tareas y actualiza su estado a medida que avanzas.</p></div>
      <div><ShieldCheck /><h2>Acceso personal</h2><p>Cada cuenta consulta y modifica sus propias tareas.</p></div>
      <div><KeyRound /><h2>Elige cómo entrar</h2><p>Accede con correo y contraseña o con una cuenta de Google.</p></div>
    </section>
  </main></>;
}

type AuthView = 'login' | 'register' | 'reset';
const authCopy = {
  login: { title: 'Iniciar sesión', subtitle: 'Accede a tus tareas desde tu cuenta.', submit: 'Iniciar sesión' },
  register: { title: 'Crear cuenta', subtitle: 'Configura el acceso a tu espacio personal.', submit: 'Crear cuenta' },
  reset: { title: 'Recuperar contraseña', subtitle: 'Solicita un enlace para restablecer tu contraseña.', submit: 'Enviar enlace' },
};

export function AuthPage({ view }: { view: AuthView }) {
  const session = useSession();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const copy = authCopy[view];
  const login = view === 'login';
  const registration = view === 'register';
  const reset = view === 'reset';

  if (session.state === 'authenticated') {
    const next = location.state?.from;
    return <Navigate replace to={typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/panel'} />;
  }

  async function perform(action: () => Promise<unknown>) {
    setError('');
    setPending(true);
    try { await action(); }
    catch (failure) { setError(authMessage(failure)); }
    finally { setPending(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth) return;
    const client = auth;
    const values = new FormData(event.currentTarget);
    const email = String(values.get('email')).trim();
    const password = String(values.get('password') ?? '');
    if (registration && password !== values.get('confirm')) {
      setError('Las contraseñas deben coincidir.');
      return;
    }
    await perform(async () => {
      if (registration) { await createUserWithEmailAndPassword(client, email, password); return; }
      if (login) { await signInWithEmailAndPassword(client, email, password); return; }
      try { await sendPasswordResetEmail(client, email); }
      catch (failure) {
        if ((failure as { code?: string }).code !== 'auth/user-not-found') throw failure;
      }
      setSent(true);
    });
  }

  function googleLogin() {
    if (!auth) return;
    const client = auth;
    void perform(() => signInWithPopup(client, new GoogleAuthProvider()));
  }

  return <><PublicHeader /><main className="auth-layout">
    <section className="auth-panel">
      <Link to={reset ? '/ingresar' : '/'} className="back-link"><ArrowLeft size={16} /> {reset ? 'Volver al inicio de sesión' : 'Volver al inicio'}</Link>
      <h1>{copy.title}</h1><p className="auth-subtitle">{copy.subtitle}</p>
      {session.state === 'loading' && <Loading />}
      {session.state === 'error' && <Notice>No se pudo cargar Firebase. Revisa la configuración y recarga esta página.</Notice>}
      {login && location.state?.signedOut && <Notice success>Sesión cerrada correctamente.</Notice>}
      {error && <Notice>{error}</Notice>}
      {sent && <Notice success>Si existe una cuenta asociada, recibirás un correo con el enlace de recuperación.</Notice>}
      {session.state === 'anonymous' && !sent && <form className="auth-form" onSubmit={submit}>
        <label>Correo electrónico<input type="email" name="email" autoComplete="email" placeholder="nombre@ejemplo.com" required /></label>
        {!reset && <label>Contraseña<input type="password" name="password" autoComplete={registration ? 'new-password' : 'current-password'}
          minLength={registration ? 8 : undefined} placeholder={registration ? 'Al menos 8 caracteres' : 'Tu contraseña'} required /></label>}
        {registration && <label>Confirmar contraseña<input type="password" name="confirm" autoComplete="new-password" required /></label>}
        {login && <Link className="forgot" to="/recuperar">¿Olvidaste tu contraseña?</Link>}
        <button className="button primary wide" disabled={pending}>{pending ? 'Procesando…' : copy.submit}<ArrowRight size={17} /></button>
      </form>}
      {login && session.state === 'anonymous' && <>
        <div className="divider"><span>o</span></div>
        <button type="button" className="button secondary wide google" onClick={googleLogin} disabled={pending}>
          <span className="google-icon" aria-hidden="true">G</span> Continuar con Google
        </button>
      </>}
      {login && <p className="auth-switch">¿Aún no tienes cuenta? <Link to="/registro">Regístrate</Link></p>}
      {registration && <p className="auth-switch">¿Ya tienes cuenta? <Link to="/ingresar">Inicia sesión</Link></p>}
    </section>
    <aside className="auth-aside"><TaskIllustration /></aside>
  </main></>;
}

export function Denied() {
  const session = useSession();
  return <><PublicHeader /><main className="standalone">
    <span className="standalone-icon"><ShieldCheck size={35} /></span>
    <h1>Acceso denegado</h1>
    <p>Esta sección requiere una cuenta con el rol ADMIN.</p>
    <Link to={session.state === 'authenticated' ? '/panel' : '/ingresar'} className="button primary">
      <ArrowLeft size={17} /> {session.state === 'authenticated' ? 'Volver a mi panel' : 'Iniciar sesión'}
    </Link>
  </main></>;
}
