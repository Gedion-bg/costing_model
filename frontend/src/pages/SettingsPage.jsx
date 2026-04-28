// frontend/src/pages/SettingsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/UI/GlassCard';
import DataTable from '../components/UI/DataTable';
import {
  User, Lock, Users, Settings, Activity, Database as DatabaseIcon,
  Clock, Shield, Edit2, Save, X, Plus, RefreshCcw,
  CheckCircle2, XCircle, AlertCircle, Info, ExternalLink
} from 'lucide-react';
import apiClient from '../api/client';

// -----------------------------------------------------------------------------
// Profile & Password Section
// -----------------------------------------------------------------------------
const ProfileSection = () => {
  const { user } = useAuth();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const handlePasswordChange = async () => {
    setPasswordError('');
    setPasswordSuccess('');
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    try {
      await apiClient.put('/auth/change-password', { currentPassword, newPassword });
      setPasswordSuccess('Password changed successfully.');
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err.response?.data?.error || 'Failed to change password.');
    }
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <User className="text-emerald-400" size={24} />
        <h2 className="text-xl font-medium text-white">Profile & Password</h2>
      </div>
      <div className="space-y-2 text-sm text-white/70 mb-4">
        <p><span className="text-white/50">Username:</span> {user?.username}</p>
        <p><span className="text-white/50">Full Name:</span> {user?.full_name}</p>
        <p><span className="text-white/50">Role:</span> {user?.role}</p>
      </div>

      {isChangingPassword ? (
        <div className="space-y-3 border-t border-white/10 pt-4">
          <input
            type="password"
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white"
          />
          <input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white"
          />
          <input
            type="password"
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white"
          />
          {passwordError && <p className="text-rose-400 text-xs">{passwordError}</p>}
          {passwordSuccess && <p className="text-emerald-400 text-xs">{passwordSuccess}</p>}
          <div className="flex gap-2">
            <button onClick={handlePasswordChange} className="bg-emerald-600 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <Save size={14} /> Save
            </button>
            <button onClick={() => { setIsChangingPassword(false); setPasswordError(''); setPasswordSuccess(''); }} className="bg-white/10 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <X size={14} /> Cancel
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setIsChangingPassword(true)} className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">
          <Lock size={14} /> Change Password
        </button>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// User Management Section (Finance/CEO only)
// -----------------------------------------------------------------------------
const UserManagementSection = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [form, setForm] = useState({ username: '', full_name: '', role: 'PLANT', password: '' });
  const canManage = user?.role === 'EXECUTIVE' || user?.role === 'FINANCE';

  const fetchUsers = useCallback(async () => {
    if (!canManage) return;
    setLoading(true);
    try {
      const res = await apiClient.get('/auth/users');
      setUsers(res.data || []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleAddOrUpdate = async () => {
    try {
      if (editingUserId) {
        await apiClient.put(`/auth/users/${editingUserId}`, form);
      } else {
        await apiClient.post('/auth/users', form);
      }
      setShowAddModal(false);
      setEditingUserId(null);
      setForm({ username: '', full_name: '', role: 'PLANT', password: '' });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Operation failed.');
    }
  };

  const handleEdit = (u) => {
    setForm({ username: u.username, full_name: u.full_name, role: u.role, password: '' });
    setEditingUserId(u.id);
    setShowAddModal(true);
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Deactivate this user?')) return;
    try {
      await apiClient.put(`/auth/users/${id}`, { is_active: false });
      fetchUsers();
    } catch (err) {
      alert('Failed to deactivate user.');
    }
  };

  if (!canManage) return null;

  const columns = [
    { key: 'username', label: 'Username' },
    { key: 'full_name', label: 'Full Name' },
    { key: 'role', label: 'Role' },
    { key: 'is_active', label: 'Active', align: 'center' },
    { key: 'actions', label: 'Actions', align: 'center' },
  ];

  const tableData = users.map(u => ({
    ...u,
    is_active: u.is_active ? <CheckCircle2 className="text-emerald-400" size={16} /> : <XCircle className="text-rose-400" size={16} />,
    actions: (
      <div className="flex justify-center gap-2">
        <button onClick={() => handleEdit(u)} className="text-blue-400"><Edit2 size={16} /></button>
        {u.is_active && <button onClick={() => handleDeactivate(u.id)} className="text-rose-400"><XCircle size={16} /></button>}
      </div>
    ),
  }));

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Users className="text-blue-400" size={24} />
          <h2 className="text-xl font-medium text-white">User Management</h2>
        </div>
        <button onClick={() => { setShowAddModal(true); setEditingUserId(null); setForm({ username: '', full_name: '', role: 'PLANT', password: '' }); }} className="bg-emerald-600 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
          <Plus size={14} /> Add User
        </button>
      </div>

      {loading ? <div className="text-white/50 text-center py-8">Loading users...</div> : <DataTable columns={columns} data={tableData} />}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-md p-6">
            <h3 className="text-white font-medium mb-4">{editingUserId ? 'Edit User' : 'Add New User'}</h3>
            <div className="space-y-3">
              <input type="text" placeholder="Username" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white" />
              <input type="text" placeholder="Full Name" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white" />
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white">
                <option value="EXECUTIVE">Executive</option>
                <option value="FINANCE">Finance</option>
                <option value="PLANT">Plant Lead</option>
                <option value="AUDITOR">Auditor</option>
              </select>
              {!editingUserId && <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full bg-navy border border-white/20 rounded-lg px-3 py-2 text-white" />}
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowAddModal(false)} className="bg-white/10 px-4 py-2 rounded-lg text-sm">Cancel</button>
                <button onClick={handleAddOrUpdate} className="bg-emerald-600 px-4 py-2 rounded-lg text-sm flex items-center gap-2"><Save size={14} /> Save</button>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// System Health Section
// -----------------------------------------------------------------------------
const SystemHealthSection = () => {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = useCallback(async () => {
    setError(null);
    try {
      const res = await apiClient.get('/health');
      setHealth(res.data);
    } catch (err) {
      setError('Unable to reach system health endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHealth(); }, [fetchHealth]);

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Activity className="text-emerald-400" size={24} />
          <h2 className="text-xl font-medium text-white">System Health</h2>
        </div>
        <button onClick={fetchHealth} className="text-white/60 hover:text-white transition" title="Refresh">
          <RefreshCcw size={18} />
        </button>
      </div>
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="bg-white/5 rounded-lg p-4 animate-pulse"><div className="h-3 bg-white/10 rounded w-20 mb-2" /><div className="h-4 bg-white/10 rounded w-16" /></div>)}
        </div>
      ) : error ? (
        <div className="text-rose-400 text-sm bg-rose-500/10 p-3 rounded-lg">{error}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white/5 rounded-lg p-4">
            <p className="text-white/50 text-xs uppercase">API Status</p>
            <p className="flex items-center gap-2 mt-1">
              {health?.status === 'healthy' ? <CheckCircle2 className="text-emerald-400" size={16} /> : <XCircle className="text-rose-400" size={16} />}
              <span className={health?.status === 'healthy' ? 'text-emerald-400' : 'text-rose-400'}>{health?.status || 'Unknown'}</span>
            </p>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <p className="text-white/50 text-xs uppercase">Database</p>
            <p className="flex items-center gap-2 mt-1">
              {health?.database === 'connected' ? <CheckCircle2 className="text-emerald-400" size={16} /> : <XCircle className="text-rose-400" size={16} />}
              <span className={health?.database === 'connected' ? 'text-emerald-400' : 'text-rose-400'}>{health?.database || 'Unknown'}</span>
            </p>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <p className="text-white/50 text-xs uppercase">Uptime</p>
            <p className="text-white mt-1">{health?.uptime ? `${Math.floor(health.uptime / 3600)}h ${Math.floor((health.uptime % 3600) / 60)}m` : '—'}</p>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <p className="text-white/50 text-xs uppercase">Last Backup</p>
            <p className="text-white mt-1">{health?.lastBackup || '—'}</p>
          </div>
        </div>
      )}
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// Quick Configuration Links (using React Router)
// -----------------------------------------------------------------------------
const QuickLinksSection = () => {
  const navigate = useNavigate();
  const links = [
    { label: 'Master Data Hub', path: '/master-data', icon: DatabaseIcon },
    { label: 'BOM Manager', path: '/bom', icon: Settings },
    { label: 'Changeover Matrix', path: '/master-data', icon: Clock },
    { label: 'Methodology Covenant', path: '/methodology', icon: Shield },
  ];

  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <Settings className="text-blue-400" size={24} />
        <h2 className="text-xl font-medium text-white">Quick Configuration</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {links.map(link => (
          <button
            key={link.path}
            onClick={() => navigate(link.path)}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg p-3 text-left flex items-center gap-3 transition"
          >
            <link.icon className="text-emerald-400" size={20} />
            <span className="text-white text-sm">{link.label}</span>
          </button>
        ))}
      </div>
    </GlassCard>
  );
};

// -----------------------------------------------------------------------------
// About Section
// -----------------------------------------------------------------------------
const AboutSection = () => (
  <GlassCard className="p-6">
    <div className="flex items-center gap-3 mb-4">
      <Info className="text-white/50" size={24} />
      <h2 className="text-xl font-medium text-white">About & Support</h2>
    </div>
    <div className="space-y-2 text-sm text-white/70">
      <p><span className="text-white/50">Version:</span> South Spring Suite v3.0 (Sovereign Edition)</p>
      <p><span className="text-white/50">Licensed to:</span> South Spring Water Bottling</p>
      <p><span className="text-white/50">Support:</span> support@southspring.local</p>
      <p><span className="text-white/50">Documentation:</span> Available in the <code className="text-emerald-400">docs/</code> folder of the application repository.</p>
    </div>
  </GlassCard>
);

// -----------------------------------------------------------------------------
// Main Settings Page
// -----------------------------------------------------------------------------
export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProfileSection />
        <UserManagementSection />
      </div>
      <SystemHealthSection />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QuickLinksSection />
        <AboutSection />
      </div>
    </div>
  );
}