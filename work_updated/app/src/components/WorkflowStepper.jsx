import React from 'react';

const steps = [
  { icon: 'upload_file', title: 'Upload Exe' },
  { icon: 'tune', title: 'Configure Instruments' },
  { icon: 'play_circle', title: 'Execute Calibration' },
  { icon: 'bar_chart', title: 'Collect Measurements' },
  { icon: 'task', title: 'Generate Report' },
  { icon: 'download', title: 'Download Report' },
];

export default function WorkflowStepper({ currentStep = 1, onStepClick }) {
  return (
    <section className="px-6 lg:px-10 py-16 lg:py-24 bg-[#f0f3ff] border-t border-[#c3c6d7]/40 flex-grow flex flex-col justify-center">
      <div className="max-w-6xl mx-auto w-full">
        <h2 className="text-2xl font-bold text-center text-[#111c2d] mb-12 tracking-tight">
          Automation Workflow
        </h2>
        <div className="relative flex flex-wrap lg:flex-nowrap justify-between gap-y-8">
          {/* Connector Line for Desktop */}
          <div className="absolute top-8 left-12 right-12 h-0.5 bg-[#c3c6d7] z-0 hidden lg:block" />

          {/* Steps */}
          {steps.map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;

            return (
              <div
                key={step.title}
                onClick={() => onStepClick && onStepClick(stepNum)}
                className={`flex flex-col items-center gap-3 z-10 w-1/2 sm:w-1/3 lg:w-1/6 cursor-pointer group transition-all`}
              >
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-md ${
                    isActive
                      ? 'bg-[#004ac6] text-white ring-4 ring-blue-100 scale-105'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border-2 border-[#c3c6d7] text-[#434655] group-hover:border-[#004ac6] group-hover:text-[#004ac6]'
                  }`}
                >
                  <span className="material-symbols-outlined text-2xl">
                    {isCompleted ? 'check' : step.icon}
                  </span>
                </div>
                <span
                  className={`text-xs font-semibold text-center leading-tight transition-colors ${
                    isActive ? 'text-[#004ac6]' : 'text-[#434655]'
                  }`}
                >
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
