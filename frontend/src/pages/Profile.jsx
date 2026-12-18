import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Mail, User } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { updateProfile } from '../services/authService';
import { getErrorMessage } from '../services/api';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      setError('Name must be 2-50 characters');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const updated = await updateProfile({ name: trimmed });
      updateUser(updated);
      setName(updated.name);
      toast.success('Profile updated');
    } catch (err) {
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const joined = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Manage your account details.</p>
      </div>

      <div className="card flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-600 text-2xl font-bold text-white">{initials}</div>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">{user?.name}</h2>
          <p className="flex items-center justify-center gap-2 text-sm text-slate-500 sm:justify-start"><Mail size={15} /> {user?.email}</p>
          {joined && <p className="flex items-center justify-center gap-2 text-sm text-slate-500 sm:justify-start"><CalendarDays size={15} /> Joined {joined}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
        <h2 className="font-semibold">Account details</h2>
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <div className="relative">
            <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="name" className={`input pl-9 ${error ? 'input-error' : ''}`} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {error && <p className="field-error">{error}</p>}
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input cursor-not-allowed opacity-70" value={user?.email || ''} disabled />
          <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={saving || name.trim() === user?.name}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>

      <div className="card flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-semibold">Log out</h2>
          <p className="text-sm text-slate-500">Sign out of your account on this device.</p>
        </div>
        <button type="button" className="btn-danger" onClick={() => setConfirmLogout(true)}><LogOut size={16} /> Log out</button>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        message="You will need to sign in again to access your tasks."
        confirmLabel="Log out"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
