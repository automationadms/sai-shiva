import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({
    username: 'john.doe',
    name: 'John Doe',
    role: 'User', // 'User' or 'Admin'
    email: 'john.doe@bel.co.in',
    department: 'RF Diagnostics'
  });
  const [loading, setLoading] = useState(false);

  const login = async (username, password, role = 'User') => {
    setLoading(true);
    try {
      const data = await authService.login(username, password, role);
      setUser(data.user);
      return data;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth_token');
  };

  const switchRole = (newRole) => {
    setUser((prev) => {
      if (!prev) {
        return {
          username: newRole === 'Admin' ? 'admin.bel' : 'john.doe',
          name: newRole === 'Admin' ? 'Admin BEL' : 'John Doe',
          role: newRole,
          email: `${newRole.toLowerCase()}@bel.co.in`,
          department: newRole === 'Admin' ? 'System Administration' : 'RF Diagnostics'
        };
      }
      return {
        ...prev,
        role: newRole,
        name: newRole === 'Admin' ? 'Admin BEL' : 'John Doe',
      };
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, switchRole, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
