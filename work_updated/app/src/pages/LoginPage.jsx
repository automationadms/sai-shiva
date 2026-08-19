import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [selectedRole, setSelectedRole] = useState('User'); // 'User' or 'Admin'
  const [username, setUsername] = useState('john.doe');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setError('');
    if (role === 'User') {
      setUsername('john.doe');
      setPassword('user123');
    } else {
      setUsername('admin.bel');
      setPassword('admin123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please provide valid credentials');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await login(username, password, selectedRole);
      if (selectedRole === 'Admin') {
        navigate('/admin');
      } else {
        navigate('/calibration');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#f9f9ff]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#c3c6d7] shadow-xl p-8 space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-[#004ac6] mb-2">
            <span className="material-symbols-outlined text-3xl">graphic_eq</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111c2d]">RF Automation Platform</h1>
          <p className="text-xs text-[#434655]">Bharat Electronics Limited Lab Portal</p>
        </div>

        {/* Mode Selector Tabs (Flowchart: Select Login Page -> User Login vs Admin Login) */}
        <div className="flex bg-[#f0f3ff] p-1.5 rounded-xl border border-[#c3c6d7]/50">
          <button
            type="button"
            onClick={() => handleRoleChange('User')}
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              selectedRole === 'User'
                ? 'bg-white text-[#004ac6] shadow-sm'
                : 'text-[#434655] hover:text-[#004ac6]'
            }`}
          >
            <span className="material-symbols-outlined text-base">person</span>
            User Login
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('Admin')}
            className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              selectedRole === 'Admin'
                ? 'bg-white text-[#004ac6] shadow-sm'
                : 'text-[#434655] hover:text-[#004ac6]'
            }`}
          >
            <span className="material-symbols-outlined text-base">admin_panel_settings</span>
            Admin Login
          </button>
        </div>

        {/* Error Alert State */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <span className="material-symbols-outlined text-base text-red-600">error</span>
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#111c2d] mb-1.5">
              {selectedRole} Username
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-3 text-gray-400 text-lg">
                account_circle
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full pl-10 pr-4 py-2.5 bg-[#f0f3ff]/60 border border-[#c3c6d7] rounded-xl text-xs text-[#111c2d] focus:outline-none focus:border-[#004ac6] focus:bg-white transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111c2d] mb-1.5">
              Password
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-3 text-gray-400 text-lg">
                lock
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-4 py-2.5 bg-[#f0f3ff]/60 border border-[#c3c6d7] rounded-xl text-xs text-[#111c2d] focus:outline-none focus:border-[#004ac6] focus:bg-white transition-all"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-gray-600">
              <input type="checkbox" className="rounded border-gray-300 text-[#004ac6]" defaultChecked />
              Remember session
            </label>
            <a href="#forgot" className="text-[#004ac6] font-semibold hover:underline">
              Reset Password?
            </a>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#004ac6] hover:bg-[#2563eb] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md mt-4"
          >
            {isSubmitting ? (
              <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
            ) : (
              <>
                SIGN IN AS {selectedRole.toUpperCase()}
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Assist */}
        <div className="pt-4 border-t border-gray-100 text-center">
          <p className="text-[11px] text-gray-400 mb-2">Quick Test Login Presets:</p>
          <div className="flex justify-center gap-2">
            <button
              onClick={() => handleRoleChange('User')}
              className="text-[11px] px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md font-medium transition-colors"
            >
              Preset User (John Doe)
            </button>
            <button
              onClick={() => handleRoleChange('Admin')}
              className="text-[11px] px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-md font-medium transition-colors"
            >
              Preset Admin (BEL Admin)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
