import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { instrumentService, modelService, reportService } from '../services/api';
import './ReportsPage.css';

const DEFAULT_CATEGORIES = [
  { id: 'cat-1', title: 'Signal Generators', icon: 'sensors', aliases: ['signal generator', 'rf signal generator', 'sig gen'] },
  { id: 'cat-2', title: 'Spectrum Analyzers', icon: 'analytics', aliases: ['spectrum analyzer', 'frequency analyzer'] },
  { id: 'cat-3', title: 'Network Analyzers', icon: 'hub', aliases: ['network analyzer', 'vector network analyzer', 'vna'] },
  { id: 'cat-4', title: 'Power Meters', icon: 'bolt', aliases: ['power meter', 'rf power sensor', 'power sensor'] },
  { id: 'cat-5', title: 'Oscilloscopes', icon: 'show_chart', aliases: ['oscilloscope', 'digital storage scope', 'scope'] },
];

const slugify = (value = '') =>
  String(value).toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');

const normalize = (value = '') => String(value).toLowerCase().trim();

const categoryMatchesInstrument = (instrument, category) => {
  const values = [
    instrument?.category,
    instrument?.instrumentCategory,
    instrument?.type,
    instrument?.name,
    instrument?.model,
    instrument?.modelName,
  ].filter(Boolean).map(normalize);

  const title = normalize(category.title);
  const aliases = category.aliases || [];

  return values.some((value) => value === title || value.includes(title)) ||
    aliases.some((alias) => values.some((value) => value.includes(normalize(alias))));
};

const getModelName = (item) =>
  item?.modelName || item?.model || item?.modelNumber || item?.name || '';

const getReportModel = (report) => report?.model || report?.modelName || '';

function downloadPlaceholder(filename, model, report) {
  const content = [
    'CALIBER - RF CALIBRATION REPORT',
    '',
    `Model: ${model.name}`,
    `Category: ${model.category}`,
    `Report Type: ${filename}`,
    `Report ID: ${report?.id || 'Not generated'}`,
    `Test: ${report?.testName || 'Calibration report'}`,
    `Instrument: ${report?.instrument || model.name}`,
    `Operator: ${report?.operator || 'N/A'}`,
    `Date: ${report?.date || 'N/A'}`,
    `Status: ${report?.status || 'N/A'}`,
    '',
    'This download is a frontend fallback. Connect the reportService download endpoint to return the actual Excel file.',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.replace(/\.xlsx$/i, '.txt');
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const navigate = useNavigate();
  const { categorySlug } = useParams();

  const [reports, setReports] = useState([]);
  const [instruments, setInstruments] = useState([]);
  const [models, setModels] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      setCustomCategories(JSON.parse(localStorage.getItem('calibration_custom_categories') || '[]'));
    } catch {
      setCustomCategories([]);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setLoading(true);
      try {
        const [reportList, instrumentList, modelList] = await Promise.all([
          reportService.getReports(),
          instrumentService.getInstruments(),
          modelService.getModels(),
        ]);
        if (!mounted) return;
        setReports(Array.isArray(reportList) ? reportList : []);

        // Reports Management must use the same instrument inventory as
        // Instrument Management. The demo API may not persist POST/DELETE
        // operations, so merge the persisted local inventory as well.
        const backendInstruments = Array.isArray(instrumentList) ? instrumentList : [];
        let storedInstruments = [];
        try {
          storedInstruments = JSON.parse(localStorage.getItem('calibration_instruments') || '[]');
        } catch {
          storedInstruments = [];
        }
        const mergedInstruments = [...backendInstruments];
        storedInstruments.forEach((item) => {
          if (!mergedInstruments.some((existing) => String(existing.id) === String(item.id))) {
            mergedInstruments.push(item);
          }
        });
        setInstruments(mergedInstruments);
        setModels(Array.isArray(modelList) ? modelList : []);
      } catch (error) {
        console.error('Unable to load reports data:', error);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    const handleStorage = (event) => {
      if (event.key === 'calibration_instruments' || event.key === 'calibration_custom_categories' || event.key === 'calibration_models') {
        load();
      }
    };
    const handleModelChange = () => load();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('caliber-models-changed', handleModelChange);
    return () => {
      mounted = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('caliber-models-changed', handleModelChange);
    };
  }, []);

  const categories = useMemo(() => {
    const result = [...DEFAULT_CATEGORIES];
    const seen = new Set(result.map((item) => normalize(item.title)));

    customCategories.forEach((category) => {
      const title = String(category?.title || '').trim();
      if (!title || seen.has(normalize(title))) return;
      result.push({
        id: category.id || `custom-${slugify(title)}`,
        title,
        icon: category.icon || 'precision_manufacturing',
        logo: category.logo || category.categoryLogo || '',
        aliases: [title],
      });
      seen.add(normalize(title));
    });

    instruments.forEach((instrument) => {
      const title = String(instrument?.category || instrument?.instrumentCategory || '').trim();
      if (!title || seen.has(normalize(title))) return;
      result.push({
        id: `discovered-${slugify(title)}`,
        title,
        icon: 'precision_manufacturing',
        aliases: [title],
      });
      seen.add(normalize(title));
    });

    models.forEach((model) => {
      const title = String(model?.category || model?.instrumentCategory || '').trim();
      if (!title || seen.has(normalize(title))) return;
      result.push({
        id: `model-category-${slugify(title)}`,
        title,
        icon: 'precision_manufacturing',
        aliases: [title],
      });
      seen.add(normalize(title));
    });

    return result;
  }, [customCategories, instruments, models]);

  const activeCategory = useMemo(() => {
    if (!categorySlug) return null;
    return categories.find((category) => slugify(category.title) === normalize(categorySlug)) || null;
  }, [categorySlug, categories]);

  const modelCards = useMemo(() => {
    if (!activeCategory) return [];

    const modelMap = new Map();
    const addModel = (item, fallbackCategory = activeCategory.title) => {
      const name = String(getModelName(item) || '').trim();
      if (!name) return;
      const categoryValue = item.category || item.instrumentCategory || item.instrumentType || item.type || fallbackCategory;
      if (!categoryMatchesInstrument({ category: categoryValue, type: categoryValue }, activeCategory)) return;

      const key = normalize(name);
      const existing = modelMap.get(key);
      const value = {
        id: item.id || `model-${key}`,
        name,
        category: activeCategory.title,
        manufacturer: item.manufacturer || item.manufacturerName || 'Unknown',
        instrument: item.name || name,
        serialNumber: item.serialNumber || '',
        visaAddress: item.visaAddress || item.visa || '',
      };
      modelMap.set(key, existing
        ? { ...existing, ...value, manufacturer: existing.manufacturer !== 'Unknown' ? existing.manufacturer : value.manufacturer }
        : value
      );
    };

    // PRIMARY SOURCE: the same model definitions used by Perform Calibration.
    models.forEach((model) => addModel(model));

    return Array.from(modelMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [activeCategory, instruments, models]);

  const getModelReports = (modelName) => {
    const key = normalize(modelName);
    return reports.filter((report) => normalize(getReportModel(report)) === key);
  };

  const filteredCategories = useMemo(() => {
    const query = normalize(searchTerm);
    if (!query) return categories;

    return categories.filter((category) => {
      const matchingModels = models.some((model) => {
        const type = model.instrumentType || model.category || model.type || '';
        return categoryMatchesInstrument({ type, category: type }, category) &&
          [getModelName(model), model.manufacturer].some((value) => normalize(value).includes(query));
      });

      const matchingInstruments = instruments.some((instrument) =>
        categoryMatchesInstrument(instrument, category) &&
        [instrument.name, instrument.model, instrument.modelName, instrument.serialNumber, instrument.visaAddress]
          .filter(Boolean)
          .some((value) => normalize(value).includes(query))
      );

      return normalize(category.title).includes(query) || matchingModels || matchingInstruments;
    });
  }, [categories, instruments, models, searchTerm]);

  const totalReports = reports.length;

  const handleDownload = (model, filename) => {
    const matchingReports = getModelReports(model.name);
    const report = matchingReports[0] || null;
    downloadPlaceholder(filename, model, report);
  };

  const handleDownloadAll = () => {
    if (activeCategory) {
      modelCards.forEach((model, index) => {
        window.setTimeout(() => handleDownload(model, 'cal_report.xlsx'), index * 120);
      });
      return;
    }

    categories.forEach((category, index) => {
      window.setTimeout(() => navigate(`/reports/${slugify(category.title)}`), index * 80);
    });
  };

  if (activeCategory) {
    const query = normalize(searchTerm);
    const visibleModels = modelCards.filter((model) =>
      !query || [model.name, model.manufacturer, model.instrument].some((value) => normalize(value).includes(query))
    );

    return (
      <section className="reports-page">
        <div className="reports-shell">
          <div className="reports-breadcrumb">
            <Link to="/reports">Reports Management</Link>
            <span>›</span>
            <span>{activeCategory.title}</span>
          </div>

          <div className="reports-title-row">
            <div>
              <h1>{activeCategory.title}</h1>
              <p className="reports-subtitle">Model-wise calibration reports for this instrument category.</p>
            </div>
            <button type="button" className="reports-secondary-button" onClick={() => navigate('/reports')}>
              <span className="material-symbols-outlined">arrow_back</span>
              All Categories
            </button>
          </div>

          <div className="reports-category-banner">
            <div className="reports-category-icon">
              {activeCategory.logo ? (
                <img src={activeCategory.logo} alt="" />
              ) : (
                <span className="material-symbols-outlined">{activeCategory.icon || 'precision_manufacturing'}</span>
              )}
            </div>
            <div>
              <div className="reports-stat-label">Selected Instrument Category</div>
              <div className="reports-category-name">{activeCategory.title}</div>
              <div className="reports-category-count">{modelCards.length} models available</div>
            </div>
          </div>

          <div className="reports-toolbar reports-toolbar-detail">
            <div className="reports-search-wrap">
              <span className="material-symbols-outlined">search</span>
              <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search by model..." />
            </div>
          </div>

          {loading ? (
            <div className="reports-empty-state">Loading model reports...</div>
          ) : (
            <div className="reports-model-grid">
              {visibleModels.map((model) => {
                const modelReports = getModelReports(model.name);
                const latestReport = modelReports[0];
                return (
                  <article className="report-card report-model-card" key={model.name}>
                    <div className="report-model-header">
                      <div className="report-model-icon">
                        <span className="material-symbols-outlined">precision_manufacturing</span>
                      </div>
                      <div>
                        <h2>{model.name}</h2>
                        <p>{model.manufacturer}</p>
                      </div>
                    </div>

                    <div className="report-model-meta">
                      <span>{model.category}</span>
                      <span>{modelReports.length ? `${modelReports.length} report${modelReports.length > 1 ? 's' : ''}` : 'No report generated yet'}</span>
                    </div>

                    <div className="report-file-list">
                      <button type="button" className="report-file-row" onClick={() => handleDownload(model, 'cal_report.xlsx')}>
                        <span className="report-file-left">
                          <span className="material-symbols-outlined">table_view</span>
                          <span className="report-file-name">cal_report.xlsx</span>
                        </span>
                        <span className="material-symbols-outlined report-download-icon">download</span>
                      </button>

                      <button type="button" className="report-file-row" onClick={() => handleDownload(model, 'raw_data.xlsx')}>
                        <span className="report-file-left">
                          <span className="material-symbols-outlined">table_view</span>
                          <span className="report-file-name">raw_data.xlsx</span>
                        </span>
                        <span className="material-symbols-outlined report-download-icon">download</span>
                      </button>
                    </div>

                    {latestReport && (
                      <div className={`report-status ${normalize(latestReport.status) === 'fail' ? 'fail' : 'pass'}`}>
                        <span className="report-status-dot" />
                        Latest: {latestReport.status || 'Generated'} · {latestReport.date || 'Date unavailable'}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {!loading && visibleModels.length === 0 && <div className="reports-empty-state">No models match your search.</div>}
        </div>
      </section>
    );
  }

  return (
    <section className="reports-page">
      <div className="reports-shell">
        <div className="reports-breadcrumb">
          <span>Home</span>
          <span>›</span>
          <span>Reports Management</span>
        </div>

        <div className="reports-title-row">
          <div>
            <h1>Reports Management</h1>
            <p className="reports-subtitle">Select an instrument category to view model-wise calibration reports.</p>
          </div>
          <button type="button" className="reports-primary-button" onClick={handleDownloadAll} disabled={loading}>
            <span className="material-symbols-outlined">download</span>
            Download All
          </button>
        </div>

        <div className="reports-toolbar">
          <div className="reports-search-wrap">
            <span className="material-symbols-outlined">search</span>
            <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search by category, model, serial or VISA address..." />
          </div>
        </div>

        <div className="reports-section-heading">
          <span>INSTRUMENT CATEGORIES</span>
          <span className="reports-section-hint">Click a category to open its model-wise reports →</span>
        </div>

        {loading ? (
          <div className="reports-empty-state">Loading report categories...</div>
        ) : (
          <div className="reports-category-grid">
            {filteredCategories.map((category) => {
              const categoryInstruments = instruments.filter((instrument) => categoryMatchesInstrument(instrument, category));
              const categoryModelNames = new Set();
              models.forEach((model) => {
                const modelCategory = model.category || model.instrumentCategory || model.instrumentType || model.type || '';
                if (categoryMatchesInstrument({ category: modelCategory, type: modelCategory }, category)) {
                  const name = getModelName(model);
                  if (name) categoryModelNames.add(normalize(name));
                }
              });
              const categoryReports = reports.filter((report) => {
                const reportCategory = report.instrumentCategory || report.category || report.instrument || '';
                return categoryMatchesInstrument({ category: reportCategory, type: reportCategory }, category);
              });

              return (
                <button
                  type="button"
                  className="reports-category-card"
                  key={category.id || category.title}
                  onClick={() => navigate(`/reports/${slugify(category.title)}`)}
                >
                  <div className="reports-category-card-top">
                    <div className="reports-category-icon">
                      {category.logo ? <img src={category.logo} alt="" /> : <span className="material-symbols-outlined">{category.icon || 'precision_manufacturing'}</span>}
                    </div>
                    <span className="material-symbols-outlined reports-category-arrow">arrow_forward</span>
                  </div>
                  <h2>{category.title}</h2>
                  <p>{categoryInstruments.length || 0} instruments · {categoryModelNames.size || 0} models · {categoryReports.length || 0} reports</p>
                </button>
              );
            })}
          </div>
        )}

        {!loading && filteredCategories.length === 0 && <div className="reports-empty-state">No categories match your search.</div>}
      </div>
    </section>
  );
}
