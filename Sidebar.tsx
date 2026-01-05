
import React from 'react';
import { PanelLeftClose, MessageSquare, Plus, Trash2, History, LogOut, User, Sparkles, X } from 'lucide-react';
import { ChatSession } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  currentSessionId: string;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  isLoggedIn: boolean;
  onShowAuth: () => void;
  onLogout: () => void;
  themeId?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  onClose,
  sessions, 
  currentSessionId, 
  onSelectSession, 
  onNewSession, 
  onDeleteSession,
  isLoggedIn,
  onLogout,
  themeId = 'arda-dark'
}) => {
  const isDark = themeId === 'arda-dark';

  return (
    <div className={`fixed md:relative h-full transition-all duration-300 flex flex-col z-[60] shadow-2xl md:shadow-none ${isOpen ? 'w-[280px] md:w-[280px] left-0' : 'w-0 -left-[300px] md:left-0 md:w-0 overflow-hidden'} ${isDark ? 'bg-[#0b1120] text-[#e3e3e3]' : 'bg-white text-slate-800 border-r border-slate-200'}`}>
        
        {/* Sidebar Header */}
        <div className="p-4 flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-600 rounded-lg">
                    <Sparkles size={16} className="text-white" />
                </div>
                <span className={`font-bold text-lg tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Arda Arşiv</span>
            </div>
            <button onClick={onClose} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}>
                <X size={20} />
            </button>
        </div>

        {/* New Chat Button */}
        <div className="px-3 mb-6">
            <button 
                onClick={onNewSession}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-2xl transition-all shadow-sm group ${isDark ? 'bg-[#1a1c1e] hover:bg-[#2c2e30] text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'}`}
            >
                <Plus size={18} className="text-blue-500 group-hover:rotate-90 transition-transform" />
                Yeni Konuşma
            </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 no-scrollbar">
            <div className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider flex items-center justify-between ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                <span>Son Konuşmalar</span>
            </div>
            
            <div className="space-y-0.5">
                {sessions.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-500">Geçmiş bulunamadı.</p>
                ) : (
                  sessions.map(session => (
                      <div key={session.id} className="group relative mx-1">
                          <button
                              onClick={() => onSelectSession(session.id)}
                              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-all ${
                                  session.id === currentSessionId 
                                  ? isDark ? 'bg-[#1a1c1e] text-white' : 'bg-blue-50 text-blue-700 font-bold'
                                  : isDark ? 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200' : 'text-slate-600 hover:bg-slate-100'
                              }`}
                          >
                              <MessageSquare size={16} className={`${session.id === currentSessionId ? 'text-blue-500' : 'text-slate-400'} shrink-0`} />
                              <div className="flex flex-col min-w-0">
                                <span className="truncate text-[13px] font-medium leading-tight">{session.title || 'Yeni Sohbet'}</span>
                                <span className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
                                  {new Date(session.updatedAt).toLocaleDateString('tr-TR', {day: 'numeric', month: 'short'})}
                                </span>
                              </div>
                          </button>
                          <button 
                              onClick={(e) => onDeleteSession(session.id, e)}
                              className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 hover:text-red-500 transition-all ${isDark ? 'text-slate-600' : 'text-slate-400'}`}
                              title="Sil"
                          >
                              <Trash2 size={14} />
                          </button>
                      </div>
                  ))
                )}
            </div>
        </div>

        {/* Sidebar Footer / User Profile */}
        <div className={`p-4 border-t ${isDark ? 'border-slate-800/50 bg-black/10' : 'border-slate-100 bg-slate-50/50'}`}>
            {isLoggedIn ? (
              <div className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold border border-blue-500/50">A</div>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>Premium Üye</p>
                    <p className="text-[10px] text-blue-500 font-bold uppercase tracking-tighter">Aktif</p>
                  </div>
                </div>
                <button onClick={onLogout} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-red-500/10 text-slate-500 hover:text-red-400' : 'hover:bg-red-50 text-slate-400 hover:text-red-500'}`}>
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <div className={`flex items-center gap-3 transition-colors cursor-pointer p-1 ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
                <User size={18} />
                <span className="text-[13px] font-medium">Misafir Hesabı</span>
              </div>
            )}
        </div>
    </div>
  );
};
