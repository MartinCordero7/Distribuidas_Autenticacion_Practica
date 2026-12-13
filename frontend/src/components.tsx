import { Check, LoaderCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

export function Brand({ to = '/' }: { to?: string }) {
  return <Link to={to} className="brand" aria-label="SecureTask, inicio">
    <span className="brand-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
    <span>Secure<span className="brand-accent">Task</span></span>
  </Link>;
}

export function Loading() {
  return <p className="loading" role="status"><LoaderCircle size={19} aria-hidden="true" /> Cargando…</p>;
}

export function Notice({ children, success = false }: { children: ReactNode; success?: boolean }) {
  return <div className={success ? 'notice success' : 'notice'} role={success ? 'status' : 'alert'}>
    {success && <Check size={18} aria-hidden="true" />}{children}
  </div>;
}

export function PageHeading({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return <header className="page-heading">
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {children}
  </header>;
}

export function RoleTag({ role }: { role: 'USER' | 'ADMIN' }) {
  return <span className={`role-tag ${role.toLowerCase()}`}>{role}</span>;
}
