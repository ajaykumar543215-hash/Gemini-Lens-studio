import React from 'react';
import { Icons } from './ui/Icons';

export const Header: React.FC = () => {
  return (
    <header className="h-14 border-b border-gray-800 bg-gray-950 flex items-center justify-between px-4 z-10">
      <div className="flex items-center gap-2">
        <div className="bg-gradient-to-tr from-brand-500 to-purple-600 p-1.5 rounded-lg">
          <Icons.Wand className="w-5 h-5 text-white" />
        </div>
        <h1 className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
          Gemini Lens Studio
        </h1>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center text-xs text-gray-500 bg-gray-900 px-3 py-1.5 rounded-full border border-gray-800">
          <Icons.Command className="w-3 h-3 mr-2" />
          <span>Powered by Gemini 2.5 Flash Image</span>
        </div>
        <a 
            href="#"
            className="text-gray-400 hover:text-white transition-colors"
            title="Settings"
        >
            <Icons.Settings className="w-5 h-5" />
        </a>
      </div>
    </header>
  );
};