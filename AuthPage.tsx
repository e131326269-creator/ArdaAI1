
import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Sparkles, LogIn, UserPlus } from 'lucide-react';

interface AuthPageProps {
  onLogin: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate auth logic
    onLogin();
  };

  const handleSocialLogin = () => {
    // Simulate social auth
    onLogin();
  };

  return (
    <div className="w-full animate-in fade-in zoom-in-95 duration-700">
      <div className="text-center mb-6">
        <div className="inline-flex p-3 bg-blue-600/10 rounded-2xl mb-4 border border-blue-500/20 shadow-xl shadow-blue-900/20">
          <Sparkles className="text-blue-400 w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white mb-1">
          Arda <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Asistan</span>
        </h1>
        <p className="text-slate-400 font-medium text-sm">Geleceğin yapay zekası seni bekliyor.</p>
      </div>

      <div className="bg-white rounded-[32px] p-6 md:p-8 shadow-2xl border border-slate-100 overflow-hidden">
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-6">
          <button 
            onClick={() => setIsLogin(true)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-bold transition-all ${isLogin ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <LogIn size={14} /> Giriş Yap
          </button>
          <button 
            onClick={() => setIsLogin(false)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-bold transition-all ${!isLogin ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <UserPlus size={14} /> Kayıt Ol
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">İsim Soyisim</label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  required 
                  placeholder="Arda Yılmaz"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">E-Posta</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              <input 
                type="email" 
                required 
                placeholder="arda@asistan.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Şifre</label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              <input 
                type="password" 
                required 
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {isLogin && (
            <div className="flex justify-end">
              <button type="button" className="text-[11px] font-bold text-blue-600 hover:text-blue-700 transition-colors">Şifremi Unuttum?</button>
            </div>
          )}

          <button 
            type="submit" 
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-sm shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 group mt-2"
          >
            {isLogin ? 'Giriş Yap' : 'Hesap Oluştur'}
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-100"></div>
          </div>
          <div className="relative flex justify-center text-[9px] uppercase tracking-[0.2em] font-black">
            <span className="bg-white px-3 text-slate-300">Veya</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={handleSocialLogin}
            className="py-2.5 px-2 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span className="text-[12px] font-bold text-slate-700">Google</span>
          </button>

          <button 
            onClick={handleSocialLogin}
            className="py-2.5 px-2 bg-black hover:bg-zinc-900 text-white rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M17.05 20.28c-.96.95-2.04 1.44-3.24 1.44-1.16 0-2.11-.41-3.18-1.31-1.11-.94-2.14-1.41-3.32-1.41-1.18 0-2.21.41-3.33 1.41-1.01.86-1.97 1.31-2.92 1.31-1.2 0-2.21-.49-3.24-1.44-3.1-3.1-3.1-8.15 0-11.26 1.49-1.48 3.37-2.23 5.48-2.23 1.16 0 2.2.32 3.12.96.9.62 1.56.93 2.01.93.44 0 1.1-.31 1.99-.93.93-.64 1.98-.96 3.16-.96 2.1 0 3.98.75 5.48 2.23 2.17 2.18 2.58 5.44 1.25 8.16-.62 1.26-1.51 2.49-2.66 3.65zM12 8.01c-.63 0-1.43-.37-2.4-.89-.9-.49-1.63-.73-2.19-.73-1.64 0-3.14.61-4.29 1.76-2.41 2.4-2.41 6.32 0 8.73.74.74 1.51 1.11 2.3 1.11.53 0 1.25-.28 2.16-.83.99-.6 1.83-.9 2.52-.9.69 0 1.53.3 2.52.9.91.55 1.63.83 2.16.83.79 0 1.56-.37 2.3-1.11 1.14-1.14 2.03-2.35 2.64-3.62.91-1.89.76-4.14-.42-5.75-1.15-1.15-2.65-1.76-4.29-1.76-.56 0-1.29.24-2.19.73-.97.52-1.77.89-2.4.89zm1.03-3.01c0 1.27-.47 2.36-1.41 3.27-1.12 1.09-2.47 1.63-4.04 1.63-.07-1.57.43-2.91 1.51-4.01 1.08-1.11 2.43-1.66 4.04-1.66.07 0 .14.01.2.03-.01.12-.02.24-.02.36z"/>
            </svg>
            <span className="text-[12px] font-bold">Apple</span>
          </button>
        </div>

        <p className="text-center mt-6 text-slate-400 text-[12px] font-medium">
          {isLogin ? "Henüz hesabın yok mu?" : "Zaten bir hesabın var mı?"}{" "}
          <button 
            onClick={() => setIsLogin(!isLogin)} 
            className="text-blue-600 font-bold hover:underline"
          >
            {isLogin ? "Kayıt Ol" : "Giriş Yap"}
          </button>
        </p>
      </div>
    </div>
  );
};
