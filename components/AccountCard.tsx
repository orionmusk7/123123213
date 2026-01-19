
import React, { useState, useEffect } from 'react';
import { Account } from '../types';
import { generateTOTP, getTOTPTimeRemaining } from '../utils/totp';

interface AccountCardProps {
  account: Account;
  onEdit: (account: Account) => void;
  onDelete: (id: string) => void;
}

const AccountCard: React.FC<AccountCardProps> = ({ account, onEdit, onDelete }) => {
  const [otp, setOtp] = useState('------');
  const [timeLeft, setTimeLeft] = useState(getTOTPTimeRemaining());
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const updateOtp = async () => {
      const code = await generateTOTP(account.twoFactorSecret);
      setOtp(code);
    };

    updateOtp();
    const interval = setInterval(() => {
      const remaining = getTOTPTimeRemaining();
      setTimeLeft(remaining);
      if (remaining === 30 || otp === '------') {
        updateOtp();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [account.twoFactorSecret]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    // Simple feedback could be added here
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-shadow group relative">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-800">{account.siteName}</h3>
          <p className="text-sm text-slate-500">{account.email || 'No email provided'}</p>
        </div>
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => onEdit(account)}
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md"
            title="Edit"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button 
            onClick={() => { if(confirm('Delete this account?')) onDelete(account.id); }}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
            title="Delete"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Username</span>
          <div className="flex items-center gap-2">
            <span className="font-medium">{account.username}</span>
            <button onClick={() => copyToClipboard(account.username, 'Username')} className="text-blue-500 hover:text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Password</span>
          <div className="flex items-center gap-2">
            <span className="font-mono">{showPassword ? account.password : '••••••••'}</span>
            <button onClick={() => setShowPassword(!showPassword)} className="text-slate-500 hover:text-slate-700">
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              )}
            </button>
            <button onClick={() => copyToClipboard(account.password, 'Password')} className="text-blue-500 hover:text-blue-600">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
          </div>
        </div>

        {account.twoFactorSecret && (
          <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">2FA Code</span>
              <span className="text-xs text-slate-400">{timeLeft}s</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold tracking-widest text-blue-600 font-mono">
                {otp.slice(0, 3)} {otp.slice(3)}
              </span>
              <button onClick={() => copyToClipboard(otp, '2FA Code')} className="p-2 bg-white rounded shadow-sm text-blue-500 hover:text-blue-600">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </button>
            </div>
            <div className="w-full h-1 bg-slate-200 mt-2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-1000 linear" 
                style={{ width: `${(timeLeft / 30) * 100}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1">
        {account.tags.map(tag => (
          <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium border border-slate-200">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
};

export default AccountCard;
