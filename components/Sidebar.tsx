import React from 'react';
import { Icons } from './ui/Icons';
import { BrushSettings } from '../types';

interface SidebarProps {
  activeTool: string;
  setActiveTool: (tool: string) => void;
  brushSettings: BrushSettings;
  setBrushSettings: (settings: BrushSettings) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTool, 
  setActiveTool, 
  brushSettings, 
  setBrushSettings 
}) => {
  
  const tools = [
    { id: 'move', icon: Icons.Move, label: 'Move / Pan' },
    { id: 'brush', icon: Icons.Brush, label: 'Brush' },
    { id: 'eraser', icon: Icons.Eraser, label: 'Eraser' },
  ];

  return (
    <aside className="w-16 md:w-20 border-r border-gray-800 bg-gray-950 flex flex-col items-center py-4 gap-6 z-10 h-full">
      <div className="flex flex-col gap-2 w-full px-2">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={`
              w-full aspect-square flex flex-col items-center justify-center rounded-xl transition-all duration-200 group
              ${activeTool === tool.id 
                ? 'bg-brand-500/10 text-brand-400 ring-1 ring-brand-500/50' 
                : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'}
            `}
            title={tool.label}
          >
            <tool.icon className={`w-6 h-6 ${activeTool === tool.id ? 'stroke-[2.5px]' : ''}`} />
            <span className="text-[10px] mt-1 font-medium hidden md:block opacity-0 group-hover:opacity-100 transition-opacity">
              {tool.label}
            </span>
          </button>
        ))}
      </div>

      <div className="w-full h-px bg-gray-800 mx-2" />

      {/* Properties Panel (Simplified Contextual) */}
      <div className="flex flex-col gap-4 w-full px-3">
        {activeTool === 'brush' && (
          <>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Size</label>
              <input 
                type="range" 
                min="1" 
                max="50" 
                value={brushSettings.size}
                onChange={(e) => setBrushSettings({...brushSettings, size: parseInt(e.target.value)})}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Color</label>
              <div className="grid grid-cols-2 gap-1">
                 {['#ef4444', '#22c55e', '#3b82f6', '#eab308'].map(color => (
                    <button
                        key={color}
                        onClick={() => setBrushSettings({...brushSettings, color})}
                        className={`w-full aspect-square rounded-full border-2 ${brushSettings.color === color ? 'border-white' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                    />
                 ))}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};