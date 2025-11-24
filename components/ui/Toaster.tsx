import React, { useState, useEffect } from 'react';

interface Toast {
    id: string;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
}

export const Toaster: React.FC = () => {
    const [toasts, setToasts] = useState<Toast[]>([]);

    useEffect(() => {
        const handleToastEvent = (e: Event) => {
             const detail = (e as CustomEvent).detail;
             const id = Math.random().toString(36).substr(2, 9);
             setToasts((prev) => [...prev, { ...detail, id }]);
             setTimeout(() => {
                 setToasts((prev) => prev.filter((t) => t.id !== id));
             }, 4000);
        };

        window.addEventListener('toast-message', handleToastEvent);
        return () => window.removeEventListener('toast-message', handleToastEvent);
    }, []);

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
            {toasts.map((t) => (
                <div 
                    key={t.id} 
                    className={`
                        pointer-events-auto min-w-[300px] p-4 rounded-lg shadow-2xl border flex flex-col gap-1 animate-in slide-in-from-right-full fade-in duration-300 backdrop-blur-md
                        ${t.type === 'error' ? 'bg-red-950/80 border-red-800 text-red-100' : 
                          t.type === 'success' ? 'bg-green-950/80 border-green-800 text-green-100' : 
                          'bg-gray-800/80 border-gray-700 text-gray-100'}
                    `}
                >
                    <h4 className="font-semibold text-sm">{t.title}</h4>
                    <p className="text-xs opacity-90">{t.message}</p>
                </div>
            ))}
        </div>
    );
};

export const useToast = () => {
    const toast = (props: Omit<Toast, 'id'>) => {
        const event = new CustomEvent('toast-message', { detail: props });
        window.dispatchEvent(event);
    };
    return { toast };
};
