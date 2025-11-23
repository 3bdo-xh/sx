import React, { useState } from 'react';

interface LoginProps {
  onLogin: (phone: string, pass: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(phone, password);
  };

  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
        {/* Decorative Background */}
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[40%] bg-rose-600/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[40%] bg-pink-600/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>

        <div className="z-10 w-full max-w-sm bg-slate-800/80 backdrop-blur-xl rounded-[2rem] p-8 border border-slate-700 shadow-2xl">
            <div className="text-center mb-8">
                <div className="relative inline-block mb-6">
                     <div className="w-32 h-32 mx-auto rounded-full p-1.5 bg-gradient-to-tr from-rose-300 via-pink-300 to-rose-300">
                        <div className="w-full h-full rounded-full bg-slate-800 p-1">
                            <img 
                                src="https://d.top4top.io/p_3614u8xu60.jpeg" 
                                alt="Logo" 
                                className="w-full h-full object-cover rounded-full"
                            />
                        </div>
                     </div>
                </div>
               
                <h1 className="text-2xl font-black text-white mb-2 font-sans tracking-tight">مَتجَر،المُورفِن</h1>
                <p className="text-rose-400 text-sm font-medium">بوابتك لخدمات التواصل الاجتماعي</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="block text-gray-300 text-xs font-bold mb-2 mr-1">رقم الهاتف</label>
                    <div className="relative group">
                        <input 
                            type="tel" 
                            className="w-full bg-slate-900 text-white border-slate-700 border py-4 px-4 pl-10 rounded-2xl focus:outline-none focus:bg-slate-800 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all dir-ltr text-right font-medium placeholder-slate-600"
                            placeholder="09xxxxxxxx"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                        />
                         <div className="absolute inset-y-0 left-0 flex items-center pl-4 text-rose-400 group-focus-within:text-rose-600 transition-colors">
                            <i className="bi bi-phone text-lg"></i>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-gray-300 text-xs font-bold mb-2 mr-1">كلمة المرور</label>
                    <div className="relative group">
                        <input 
                            type="password" 
                            className="w-full bg-slate-900 text-white border-slate-700 border py-4 px-4 pl-10 rounded-2xl focus:outline-none focus:bg-slate-800 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all dir-ltr text-right font-medium placeholder-slate-600"
                            placeholder="••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <div className="absolute inset-y-0 left-0 flex items-center pl-4 text-rose-400 group-focus-within:text-rose-600 transition-colors">
                            <i className="bi bi-lock text-lg"></i>
                        </div>
                    </div>
                </div>

                <button 
                    type="submit" 
                    className="w-full bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 text-white font-bold py-4 px-4 rounded-2xl shadow-none hover:bg-rose-600 transform hover:-translate-y-1 active:scale-95 transition-all mt-6 text-lg"
                >
                    تسجيل الدخول
                </button>
            </form>

            <div className="mt-8 pt-4 border-t border-slate-700 flex flex-col items-center justify-center gap-1 opacity-70 hover:opacity-100 transition-opacity">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 dir-ltr">
                    <span>morv store - by 3bdo</span>
                    <i className="bi bi-patch-check-fill text-blue-500"></i>
                </div>
                <span className="text-[10px] text-gray-500 font-mono">{currentYear}</span>
            </div>
        </div>
    </div>
  );
};

export default Login;