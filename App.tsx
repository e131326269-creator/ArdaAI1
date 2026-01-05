import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, Send, Paperclip, X, Sparkles, 
  Menu, Plus, Image as ImageIcon,
  Video as VideoIcon, BrainCircuit, Search,
  User, Volume2, StopCircle, Sun, Moon
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { ChatMessage } from './components/ChatMessage';
import { Sidebar } from './components/Sidebar';
import { AuthPage } from './components/AuthPage';
import { Message, ChatSession, AppMode, Theme, VoiceName } from './types';
import { sendMessage, streamSpeech, checkApiKey, promptApiKeySelection } from './services/geminiService';
import { LiveClient } from './services/liveClient';
import { b64ToUint8Array, pcmToAudioBuffer, blobToBase64 } from './utils/audioUtils';
import { compressImage } from './utils/imageUtils';

const STORAGE_KEY = 'arda_gemini_v4_stable';
const LAST_SESSION_KEY = 'arda_last_session_id_v4';
const THEME_KEY = 'arda_theme_pref';
const AUTH_KEY = 'arda_auth_status';

const themes: Theme[] = [
  {
    id: 'arda-dark',
    name: 'Koyu Tema',
    appBg: '#0f172a', 
    chatBg: '#0f172a', 
    textColor: '#ffffff', 
    botBubbleBg: 'rgba(30, 41, 59, 0.5)', 
    botBubbleText: '#f8fafc',
    userBubbleBg: '#2563eb', 
    userBubbleText: '#ffffff',
    borderColor: 'rgba(255,255,255,0.1)'
  },
  {
    id: 'arda-light',
    name: 'Açık Tema',
    appBg: '#f8fafc', 
    chatBg: '#f8fafc', 
    textColor: '#1e293b', 
    botBubbleBg: '#ffffff', 
    botBubbleText: '#1e293b',
    userBubbleBg: '#2563eb', 
    userBubbleText: '#ffffff',
    borderColor: '#e2e8f0'
  }
];

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
  const [mode, setMode] = useState<AppMode>(AppMode.CHAT);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [selectedVoice] = useState<VoiceName>('Fenrir');
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [audioLoadingMsgId, setAudioLoadingMsgId] = useState<string | null>(null);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [currentThemeId, setCurrentThemeId] = useState<string>(localStorage.getItem(THEME_KEY) || 'arda-dark');
  
  const liveClientRef = useRef<LiveClient | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeTtsSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextTtsStartTimeRef = useRef<number>(0);

  const currentTheme = themes.find(t => t.id === currentThemeId) || themes[0];

  useEffect(() => {
    const savedAuth = localStorage.getItem(AUTH_KEY);
    if (savedAuth === 'true') setIsLoggedIn(true);

    const savedSessions = localStorage.getItem(STORAGE_KEY);
    const lastId = localStorage.getItem(LAST_SESSION_KEY);

    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          if (lastId && parsed.some((s: any) => s.id === lastId)) {
            setCurrentSessionId(lastId);
          } else {
            setCurrentSessionId(parsed[0].id);
          }
        } else { handleInitialSession(); }
      } catch (e) { handleInitialSession(); }
    } else { handleInitialSession(); }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    if (currentSessionId) localStorage.setItem(LAST_SESSION_KEY, currentSessionId);
  }, [sessions, currentSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, isLoading]);

  const initAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current.state === 'suspended') audioContextRef.current.resume();
  };

  const handleInitialSession = () => {
    const newId = uuidv4();
    const newSession: ChatSession = { id: newId, title: 'Yeni Sohbet', messages: [], updatedAt: new Date() };
    setSessions([newSession]);
    setCurrentSessionId(newId);
  };

  const handleNewSession = () => {
    const newId = uuidv4();
    const newSession: ChatSession = { id: newId, title: 'Yeni Sohbet', messages: [], updatedAt: new Date() };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newId);
    if (window.innerWidth <= 768) setIsSidebarOpen(false);
  };

  const handleSend = async (overrideInput?: string) => {
    const textToSend = (overrideInput || input).trim();
    if ((!textToSend && attachments.length === 0) || isLoading) return;
    
    if (mode === AppMode.IMAGE_GEN || mode === AppMode.VIDEO_GEN) {
      const hasKey = await checkApiKey();
      if (!hasKey) { setShowApiKeyModal(true); return; }
    }

    const userMsg: Message = { id: uuidv4(), role: 'user', text: textToSend, timestamp: new Date(), images: attachments.length > 0 ? [...attachments] : undefined };
    const botMsgId = uuidv4();
    const initialBotMsg: Message = { id: botMsgId, role: 'model', text: mode === AppMode.IMAGE_GEN ? "Hayal ediyorum..." : "Düşünüyorum...", timestamp: new Date() };
    
    setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...s.messages, userMsg, initialBotMsg], title: s.messages.length === 0 ? (textToSend.slice(0, 30) || "Sohbet") : s.title, updatedAt: new Date() } : s));
    const currentMsgs = currentSession?.messages || [];
    const sentAttachments = [...attachments];
    setInput(''); setAttachments([]); setIsLoading(true);

    try {
        const finalResponse = await sendMessage(userMsg.text, mode, currentMsgs, sentAttachments, 'arda-2.5', (partial) => {
          setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: s.messages.map(m => m.id === botMsgId ? { ...m, text: partial } : m) } : s));
        });
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: s.messages.map(m => m.id === botMsgId ? { ...m, ...finalResponse } : m), updatedAt: new Date() } : s));
    } catch (error) {
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: s.messages.map(m => m.id === botMsgId ? { ...m, text: "Hata oluştu, lütfen tekrar deneyin." } : m) } : s));
    } finally { setIsLoading(false); }
  };

  const handleSpeak = async (text: string, msgId: string) => {
    if (speakingMsgId === msgId) { stopSpeaking(); return; }
    stopSpeaking();
    setAudioLoadingMsgId(msgId);
    initAudioContext();
    const ctx = audioContextRef.current;
    if (!ctx) return;

    try {
      await ctx.resume();
      nextTtsStartTimeRef.current = ctx.currentTime;
      await streamSpeech(text, selectedVoice, async (base64) => {
        setAudioLoadingMsgId(null);
        setSpeakingMsgId(msgId);
        const buffer = await pcmToAudioBuffer(b64ToUint8Array(base64), ctx);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        const playTime = Math.max(nextTtsStartTimeRef.current, ctx.currentTime);
        source.start(playTime);
        nextTtsStartTimeRef.current = playTime + buffer.duration;
        activeTtsSourcesRef.current.push(source);
        source.onended = () => {
          activeTtsSourcesRef.current = activeTtsSourcesRef.current.filter(s => s !== source);
          if (activeTtsSourcesRef.current.length === 0) setSpeakingMsgId(null);
        };
      });
    } catch (e) { setSpeakingMsgId(null); setAudioLoadingMsgId(null); }
  };

  const stopSpeaking = () => {
    activeTtsSourcesRef.current.forEach(s => { try { s.stop(); } catch(e){} });
    activeTtsSourcesRef.current = [];
    setSpeakingMsgId(null);
    setAudioLoadingMsgId(null);
  };

  // Explicitly cast Array.from result to File[] to fix unknown type inference error on line 199
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? (Array.from(e.target.files) as File[]) : [];
    if (files.length === 0) return;
    setIsLoading(true);
    try {
      const processed = await Promise.all(files.map(async f => compressImage(await blobToBase64(f))));
      setAttachments(prev => [...prev, ...processed]);
    } catch (err) { console.error(err); } finally { setIsLoading(false); e.target.value = ''; }
  };

  const toggleTheme = () => {
    const newId = currentThemeId === 'arda-dark' ? 'arda-light' : 'arda-dark';
    setCurrentThemeId(newId);
    localStorage.setItem(THEME_KEY, newId);
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);
  const messages = currentSession?.messages || [];

  if (!isLoggedIn) {
    return (
      <div className="h-screen w-screen flex items-center justify-center p-4" style={{ backgroundColor: themes[0].appBg }}>
        <AuthPage onLogin={() => { setIsLoggedIn(true); localStorage.setItem(AUTH_KEY, 'true'); }} />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen font-sans overflow-hidden transition-colors duration-500" style={{ backgroundColor: currentTheme.appBg }}>
      {showApiKeyModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-slate-900 rounded-[32px] p-8 max-w-md w-full border border-white/10 text-white">
            <Sparkles className="text-blue-500 mb-6 mx-auto" size={32} />
            <h2 className="text-2xl font-bold mb-4 text-center">API Anahtarı Gerekli</h2>
            <p className="text-slate-400 mb-8 text-center text-sm">Üretim yapabilmek için kendi API anahtarını seçmelisin.</p>
            <button onClick={async () => { await promptApiKeySelection(); setShowApiKeyModal(false); }} className="w-full py-4 bg-blue-600 rounded-2xl font-bold">Anahtar Seç</button>
            <button onClick={() => setShowApiKeyModal(false)} className="w-full mt-4 py-2 text-slate-500 text-xs">Vazgeç</button>
          </div>
        </div>
      )}

      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        sessions={sessions} 
        currentSessionId={currentSessionId} 
        onSelectSession={setCurrentSessionId} 
        onNewSession={handleNewSession}
        onDeleteSession={(id, e) => {
          e.stopPropagation();
          const filtered = sessions.filter(s => s.id !== id);
          setSessions(filtered);
          if (filtered.length === 0) handleInitialSession();
          else if (id === currentSessionId) setCurrentSessionId(filtered[0].id);
        }}
        isLoggedIn={isLoggedIn}
        onLogout={() => { setIsLoggedIn(false); localStorage.removeItem(AUTH_KEY); }}
        themeId={currentThemeId}
      />

      <main className="flex-1 flex flex-col h-full relative overflow-hidden" style={{ backgroundColor: currentTheme.appBg }}>
        <header className={`h-14 md:h-16 flex items-center justify-between px-3 md:px-6 shrink-0 backdrop-blur-lg z-30 sticky top-0 border-b ${currentThemeId === 'arda-dark' ? 'bg-slate-900/50 border-white/5' : 'bg-white/70 border-slate-200'}`}>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={`p-2 rounded-full ${currentThemeId === 'arda-dark' ? 'text-white/70 hover:bg-white/5' : 'text-slate-600 hover:bg-slate-100'}`}>
              <Menu size={20} />
            </button>
            <div className="flex flex-col">
              <span className={`font-bold text-sm md:text-lg ${currentThemeId === 'arda-dark' ? 'text-white' : 'text-slate-900'}`}>Arda Asistan</span>
              <span className="text-[9px] text-blue-500 font-bold uppercase">v4.7 Aktif</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className={`p-2 rounded-full ${currentThemeId === 'arda-dark' ? 'text-yellow-400' : 'text-slate-600'}`}>
              {currentThemeId === 'arda-dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={handleNewSession} className={`p-2 rounded-full ${currentThemeId === 'arda-dark' ? 'text-white/70' : 'text-slate-600'}`}><Plus size={20} /></button>
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">A</div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-4 flex flex-col items-center">
          <div className="w-full max-w-3xl flex flex-col min-h-full py-4">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-20 animate-fade-in">
                <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center mb-6 text-blue-500 animate-pulse">
                  <Sparkles size={32} />
                </div>
                <h1 className={`text-3xl md:text-5xl font-black mb-4 ${currentThemeId === 'arda-dark' ? 'text-white' : 'text-slate-900'}`}>Neler Yapabiliriz?</h1>
                <p className="text-slate-500 max-w-sm mx-auto mb-10">Bana her şeyi sorabilir, hayalindeki görseli çizmemi isteyebilirsin.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                   <button onClick={() => { setMode(AppMode.IMAGE_GEN); handleSend("Fütüristik bir araba çiz"); }} className={`p-4 rounded-2xl border text-left flex items-center gap-4 transition-all ${currentThemeId === 'arda-dark' ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                     <ImageIcon className="text-blue-500" />
                     <span className={`text-sm font-bold ${currentThemeId === 'arda-dark' ? 'text-white' : 'text-slate-800'}`}>Görsel Oluştur</span>
                   </button>
                   <button onClick={() => handleSend("Bugün dünya gündeminde neler var?")} className={`p-4 rounded-2xl border text-left flex items-center gap-4 transition-all ${currentThemeId === 'arda-dark' ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                     <Search className="text-red-500" />
                     <span className={`text-sm font-bold ${currentThemeId === 'arda-dark' ? 'text-white' : 'text-slate-800'}`}>Haberleri Ara</span>
                   </button>
                </div>
              </div>
            ) : (
              messages.map(m => (
                <ChatMessage 
                  key={m.id} 
                  message={m} 
                  theme={currentTheme} 
                  onSpeak={() => handleSpeak(m.text, m.id)} 
                  isSpeaking={speakingMsgId === m.id} 
                  isAudioLoading={audioLoadingMsgId === m.id}
                />
              ))
            )}
            {isLoading && <div className="h-2 w-12 bg-blue-600 rounded-full animate-pulse ml-12 my-4" />}
            <div ref={messagesEndRef} className="h-32" />
          </div>
        </div>

        <div className="shrink-0 w-full p-4 md:p-8 bg-transparent z-40 sticky bottom-0 input-container">
          <div className="max-w-3xl mx-auto flex flex-col gap-3">
            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              {[AppMode.CHAT, AppMode.THINKING, AppMode.IMAGE_GEN, AppMode.VIDEO_GEN].map(m => (
                <button 
                  key={m} 
                  onClick={() => setMode(m)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${mode === m ? 'bg-blue-600 text-white border-transparent shadow-lg' : currentThemeId === 'arda-dark' ? 'bg-slate-900/80 text-white/50 border-white/5' : 'bg-white text-slate-500 border-slate-200'}`}
                >
                  {m === AppMode.CHAT ? 'Sohbet' : m === AppMode.THINKING ? 'Düşün' : m === AppMode.IMAGE_GEN ? 'Görsel' : 'Video'}
                </button>
              ))}
            </div>

            <div className={`relative bg-white rounded-[24px] md:rounded-[34px] p-2 flex flex-col shadow-2xl ${currentThemeId === 'arda-dark' ? 'shadow-blue-900/40' : 'shadow-slate-200 border border-slate-100'}`}>
              {attachments.length > 0 && (
                <div className="flex gap-2 p-2">
                  {attachments.map((att, i) => (
                    <div key={i} className="relative group">
                      <img src={att} className="w-12 h-12 rounded-lg object-cover" />
                      <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="absolute -top-1 -right-1 bg-black text-white rounded-full p-0.5"><X size={8}/></button>
                    </div>
                  ))}
                </div>
              )}
              <textarea 
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder={mode === AppMode.IMAGE_GEN ? "Hayalindeki görseli tarif et..." : "Mesajını yaz..."}
                className="w-full bg-transparent px-4 py-3 text-slate-900 outline-none resize-none min-h-[50px] font-semibold"
                rows={1}
                onInput={e => { (e.target as any).style.height = 'auto'; (e.target as any).style.height = (e.target as any).scrollHeight + 'px'; }}
              />
              <div className="flex items-center justify-between px-2 pb-2">
                <div className="flex items-center gap-1">
                  <button onClick={() => fileInputRef.current?.click()} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl"><Paperclip size={18} /></button>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleFileUpload} />
                  <button onClick={() => setIsLiveActive(!isLiveActive)} className={`p-2 rounded-xl transition-all ${isLiveActive ? 'text-red-500 bg-red-50' : 'text-slate-400 hover:bg-slate-100'}`}><Mic size={18} /></button>
                </div>
                <button onClick={() => handleSend()} className="p-2.5 bg-blue-600 text-white rounded-xl shadow-lg active:scale-95 transition-transform"><Send size={18} /></button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
