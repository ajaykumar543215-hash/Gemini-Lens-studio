import React, { useState } from 'react';
import { Editor } from './components/Editor';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Toaster } from './components/ui/Toaster';

export default function App() {
  const [activeTool, setActiveTool] = useState<string>('brush');
  const [brushSettings, setBrushSettings] = useState({ size: 10, color: '#ef4444' }); // Default red for annotation

  return (
    <div className="flex flex-col h-screen w-screen bg-gray-950 text-white overflow-hidden">
      <Header />
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar 
          activeTool={activeTool} 
          setActiveTool={setActiveTool} 
          brushSettings={brushSettings}
          setBrushSettings={setBrushSettings}
        />
        <main className="flex-1 relative bg-gray-900 flex justify-center items-center overflow-auto p-4">
          <div className="w-full h-full flex flex-col items-center justify-center">
             <Editor 
                activeTool={activeTool}
                brushSettings={brushSettings}
             />
          </div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}