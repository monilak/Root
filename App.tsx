
import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  Download, 
  Trash2, 
  Sparkles, 
  History, 
  Image as ImageIcon,
  Info,
  X,
  RefreshCw,
  User,
  ExternalLink,
  Code,
  ChevronDown,
  Filter
} from 'lucide-react';
import { Button } from './components/Button';
import { editImageWithGemini } from './services/geminiService';
import { EditedImage, AppStatus } from './types';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [history, setHistory] = useState<EditedImage[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDevMenu, setShowDevMenu] = useState(false);
  const [showEffectsMenu, setShowEffectsMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const effectsMenuRef = useRef<HTMLDivElement>(null);

  const QUICK_EFFECTS = [
    { label: 'أبيض وأسود', prompt: 'حول الصورة إلى اللون الأبيض والأسود (Grayscale)' },
    { label: 'سيبيا (قديم)', prompt: 'أضف تأثير سيبيا (Sepia) البني القديم على الصورة' },
    { label: 'عكس الألوان', prompt: 'اعكس جميع ألوان الصورة (Invert colors)' },
    { label: 'زيادة الحدة', prompt: 'اجعل الصورة أكثر حدة ووضوحاً (Sharpen)' },
  ];

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (effectsMenuRef.current && !effectsMenuRef.current.contains(event.target as Node)) {
        setShowEffectsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setOriginalImage(result);
        setCurrentImage(result);
        setStatus(AppStatus.IDLE);
        setErrorMessage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async (customPrompt?: string) => {
    const finalPrompt = customPrompt || prompt;
    if (!currentImage || !finalPrompt) return;

    setStatus(AppStatus.EDITING);
    setErrorMessage(null);
    setShowEffectsMenu(false);

    try {
      const editedBase64 = await editImageWithGemini(currentImage, finalPrompt);
      
      const newEntry: EditedImage = {
        id: crypto.randomUUID(),
        originalUrl: currentImage,
        editedUrl: editedBase64,
        prompt: finalPrompt,
        timestamp: Date.now(),
      };

      setHistory(prev => [newEntry, ...prev]);
      setCurrentImage(editedBase64);
      setStatus(AppStatus.SUCCESS);
      if (!customPrompt) setPrompt('');
    } catch (err) {
      console.error(err);
      setStatus(AppStatus.ERROR);
      setErrorMessage('حدث خطأ أثناء محاولة تعديل الصورة. يرجى المحاولة مرة أخرى.');
    }
  };

  const applyQuickEffect = (effectPrompt: string) => {
    handleEdit(effectPrompt);
  };

  const downloadImage = () => {
    if (!currentImage) return;
    const link = document.createElement('a');
    link.href = currentImage;
    link.download = `nano-banana-edit-${Date.now()}.png`;
    link.click();
  };

  const resetAll = () => {
    setOriginalImage(null);
    setCurrentImage(null);
    setPrompt('');
    setStatus(AppStatus.IDLE);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#080808] text-white selection:bg-yellow-400 selection:text-black relative">
      
      {/* Developer Button (Floating Left) */}
      <div className="fixed bottom-6 left-6 z-50 flex flex-col items-start gap-3">
        {showDevMenu && (
          <a 
            href="https://www.facebook.com/profile.php?id=61584014938032" 
            target="_blank" 
            rel="noopener noreferrer"
            className="bg-yellow-400 text-black px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 shadow-xl hover:bg-yellow-300 transition-all animate-in slide-in-from-bottom-4 duration-300 whitespace-nowrap"
          >
            <User size={16} />
            حساب المطور
            <ExternalLink size={14} />
          </a>
        )}
        <button 
          onClick={() => setShowDevMenu(!showDevMenu)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all border shadow-2xl ${showDevMenu ? 'bg-white text-black border-white' : 'bg-black/60 text-white border-white/10 hover:border-yellow-400/50'}`}
        >
          {showDevMenu ? <X size={20} /> : <Code size={20} />}
        </button>
      </div>

      {/* Sidebar - History (Desktop Only) */}
      <aside className="w-80 bg-black/60 border-l border-white/5 p-6 flex flex-col gap-6 overflow-y-auto hidden lg:flex shrink-0">
        <div className="flex items-center gap-3">
          <History className="text-yellow-400 w-5 h-5" />
          <h2 className="text-lg font-bold font-['Noto_Sans_Arabic']">سجل التعديلات</h2>
        </div>
        
        {history.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-white/20 text-center gap-4">
            <div className="w-16 h-16 rounded-full border border-dashed border-white/10 flex items-center justify-center">
              <ImageIcon size={24} />
            </div>
            <p className="text-xs">السجل فارغ حالياً</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {history.map((item) => (
              <div 
                key={item.id} 
                className="group relative bg-white/5 border border-white/10 p-2 rounded-xl cursor-pointer hover:border-yellow-400/30 transition-all overflow-hidden"
                onClick={() => {
                  setCurrentImage(item.editedUrl);
                  setErrorMessage(null);
                }}
              >
                <img src={item.editedUrl} alt="Edited" className="w-full aspect-video object-cover rounded-lg" />
                <div className="mt-2">
                  <p className="text-[10px] text-white/60 truncate leading-relaxed">{item.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* Main Studio Area */}
      <main className="flex-1 flex flex-col relative h-screen overflow-hidden">
        {/* Simplified Top Bar */}
        <header className="px-6 py-4 flex items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-md z-20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-yellow-400 rounded-lg flex items-center justify-center">
              <Sparkles className="text-black w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold font-['Noto_Sans_Arabic'] hidden sm:block text-yellow-400">استوديو نانو</h1>
          </div>

          <div className="flex items-center gap-2">
             {currentImage && (
                <button 
                  onClick={resetAll}
                  className="px-3 py-1.5 text-xs text-white/40 hover:text-white transition-colors font-medium border border-transparent hover:border-white/10 rounded-lg flex items-center gap-2"
                >
                  <RefreshCw size={14} />
                  <span>بدء جديد</span>
                </button>
             )}
          </div>
        </header>

        {/* Viewport */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
          {!currentImage ? (
            <div 
              className="max-w-lg w-full aspect-square border-2 border-dashed border-white/10 rounded-[40px] flex flex-col items-center justify-center gap-6 group hover:border-yellow-400/30 transition-all cursor-pointer bg-white/[0.02]"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-20 h-20 rounded-[24px] bg-white/5 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                <Upload className="text-white/20 group-hover:text-yellow-400" size={32} />
              </div>
              <div className="text-center px-6">
                <h3 className="text-lg font-bold mb-1 font-['Noto_Sans_Arabic']">اختر صورة لتعديلها</h3>
                <p className="text-white/30 text-sm">Gemini 2.5 Flash سيقوم بالباقي</p>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                className="hidden" 
                accept="image/*"
              />
            </div>
          ) : (
            <div className="relative max-h-full max-w-full flex items-center justify-center mb-32 md:mb-36">
              <div className="relative group">
                <button 
                  onClick={resetAll}
                  className="absolute -top-3 -left-3 w-8 h-8 bg-black/80 text-white rounded-full flex items-center justify-center border border-white/10 hover:bg-red-500 hover:border-red-500 transition-all z-30 group-hover:opacity-100 opacity-80 sm:opacity-0 group-hover:translate-x-0 sm:-translate-x-2"
                  title="إلغاء الصورة"
                >
                  <X size={16} />
                </button>

                <img 
                  src={currentImage} 
                  alt="Canvas" 
                  className="max-h-[55vh] md:max-h-[60vh] w-auto rounded-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] border border-white/10 transition-all"
                />

                {status === AppStatus.EDITING && (
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] rounded-3xl flex flex-col items-center justify-center gap-4 z-20">
                    <div className="w-10 h-10 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-bold text-yellow-400 tracking-widest font-['Noto_Sans_Arabic']">جاري المعالجة</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Floating Controller with Effects Dropdown */}
        {currentImage && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-4xl z-40 transition-all duration-300">
            <div className="bg-[#121212]/90 backdrop-blur-2xl border border-white/10 p-3 md:p-4 rounded-[2.5rem] shadow-2xl">
              <div className="flex flex-col md:flex-row gap-2">
                
                {/* Prompt Input Group */}
                <div className="flex-1 relative flex items-center bg-white/5 rounded-[1.75rem] border border-white/5 px-2">
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="اكتب تعديلاتك هنا..."
                    className="flex-1 bg-transparent border-none py-3.5 px-4 focus:outline-none text-right font-['Noto_Sans_Arabic'] placeholder:text-white/20 text-sm md:text-base"
                    onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
                  />
                  
                  {/* Effects Menu Trigger */}
                  <div className="relative" ref={effectsMenuRef}>
                    <button 
                      onClick={() => setShowEffectsMenu(!showEffectsMenu)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5 text-white/60 hover:text-white"
                      title="تأثيرات سريعة"
                    >
                      <Filter size={16} />
                      <ChevronDown size={14} className={`transition-transform duration-200 ${showEffectsMenu ? 'rotate-180' : ''}`} />
                    </button>

                    {showEffectsMenu && (
                      <div className="absolute bottom-full right-0 mb-3 w-48 bg-[#1a1a1a] border border-white/10 rounded-2xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-2">
                        {QUICK_EFFECTS.map((effect) => (
                          <button
                            key={effect.label}
                            onClick={() => applyQuickEffect(effect.prompt)}
                            className="w-full text-right px-4 py-3 text-sm hover:bg-yellow-400 hover:text-black transition-colors border-b border-white/5 last:border-0 font-['Noto_Sans_Arabic']"
                          >
                            {effect.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button 
                    variant="primary"
                    onClick={() => handleEdit()} 
                    disabled={!prompt || status === AppStatus.EDITING}
                    isLoading={status === AppStatus.EDITING}
                    className="rounded-[1.25rem] h-10 px-6 py-0 shrink-0 text-sm mr-2"
                  >
                    تطبيق
                  </Button>
                </div>

                {/* Secondary Actions: Download */}
                <div className="flex gap-2 items-center justify-center md:justify-start">
                  <Button 
                    variant="secondary" 
                    onClick={downloadImage}
                    className="flex-1 md:flex-none rounded-[1.5rem] h-12 gap-2 whitespace-nowrap bg-yellow-400/10 hover:bg-yellow-400/20 border-yellow-400/20 text-yellow-400 px-6"
                  >
                    <Download size={18} />
                    <span className="hidden sm:inline">حفظ</span>
                  </Button>
                </div>

              </div>
              
              {errorMessage && (
                <div className="mt-3 text-red-400 text-[11px] text-center bg-red-400/10 py-2 px-4 rounded-xl border border-red-400/20 flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-2">
                  <Info size={14} />
                  {errorMessage}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Floating History Button */}
      <button 
        className="fixed bottom-24 right-6 lg:hidden w-11 h-11 bg-white/5 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/10 shadow-xl z-40 active:scale-95 transition-transform"
        onClick={() => { /* Mobile history drawer can be added */ }}
      >
        <History size={18} />
      </button>
    </div>
  );
};

export default App;
