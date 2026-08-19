import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Modal from '../components/Modal';
import { instrumentService, modelService, exeService } from '../services/api';

const defaultCategories = [
  { id: 'cat-1', title: 'Signal Generators', icon: 'sensors', count: '6 units', models: 'E8257D, N5182B', instType: 'RF Signal Generator' },
  { id: 'cat-2', title: 'Spectrum Analyzers', icon: 'analytics', count: '4 units', models: 'FSW8, N9020A', instType: 'Frequency Analyzer' },
  { id: 'cat-3', title: 'Network Analyzers', icon: 'hub', count: '3 units', models: 'PNA-X, ZNB', instType: 'VNA 20GHz' },
  { id: 'cat-4', title: 'Power Meters', icon: 'bolt', count: '5 units', models: 'N1911A, NRP', instType: 'RF Power Sensor' },
  { id: 'cat-5', title: 'Oscilloscopes', icon: 'show_chart', count: '2 units', models: 'DPO70000, Infiniiun', instType: 'Digital Storage Scope' },
];

// Model definitions are now persisted through modelService/localStorage and are
// shared with Reports Management. No page owns a separate model list.


// URL slugs are generated from the actual category title so routes stay dynamic.
// Example: "Signal Generators" -> /calibration/signalgenerators
const slugifyCategory = (title = '') => {
  const cleaned = title.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
  return cleaned.endsWith('s') ? cleaned.slice(0, -1) : cleaned;
};

const categoryToUrl = (title) => `/calibration/${slugifyCategory(title)}`;
const slugifyModel = (name = '') =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '');
const modelRunUrl = (categoryTitle, modelName) =>
  `${categoryToUrl(categoryTitle)}/${slugifyModel(modelName)}/run`;

export default function CalibrationPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Navigation view state: null = Overview list, object = Category Detail view
  const [activeCategoryView, setActiveCategoryView] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [instruments, setInstruments] = useState([]);
  // Models are the shared master model definitions used by both pages.
  const [models, setModels] = useState(() => {
    try { return JSON.parse(localStorage.getItem('calibration_models') || '[]'); } catch { return []; }
  });
  const [localInstruments, setLocalInstruments] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('calibration_instruments') || '[]');
    } catch {
      return [];
    }
  });
  // Custom categories created from the Add Instrument dialog. They are kept
  // separately from the five built-in categories and persisted locally.
  const [customCategories, setCustomCategories] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('calibration_custom_categories') || '[]');
    } catch {
      return [];
    }
  });
  // Categories are not limited to the five demo categories. In addition to
  // built-in and manually-created categories, discover category names already
  // present in instrument data returned by the backend/local storage.
  const discoveredCategories = [];
  const knownCategoryTitles = [...defaultCategories, ...customCategories].map((cat) => cat.title.toLowerCase());
  const builtInCategoryAliases = {
    'Signal Generators': ['signal generator', 'rf signal generator', 'sig gen'],
    'Spectrum Analyzers': ['spectrum analyzer', 'frequency analyzer'],
    'Network Analyzers': ['network analyzer', 'vector network analyzer', 'vna'],
    'Power Meters': ['power meter', 'rf power sensor', 'power sensor'],
    'Oscilloscopes': ['oscilloscope', 'digital storage scope', 'scope']
  };
  const allKnownInstruments = [...instruments, ...localInstruments];
  const allKnownModels = models || [];
  for (const instrument of allKnownInstruments) {
    const candidate = instrument.category || instrument.instrumentCategory;
    if (!candidate) continue;
    const title = String(candidate).trim();
    if (!title) continue;
    const lower = title.toLowerCase();
    if (knownCategoryTitles.includes(lower)) continue;
    const belongsToBuiltIn = Object.entries(builtInCategoryAliases).some(([_, aliases]) =>
      aliases.some((alias) => lower.includes(alias) || alias.includes(lower))
    );
    if (belongsToBuiltIn) continue;
    discoveredCategories.push({
      id: `discovered-${lower.replace(/[^a-z0-9]+/g, '-')}`,
      title,
      icon: 'precision_manufacturing',
      count: '0 units',
      models: '',
      instType: title
    });
    knownCategoryTitles.push(lower);
  }
  for (const model of allKnownModels) {
    const candidate = model.category || model.instrumentCategory;
    if (!candidate) continue;
    const title = String(candidate).trim();
    if (!title) continue;
    const lower = title.toLowerCase();
    if (knownCategoryTitles.includes(lower)) continue;
    discoveredCategories.push({
      id: `model-category-${lower.replace(/[^a-z0-9]+/g, '-')}`,
      title,
      icon: 'precision_manufacturing',
      count: '0 units',
      models: '',
      instType: title
    });
    knownCategoryTitles.push(lower);
  }
  const categories = [...defaultCategories, ...customCategories, ...discoveredCategories];
  const [executables, setExecutables] = useState([]);
  const [categoryExtraCounts, setCategoryExtraCounts] = useState({});

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [editInstrumentName, setEditInstrumentName] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDeleteCategory, setSelectedDeleteCategory] = useState(null);
  const [showUploadExeModal, setShowUploadExeModal] = useState(false);
  const [showAddModelModal, setShowAddModelModal] = useState(false);

  // Selected item states
  const [selectedInst, setSelectedInst] = useState(null);
  const [selectedModelItem, setSelectedModelItem] = useState(null);

  // Add form data
  const [formData, setFormData] = useState({
    name: '',
    manufacturer: 'Keysight',
    category: '',
    modelNumber: '',
    serialNumber: '',
    visaAddress: 'TCPIP0::127.0.0.1::inst0::INSTR',
    notes: '',
    categoryIcon: 'precision_manufacturing',
    categoryLogo: ''
  });

  const [newModelName, setNewModelName] = useState('');

  const categoryIconOptions = [
    { value: 'precision_manufacturing', label: 'Instrument' },
    { value: 'sensors', label: 'Sensor' },
    { value: 'analytics', label: 'Analyzer' },
    { value: 'hub', label: 'Network' },
    { value: 'bolt', label: 'Power' },
    { value: 'show_chart', label: 'Oscilloscope' },
    { value: 'speed', label: 'Counter' },
    { value: 'tune', label: 'Generator' },
    { value: 'settings_input_component', label: 'Controller' },
    { value: 'memory', label: 'Electronic' }
  ];

  const handleCategoryLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file for the category logo.');
      event.target.value = '';
      return;
    }
    if (file.size > 512 * 1024) {
      alert('Please select an image smaller than 512 KB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, categoryLogo: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  // Keep the selected category in sync with the URL. The route is generated
  // from the category title, so every category uses the same dynamic rule.
  useEffect(() => {
    const match = location.pathname.match(/^\/calibration\/([^/]+)$/);
    if (!match || match[1] === 'all' || match[1] === 'run') {
      setActiveCategoryView(null);
      return;
    }

    const routeSlug = match[1].toLowerCase();
    const category = categories.find((cat) => {
      const canonical = slugifyCategory(cat.title);
      const singular = slugifyCategory(cat.title.replace(/s$/, ''));
      const legacySignal = cat.title === 'Signal Generators' && routeSlug === 'signalgeneratore';
      return routeSlug === canonical || routeSlug === singular || legacySignal;
    });
    if (category) {
      setActiveCategoryView(category);
      setModelSearch('');
    } else {
      setActiveCategoryView(null);
    }
  }, [location.pathname, customCategories, instruments]);


  const loadData = async () => {
    const [instList, modelList, exeList] = await Promise.all([
      instrumentService.getInstruments(),
      modelService.getModels(),
      exeService.getExecutables()
    ]);

    // Keep locally-added instruments visible even when the demo/API backend
    // does not persist POST requests between GET requests.
    const merged = [...(Array.isArray(instList) ? instList : [])];
    for (const item of localInstruments) {
      if (!merged.some((existing) => String(existing.id) === String(item.id))) {
        merged.push(item);
      }
    }

    setInstruments(merged);
    setModels(modelList);
    setExecutables(exeList);

    if (merged.length > 0 && !selectedInst) setSelectedInst(merged[0]);
  };

  useEffect(() => {
    try {
      localStorage.setItem('calibration_instruments', JSON.stringify(localInstruments));
    } catch {
      // Ignore storage errors; the current React state still works.
    }
  }, [localInstruments]);

  useEffect(() => {
    try {
      localStorage.setItem('calibration_custom_categories', JSON.stringify(customCategories));
    } catch {
      // Ignore storage errors; the current React state still works.
    }
  }, [customCategories]);

  useEffect(() => {
    const reloadModels = () => {
      try {
        const stored = JSON.parse(localStorage.getItem('calibration_models') || '[]');
        setModels(Array.isArray(stored) ? stored : []);
      } catch {
        setModels([]);
      }
    };
    window.addEventListener('storage', reloadModels);
    window.addEventListener('caliber-models-changed', reloadModels);
    return () => {
      window.removeEventListener('storage', reloadModels);
      window.removeEventListener('caliber-models-changed', reloadModels);
    };
  }, []);

  useEffect(() => {
    loadData();
  }, [localInstruments]);

  const getCategoryForInstrumentType = (type = '') => {
    const normalized = type.toLowerCase();
    return defaultCategories.find((cat) => {
      const aliases = [cat.title, cat.title.replace(/s$/, ''), cat.instType];
      return aliases.some((alias) => normalized.includes(alias.toLowerCase()));
    })?.title;
  };

  const handleAddInstrumentSubmit = async (e) => {
    e.preventDefault();

    const categoryTitle = formData.category.trim();

    if (!categoryTitle) {
      alert('Please enter an instrument category.');
      return;
    }

    // Instrument Category is a manual text entry. If it is a new category,
    // create the category immediately using the selected icon/logo.
    let categoryObject = categories.find(
      (cat) => cat.title.toLowerCase() === categoryTitle.toLowerCase()
    );

    if (!categoryObject) {
      categoryObject = {
        id: `custom-cat-${Date.now()}`,
        title: categoryTitle,
        icon: formData.categoryIcon || 'precision_manufacturing',
        logo: formData.categoryLogo || '',
        count: '0 units',
        models: '',
        instType: categoryTitle
      };
      setCustomCategories((prev) => [...prev, categoryObject]);
    }

    const newInstrument = {
      id: `LOCAL-INS-${Date.now()}`,
      name: formData.name || `${categoryTitle} Instrument`,
      type: categoryTitle,
      category: categoryTitle,
      manufacturer: formData.manufacturer,
      model: formData.modelNumber || '',
      modelName: formData.modelNumber || '',
      serialNumber: formData.serialNumber || `SN-${Date.now().toString().slice(-7)}`,
      visaAddress: formData.visaAddress || '',
      location: 'Lab 4 - Rack A',
      notes: formData.notes || '',
      status: 'Idle',
      lastCalibrated: 'Just now'
    };

    // Try the real API first, but always keep a local copy so the new
    // instrument immediately appears in the UI and survives navigation.
    let created = null;
    try {
      created = await instrumentService.addInstrument(newInstrument);
    } catch {
      created = newInstrument;
    }

    const persistedInstrument = { ...newInstrument, ...(created || {}) };
    setLocalInstruments((prev) => {
      const next = prev.filter((item) => String(item.id) !== String(persistedInstrument.id));
      return [persistedInstrument, ...next];
    });

    const category = categoryTitle;
    setCategoryExtraCounts((prev) => ({
      ...prev,
      [category]: (prev[category] || 0) + 1
    }));

    // IMPORTANT: Add Instrument creates only an instrument record.
    // It must NOT create a model definition. Models are created explicitly
    // through the Add Model action inside the category page.

    // Update the current page immediately without requiring Refresh.
    setInstruments((prev) => [persistedInstrument, ...prev.filter((item) => String(item.id) !== String(persistedInstrument.id))]);

    setShowAddModal(false);
    setFormData({
      name: '',
      manufacturer: 'Keysight',
      category: '',
      modelNumber: '',
      serialNumber: '',
      visaAddress: 'TCPIP0::127.0.0.1::inst0::INSTR',
      notes: '',
      categoryIcon: 'precision_manufacturing',
      categoryLogo: ''
    });
  };

  const handleEditInstrumentNameSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInst) return;

    const name = editInstrumentName.trim();
    if (!name) {
      alert('Please enter an instrument display name.');
      return;
    }

    try {
      const updated = await instrumentService.updateInstrument(selectedInst.id, { name });
      const merged = { ...selectedInst, ...updated, name };

      setLocalInstruments((prev) => prev.map((item) =>
        String(item.id) === String(selectedInst.id) ? { ...item, ...merged } : item
      ));
      setInstruments((prev) => prev.map((item) =>
        String(item.id) === String(selectedInst.id) ? { ...item, ...merged } : item
      ));
      setSelectedInst(merged);
      setShowEditNameModal(false);
      setEditInstrumentName('');
    } catch (error) {
      console.error('Failed to update instrument display name:', error);
      alert('Unable to update the instrument display name.');
    }
  };

  const handleDeleteConfirm = async () => {
    // Category-card delete: remove custom category itself. Built-in categories
    // are protected so a category delete can never accidentally delete an
    // unrelated instrument.
    if (selectedDeleteCategory) {
      const isBuiltIn = defaultCategories.some((base) => base.id === selectedDeleteCategory.id);
      if (isBuiltIn) {
        alert('Built-in instrument categories cannot be deleted.');
        setShowDeleteModal(false);
        setSelectedDeleteCategory(null);
        return;
      }

      const title = selectedDeleteCategory.title;
      setCustomCategories((prev) => prev.filter((cat) => String(cat.id) !== String(selectedDeleteCategory.id)));
      setLocalInstruments((prev) => prev.filter((item) => {
        const itemCategory = item.category || item.instrumentCategory || item.type || '';
        return String(itemCategory).trim().toLowerCase() !== String(title).trim().toLowerCase();
      }));
      setInstruments((prev) => prev.filter((item) => {
        const itemCategory = item.category || item.instrumentCategory || item.type || '';
        return String(itemCategory).trim().toLowerCase() !== String(title).trim().toLowerCase();
      }));
      setSelectedDeleteCategory(null);
      setShowDeleteModal(false);
      return;
    }

    if (!selectedInst) return;
    await instrumentService.deleteInstrument(selectedInst.id);
    setLocalInstruments((prev) => prev.filter((item) => String(item.id) !== String(selectedInst.id)));
    setInstruments((prev) => prev.filter((item) => String(item.id) !== String(selectedInst.id)));
    setSelectedInst(null);
    setShowDeleteModal(false);
  };

  const handleCategoryClick = (cat) => {
    setActiveCategoryView(cat);
    setModelSearch('');
    navigate(categoryToUrl(cat.title));
  };

  // View All must always return to the complete instrument-category overview.
  // It must never open the first category (Signal Generators) automatically.
  const handleViewAll = () => {
    setActiveCategoryView(null);
    setModelSearch('');
    navigate('/calibration/all');
  };

  const handleExecuteModel = (modelObj) => {
    const configData = {
      instrument: { name: activeCategoryView?.title || 'Signal Generator', type: activeCategoryView?.instType || 'RF Signal Generator' },
      model: { modelName: modelObj.name || 'N5173B' },
      executable: executables[0] || { filename: 'RF_Calibration_Sweep_v2.4.exe' },
      freqStart: '100 MHz',
      freqStop: '6.0 GHz',
      powerLevel: '+10.0 dBm',
      sweepPoints: '401'
    };
    localStorage.setItem('active_calibration_config', JSON.stringify({
      ...configData,
      instrument: {
        ...configData.instrument,
        categorySlug: slugifyCategory(activeCategoryView?.title || 'Signal Generators')
      },
      model: {
        ...configData.model,
        modelSlug: slugifyModel(modelObj.name || 'N5173B')
      }
    }));
    navigate(modelRunUrl(activeCategoryView?.title || 'Signal Generators', modelObj.name || 'N5173B'));
  };

  const handleUploadExeSubmit = async (e) => {
    e.preventDefault();
    await exeService.uploadExecutable(null, selectedModelItem?.name || 'N5173B');
    setShowUploadExeModal(false);
    alert(`Executable binary script uploaded successfully for ${selectedModelItem?.name}!`);
  };

  const handleAddModelSubmit = async (e) => {
    e.preventDefault();
    if (!newModelName.trim() || !activeCategoryView) return;

    const modelName = newModelName.trim().toUpperCase();
    const exists = models.some((item) => {
      const itemCategory = item.category || item.instrumentCategory || item.type || item.instrumentType || '';
      const itemName = item.modelName || item.model || item.modelNumber || item.name || '';
      return String(itemName).trim().toLowerCase() === modelName.toLowerCase() &&
        String(itemCategory).trim().toLowerCase() === activeCategoryView.title.trim().toLowerCase();
    });

    if (exists) {
      alert(`Model ${modelName} already exists in ${activeCategoryView.title}.`);
      return;
    }

    const created = await modelService.addModel({
      category: activeCategoryView.title,
      instrumentType: activeCategoryView.instType || activeCategoryView.title,
      modelName,
      manufacturer: 'Keysight',
      activeStatus: 'Approved'
    });

    setModels((prev) => [created, ...prev.filter((item) => String(item.id) !== String(created.id))]);
    setNewModelName('');
    setShowAddModelModal(false);
  };

  const handleDeleteModelItem = async (modelId) => {
    if (!activeCategoryView) return;
    await modelService.deleteModel(modelId);
    setModels((prev) => prev.filter((item) => String(item.id) !== String(modelId)));
  };

  const categoryAliases = {
    'Signal Generators': ['signal generator', 'rf signal generator', 'sig gen'],
    'Spectrum Analyzers': ['spectrum analyzer', 'frequency analyzer'],
    'Network Analyzers': ['network analyzer', 'vector network analyzer', 'vna'],
    'Power Meters': ['power meter', 'rf power sensor', 'power sensor'],
    'Oscilloscopes': ['oscilloscope', 'digital storage scope', 'scope']
  };

  const instrumentBelongsToCategory = (instrument, cat) => {
    const title = cat.title.toLowerCase();
    const aliases = categoryAliases[cat.title] || [];
    const values = [
      instrument.category,
      instrument.type,
      instrument.instrumentCategory,
      instrument.name,
      instrument.model,
      instrument.modelName
    ].filter(Boolean).map((v) => String(v).toLowerCase());

    // Custom categories are matched by the exact category/type saved when the
    // instrument was added. Built-in categories also keep their aliases.
    return values.some((value) => value === title || value.includes(title)) ||
      aliases.some((alias) => values.some((value) => value.includes(alias)));
  };

  // Get models only from the shared master model definitions.
  // Adding an instrument never creates a model automatically.
  const currentCategoryModels = activeCategoryView
    ? (() => {
        const map = new Map();
        models.forEach((model) => {
          const categoryValue = model.category || model.instrumentCategory || model.type || model.instrumentType || '';
          const name = model.modelName || model.model || model.modelNumber || model.name || '';
          if (!name) return;
          const categoryMatch = instrumentBelongsToCategory({ category: categoryValue, type: categoryValue }, activeCategoryView);
          if (!categoryMatch) return;
          map.set(String(name).trim().toLowerCase(), {
            id: model.id,
            name: String(name).trim(),
            manufacturer: model.manufacturer || model.manufacturerName || 'Unknown',
            status: model.activeStatus || model.status || 'Approved'
          });
        });

        return Array.from(map.values())
          .filter((model) => model.name.toLowerCase().includes(modelSearch.toLowerCase()))
          .sort((a, b) => a.name.localeCompare(b.name));
      })()
    : [];

  // Search the complete instrument overview by category, model, manufacturer,
  // instrument name/type, serial number, VISA address, and location.
  // Previously searchTerm was stored but never used to filter the displayed cards.
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredCategories = categories.filter((cat) => {
    if (!normalizedSearch) return true;

    const categoryModelText = models
      .filter((model) => instrumentBelongsToCategory({ category: model.category || model.instrumentCategory || model.instrumentType || model.type }, cat))
      .map((model) => [model.modelName || model.model || model.name, model.manufacturer, model.activeStatus || model.status].filter(Boolean).join(' '))
      .join(' ');

    const matchingInstrumentText = instruments
      .filter((instrument) => instrumentBelongsToCategory(instrument, cat))
      .map((instrument) => [
        instrument.name,
        instrument.type,
        instrument.model,
        instrument.modelName,
        instrument.manufacturer,
        instrument.serialNumber,
        instrument.visaAddress,
        instrument.visa,
        instrument.location,
        instrument.notes
      ].filter(Boolean).join(' '))
      .join(' ');

    const categoryText = [
      cat.title,
      cat.count,
      cat.models,
      cat.instType,
      ...(categoryAliases[cat.title] || []),
      categoryModelText,
      matchingInstrumentText
    ].filter(Boolean).join(' ').toLowerCase();

    return categoryText.includes(normalizedSearch);
  });

  return (
    <div className="flex flex-col min-h-screen bg-[#f9f9ff]">
      <main className="flex-grow px-6 lg:px-10 py-8 space-y-6 max-w-[1600px] mx-auto w-full">
        {/* ==================================================================== */}
        {/* VIEW 1: CATEGORY OVERVIEW LISTING (Matching Instrument Management Stitch template) */}
        {/* ==================================================================== */}
        {!activeCategoryView ? (
          <>
            {/* Header Section */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h1 className="text-3xl font-extrabold text-[#111c2d] tracking-tight">
                  Instrument Management
                </h1>
                <p className="text-sm text-[#434655] mt-1">
                  Manage all RF calibration instruments, communication settings, and instrument information.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={loadData}
                  className="flex items-center gap-1.5 px-4 py-2 border border-[#c3c6d7] bg-white rounded-lg text-xs font-semibold text-[#111c2d] hover:bg-[#f0f3ff] transition-all active:scale-95 shadow-sm"
                >
                  <span className="material-symbols-outlined text-base">refresh</span>
                  Refresh
                </button>

                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#004ac6] text-white rounded-lg text-xs font-semibold hover:bg-[#2563eb] transition-all active:scale-95 shadow-md"
                >
                  <span className="material-symbols-outlined text-base">add</span>
                  Add Instrument
                </button>
              </div>
            </header>

            {/* Search & Filter Bar */}
            <section className="bg-[#f0f3ff] p-4 rounded-2xl flex flex-wrap items-center gap-4">
              <div className="flex-grow min-w-[240px] relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#434655]">
                  search
                </span>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white border border-[#c3c6d7] rounded-xl py-2 pl-10 pr-4 text-xs text-[#111c2d] focus:ring-2 focus:ring-[#004ac6]/20 focus:border-[#004ac6] outline-none transition-all"
                  placeholder="Search by Name, Serial or VISA Address..."
                />
              </div>
            </section>

            {/* Dashboard Stats (Total Instruments) */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-[#c3c6d7] rounded-2xl p-6 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#004ac6]/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#004ac6] text-2xl">monitor</span>
                </div>
                <div>
                  <p className="text-2xl font-bold text-[#111c2d]">{categories.length}</p>
                  <p className="text-xs font-medium text-[#434655]">Total Categories</p>
                </div>
              </div>
            </section>

            {/* INSTRUMENT CATEGORIES SECTION */}
            <section className="w-full space-y-4 pt-2">
              <div className="flex justify-between items-center">
                <h2 className="text-xs font-bold text-[#434655] uppercase tracking-widest">
                  INSTRUMENT CATEGORIES
                </h2>
                <button
                  onClick={handleViewAll}
                  className="text-[#004ac6] font-bold text-xs flex items-center gap-1 hover:underline"
                >
                  View All <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {filteredCategories.map((cat) => {
                  const categoryInstruments = instruments.filter((instrument) => {
                    return instrumentBelongsToCategory(instrument, cat);
                  });
                  // The category's inventory count comes from the category definition.
                  // Newly added instrument names/models are shown below without changing
                  // the dashboard's five-category count or inventing unit totals.
                  const displayCount = categoryInstruments.length;
                  const knownModels = models.filter((model) => instrumentBelongsToCategory({ category: model.category || model.instrumentCategory || model.instrumentType || model.type }, cat));
                  // Show models from the built-in list AND models/instrument names
                  // entered through the Add Instrument dialog. This makes newly
                  // added instruments immediately visible on the category card.
                  const dynamicModelNames = [
                    ...knownModels.map((model) => model.modelName || model.model || model.name),
                    ...categoryInstruments.flatMap((instrument) => [
                      instrument.modelName,
                      instrument.model,
                      instrument.name
                    ])
                  ].filter(Boolean).map((name) => String(name).trim()).filter(Boolean);
                  const uniqueModelNames = [...new Set(dynamicModelNames)];
                  const displayModels = uniqueModelNames.length > 0
                    ? uniqueModelNames.slice(0, 4).join(', ')
                    : cat.models;

                  return (
                  <div
                    key={cat.id}
                    onClick={() => handleCategoryClick(cat)}
                    className="bg-[#f0f3ff] border border-[#c3c6d7] rounded-2xl p-4 flex flex-col gap-4 hover:shadow-md transition-all cursor-pointer relative group bg-white hover:border-[#004ac6]"
                  >
                    {/* Edit & Delete Action Hover Overlay Buttons */}
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const categoryInstrument = categoryInstruments[0] || null;
                          if (!categoryInstrument) {
                            alert('There is no instrument in this category to edit.');
                            return;
                          }
                          setSelectedInst(categoryInstrument);
                          setEditInstrumentName(categoryInstrument.name || '');
                          setShowEditNameModal(true);
                        }}
                        className="p-1 rounded-full hover:bg-blue-100 text-[#434655] hover:text-[#004ac6] transition-colors"
                        title="Edit"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDeleteCategory(cat);
                          setSelectedInst(null);
                          setShowDeleteModal(true);
                        }}
                        className="p-1 rounded-full hover:bg-red-100 text-[#434655] hover:text-red-600 transition-colors"
                        title="Delete"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>

                    <div className="w-10 h-10 rounded-full bg-[#004ac6]/10 flex items-center justify-center overflow-hidden">
                      {cat.logo ? (
                        <img
                          src={cat.logo}
                          alt={`${cat.title} logo`}
                          className="w-full h-full object-contain p-1.5"
                        />
                      ) : (
                        <span className="material-symbols-outlined text-[#004ac6] text-xl">
                          {cat.icon || 'precision_manufacturing'}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#004ac6] mb-1">
                        {cat.title}
                      </h3>
                      <p className="text-xs text-[#434655]">
                        <span className="font-semibold">{displayCount} units</span> • {displayModels}
                      </p>
                    </div>
                  </div>
                  );
                })}
              </div>

              {normalizedSearch && filteredCategories.length === 0 && (
                <div className="mt-4 rounded-2xl border border-[#c3c6d7] bg-white p-8 text-center">
                  <span className="material-symbols-outlined text-3xl text-[#434655]">search_off</span>
                  <p className="mt-2 text-sm font-semibold text-[#111c2d]">No instruments found</p>
                  <p className="mt-1 text-xs text-[#434655]">Try a model name, serial number, VISA address, or instrument category.</p>
                </div>
              )}
            </section>
          </>
        ) : (
          /* ==================================================================== */
          /* VIEW 2: CATEGORY DETAIL VIEW (Matching Signal Generators | Kinetic RF Stitch Template) */
          /* ==================================================================== */
          <div className="space-y-8 animate-fade-in">
            {/* Breadcrumb & Header */}
            <header className="mb-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <nav className="flex items-center gap-1 text-xs text-[#434655] mb-2">
                    <span
                      onClick={() => setActiveCategoryView(null)}
                      className="cursor-pointer hover:text-[#004ac6] font-medium"
                    >
                      Instruments
                    </span>
                    <span className="material-symbols-outlined text-sm text-gray-400">
                      chevron_right
                    </span>
                    <span className="font-bold text-[#111c2d]">
                      {activeCategoryView.title}
                    </span>
                  </nav>
                  <h1 className="text-3xl font-extrabold text-[#111c2d] tracking-tight">
                    {activeCategoryView.title}
                  </h1>
                </div>

                <button
                  onClick={() => setActiveCategoryView(null)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-white border border-[#c3c6d7] rounded-xl text-[#004ac6] font-bold text-xs hover:bg-[#f0f3ff] transition-all active:scale-95 shadow-sm"
                >
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  Back to All Instruments
                </button>
              </div>
            </header>

            {/* Stats Overview Cards */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-[#c3c6d7] shadow-sm flex justify-between items-start">
                <div>
                  <span className="text-xs text-[#434655] font-semibold block mb-2">Total Units</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-[#111c2d]">
                      {currentCategoryModels.length < 10 ? `0${currentCategoryModels.length}` : currentCategoryModels.length}
                    </span>
                    <span className="text-xs text-gray-500">Global Inventory</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-full bg-blue-50 text-[#004ac6] flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">inventory_2</span>
                </div>
              </div>
            </section>

            {/* Toolbars & Search Filters */}
            <section className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-80">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
                  search
                </span>
                <input
                  type="text"
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  placeholder="Search Models..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f0f3ff] border border-[#c3c6d7] rounded-xl text-xs focus:outline-none focus:border-[#004ac6] focus:bg-white transition-all"
                />
              </div>

              <button
                onClick={() => setShowAddModelModal(true)}
                className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#004ac6] text-white rounded-xl font-bold text-xs hover:bg-[#2563eb] transition-all shadow-md"
              >
                <span className="material-symbols-outlined text-base">add</span>
                Add Model
              </button>
            </section>

            {/* Model Cards Grid matching Stitch HTML */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {currentCategoryModels.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl border border-[#c3c6d7] p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group space-y-6"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-bold text-[#111c2d]">{m.name}</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Manufacturer: {m.manufacturer}</p>
                    </div>

                    <button
                      onClick={() => handleDeleteModelItem(m.id)}
                      className="flex items-center gap-1 py-1.5 px-3 border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors text-xs font-semibold"
                      title="Delete Model"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                      Delete Model
                    </button>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="grid grid-cols-3 gap-3">
                    {/* Upload EXE */}
                    <button
                      onClick={() => {
                        setSelectedModelItem(m);
                        setShowUploadExeModal(true);
                      }}
                      className="flex items-center justify-center gap-1 py-2 px-2 border border-[#c3c6d7] rounded-xl text-[#434655] hover:bg-[#f0f3ff] transition-colors text-xs font-semibold"
                    >
                      <span className="material-symbols-outlined text-sm">upload</span>
                      Upload EXE
                    </button>

                    {/* Execute Button */}
                    <button
                      onClick={() => handleExecuteModel(m)}
                      className="flex items-center justify-center gap-1 py-2 px-2 bg-[#004ac6] text-white rounded-xl hover:bg-[#2563eb] transition-colors text-xs font-bold shadow-sm"
                    >
                      <span className="material-symbols-outlined text-sm">play_arrow</span>
                      Execute
                    </button>

                    {/* Delete EXE */}
                    <button
                      onClick={() => {
                        alert(`Executable script deleted for model ${m.name}`);
                      }}
                      className="flex items-center justify-center gap-1 py-2 px-2 border border-red-200 rounded-xl text-red-600 hover:bg-red-50 transition-colors text-xs font-semibold"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                      Delete Exe
                    </button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>

      {/* --- MODAL: EDIT INSTRUMENT DISPLAY NAME --- */}
      <Modal
        isOpen={showEditNameModal}
        onClose={() => {
          setShowEditNameModal(false);
          setEditInstrumentName('');
        }}
        title="Edit Instrument"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleEditInstrumentNameSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-bold text-[#434655] mb-1">Display Name</label>
            <input
              type="text"
              required
              autoFocus
              value={editInstrumentName}
              onChange={(e) => setEditInstrumentName(e.target.value)}
              placeholder="Enter instrument display name"
              className="w-full bg-[#f0f3ff] border border-[#c3c6d7] rounded-xl py-2.5 px-3 focus:outline-none focus:border-[#004ac6]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => {
                setShowEditNameModal(false);
                setEditInstrumentName('');
              }}
              className="px-4 py-2 border border-[#c3c6d7] rounded-lg font-bold hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#004ac6] text-white rounded-lg font-bold hover:bg-[#2563eb]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* --- MODAL: ADD NEW INSTRUMENT MODAL --- */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Instrument" maxWidth="max-w-2xl">
        <form onSubmit={handleAddInstrumentSubmit} className="space-y-4 text-xs">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#434655] mb-1">Display Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Rack-1 Spectrum Analyzer"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-[#f0f3ff] border border-[#c3c6d7] rounded-xl py-2 px-3 focus:outline-none focus:border-[#004ac6]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#434655] mb-1">Instrument Category</label>
              <input
                type="text"
                required
                placeholder="e.g. Signal Generators"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-[#f0f3ff] border border-[#c3c6d7] rounded-xl py-2 px-3 focus:outline-none focus:border-[#004ac6]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#434655] mb-1">Select Icon</label>
              <select
                value={formData.categoryIcon}
                onChange={(e) => setFormData({ ...formData, categoryIcon: e.target.value })}
                className="w-full bg-[#f0f3ff] border border-[#c3c6d7] rounded-xl py-2 px-3 focus:outline-none focus:border-[#004ac6]"
              >
                {categoryIconOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#434655] mb-1">Category Logo (optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleCategoryLogoChange}
                className="w-full bg-[#f0f3ff] border border-[#c3c6d7] rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-[#004ac6]"
              />
              <p className="text-[10px] text-[#6b7280] mt-1">PNG/JPG/SVG/WebP, max 512 KB. If no logo is uploaded, the selected icon is used.</p>
              {formData.categoryLogo && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-[#004ac6]/10 border border-[#c3c6d7] flex items-center justify-center overflow-hidden">
                    <img src={formData.categoryLogo} alt="Category preview" className="w-full h-full object-contain p-1" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, categoryLogo: '' })}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Remove logo
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 border border-[#c3c6d7] rounded-lg font-bold hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#004ac6] text-white rounded-lg font-bold hover:bg-[#2563eb]"
            >
              Add Instrument
            </button>
          </div>
        </form>
      </Modal>

      {/* --- MODAL: UPLOAD EXE FOR MODEL --- */}
      <Modal isOpen={showUploadExeModal} onClose={() => setShowUploadExeModal(false)} title={`Upload Executable Script for ${selectedModelItem?.name}`}>
        <form onSubmit={handleUploadExeSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Select .exe Script File</label>
            <input type="file" accept=".exe" required className="w-full p-2 border rounded-xl" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowUploadExeModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
            <button type="submit" className="px-5 py-2 bg-[#004ac6] text-white rounded-xl font-bold">UPLOAD EXE</button>
          </div>
        </form>
      </Modal>

      {/* --- MODAL: ADD MODEL TO CATEGORY --- */}
      <Modal isOpen={showAddModelModal} onClose={() => setShowAddModelModal(false)} title={`Add Model to ${activeCategoryView?.title}`}>
        <form onSubmit={handleAddModelSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">Model Name / Number</label>
            <input
              type="text"
              required
              placeholder="e.g. N5173B"
              value={newModelName}
              onChange={(e) => setNewModelName(e.target.value)}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => setShowAddModelModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
            <button type="submit" className="px-5 py-2 bg-[#004ac6] text-white rounded-xl font-bold">ADD MODEL</button>
          </div>
        </form>
      </Modal>

      {/* --- MODAL: DELETE CONFIRMATION DIALOG --- */}
      <Modal isOpen={showDeleteModal} onClose={() => { setShowDeleteModal(false); setSelectedDeleteCategory(null); }} title="Confirm Deletion">
        <div className="space-y-4 text-xs text-[#434655]">
          <div className="flex items-center gap-3 text-red-600">
            <span className="material-symbols-outlined text-3xl">warning</span>
            <p className="text-sm font-bold text-[#111c2d]">
              {selectedDeleteCategory
                ? <>Are you sure you want to delete category <span className="font-extrabold">{selectedDeleteCategory.title}</span>?</>
                : <>Are you sure you want to delete <span className="font-extrabold">{selectedInst?.name || 'Main Lab Instrument'}</span>?</>}
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={() => { setShowDeleteModal(false); setSelectedDeleteCategory(null); }} className="px-4 py-2 border border-[#c3c6d7] rounded-lg font-bold">Cancel</button>
            <button type="button" onClick={handleDeleteConfirm} className="px-5 py-2 bg-red-600 text-white rounded-lg font-bold shadow-md">Yes, Delete</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
