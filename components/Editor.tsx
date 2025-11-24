import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Icons } from './ui/Icons';
import { Button } from './ui/Button';
import { BrushSettings } from '../types';
import { editImageWithGemini } from '../services/geminiService';
import { useToast } from './ui/Toaster';

interface EditorProps {
  activeTool: string;
  brushSettings: BrushSettings;
}

export const Editor: React.FC<EditorProps> = ({ activeTool, brushSettings }) => {
  const { toast } = useToast();
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [useAnnotation, setUseAnnotation] = useState(true);
  
  // History for Undo
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState(-1);

  // Initialize Canvas Size
  const updateCanvasSize = useCallback(() => {
    if (!containerRef.current || !imageCanvasRef.current || !drawCanvasRef.current) return;
    
    // If no image, default size
    const width = image ? image.width : 800;
    const height = image ? image.height : 600;

    // Scale to fit container if image is large
    const containerW = containerRef.current.clientWidth;
    const containerH = containerRef.current.clientHeight;

    // For simplicity in this version, we will let the canvas be its natural size
    // and rely on CSS scaling for display, but keep internal resolution correct.
    // However, to ensure drawing aligns, we usually fix the coordinate system.
    
    // Let's stick to: Canvas internal size = Image size.
    // CSS size = `max-w-full max-h-full object-contain`.
    
    // Set internal resolution
    imageCanvasRef.current.width = width;
    imageCanvasRef.current.height = height;
    drawCanvasRef.current.width = width;
    drawCanvasRef.current.height = height;

    // Redraw image if exists
    if (image) {
       const ctx = imageCanvasRef.current.getContext('2d');
       if (ctx) {
           ctx.clearRect(0,0, width, height);
           ctx.drawImage(image, 0, 0);
       }
    }
  }, [image]);

  useEffect(() => {
    window.addEventListener('resize', updateCanvasSize);
    updateCanvasSize();
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, [updateCanvasSize]);

  // Handle File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        // Reset Drawing
        const dCtx = drawCanvasRef.current?.getContext('2d');
        if (dCtx && drawCanvasRef.current) dCtx.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
        setHistory([]);
        setHistoryStep(-1);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Drawing Logic
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawCanvasRef.current) return { x: 0, y: 0 };
    const rect = drawCanvasRef.current.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = (e as React.MouseEvent).clientX;
        clientY = (e as React.MouseEvent).clientY;
    }

    const scaleX = drawCanvasRef.current.width / rect.width;
    const scaleY = drawCanvasRef.current.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (activeTool === 'move' || !image) return;
    setIsDrawing(true);
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    
    // Save state for undo before new stroke
    if (drawCanvasRef.current) {
        const currentData = ctx.getImageData(0,0, drawCanvasRef.current.width, drawCanvasRef.current.height);
        const newHistory = history.slice(0, historyStep + 1);
        newHistory.push(currentData);
        setHistory(newHistory);
        setHistoryStep(newHistory.length - 1);
    }

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = activeTool === 'eraser' ? 'rgba(0,0,0,1)' : brushSettings.color;
    ctx.globalCompositeOperation = activeTool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.lineWidth = brushSettings.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || activeTool === 'move' || !drawCanvasRef.current) return;
    e.preventDefault(); // Prevent scroll on touch
    const ctx = drawCanvasRef.current.getContext('2d');
    if (!ctx) return;
    
    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx) ctx.closePath();
  };

  const handleUndo = () => {
      if (historyStep >= 0 && drawCanvasRef.current) {
         const ctx = drawCanvasRef.current.getContext('2d');
         if (ctx) {
             ctx.putImageData(history[historyStep], 0, 0);
             setHistoryStep(prev => prev - 1);
         }
      } else if (historyStep === -1 && drawCanvasRef.current) {
          // Clear if at start
          const ctx = drawCanvasRef.current.getContext('2d');
          if (ctx) ctx.clearRect(0,0, drawCanvasRef.current.width, drawCanvasRef.current.height);
      }
  };

  const handleGenerate = async () => {
    if (!image || !prompt.trim()) {
        toast({ title: "Missing Input", message: "Please upload an image and provide a prompt.", type: "error" });
        return;
    }
    
    setIsProcessing(true);
    try {
        // 1. Composite Image + Annotation (if enabled)
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = imageCanvasRef.current!.width;
        tempCanvas.height = imageCanvasRef.current!.height;
        const tCtx = tempCanvas.getContext('2d');
        if (!tCtx) throw new Error("Context error");

        // Draw original
        tCtx.drawImage(imageCanvasRef.current!, 0, 0);
        
        // Draw annotations if toggle is on
        if (useAnnotation && drawCanvasRef.current) {
            tCtx.drawImage(drawCanvasRef.current, 0, 0);
        }

        const compositeBase64 = tempCanvas.toDataURL('image/png');

        // 2. Call Gemini
        const resultBase64 = await editImageWithGemini(compositeBase64, prompt);

        if (resultBase64) {
            const newImg = new Image();
            newImg.onload = () => {
                setImage(newImg);
                // Clear drawings as they are now "baked" or no longer relevant? 
                // Let's keep them in case user wants to edit again, but usually result replaces context.
                // For a Photoshop feel, we update the base layer.
                // We might want to clear annotations so they don't double up.
                const dCtx = drawCanvasRef.current?.getContext('2d');
                if (dCtx && drawCanvasRef.current) dCtx.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
                setHistory([]);
                setHistoryStep(-1);
            };
            newImg.src = resultBase64;
            toast({ title: "Success", message: "Image generated successfully!", type: "success" });
        }
    } catch (error) {
        toast({ title: "Generation Failed", message: error instanceof Error ? error.message : "Unknown error", type: "error" });
    } finally {
        setIsProcessing(false);
    }
  };

  const handleDownload = () => {
      if (!imageCanvasRef.current) return;
      // Re-composite current state for download
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = imageCanvasRef.current.width;
      tempCanvas.height = imageCanvasRef.current.height;
      const tCtx = tempCanvas.getContext('2d');
      if (tCtx) {
          tCtx.drawImage(imageCanvasRef.current, 0, 0);
          if (drawCanvasRef.current) tCtx.drawImage(drawCanvasRef.current, 0, 0);
          
          const link = document.createElement('a');
          link.download = 'gemini-edit.png';
          link.href = tempCanvas.toDataURL('image/png');
          link.click();
      }
  };

  return (
    <div className="flex flex-col w-full h-full max-w-6xl gap-4">
       {/* Toolbar Area */}
       <div className="flex justify-between items-center bg-gray-900/50 p-2 rounded-xl border border-gray-800 backdrop-blur-sm">
          <div className="flex gap-2">
             <label className="cursor-pointer">
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                <div className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm text-gray-300 transition-colors">
                    <Icons.Upload className="w-4 h-4" />
                    <span>Open Image</span>
                </div>
             </label>
             <Button variant="ghost" onClick={handleDownload} disabled={!image}>
                 <Icons.Download className="w-4 h-4 mr-2" />
                 Export
             </Button>
          </div>
          
          <div className="flex gap-2">
             <Button variant="icon" onClick={handleUndo} disabled={historyStep === -1}>
                 <Icons.Undo className="w-4 h-4" />
             </Button>
             <Button variant="icon" onClick={() => {
                 const dCtx = drawCanvasRef.current?.getContext('2d');
                 if(dCtx && drawCanvasRef.current) dCtx.clearRect(0,0, drawCanvasRef.current.width, drawCanvasRef.current.height);
             }}>
                 <Icons.Trash className="w-4 h-4" />
             </Button>
          </div>
       </div>

       {/* Canvas Area */}
       <div 
         ref={containerRef} 
         className="flex-1 relative bg-[url('https://t4.ftcdn.net/jpg/02/66/31/75/360_F_266317553_98sm5S8cfaeeae8cfaeeae.jpg')] bg-repeat bg-[length:20px_20px] rounded-lg overflow-hidden border border-gray-800 shadow-2xl"
         style={{ cursor: activeTool === 'move' ? 'grab' : 'crosshair' }}
         onMouseDown={startDrawing}
         onMouseMove={draw}
         onMouseUp={stopDrawing}
         onMouseLeave={stopDrawing}
         onTouchStart={startDrawing}
         onTouchMove={draw}
         onTouchEnd={stopDrawing}
       >
         {!image && (
             <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 bg-gray-900/90 z-20 pointer-events-none">
                 <Icons.Image className="w-16 h-16 mb-4 opacity-50" />
                 <p>Open an image to start editing</p>
             </div>
         )}
         
         {/* Layer 1: Base Image */}
         <canvas 
            ref={imageCanvasRef} 
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 max-w-full max-h-full object-contain pointer-events-none"
         />
         
         {/* Layer 2: Drawing */}
         <canvas 
            ref={drawCanvasRef}
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 max-w-full max-h-full object-contain touch-none"
         />
       </div>

       {/* Prompt Bar */}
       <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 shadow-xl flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 w-full relative">
                <Icons.Wand className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-400" />
                <input 
                    type="text" 
                    placeholder="Describe your edit (e.g., 'Make it cyberpunk', 'Remove the red marked object')..."
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg py-3 pl-10 pr-4 text-gray-100 placeholder-gray-500 focus:ring-2 focus:ring-brand-500 focus:outline-none transition-all"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
                <label className="flex items-center gap-2 text-xs text-gray-400 whitespace-nowrap cursor-pointer select-none">
                    <input 
                        type="checkbox" 
                        checked={useAnnotation} 
                        onChange={(e) => setUseAnnotation(e.target.checked)}
                        className="rounded bg-gray-700 border-gray-600 text-brand-500 focus:ring-brand-500"
                    />
                    Include Annotations
                </label>
                <Button 
                    onClick={handleGenerate} 
                    isLoading={isProcessing} 
                    disabled={!image || !prompt}
                    className="w-full md:w-auto whitespace-nowrap"
                >
                    {isProcessing ? 'Generating...' : 'Generate Edit'}
                </Button>
            </div>
       </div>
    </div>
  );
};