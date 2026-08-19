import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowStepper from '../components/WorkflowStepper';

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col flex-grow">
      {/* Hero Section */}
      <section className="relative min-h-[580px] flex items-center px-6 lg:px-10 overflow-hidden bg-[#f9f9ff] py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 w-full max-w-7xl mx-auto items-center relative z-10">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-xs font-semibold text-[#004ac6]">
              <span className="w-2 h-2 rounded-full bg-[#004ac6] animate-ping" />
              BEL HIGH-PRECISION RF AUTOMATION
            </div>
            
            <h1 className="text-4xl lg:text-5xl font-extrabold text-[#111c2d] leading-tight tracking-tight">
              Radio Frequency <br />
              <span className="text-[#004ac6]">Automation Platform</span>
            </h1>

            <p className="text-base text-[#434655] max-w-xl leading-relaxed">
              Streamline your laboratory operations with our high-precision automated calibration and real-time monitoring system for advanced RF instrumentation.
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <button
                onClick={() => navigate('/calibration')}
                className="bg-[#004ac6] hover:bg-[#2563eb] text-white px-7 py-3.5 rounded-xl font-semibold text-sm flex items-center gap-2.5 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
              >
                PERFORM CALIBRATION
                <span className="material-symbols-outlined text-xl">play_arrow</span>
              </button>
            </div>
          </div>

          {/* Isometric Hardware Cards Illustration */}
          <div className="hidden lg:block relative h-[420px]">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-[480px] h-[360px]">
                {/* Glass Equipment Cards matching Stitch design */}
                <div
                  className="absolute top-4 left-6 w-52 h-36 glass-card border border-[#c3c6d7]/70 rounded-2xl shadow-xl p-4 animate-float"
                  style={{ animationDelay: '0s' }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-[#004ac6] text-xl">settings_input_component</span>
                    <span className="text-xs font-bold text-[#111c2d]">SIGNAL GEN</span>
                  </div>
                  <div className="text-[11px] font-mono text-gray-500 mb-2">Agilent N5181A</div>
                  <div className="h-1.5 bg-blue-100 rounded-full mb-1.5 overflow-hidden">
                    <div className="h-full bg-[#004ac6] w-3/4 rounded-full" />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-gray-500">
                    <span>6.0 GHz Sweep</span>
                    <span className="text-emerald-600 font-semibold">+10 dBm</span>
                  </div>
                </div>

                <div
                  className="absolute top-36 right-4 w-56 h-36 glass-card border border-[#c3c6d7]/70 rounded-2xl shadow-xl p-4 animate-float"
                  style={{ animationDelay: '1s' }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-[#004ac6] text-xl">analytics</span>
                    <span className="text-xs font-bold text-[#111c2d]">SPECTRUM ANALYZER</span>
                  </div>
                  <div className="text-[11px] font-mono text-gray-500 mb-2">Keysight N9020B</div>
                  <div className="h-1.5 bg-blue-100 rounded-full mb-1.5 overflow-hidden">
                    <div className="h-full bg-emerald-500 w-full rounded-full" />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-gray-500">
                    <span>SPAN 100 MHz</span>
                    <span className="text-blue-600 font-semibold">-110 dBm/Hz</span>
                  </div>
                </div>

                <div
                  className="absolute bottom-6 left-28 w-52 h-36 glass-card border border-[#c3c6d7]/70 rounded-2xl shadow-xl p-4 animate-float"
                  style={{ animationDelay: '0.5s' }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-[#004ac6] text-xl">bolt</span>
                    <span className="text-xs font-bold text-[#111c2d]">POWER METER</span>
                  </div>
                  <div className="text-[11px] font-mono text-gray-500 mb-2">Anritsu MS2830A</div>
                  <div className="h-1.5 bg-blue-100 rounded-full mb-1.5 overflow-hidden">
                    <div className="h-full bg-blue-400 w-1/2 rounded-full" />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-gray-500">
                    <span>Power Sensor</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Step Automation Workflow Stepper */}
      <WorkflowStepper onStepClick={(step) => navigate(step >= 5 ? '/reports' : '/calibration')} />
    </div>
  );
}


