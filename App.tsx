
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ViewState, Account, VaultData } from './types';
import { encrypt, decrypt } from './utils/crypto';
import AccountCard from './components/AccountCard';
import AccountModal from './components/AccountModal';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>(ViewState.LOCKED);
  const [masterPassword, setMasterPassword] = useState('');
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 跨平台存储适配
  const storage = {
    async save(data: string) {
      if ((window as any).electronAPI) {
        return await (window as any).electronAPI.saveVault(data);
      }
      localStorage.setItem('vault_backup', data);
    },
    async load() {
      if ((window as any).electronAPI) {
        return await (window as any).electronAPI.loadVault();
      }
      return localStorage.getItem('vault_backup');
    }
  };

  useEffect(() => {
    const checkFile = async () => {
      const data = await storage.load();
      if (!data) setView(ViewState.SETUP);
    };
    checkFile();
  }, []);

  const saveVault = useCallback(async (currentAccounts: Account[], pwd: string) => {
    try {
      const vault: VaultData = { accounts: currentAccounts, version: '2.0' };
      const encrypted = await encrypt(pwd, JSON.stringify(vault));
      await storage.save(encrypted);
    } catch (e) {
      alert('保存到磁盘失败');
    }
  }, []);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (masterPassword.length < 8) {
      setError('主密码至少需要 8 位');
      return;
    }
    await saveVault([], masterPassword);
    setView(ViewState.UNLOCKED);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const encrypted = await storage.load();
      if (!encrypted) {
        setView(ViewState.SETUP);
        return;
      }
      
      const decrypted = await decrypt(masterPassword, encrypted);
      const data: VaultData = JSON.parse(decrypted);
      
      setAccounts(data.accounts || []);
      setView(ViewState.UNLOCKED);
    } catch (err) {
      setError('解密失败，密码错误');
    } finally {
      setIsLoading(false);
    }
  };

  const addOrUpdateAccount = async (accountData: Partial<Account>) => {
    let newAccounts;
    if (editingAccount) {
      newAccounts = accounts.map(a => a.id === editingAccount.id ? { ...a, ...accountData } : a);
    } else {
      const newAccount: Account = {
        ...(accountData as Account),
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        tags: accountData.tags || []
      };
      newAccounts = [newAccount, ...accounts];
    }
    setAccounts(newAccounts);
    await saveVault(newAccounts, masterPassword);
    setIsModalOpen(false);
    setEditingAccount(null);
  };

  const deleteAccount = async (id: string) => {
    const newAccounts = accounts.filter(a => a.id !== id);
    setAccounts(newAccounts);
    await saveVault(newAccounts, masterPassword);
  };

  const filteredAccounts = useMemo(() => {
    const s = search.toLowerCase();
    return accounts.filter(a => {
      const match = !search || a.siteName.toLowerCase().includes(s) || a.username.toLowerCase().includes(s) || a.tags.some(t => t.toLowerCase().includes(s));
      const tagMatch = !activeTag || a.tags.includes(activeTag);
      return match && tagMatch;
    });
  }, [accounts, search, activeTag]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    accounts.forEach(a => a.tags.forEach(t => tags.add(t)));
    return Array.from(tags).sort();
  }, [accounts]);

  const handleExport = () => {
    const data = JSON.stringify({ accounts, version: '2.0' }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Vault_Disk_Backup.json`;
    a.click();
  };

  if (view === ViewState.LOCKED || view === ViewState.SETUP) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6">
        <div className="w-full max-w-md bg-white rounded-[2.5rem] p-10 shadow-2xl border border-slate-200">
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-blue-600 text-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h1 className="text-3xl font-black text-slate-900">Vault Pro</h1>
            <p className="text-slate-400 mt-2 font-bold text-xs uppercase tracking-widest">
              {view === ViewState.SETUP ? '首次使用：初始化加密库' : '本地文件已锁定'}
            </p>
          </div>
          <form onSubmit={view === ViewState.SETUP ? handleSetup : handleUnlock} className="space-y-6">
            <input 
              autoFocus
              type="password"
              className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:outline-none transition-all text-center tracking-widest text-xl"
              placeholder="主密码"
              value={masterPassword}
              onChange={e => setMasterPassword(e.target.value)}
            />
            {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}
            <button type="submit" className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-blue-600 shadow-xl transition-all active:scale-95">
              {view === ViewState.SETUP ? '创建本地库' : '解密并进入'}
            </button>
          </form>
          <div className="mt-8 flex justify-center gap-4 border-t border-slate-100 pt-6">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter flex items-center gap-1">
               <div className="w-2 h-2 rounded-full bg-blue-500"></div> File System Storage
             </span>
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter flex items-center gap-1">
               <div className="w-2 h-2 rounded-full bg-green-500"></div> Military Grade AES
             </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 glass-effect border-b border-slate-200 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h1 className="text-lg font-black text-slate-900 tracking-tight">Vault Pro <span className="text-blue-600 ml-1 text-[10px] uppercase">Disk</span></h1>
        </div>

        <div className="flex-1 max-w-xl mx-10 relative">
          <input 
            type="text"
            placeholder="搜索网站、账号、标签..."
            className="w-full pl-12 pr-4 py-3 bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-2xl focus:outline-none transition-all font-medium"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <svg className="absolute left-4 top-3 text-slate-400" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </div>

        <button onClick={() => { setMasterPassword(''); setView(ViewState.LOCKED); }} className="p-3 text-slate-400 hover:text-red-600 transition-colors">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-8 py-10 flex gap-8">
        <aside className="w-64 shrink-0 space-y-8">
          <div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">标签</h3>
            <div className="space-y-1">
              <button onClick={() => setActiveTag(null)} className={`w-full px-4 py-2.5 rounded-xl text-sm font-bold flex justify-between items-center transition-all ${!activeTag ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-white'}`}>
                <span>所有账号</span>
                <span className="opacity-50">{accounts.length}</span>
              </button>
              {allTags.map(tag => (
                <button key={tag} onClick={() => setActiveTag(tag)} className={`w-full px-4 py-2.5 rounded-xl text-sm font-bold flex justify-between items-center transition-all ${tag === activeTag ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-white'}`}>
                  <span className="truncate mr-2">#{tag}</span>
                  <span className="opacity-50">{accounts.filter(a => a.tags.includes(tag)).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="pt-6 border-t border-slate-200">
             <button onClick={handleExport} className="w-full flex items-center gap-2 px-4 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                备份加密数据库
             </button>
          </div>
        </aside>

        <div className="flex-1 space-y-6">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">保险库清单</h2>
              <p className="text-sm text-slate-400 font-bold uppercase tracking-widest">Storage Path: AppData/vault.dat</p>
            </div>
            <button onClick={() => { setEditingAccount(null); setIsModalOpen(true); }} className="px-6 py-3 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 shadow-xl shadow-blue-100 flex items-center gap-2 transition-all active:scale-95">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              手动录入
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredAccounts.map(account => (
              <AccountCard key={account.id} account={account} onEdit={(acc) => { setEditingAccount(acc); setIsModalOpen(true); }} onDelete={deleteAccount} />
            ))}
          </div>

          {filteredAccounts.length === 0 && (
            <div className="py-32 flex flex-col items-center justify-center bg-white rounded-[3rem] border-4 border-dashed border-slate-100 text-slate-300">
               <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
               <p className="mt-4 font-bold text-slate-400">没有找到相关条目</p>
            </div>
          )}
        </div>
      </main>

      <AccountModal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingAccount(null); }} editingAccount={editingAccount} onSave={addOrUpdateAccount} />
    </div>
  );
};

export default App;
