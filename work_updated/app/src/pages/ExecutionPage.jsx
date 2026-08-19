import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Modal from '../components/Modal';
import { reportService } from '../services/api';


export default function ExecutionPage() {
  const navigate = useNavigate();
  const { instrumentSlug, modelSlug } = useParams();


  // Selected execution model
  const [activeModel, setActiveModel] = useState(null);
  const [activeConfig, setActiveConfig] = useState(null);
  const [showRunModal, setShowRunModal] = useState(false);

  // Execution states inside runner modal
  const [progress, setProgress] = useState(15);
  const [isPaused, setIsPaused] = useState(false);
  const [isContinuous, setIsContinuous] = useState(false);
  const [logs, setLogs] = useState([
    '[INIT] Initializing IEEE-488.2 GPIB bus interface...',
    '[INIT] Connecting to Signal Generator...',
    '[STATUS] Hardware handshake acknowledged. VISA Address: GPIB0::18::INSTR',
    '[EXEC] Loading executable binary script...',
    '[SWEEP] Starting frequency sweep from 100 MHz to 6.0 GHz...',
  ]);

  // Modals for Flowchart
  const [showConfirmTerminateModal, setShowConfirmTerminateModal] = useState(false);
  const [showTerminateChoiceModal, setShowTerminateChoiceModal] = useState(false);
  const [showSavePartialModal, setShowSavePartialModal] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showAnotherTestModal, setShowAnotherTestModal] = useState(false);

  const logContainerRef = useRef(null);

  // The Execute button navigates to /calibration/:instrumentSlug/:modelSlug/run.
  // Read the selected model from the hand-off configuration and use the URL
  // params as a stable identity for the active execution page.
  useEffect(() => {
    try {
      const rawConfig = localStorage.getItem('active_calibration_config');
      if (!rawConfig) {
        navigate('/calibration', { replace: true });
        return;
      }

      const config = JSON.parse(rawConfig);
      setActiveConfig(config);
      const modelName = config?.model?.modelName || (modelSlug ? modelSlug.toUpperCase() : 'N5173B');
      const instrumentName = config?.instrument?.name || 'Signal Generator';
      const instrumentType = config?.instrument?.type || 'RF Signal Generator';
      const executableName = config?.executable?.filename || 'RF_Calibration_Sweep_v2.4.exe';

      const model = {
        id: `runtime-${modelName}`,
        name: modelName,
        manufacturer: config?.model?.manufacturer || config?.instrument?.manufacturer || 'Unknown',
        type: instrumentType
      };

      setActiveModel(model);
      setProgress(15);
      setIsPaused(false);
      setIsContinuous(false);
      setLogs([
        `[INIT] Initializing IEEE-488.2 GPIB bus interface for ${modelName}...`,
        `[INIT] Connecting to ${instrumentName} ${modelName}...`,
        '[STATUS] Hardware handshake acknowledged. VISA Address: GPIB0::18::INSTR',
        `[EXEC] Loading executable binary ${executableName}...`,
        `[SWEEP] Starting frequency sweep from ${config?.freqStart || '100 MHz'} to ${config?.freqStop || '6.0 GHz'}...`,
      ]);
      setShowRunModal(true);
    } catch (error) {
      console.error('Unable to load calibration execution configuration:', error);
      navigate('/calibration', { replace: true });
    }
  }, [navigate]);

  // Automatic progress timer when sweep runner modal is open
  useEffect(() => {
    if (!showRunModal || isPaused || progress >= 100) return;

    const intervalTime = isContinuous ? 200 : 800;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          handleTestCompletion();
          return 100;
        }
        const next = prev + (isContinuous ? 5 : 2);

        const currentFreq = (0.1 + (next / 100) * 5.9).toFixed(2);
        setLogs((l) => [
          ...l.slice(-15),
          `[DATA] Point #${Math.round(next * 4)} | Freq: ${currentFreq} GHz | Amp: +10.0 dBm | Pass`
        ]);

        return next;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [showRunModal, isPaused, isContinuous, progress]);

  // Keep auto-scrolling limited to the terminal itself.
  // Do NOT use scrollIntoView() here because it also scrolls the outer
  // execution page to the bottom whenever a new log arrives, which makes
  // the toolbar jump away while the test is running.
  useEffect(() => {
    const terminal = logContainerRef.current;
    if (!terminal) return;

    const distanceFromBottom =
      terminal.scrollHeight - terminal.scrollTop - terminal.clientHeight;

    // Only follow new logs when the operator is already near the bottom.
    // If the operator scrolls up, leave their position untouched.
    if (distanceFromBottom < 80) {
      terminal.scrollTop = terminal.scrollHeight;
    }
  }, [logs]);

  // Handlers for runner controls
  const handlePause = () => {
    setIsPaused(true);
    setLogs((l) => [...l, '[USER ACTION] Execution PAUSED by operator. Ready to RESUME from current point.']);
  };

  const handleResume = () => {
    setIsPaused(false);
    setLogs((l) => [...l, '[USER ACTION] Execution RESUMED from paused location. Continuing test sweep...']);
  };

  const handleContinuousRun = () => {
    setIsContinuous(true);
    setIsPaused(false);
    setLogs((l) => [...l, '[USER ACTION] Execution set to RUN CONTINUOUS / WITHOUT INTERRUPTION.']);
  };

  const handleTerminateClick = () => {
    setIsPaused(true);
    setShowConfirmTerminateModal(true);
  };

  const handleConfirmTerminateYes = () => {
    setShowConfirmTerminateModal(false);
    setShowTerminateChoiceModal(true);
  };

  const handleConfirmTerminateNo = () => {
    setShowConfirmTerminateModal(false);
    setIsPaused(false);
  };

  const handleEndTestChoice = () => {
    setShowTerminateChoiceModal(false);
    setShowSavePartialModal(true);
  };

  const handleNextTestChoice = () => {
    setShowTerminateChoiceModal(false);
    setIsContinuous(true);
    setIsPaused(false);
    setLogs((l) => [...l, '[NEXT TEST] Running remaining test sweep sequence...']);
  };

  const handleSavePartialResults = async (shouldSave) => {
    setShowSavePartialModal(false);
    if (shouldSave) {
      await saveTestReport('PARTIAL PASS / TERMINATED');
    }
    setShowAnotherTestModal(true);
  };

  const handleTestCompletion = async () => {
    await saveTestReport('PASS');
    setShowCompletionModal(true);
  };

  const saveTestReport = async (statusOverride = 'PASS') => {
    try {
      await reportService.addReport({
        testName: 'RF_Calibration_Sweep_v2.4.exe',
        instrument: 'Signal Generator',
        model: activeModel?.name || 'N5173B',
        operator: 'John Doe',
        date: new Date().toISOString().split('T')[0],
        status: statusOverride,
        maxPower: '+10.0 dBm',
        frequency: '6.0 GHz'
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleCloseRunner = () => {
    setShowRunModal(false);
    localStorage.removeItem('active_calibration_config');
    navigate('/calibration');
  };

  const handleAnotherTestChoice = (performAnother) => {
    setShowAnotherTestModal(false);
    setShowCompletionModal(false);
    setShowRunModal(false);
    localStorage.removeItem('active_calibration_config');
    if (performAnother) {
      navigate('/calibration');
    } else {
      navigate('/');
    }
  };

  const currentFrequency = (0.1 + (progress / 100) * 5.9).toFixed(2);
  const currentTestName = activeConfig?.testName || activeConfig?.test?.name || 'RF Calibration Sweep';
  const targetType = activeConfig?.instrument?.type || activeModel?.type || 'Signal Generator';
  const executableName = activeConfig?.executable?.filename || 'RF_Calibration_Sweep_v2.4.exe';
  const visaAddress = activeConfig?.visaAddress || activeConfig?.instrument?.visaAddress || 'GPIB0::18::INSTR';

  return (
    <div className="min-h-screen bg-[#f9f9ff] text-[#111c2d] font-['Inter'] antialiased flex flex-col">
      {showRunModal && (
        <div className="fixed inset-0 z-[100] bg-[#f9f9ff] overflow-hidden flex flex-col">
          {/* Top navigation / execution header */}
          <header className="bg-white border-b border-[#c3c6d7] flex justify-between items-center h-16 px-6 lg:px-10 shrink-0">
            <div className="flex items-center gap-4">
              <span className="text-2xl font-bold text-[#004ac6]">BEL</span>
              <span className="text-xs font-semibold text-[#434655]">RF Automation System</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-[#434655]">John Doe</span>
              <div className="w-8 h-8 rounded-full border border-[#c3c6d7] bg-[#f0f3ff] flex items-center justify-center">
                <span className="material-symbols-outlined text-[#434655] text-lg">person</span>
              </div>
            </div>
          </header>

          <main className="flex-1 min-h-0 overflow-y-auto px-6 lg:px-10 pt-4 pb-12 flex flex-col">
            {/* Execution controls */}
            <section className="py-3 border-b border-[#c3c6d7] flex gap-2 items-center flex-wrap shrink-0">
              {isPaused ? (
                <button
                  onClick={handleResume}
                  className="flex items-center gap-1.5 bg-[#22C55E] hover:bg-[#16a34a] text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px]">play_arrow</span>
                  Resume
                </button>
              ) : (
                <button
                  onClick={handlePause}
                  className="flex items-center gap-1.5 bg-white text-[#111c2d] border border-[#c3c6d7] hover:bg-[#f0f3ff] px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-[18px] text-[#F59E0B]">pause</span>
                  Pause
                </button>
              )}

              <button
                onClick={handleTerminateClick}
                className="flex items-center gap-1.5 bg-white text-[#111c2d] border border-[#c3c6d7] hover:bg-red-50 hover:border-red-400 px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px] text-[#EF4444]">stop</span>
                Terminate
              </button>

              <div className="w-px h-6 bg-[#c3c6d7] mx-2" />

              <button
                onClick={handleContinuousRun}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors shadow-sm border ${
                  isContinuous
                    ? 'bg-[#2563eb] text-white border-[#2563eb]'
                    : 'bg-white text-[#111c2d] border-[#c3c6d7] hover:bg-[#f0f3ff]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">fast_forward</span>
                Run Continuous
              </button>
            </section>

            {/* Current test chip */}
            <div className="mt-4 mb-3 flex shrink-0">
              <div className="flex items-center gap-3 bg-[#f0f3ff] px-3 py-1.5 rounded-full border border-[#c3c6d7]">
                <span className="text-xs text-[#434655]">Current Test:</span>
                <span className="text-xs font-semibold">{currentTestName}</span>
                <span className="w-px h-4 bg-[#c3c6d7]" />
                <span className="text-xs text-[#434655]">{activeModel?.name || 'N5173B'}</span>
                <span className="flex items-center gap-1 bg-[#2563eb]/10 text-[#004ac6] px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  <span className={`w-2 h-2 rounded-full ${isPaused ? 'bg-[#F59E0B]' : 'bg-[#2563eb] animate-pulse'}`} />
                  {isPaused ? 'Paused' : 'Running'}
                </span>
              </div>
            </div>

            {/* Progress section */}
            <section className="bg-white border border-[#c3c6d7] rounded-xl p-5 lg:p-6 shadow-[0px_4px_12px_rgba(30,41,59,0.02)] shrink-0">
              <div className="flex justify-between items-end mb-2">
                <div>
                  <h2 className="text-xl font-semibold text-[#111c2d]">Overall Progress</h2>
                  <p className="text-sm text-[#434655] mt-1">{targetType}</p>
                </div>
                <div className="text-right">
                  <span className="text-4xl lg:text-5xl font-bold text-[#004ac6]">{progress}%</span>
                </div>
              </div>
              <div className="w-full bg-[#d8e3fb] rounded-full h-2 overflow-hidden">
                <div className="bg-[#004ac6] h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>

              <div className="mt-5 pt-5 border-t border-[#c3c6d7]">
                <div className="flex justify-between items-end mb-2">
                  <div>
                    <h3 className="text-xs font-medium text-[#434655] uppercase tracking-wider">Current Test Progress</h3>
                    <p className="text-sm text-[#111c2d] mt-1">{currentTestName}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-semibold text-[#004ac6]">{progress}%</span>
                  </div>
                </div>
                <div className="w-full bg-[#d8e3fb] rounded-full h-1.5 overflow-hidden">
                  <div className="bg-[#004ac6] h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </section>

            {/* Main workbench */}
            <section className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Terminal */}
              <div className="lg:col-span-7 flex flex-col bg-[#0F172A] rounded-xl border border-[#c3c6d7] shadow-lg overflow-hidden h-[560px]">
                <div className="bg-[#1E293B] border-b border-[#334155] px-4 py-3 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-[#94A3B8]">terminal</span>
                    <span className="text-xs font-medium text-[#F8FAFC]">Execution Terminal</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#22C55E] uppercase">
                    {isPaused ? 'PAUSED' : 'EXECUTING'}
                  </span>
                </div>
                <div ref={logContainerRef} className="flex-1 min-h-0 p-3 font-mono text-[12px] leading-5 text-[#E2E8F0] overflow-y-auto space-y-1">
                  {logs.map((log, idx) => {
                    const tagMatch = log.match(/^\[([^\]]+)\]/);
                    const tag = tagMatch?.[1] || 'INFO';
                    const message = tagMatch ? log.slice(tagMatch[0].length).trim() : log;
                    const tagColor = tag === 'ERROR' ? 'text-[#EF4444]' : tag === 'WARNING' ? 'text-[#F59E0B]' : tag === 'SUCCESS' || tag === 'DATA' ? 'text-[#22C55E]' : 'text-[#0EA5E9]';
                    return (
                      <div key={idx} className="flex">
                        <span className="text-[#64748B] w-24 flex-shrink-0">{new Date().toLocaleTimeString()}</span>
                        <span className={`${tagColor} w-20 flex-shrink-0`}>[{tag}]</span>
                        <span className="text-[#E2E8F0]">{message}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Configuration / status stack */}
              <div className="lg:col-span-5 flex flex-col gap-4 pr-0">
                <div className="bg-white border border-[#c3c6d7] rounded-xl shadow-sm min-h-[118px] overflow-visible shrink-0">
                  <div className="p-4 h-full box-border">
                    <h3 className="text-xs font-medium text-[#434655] uppercase tracking-wider mb-3 flex items-center gap-2 border-b border-[#c3c6d7] pb-2">
                      <span className="material-symbols-outlined text-[16px]">info</span>
                      Test Configuration
                    </h3>
                    <div>
                      <span className="text-xl font-semibold text-[#111c2d] block">{currentTestName}</span>
                      <span className="text-sm text-[#434655]">{activeConfig?.description || 'RF calibration execution and measurement sequence.'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#c3c6d7] rounded-xl shadow-sm min-h-[132px] overflow-visible shrink-0">
                  <div className="p-4 h-full box-border">
                    <h3 className="text-xs font-medium text-[#434655] uppercase tracking-wider mb-3 flex items-center gap-2 border-b border-[#c3c6d7] pb-2">
                      <span className="material-symbols-outlined text-[16px]">precision_manufacturing</span>
                      Active Instrument
                    </h3>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex items-start justify-between gap-6"><span className="text-[#434655] shrink-0">Model</span><span className="font-semibold text-right break-words">{activeModel?.name || 'N5173B'}</span></div>
                      <div className="flex items-start justify-between gap-6"><span className="text-[#434655] shrink-0">Type</span><span className="font-semibold text-right break-words">{targetType}</span></div>
                      <div className="flex items-start justify-between gap-6"><span className="text-[#434655] shrink-0">VISA</span><span className="font-mono text-xs break-all text-right max-w-[70%]">{visaAddress}</span></div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#c3c6d7] rounded-xl shadow-sm min-h-[122px] overflow-visible shrink-0">
                  <div className="p-4 h-full box-border">
                    <h3 className="text-xs font-medium text-[#434655] uppercase tracking-wider mb-3 flex items-center gap-2 border-b border-[#c3c6d7] pb-2">
                      <span className="material-symbols-outlined text-[16px]">tune</span>
                      Parameters
                    </h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="bg-[#f8fafc] border border-[#E2E8F0] rounded-lg p-3 min-h-[62px] flex flex-col justify-center"><span className="block text-xs text-[#434655]">Frequency</span><span className="font-semibold text-[#111c2d]">{currentFrequency} GHz</span></div>
                      <div className="bg-[#f8fafc] border border-[#E2E8F0] rounded-lg p-3 min-h-[62px] flex flex-col justify-center"><span className="block text-xs text-[#434655]">Amplitude</span><span className="font-semibold text-[#111c2d]">+10.0 dBm</span></div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#c3c6d7] rounded-xl shadow-sm min-h-[136px] overflow-visible shrink-0">
                  <div className="p-4 h-full box-border">
                    <h3 className="text-xs font-medium text-[#434655] uppercase tracking-wider mb-3 flex items-center gap-2 border-b border-[#c3c6d7] pb-2">
                      <span className="material-symbols-outlined text-[16px]">assessment</span>
                      Execution Status
                    </h3>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex items-start justify-between gap-6"><span className="text-[#434655] shrink-0">Executable</span><span className="font-semibold text-right break-all max-w-[72%]">{executableName}</span></div>
                      <div className="flex items-start justify-between gap-6"><span className="text-[#434655] shrink-0">Sweep</span><span className="font-semibold text-right">{currentFrequency} / 6.00 GHz</span></div>
                      <div className="flex items-start justify-between gap-6"><span className="text-[#434655] shrink-0">Status</span><span className={`font-semibold text-right ${isPaused ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>{isPaused ? 'Paused' : 'Running'}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>

          {/* Fixed status bar */}
          <footer className="bg-white border-t border-[#c3c6d7] h-8 px-4 lg:px-6 flex items-center justify-between shrink-0 text-[11px] font-mono text-[#434655]">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22C55E]" /><span>Server: Online</span></div>
              <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22C55E]" /><span>WebSocket: Active</span></div>
            </div>
            <div className="flex items-center gap-6">
              <span>Inst: 4</span><span>CPU: 12%</span><span>RAM: 2.4GB</span>
            </div>
          </footer>

          {/* Close runner */}
          <button
            onClick={handleCloseRunner}
            className="absolute right-4 top-4 z-[110] text-[#737686] hover:text-[#111c2d] p-1 rounded-full hover:bg-[#f0f3ff]"
            title="Close"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>
      )}

      {!showRunModal && (
        <main className="flex-grow px-6 lg:px-10 py-8 max-w-7xl mx-auto w-full">
          <div className="text-sm text-[#434655]">Preparing execution...</div>
        </main>
      )}

      {/* --- FLOWCHART TERMINATE MODALS --- */}
      <Modal isOpen={showConfirmTerminateModal} onClose={() => setShowConfirmTerminateModal(false)} title="Confirm Termination">
        <div className="space-y-4 text-xs text-[#434655]">
          <p className="text-sm font-semibold text-[#111c2d]">Are you sure you want to terminate the active calibration sweep?</p>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button onClick={handleConfirmTerminateNo} className="px-4 py-2 border rounded-xl font-bold">No, Resume Test</button>
            <button onClick={handleConfirmTerminateYes} className="px-4 py-2 bg-red-600 text-white rounded-xl font-bold">Yes, Terminate</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showTerminateChoiceModal} onClose={() => setShowTerminateChoiceModal(false)} title="Select Termination Action">
        <div className="space-y-4 text-xs text-[#434655]">
          <div className="grid grid-cols-2 gap-4">
            <button onClick={handleEndTestChoice} className="p-4 border-2 border-red-200 hover:border-red-500 bg-red-50/40 rounded-2xl text-left space-y-1">
              <div className="font-bold text-red-800 text-sm">End Test</div>
              <p className="text-gray-600 text-[11px]">Immediately stop and decide on saving partial results.</p>
            </button>
            <button onClick={handleNextTestChoice} className="p-4 border-2 border-blue-200 hover:border-[#004ac6] bg-blue-50/40 rounded-2xl text-left space-y-1">
              <div className="font-bold text-[#004ac6] text-sm">Next Test</div>
              <p className="text-gray-600 text-[11px]">Proceed to remaining test sequence and save results.</p>
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showSavePartialModal} onClose={() => setShowSavePartialModal(false)} title="Save Partial Results?">
        <div className="space-y-4 text-xs text-[#434655]">
          <p className="text-sm font-semibold text-[#111c2d]">Do you want to save partial calibration data acquired up to {progress}%?</p>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button onClick={() => handleSavePartialResults(false)} className="px-4 py-2 border rounded-xl font-bold">No, Discard Data</button>
            <button onClick={() => handleSavePartialResults(true)} className="px-4 py-2 bg-[#004ac6] text-white rounded-xl font-bold">Yes, Save Partial Results</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showCompletionModal} onClose={() => setShowCompletionModal(false)} title="Calibration Completed Successfully">
        <div className="space-y-4 text-xs text-[#434655]">
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
            <span className="material-symbols-outlined text-3xl text-emerald-600">check_circle</span>
            <div>
              <h4 className="font-bold text-emerald-900 text-sm">Sweep Passed (100%)</h4>
              <p className="text-emerald-700 text-[11px]">All frequency points matched tolerance criteria.</p>
            </div>
          </div>
          <div className="flex justify-end pt-4 border-t">
            <button onClick={() => { setShowCompletionModal(false); setShowAnotherTestModal(true); }} className="px-6 py-2.5 bg-[#004ac6] text-white rounded-xl font-bold">CONTINUE</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showAnotherTestModal} onClose={() => setShowAnotherTestModal(false)} title="Perform Another Test?">
        <div className="space-y-4 text-xs text-[#434655]">
          <p className="text-sm font-bold text-[#111c2d] text-center py-2">Do you want to perform another test?</p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <button onClick={() => handleAnotherTestChoice(true)} className="py-3 px-4 bg-[#004ac6] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2">YES (Instrument Page)</button>
            <button onClick={() => handleAnotherTestChoice(false)} className="py-3 px-4 bg-gray-100 text-gray-800 rounded-xl font-bold text-xs flex items-center justify-center gap-2">NO (Home Page)</button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
