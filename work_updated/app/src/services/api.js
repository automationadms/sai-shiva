import axios from 'axios';

// API Client wrapper using Axios
const API_BASE_URL = 'http://localhost:5000/api'; // Base URL for future backend integration

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Interceptor for Auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Initial Mock Datastore (Fallback when backend is not running)
let mockUsers = [
  { id: '1', username: 'john.doe', name: 'John Doe', role: 'User', email: 'john.doe@bel.co.in', department: 'RF Diagnostics', status: 'Active' },
  { id: '2', username: 'admin.bel', name: 'Admin BEL', role: 'Admin', email: 'admin@bel.co.in', department: 'System Administration', status: 'Active' },
  { id: '3', username: 'sarah.smith', name: 'Sarah Smith', role: 'User', email: 'sarah.s@bel.co.in', department: 'Quality Assurance', status: 'Active' },
];

let mockInstruments = [
  { id: 'INS-101', name: 'Signal Generator', type: 'RF Signal Generator', serialNumber: 'SG-994821', location: 'Lab 4 - Rack A', status: 'Active', lastCalibrated: '2026-07-15' },
  { id: 'INS-102', name: 'Spectrum Analyzer', type: 'Frequency Analyzer', serialNumber: 'SA-402910', location: 'Lab 4 - Rack B', status: 'Active', lastCalibrated: '2026-08-01' },
  { id: 'INS-103', name: 'Power Meter', type: 'RF Power Sensor', serialNumber: 'PM-882103', location: 'Lab 2 - Bench 1', status: 'Calibrating', lastCalibrated: '2026-08-10' },
  { id: 'INS-104', name: 'Oscilloscope', type: 'Digital Storage Scope', serialNumber: 'DS-301928', location: 'Lab 1 - Rack C', status: 'Idle', lastCalibrated: '2026-06-20' },
  { id: 'INS-105', name: 'Vector Network Analyzer', type: 'VNA 20GHz', serialNumber: 'VN-559102', location: 'Lab 4 - Cleanroom', status: 'Active', lastCalibrated: '2026-08-12' },
];

let mockModels = [
  { id: 'MOD-01', instrumentType: 'RF Signal Generator', modelName: 'Agilent N5181A', manufacturer: 'Keysight / Agilent', maxFrequency: '6 GHz', activeStatus: 'Approved' },
  { id: 'MOD-02', instrumentType: 'Frequency Analyzer', modelName: 'Keysight N9020B', manufacturer: 'Keysight Technologies', maxFrequency: '26.5 GHz', activeStatus: 'Approved' },
  { id: 'MOD-03', instrumentType: 'RF Power Sensor', modelName: 'Anritsu MS2830A', manufacturer: 'Anritsu', maxFrequency: '13.5 GHz', activeStatus: 'Approved' },
  { id: 'MOD-04', instrumentType: 'Digital Storage Scope', modelName: 'Rohde & Schwarz SMB100A', manufacturer: 'Rohde & Schwarz', maxFrequency: '40 GHz', activeStatus: 'Approved' },
];

let mockExecutables = [
  { id: 'EXE-01', filename: 'RF_Calibration_Sweep_v2.4.exe', size: '14.2 MB', uploadedBy: 'admin.bel', uploadDate: '2026-08-05', targetModel: 'Agilent N5181A' },
  { id: 'EXE-02', filename: 'Spectrum_Gain_Check_v1.1.exe', size: '8.7 MB', uploadedBy: 'admin.bel', uploadDate: '2026-08-10', targetModel: 'Keysight N9020B' },
  { id: 'EXE-03', filename: 'PowerSensor_Linearity_Test.exe', size: '19.5 MB', uploadedBy: 'john.doe', uploadDate: '2026-08-14', targetModel: 'Anritsu MS2830A' },
];

let mockReports = [
  { id: 'REP-2026-001', testName: 'Harmonic Sweep Test', instrument: 'Signal Generator', model: 'Agilent N5181A', operator: 'John Doe', date: '2026-08-16', status: 'PASS', maxPower: '14.2 dBm', frequency: '2.4 GHz' },
  { id: 'REP-2026-002', testName: 'Phase Noise Analysis', instrument: 'Spectrum Analyzer', model: 'Keysight N9020B', operator: 'Sarah Smith', date: '2026-08-15', status: 'PASS', maxPower: '-110 dBm/Hz', frequency: '10.0 GHz' },
  { id: 'REP-2026-003', testName: 'RF Power Sensor Cal', instrument: 'Power Meter', model: 'Anritsu MS2830A', operator: 'John Doe', date: '2026-08-14', status: 'PASS', maxPower: '0.05 dB error', frequency: '5.8 GHz' },
  { id: 'REP-2026-004', testName: 'Spurious Emission Check', instrument: 'Vector Network Analyzer', model: 'Rohde & Schwarz SMB100A', operator: 'John Doe', date: '2026-08-12', status: 'FAIL', maxPower: '-45 dBc', frequency: '18.0 GHz' },
];

// Helper delay to mimic API calls smooth transition
const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

export const authService = {
  async login(username, password, role) {
    try {
      const res = await apiClient.post('/auth/login', { username, password, role });
      return res.data;
    } catch (err) {
      await delay();
      const foundUser = mockUsers.find((u) => u.username.toLowerCase() === username.toLowerCase() && u.role === role);
      if (foundUser || username.length > 0) {
        const userObj = foundUser || { id: Date.now().toString(), username, name: username.toUpperCase(), role, email: `${username}@bel.co.in`, department: 'Engineering' };
        const token = 'mock-jwt-token-' + Date.now();
        localStorage.setItem('auth_token', token);
        return { success: true, user: userObj, token };
      }
      throw new Error('Invalid credentials or unauthorized role access.');
    }
  },
  
  async getCurrentUser() {
    const token = localStorage.getItem('auth_token');
    if (!token) return null;
    return mockUsers[0];
  }
};

export const instrumentService = {
  async getInstruments() {
    try {
      const res = await apiClient.get('/instruments');
      return res.data;
    } catch {
      await delay();
      return mockInstruments;
    }
  },
  async addInstrument(data) {
    try {
      const res = await apiClient.post('/instruments', data);
      return res.data;
    } catch {
      await delay();
      const newItem = { id: `INS-${Date.now().toString().slice(-3)}`, status: 'Idle', lastCalibrated: 'Just now', ...data };
      mockInstruments.unshift(newItem);
      return newItem;
    }
  },
  async updateInstrument(id, data) {
    try {
      const res = await apiClient.put(`/instruments/${id}`, data);
      return res.data;
    } catch {
      await delay();
      mockInstruments = mockInstruments.map(i => i.id === id ? { ...i, ...data } : i);
      return { id, ...data };
    }
  },
  async deleteInstrument(id) {
    try {
      await apiClient.delete(`/instruments/${id}`);
      return true;
    } catch {
      await delay();
      mockInstruments = mockInstruments.filter(i => i.id !== id);
      return true;
    }
  }
};


const MODEL_STORAGE_KEY = 'calibration_models';

const defaultModelDefinitions = [
  { id: 'm1', category: 'Signal Generators', instrumentType: 'RF Signal Generator', modelName: 'N5173B', manufacturer: 'Keysight', activeStatus: 'Approved' },
  { id: 'm2', category: 'Signal Generators', instrumentType: 'RF Signal Generator', modelName: 'E8257D', manufacturer: 'Agilent', activeStatus: 'Approved' },
  { id: 'm3', category: 'Signal Generators', instrumentType: 'RF Signal Generator', modelName: 'E8267D', manufacturer: 'Agilent', activeStatus: 'Approved' },
  { id: 'm4', category: 'Signal Generators', instrumentType: 'RF Signal Generator', modelName: 'SMA100B', manufacturer: 'Rohde & Schwarz', activeStatus: 'Approved' },
  { id: 'm5', category: 'Spectrum Analyzers', instrumentType: 'Frequency Analyzer', modelName: 'FSW8', manufacturer: 'Rohde & Schwarz', activeStatus: 'Approved' },
  { id: 'm6', category: 'Spectrum Analyzers', instrumentType: 'Frequency Analyzer', modelName: 'N9020A', manufacturer: 'Keysight', activeStatus: 'Approved' },
  { id: 'm7', category: 'Spectrum Analyzers', instrumentType: 'Frequency Analyzer', modelName: 'N9030B', manufacturer: 'Keysight', activeStatus: 'Approved' },
  { id: 'm8', category: 'Network Analyzers', instrumentType: 'VNA 20GHz', modelName: 'PNA-X', manufacturer: 'Keysight', activeStatus: 'Approved' },
  { id: 'm9', category: 'Network Analyzers', instrumentType: 'VNA 20GHz', modelName: 'ZNB20', manufacturer: 'Rohde & Schwarz', activeStatus: 'Approved' },
  { id: 'm10', category: 'Power Meters', instrumentType: 'RF Power Sensor', modelName: 'N1911A', manufacturer: 'Keysight', activeStatus: 'Approved' },
  { id: 'm11', category: 'Power Meters', instrumentType: 'RF Power Sensor', modelName: 'NRP6A', manufacturer: 'Rohde & Schwarz', activeStatus: 'Approved' },
  { id: 'm12', category: 'Oscilloscopes', instrumentType: 'Digital Storage Scope', modelName: 'DPO70000', manufacturer: 'Tektronix', activeStatus: 'Approved' },
  { id: 'm13', category: 'Oscilloscopes', instrumentType: 'Digital Storage Scope', modelName: 'Infiniium', manufacturer: 'Keysight', activeStatus: 'Approved' },
];

const readStoredModels = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(MODEL_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStoredModels = (items) => {
  try {
    localStorage.setItem(MODEL_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('caliber-models-changed'));
  } catch {
    // Keep the in-memory fallback working when storage is unavailable.
  }
};

const modelKey = (item) => {
  const name = String(item?.modelName || item?.model || item?.modelNumber || item?.name || '').trim().toLowerCase();
  const category = String(item?.category || item?.instrumentCategory || item?.instrumentType || item?.type || '').trim().toLowerCase();
  return `${category}::${name}`;
};

const mergeModels = (...lists) => {
  const map = new Map();
  lists.flat().filter(Boolean).forEach((item) => {
    const key = modelKey(item) || String(item?.id || '');
    if (!key) return;
    const existing = map.get(key);
    map.set(key, existing ? { ...existing, ...item } : { ...item });
  });
  return Array.from(map.values());
};

// Seed the same model definitions that the Perform Calibration page previously
// displayed statically. From this point onward they are persisted and editable.
if (typeof window !== 'undefined') {
  const stored = readStoredModels();
  if (!stored.length) writeStoredModels(defaultModelDefinitions);
}

export const modelService = {
  async getModels() {
    let apiModels = [];
    try {
      const res = await apiClient.get('/models');
      apiModels = Array.isArray(res.data) ? res.data : [];
    } catch {
      await delay();
    }

    const stored = readStoredModels();
    const merged = mergeModels(apiModels, stored.length ? stored : defaultModelDefinitions);
    writeStoredModels(merged);
    mockModels = merged;
    return merged;
  },

  async addModel(data) {
    let created = null;
    try {
      const res = await apiClient.post('/models', data);
      created = res.data;
    } catch {
      await delay();
    }

    const newModel = {
      id: created?.id || `MOD-${Date.now()}`,
      activeStatus: 'Approved',
      ...data,
      ...(created || {}),
    };
    const next = mergeModels(readStoredModels(), [newModel]);
    writeStoredModels(next);
    mockModels = next;
    return newModel;
  },

  async updateModel(id, data) {
    let updated = null;
    try {
      const res = await apiClient.put(`/models/${id}`, data);
      updated = res.data;
    } catch {
      await delay();
    }

    const current = readStoredModels();
    const next = current.map((item) => String(item.id) === String(id)
      ? { ...item, ...data, ...(updated || {}) }
      : item
    );
    writeStoredModels(next);
    mockModels = next;
    return next.find((item) => String(item.id) === String(id)) || { id, ...data };
  },

  async deleteModel(id) {
    try {
      await apiClient.delete(`/models/${id}`);
    } catch {
      await delay();
    }

    const next = readStoredModels().filter((item) => String(item.id) !== String(id));
    writeStoredModels(next);
    mockModels = next;
    return true;
  }
};

export const userService = {
  async getUsers() {
    try {
      const res = await apiClient.get('/users');
      return res.data;
    } catch {
      await delay();
      return mockUsers;
    }
  },
  async addUser(data) {
    try {
      const res = await apiClient.post('/users', data);
      return res.data;
    } catch {
      await delay();
      const newUser = { id: Date.now().toString(), status: 'Active', ...data };
      mockUsers.push(newUser);
      return newUser;
    }
  },
  async updateUser(id, data) {
    try {
      const res = await apiClient.put(`/users/${id}`, data);
      return res.data;
    } catch {
      await delay();
      mockUsers = mockUsers.map(u => u.id === id ? { ...u, ...data } : u);
      return { id, ...data };
    }
  },
  async deleteUser(id) {
    try {
      await apiClient.delete(`/users/${id}`);
      return true;
    } catch {
      await delay();
      mockUsers = mockUsers.filter(u => u.id !== id);
      return true;
    }
  },
  async resetPassword(id) {
    try {
      await apiClient.post(`/users/${id}/reset-password`);
      return true;
    } catch {
      await delay();
      return true;
    }
  }
};

export const exeService = {
  async getExecutables() {
    try {
      const res = await apiClient.get('/executables');
      return res.data;
    } catch {
      await delay();
      return mockExecutables;
    }
  },
  async uploadExecutable(file, targetModel) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('targetModel', targetModel);
      const res = await apiClient.post('/executables/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data;
    } catch {
      await delay();
      const newExe = {
        id: `EXE-0${mockExecutables.length + 1}`,
        filename: file?.name || 'Automated_Sweep_Script.exe',
        size: file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : '12.4 MB',
        uploadedBy: 'John Doe',
        uploadDate: new Date().toISOString().split('T')[0],
        targetModel: targetModel || 'Agilent N5181A'
      };
      mockExecutables.unshift(newExe);
      return newExe;
    }
  },
  async deleteExecutable(id) {
    try {
      await apiClient.delete(`/executables/${id}`);
      return true;
    } catch {
      await delay();
      mockExecutables = mockExecutables.filter(e => e.id !== id);
      return true;
    }
  }
};

export const reportService = {
  async getReports() {
    try {
      const res = await apiClient.get('/reports');
      return res.data;
    } catch {
      await delay();
      return mockReports;
    }
  },
  async addReport(report) {
    try {
      const res = await apiClient.post('/reports', report);
      return res.data;
    } catch {
      await delay();
      const newRep = { id: `REP-2026-00${mockReports.length + 1}`, ...report };
      mockReports.unshift(newRep);
      return newRep;
    }
  },
  async deleteReport(id) {
    try {
      await apiClient.delete(`/reports/${id}`);
      return true;
    } catch {
      await delay();
      mockReports = mockReports.filter(r => r.id !== id);
      return true;
    }
  }
};

export default apiClient;
