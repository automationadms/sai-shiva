import React from 'react';

export default function Footer() {
  return (
    <footer className="w-full border-t border-[#c3c6d7] bg-[#f0f3ff]">
      <div className="grid grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-2 lg:px-10">
        <div className="flex flex-col gap-4">
          <span className="text-xl font-semibold text-[#111c2d]">KINETIC RF</span>
          <p className="max-w-md text-sm leading-5 text-[#434655]">
            Leading the industry in precision RF automation solutions and diagnostic telemetry for next-generation hardware environments.
          </p>
          <div className="mt-2 flex flex-wrap gap-6 text-xs">
            <a href="#documentation" className="text-[#434655] hover:text-[#004ac6]">Documentation</a>
            <a href="#support" className="text-[#434655] hover:text-[#004ac6]">Support</a>
            <a href="#status" className="text-[#434655] hover:text-[#004ac6]">System Status</a>
            <a href="#api" className="text-[#434655] hover:text-[#004ac6]">API Reference</a>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-6 lg:items-end">
          <div className="flex gap-6 text-xs">
            <a href="#guide" className="text-[#434655] hover:text-[#004ac6]">Guide</a>
            <a href="#contact" className="text-[#434655] hover:text-[#004ac6]">Contact</a>
            <a href="#privacy" className="text-[#434655] hover:text-[#004ac6]">Privacy</a>
          </div>
          <div className="text-xs text-[#434655]">© 2024 Bharat Electronics Limited. All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
}
