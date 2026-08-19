import React, { useState, useEffect } from 'react';
import { userService, instrumentService, modelService, exeService, reportService } from '../services/api';
import StatusChip from '../components/StatusChip';
import Modal from '../components/Modal';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('USERS'); // USERS, INSTRUMENTS, MODELS, EXECUTABLES, REPORTS

  // Data states
  const [users, setUsers] = useState([]);
  const [instruments, setInstruments] = useState([]);
  const [models, setModels] = useState([]);
  const [executables, setExecutables] = useState([]);
  const [reports, setReports] = useState([]);

  // Search states
  const [userSearch, setUserSearch] = useState('');
  const [instSearch, setInstSearch] = useState('');

  // Modals state
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [showDeleteUserModal, setShowDeleteUserModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);

  const [showAddInstModal, setShowAddInstModal] = useState(false);
  const [showEditInstModal, setShowEditInstModal] = useState(false);
  const [showDeleteInstModal, setShowDeleteInstModal] = useState(false);

  const [showAddModelModal, setShowAddModelModal] = useState(false);
  const [showDeleteModelModal, setShowDeleteModelModal] = useState(false);

  const [showUploadExeModal, setShowUploadExeModal] = useState(false);
  const [showDeleteExeModal, setShowDeleteExeModal] = useState(false);

  // Form selections / inputs
  const [selectedItem, setSelectedItem] = useState(null);
  const [userFormData, setUserFormData] = useState({ name: '', username: '', role: 'User', email: '', department: '' });
  const [instFormData, setInstFormData] = useState({ name: '', type: 'RF Signal Generator', serialNumber: '', location: '' });
  const [modelFormData, setModelFormData] = useState({ instrumentType: 'RF Signal Generator', modelName: '', manufacturer: '', maxFrequency: '' });
  const [exeFormData, setExeFormData] = useState({ file: null, targetModel: 'Agilent N5181A' });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    const [u, i, m, e, r] = await Promise.all([
      userService.getUsers(),
      instrumentService.getInstruments(),
      modelService.getModels(),
      exeService.getExecutables(),
      reportService.getReports(),
    ]);
    setUsers(u);
    setInstruments(i);
    setModels(m);
    setExecutables(e);
    setReports(r);
  };

  // --- USER MANAGEMENT HANDLERS ---
  const handleCreateUser = async (e) => {
    e.preventDefault();
    await userService.addUser(userFormData);
    setShowCreateUserModal(false);
    setUserFormData({ name: '', username: '', role: 'User', email: '', department: '' });
    loadAllData();
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    await userService.updateUser(selectedItem.id, userFormData);
    setShowEditUserModal(false);
    loadAllData();
  };

  const handleDeleteUser = async () => {
    if (!selectedItem) return;
    await userService.deleteUser(selectedItem.id);
    setShowDeleteUserModal(false);
    loadAllData();
  };

  const handleResetPassword = async () => {
    if (!selectedItem) return;
    await userService.resetPassword(selectedItem.id);
    setShowResetPasswordModal(false);
    alert(`Password for ${selectedItem.name} reset to default: BEL@123`);
  };

  // --- INSTRUMENT MANAGEMENT HANDLERS ---
  const handleAddInstrument = async (e) => {
    e.preventDefault();
    await instrumentService.addInstrument(instFormData);
    setShowAddInstModal(false);
    setInstFormData({ name: '', type: 'RF Signal Generator', serialNumber: '', location: '' });
    loadAllData();
  };

  const handleEditInstrument = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    await instrumentService.updateInstrument(selectedItem.id, instFormData);
    setShowEditInstModal(false);
    loadAllData();
  };

  const handleDeleteInstrument = async () => {
    if (!selectedItem) return;
    await instrumentService.deleteInstrument(selectedItem.id);
    setShowDeleteInstModal(false);
    loadAllData();
  };

  // --- MODEL MANAGEMENT HANDLERS ---
  const handleAddModel = async (e) => {
    e.preventDefault();
    await modelService.addModel(modelFormData);
    setShowAddModelModal(false);
    setModelFormData({ instrumentType: 'RF Signal Generator', modelName: '', manufacturer: '', maxFrequency: '' });
    loadAllData();
  };

  const handleDeleteModel = async () => {
    if (!selectedItem) return;
    await modelService.deleteModel(selectedItem.id);
    setShowDeleteModelModal(false);
    loadAllData();
  };

  // --- EXE MANAGEMENT HANDLERS ---
  const handleUploadExe = async (e) => {
    e.preventDefault();
    await exeService.uploadExecutable(exeFormData.file, exeFormData.targetModel);
    setShowUploadExeModal(false);
    setExeFormData({ file: null, targetModel: 'Agilent N5181A' });
    loadAllData();
  };

  const handleDeleteExe = async () => {
    if (!selectedItem) return;
    await exeService.deleteExecutable(selectedItem.id);
    setShowDeleteExeModal(false);
    loadAllData();
  };

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-8 min-h-screen">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-[#c3c6d7] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-[#004ac6]">admin_panel_settings</span>
            <span className="text-xs font-bold text-[#004ac6] uppercase tracking-wider">System Administration</span>
          </div>
          <h1 className="text-2xl font-bold text-[#111c2d]">Admin Control Center</h1>
          <p className="text-xs text-[#434655] mt-0.5">Manage Users, Hardware Inventory, Models, Executable Binaries & Master Audits</p>
        </div>
      </div>

      {/* Admin Tab Navigation Bar */}
      <div className="flex flex-wrap bg-white rounded-2xl border border-[#c3c6d7] p-1.5 shadow-sm gap-1">
        <button
          onClick={() => setActiveTab('USERS')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'USERS' ? 'bg-[#004ac6] text-white shadow' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <span className="material-symbols-outlined text-lg">group</span>
          USER MANAGEMENT
        </button>

        <button
          onClick={() => setActiveTab('INSTRUMENTS')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'INSTRUMENTS' ? 'bg-[#004ac6] text-white shadow' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <span className="material-symbols-outlined text-lg">devices</span>
          INSTRUMENT MANAGEMENT
        </button>

        <button
          onClick={() => setActiveTab('MODELS')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'MODELS' ? 'bg-[#004ac6] text-white shadow' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <span className="material-symbols-outlined text-lg">precision_manufacturing</span>
          MODEL MANAGEMENT
        </button>

        <button
          onClick={() => setActiveTab('EXECUTABLES')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'EXECUTABLES' ? 'bg-[#004ac6] text-white shadow' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <span className="material-symbols-outlined text-lg">terminal</span>
          EXECUTE MANAGEMENT (EXE)
        </button>

        <button
          onClick={() => setActiveTab('REPORTS')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'REPORTS' ? 'bg-[#004ac6] text-white shadow' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <span className="material-symbols-outlined text-lg">assessment</span>
          REPORT MANAGEMENT
        </button>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* TAB 1: USER MANAGEMENT */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'USERS' && (
        <div className="bg-white rounded-2xl border border-[#c3c6d7] shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-80">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 text-lg">
                search
              </span>
              <input
                type="text"
                placeholder="Search user by name, username, department..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#f0f3ff]/60 border border-[#c3c6d7] rounded-xl text-xs focus:outline-none focus:border-[#004ac6]"
              />
            </div>

            <button
              onClick={() => setShowCreateUserModal(true)}
              className="bg-[#004ac6] hover:bg-[#2563eb] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow"
            >
              <span className="material-symbols-outlined text-base">person_add</span>
              CREATE NEW USER
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f0f3ff] text-[#434655] uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users
                  .filter((u) => u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.username.toLowerCase().includes(userSearch.toLowerCase()))
                  .map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-bold text-[#111c2d]">{u.name}</td>
                      <td className="py-3 px-4 font-mono text-gray-600">{u.username}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${u.role === 'Admin' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500">{u.email}</td>
                      <td className="py-3 px-4 text-[#434655]">{u.department}</td>
                      <td className="py-3 px-6 text-right space-x-2">
                        {/* Flowchart: Edit User */}
                        <button
                          onClick={() => {
                            setSelectedItem(u);
                            setUserFormData({ name: u.name, username: u.username, role: u.role, email: u.email, department: u.department });
                            setShowEditUserModal(true);
                          }}
                          className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[11px] font-semibold"
                        >
                          Edit
                        </button>
                        {/* Flowchart: Reset Password */}
                        <button
                          onClick={() => {
                            setSelectedItem(u);
                            setShowResetPasswordModal(true);
                          }}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[11px] font-semibold"
                        >
                          Reset Pass
                        </button>
                        {/* Flowchart: Delete User */}
                        <button
                          onClick={() => {
                            setSelectedItem(u);
                            setShowDeleteUserModal(true);
                          }}
                          className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[11px] font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 2: INSTRUMENT MANAGEMENT */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'INSTRUMENTS' && (
        <div className="bg-white rounded-2xl border border-[#c3c6d7] shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-80">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 text-lg">
                search
              </span>
              <input
                type="text"
                placeholder="Search instrument by name or serial..."
                value={instSearch}
                onChange={(e) => setInstSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#f0f3ff]/60 border border-[#c3c6d7] rounded-xl text-xs focus:outline-none focus:border-[#004ac6]"
              />
            </div>

            <button
              onClick={() => setShowAddInstModal(true)}
              className="bg-[#004ac6] hover:bg-[#2563eb] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow"
            >
              <span className="material-symbols-outlined text-base">add</span>
              ADD NEW INSTRUMENT
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f0f3ff] text-[#434655] uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Instrument ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Serial Number</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {instruments
                  .filter((i) => i.name.toLowerCase().includes(instSearch.toLowerCase()) || i.serialNumber.toLowerCase().includes(instSearch.toLowerCase()))
                  .map((inst) => (
                    <tr key={inst.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-mono font-bold text-[#004ac6]">{inst.id}</td>
                      <td className="py-3 px-4 font-bold text-[#111c2d]">{inst.name}</td>
                      <td className="py-3 px-4 text-[#434655]">{inst.type}</td>
                      <td className="py-3 px-4 font-mono text-gray-600">{inst.serialNumber}</td>
                      <td className="py-3 px-4 text-gray-500">{inst.location}</td>
                      <td className="py-3 px-4">
                        <StatusChip status={inst.status} />
                      </td>
                      <td className="py-3 px-6 text-right space-x-2">
                        <button
                          onClick={() => {
                            setSelectedItem(inst);
                            setInstFormData({ name: inst.name, type: inst.type, serialNumber: inst.serialNumber, location: inst.location });
                            setShowEditInstModal(true);
                          }}
                          className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[11px] font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            setSelectedItem(inst);
                            setShowDeleteInstModal(true);
                          }}
                          className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[11px] font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 3: MODEL MANAGEMENT */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'MODELS' && (
        <div className="bg-white rounded-2xl border border-[#c3c6d7] shadow-sm p-6 space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-[#111c2d]">Approved Hardware Model Catalog</h3>
            <button
              onClick={() => setShowAddModelModal(true)}
              className="bg-[#004ac6] hover:bg-[#2563eb] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow"
            >
              <span className="material-symbols-outlined text-base">add</span>
              ADD NEW MODEL
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f0f3ff] text-[#434655] uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Model ID</th>
                  <th className="py-3 px-4">Model Name</th>
                  <th className="py-3 px-4">Instrument Category</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Max Frequency</th>
                  <th className="py-3 px-4">Approval Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {models.map((mod) => (
                  <tr key={mod.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#004ac6]">{mod.id}</td>
                    <td className="py-3 px-4 font-bold text-[#111c2d]">{mod.modelName}</td>
                    <td className="py-3 px-4 text-[#434655]">{mod.instrumentType}</td>
                    <td className="py-3 px-4 text-gray-600">{mod.manufacturer}</td>
                    <td className="py-3 px-4 font-mono text-gray-500">{mod.maxFrequency}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">
                        {mod.activeStatus}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-right">
                      <button
                        onClick={() => {
                          setSelectedItem(mod);
                          setShowDeleteModelModal(true);
                        }}
                        className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[11px] font-semibold"
                      >
                        Delete Model
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 4: EXECUTE MANAGEMENT (EXE) */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'EXECUTABLES' && (
        <div className="bg-white rounded-2xl border border-[#c3c6d7] shadow-sm p-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-[#111c2d]">Executable Binary Scripts (.exe)</h3>
              <p className="text-xs text-[#434655]">Manage automated sweep scripts uploaded for hardware execution</p>
            </div>
            <button
              onClick={() => setShowUploadExeModal(true)}
              className="bg-[#004ac6] hover:bg-[#2563eb] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow"
            >
              <span className="material-symbols-outlined text-base">upload_file</span>
              UPLOAD NEW EXE
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f0f3ff] text-[#434655] uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Script ID</th>
                  <th className="py-3 px-4">Filename</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Target Model</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4">Upload Date</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {executables.map((exe) => (
                  <tr key={exe.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#004ac6]">{exe.id}</td>
                    <td className="py-3 px-4 font-bold text-[#111c2d] flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base text-gray-500">terminal</span>
                      {exe.filename}
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-500">{exe.size}</td>
                    <td className="py-3 px-4 text-[#004ac6] font-semibold">{exe.targetModel}</td>
                    <td className="py-3 px-4 text-gray-600">{exe.uploadedBy}</td>
                    <td className="py-3 px-4 text-gray-500">{exe.uploadDate}</td>
                    <td className="py-3 px-6 text-right space-x-2">
                      {/* Flowchart: Execute Management (Run Execute) */}
                      <button
                        onClick={() => {
                          alert(`Executing script ${exe.filename} on test runner...`);
                        }}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold"
                      >
                        Run Execute
                      </button>
                      {/* Flowchart: Delete EXE */}
                      <button
                        onClick={() => {
                          setSelectedItem(exe);
                          setShowDeleteExeModal(true);
                        }}
                        className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[11px] font-semibold"
                      >
                        Delete EXE
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 5: REPORT MANAGEMENT (ADMIN MASTER) */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === 'REPORTS' && (
        <div className="bg-white rounded-2xl border border-[#c3c6d7] shadow-sm p-6 space-y-6">
          <h3 className="text-base font-bold text-[#111c2d]">Master System Calibration Reports Audit</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f0f3ff] text-[#434655] uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Report ID</th>
                  <th className="py-3 px-4">Test Name</th>
                  <th className="py-3 px-4">Instrument</th>
                  <th className="py-3 px-4">Operator</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono font-bold text-[#004ac6]">{rep.id}</td>
                    <td className="py-3 px-4 font-bold text-[#111c2d]">{rep.testName}</td>
                    <td className="py-3 px-4 text-[#434655]">{rep.instrument} ({rep.model})</td>
                    <td className="py-3 px-4 text-[#434655]">{rep.operator}</td>
                    <td className="py-3 px-4 text-gray-500">{rep.date}</td>
                    <td className="py-3 px-4">
                      <StatusChip status={rep.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- ALL MODALS FOR ADMIN CRUD --- */}
      {/* Modal: Create User */}
      <Modal isOpen={showCreateUserModal} onClose={() => setShowCreateUserModal(false)} title="Create New System User">
        <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Full Name</label>
            <input
              type="text"
              required
              value={userFormData.name}
              onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Username</label>
            <input
              type="text"
              required
              value={userFormData.username}
              onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Role</label>
            <select
              value={userFormData.role}
              onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            >
              <option value="User">User</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Email</label>
            <input
              type="email"
              required
              value={userFormData.email}
              onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#004ac6] text-white rounded-xl font-bold">
            CREATE USER
          </button>
        </form>
      </Modal>

      {/* Modal: Add Instrument */}
      <Modal isOpen={showAddInstModal} onClose={() => setShowAddInstModal(false)} title="Add New Laboratory Instrument">
        <form onSubmit={handleAddInstrument} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Instrument Name</label>
            <input
              type="text"
              required
              value={instFormData.name}
              onChange={(e) => setInstFormData({ ...instFormData, name: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Type Category</label>
            <input
              type="text"
              required
              value={instFormData.type}
              onChange={(e) => setInstFormData({ ...instFormData, type: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Serial Number</label>
            <input
              type="text"
              required
              value={instFormData.serialNumber}
              onChange={(e) => setInstFormData({ ...instFormData, serialNumber: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Location</label>
            <input
              type="text"
              required
              value={instFormData.location}
              onChange={(e) => setInstFormData({ ...instFormData, location: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#004ac6] text-white rounded-xl font-bold">
            SAVE INSTRUMENT
          </button>
        </form>
      </Modal>

      {/* Modal: Upload Exe */}
      <Modal isOpen={showUploadExeModal} onClose={() => setShowUploadExeModal(false)} title="Upload Executable Binary (.exe)">
        <form onSubmit={handleUploadExe} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Select .exe File</label>
            <input
              type="file"
              accept=".exe"
              required
              onChange={(e) => setExeFormData({ ...exeFormData, file: e.target.files[0] })}
              className="w-full p-2 border rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Target Model</label>
            <select
              value={exeFormData.targetModel}
              onChange={(e) => setExeFormData({ ...exeFormData, targetModel: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            >
              {models.map((m) => (
                <option key={m.id} value={m.modelName}>
                  {m.modelName} ({m.instrumentType})
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#004ac6] text-white rounded-xl font-bold">
            UPLOAD SCRIPT
          </button>
        </form>
      </Modal>

      {/* Delete User Confirm */}
      <Modal isOpen={showDeleteUserModal} onClose={() => setShowDeleteUserModal(false)} title="Confirm User Deletion">
        <div className="space-y-4 text-xs">
          <p>Delete user {selectedItem?.name} ({selectedItem?.username})?</p>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowDeleteUserModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
            <button onClick={handleDeleteUser} className="px-4 py-2 bg-red-600 text-white rounded-xl font-bold">Delete</button>
          </div>
        </div>
      </Modal>

      {/* Reset Password Confirm */}
      <Modal isOpen={showResetPasswordModal} onClose={() => setShowResetPasswordModal(false)} title="Reset User Password">
        <div className="space-y-4 text-xs">
          <p>Reset password for user {selectedItem?.name}?</p>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowResetPasswordModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
            <button onClick={handleResetPassword} className="px-4 py-2 bg-amber-600 text-white rounded-xl font-bold">Reset Password</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
