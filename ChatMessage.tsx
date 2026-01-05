
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Theme } from '../types';
import { User, Sparkles, Volume2, StopCircle, Link2, Copy, ThumbsUp, ThumbsDown, Loader2, Download, Check } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  theme: Theme;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
  isAudioLoading?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, theme, onSpeak, isSpeaking, isAudioLoading }) => {
  if (!message) return null;
  const isUser = message.role === 'user';
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadImage = (base64: string, index: number) => {
    const link = document.createElement('a');
    link.href = base64;
    link.download = `arda-ai-image-${index + 1}.png`;
    link.click();
  };

  const isDark = theme.id === 'arda-dark';

  return (
    <div className={`w-full py-4 md:py-8 group animate-in fade-in duration-500`}>
      <div className={`flex gap-2 md:gap-6 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div 
            className={`flex-shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-xl md:rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                isUser 
                ? 'bg-blue-600 text-white' 
                : isDark 
                  ? 'bg-white/5 border border-white/10 text-blue-400'
                  : 'bg-white border border-slate-200 text-blue-600'
            }`}
        >
          {isUser ? <User size={16} className="md:w-[20px] md:h-[20px]" /> : <Sparkles size={18} className="md:w-[24px] md:h-[24px] animate-pulse" />}
        </div>

        {/* Content */}
        <div className={`flex-1 flex flex-col min-w-0 ${isUser ? 'items-end' : 'items-start'}`}>
          
          {/* Görseller ve İndirme Butonu */}
          {message.images && message.images.length > 0 && (
             <div className={`flex flex-wrap gap-2 md:gap-3 mb-3 md:mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {message.images.map((img, i) => {
                  if (!img) return null;
                  const src = img.startsWith('data:') ? img : `data:image/png;base64,${img}`;
                  return (
                    <div key={i} className={`relative group/img overflow-hidden rounded-[20px] md:rounded-[28px] border shadow-xl ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white'}`}>
                        <img 
                          src={src} 
                          alt="AI Generated" 
                          className="max-w-full h-auto max-h-[300px] md:max-h-[400px] object-cover transition-transform duration-500 group-hover/img:scale-105" 
                        />
                        <button 
                          onClick={() => downloadImage(src, i)}
                          className="absolute bottom-3 right-3 p-2.5 md:p-3 bg-blue-600 text-white rounded-xl md:rounded-2xl shadow-xl opacity-100 md:opacity-0 md:group-hover/img:opacity-100 transition-all hover:bg-blue-700 active:scale-95"
                          title="İndir"
                        >
                          <Download size={14} className="md:w-[18px] md:h-[18px]" />
                        </button>
                    </div>
                  );
                })}
             </div>
          )}

          {message.videoUri && (
            <div className="mb-3 md:mb-4 w-full max-w-xl">
                <video controls className={`rounded-[20px] md:rounded-[32px] w-full border bg-black shadow-2xl ${isDark ? 'border-white/10' : 'border-slate-200'}`} src={message.videoUri} />
            </div>
          )}
          
          <div className={`w-full ${isUser ? 'max-w-[90%] md:max-w-[75%]' : 'max-w-full'}`}>
            <div className={`text-[14px] md:text-[17px] leading-[1.6] md:leading-[1.7] ${
              isUser 
              ? 'bg-blue-600 text-white px-4 py-2.5 md:px-7 md:py-4 rounded-[20px] md:rounded-[30px] rounded-tr-sm font-semibold shadow-lg shadow-blue-900/40' 
              : `font-medium py-1 px-4 md:px-5 rounded-[18px] md:rounded-[24px] ${isDark ? 'text-slate-200 bg-white/5' : 'text-slate-800 bg-white border border-slate-100 shadow-sm'}`
            }`}>
                {message.text ? (
                    <ReactMarkdown 
                        components={{
                            p: ({node, ...props}) => <p className="mb-4 last:mb-0" {...props} />,
                            a: ({node, ...props}) => <a className="text-blue-400 hover:underline font-bold" target="_blank" {...props} />,
                            ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-4 space-y-2" {...props} />,
                            ol: ({node, ...props}) => <ol className="list-decimal pl-4 mb-4 space-y-2" {...props} />,
                            code: ({node, inline, className, children, ...props}: any) => {
                              if (inline) return <code className={`px-1 rounded text-[12px] md:text-[14px] font-mono text-blue-500 ${isDark ? 'bg-white/10' : 'bg-slate-100'}`} {...props}>{children}</code>;
                              return (
                                  <div className={`relative my-4 md:my-6 overflow-hidden rounded-[16px] md:rounded-[24px] border backdrop-blur-md ${isDark ? 'border-white/10 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                                    <div className={`text-[9px] md:text-[11px] px-4 md:px-5 py-2 md:py-3 font-bold flex justify-between border-b uppercase tracking-widest ${isDark ? 'bg-white/5 text-slate-400 border-white/5' : 'bg-slate-200/50 text-slate-500 border-slate-200'}`}>
                                        <span>KOD</span>
                                        <button onClick={() => navigator.clipboard.writeText(String(children))} className="hover:text-blue-500 flex items-center gap-1 transition-colors">
                                            <Copy size={11} className="md:w-[13px] md:h-[13px]" /> Kopyala
                                        </button>
                                    </div>
                                    <pre className={`p-4 md:p-6 overflow-x-auto text-[12px] md:text-[14px] font-mono leading-relaxed ${isDark ? 'text-blue-200' : 'text-slate-700'}`} {...props}>
                                      <code>{children}</code>
                                    </pre>
                                  </div>
                              );
                            }
                        }}
                    >
                        {message.text}
                    </ReactMarkdown>
                ) : null}
            </div>
          </div>

          {!isUser && message.text && message.text !== "Düşünüyorum..." && message.text !== "Hayal ediyorum..." && (
            <div className="flex flex-wrap items-center gap-0.5 md:gap-1 mt-2 md:mt-4 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity focus-within:opacity-100">
                <button className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-white/5 text-slate-500 hover:text-blue-400' : 'hover:bg-slate-100 text-slate-400 hover:text-blue-600'}`}>
                    <ThumbsUp size={16} />
                </button>
                <button 
                  onClick={() => onSpeak && onSpeak(message.text)}
                  disabled={isAudioLoading}
                  className={`p-2 rounded-lg transition-all ${isSpeaking || isAudioLoading ? 'text-blue-500 bg-blue-500/10' : isDark ? 'text-slate-500 hover:bg-white/5' : 'text-slate-400 hover:bg-slate-100'}`}
                >
                    {isAudioLoading ? <Loader2 size={16} className="animate-spin" /> : isSpeaking ? <StopCircle size={16} /> : <Volume2 size={16} />}
                </button>
                <button onClick={handleCopy} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-white/5 text-slate-500 hover:text-blue-400' : 'hover:bg-slate-100 text-slate-400 hover:text-blue-600'}`}>
                    {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
                
                {message.groundingUrls && (
                  <div className="flex flex-wrap gap-1.5 ml-1.5 mt-1 sm:mt-0">
                    {message.groundingUrls.slice(0, 2).map((url, idx) => (
                      <a key={idx} href={url.uri} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-1.5 text-[9px] md:text-[11px] font-bold transition-all px-3 py-1.5 rounded-full border ${isDark ? 'text-slate-400 hover:text-blue-400 bg-white/5 border-white/5' : 'text-slate-500 hover:text-blue-600 bg-white border-slate-200 shadow-sm'}`}>
                        <Link2 size={10} className="md:w-[12px] md:h-[12px]" /> <span className="truncate max-w-[80px] md:max-w-[120px]">{url.title}</span>
                      </a>
                    ))}
                  </div>
                )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
