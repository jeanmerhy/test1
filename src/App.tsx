/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  LogOut, 
  Book, 
  Calendar, 
  Trash2, 
  Edit3, 
  ChevronLeft, 
  Save,
  User,
  Lock,
  Mail,
  BookOpen
} from 'lucide-react';

// --- Types ---
interface User {
  id: number;
  email: string;
}

interface Entry {
  id: number;
  title: string;
  content: string;
  date: string;
}

// --- Components ---

const AuthForm = ({ type, onSuccess }: { type: 'login' | 'signup', onSuccess: () => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch(`/api/auth/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        onSuccess();
      } else {
        setError(data.error || 'Something went wrong');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 w-full max-w-sm">
      <div className="space-y-2">
        <label className="text-sm font-medium text-stone-600 flex items-center gap-2">
          <Mail size={16} /> Email
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-400 focus:border-transparent outline-none transition-all"
          placeholder="you@example.com"
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium text-stone-600 flex items-center gap-2">
          <Lock size={16} /> Password
        </label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-400 focus:border-transparent outline-none transition-all"
          placeholder="••••••••"
        />
      </div>
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full bg-stone-800 text-white py-2 rounded-xl font-medium hover:bg-stone-700 transition-colors disabled:opacity-50"
      >
        {loading ? 'Processing...' : type === 'login' ? 'Sign In' : 'Create Account'}
      </button>
    </form>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [view, setView] = useState<'list' | 'edit' | 'auth'>('auth');
  const [currentEntry, setCurrentEntry] = useState<Partial<Entry> | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        fetchEntries();
        setView('list');
      } else {
        setView('auth');
      }
    } catch (e) {
      setView('auth');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntries = async () => {
    const res = await fetch('/api/entries');
    if (res.ok) {
      const data = await res.json();
      setEntries(data);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setView('auth');
  };

  const handleSaveEntry = async () => {
    if (!currentEntry?.title || !currentEntry?.content) return;
    
    const method = currentEntry.id ? 'PUT' : 'POST';
    const url = currentEntry.id ? `/api/entries/${currentEntry.id}` : '/api/entries';
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentEntry)
    });

    if (res.ok) {
      fetchEntries();
      setView('list');
      setCurrentEntry(null);
    }
  };

  const handleDeleteEntry = async (id: number) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    const res = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchEntries();
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="animate-pulse text-stone-400 font-serif italic">Opening your journal...</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-stone-800 font-sans selection:bg-stone-200">
      {/* Navigation */}
      <nav className="border-b border-stone-100 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView(user ? 'list' : 'auth')}>
            <div className="w-8 h-8 bg-stone-800 rounded-lg flex items-center justify-center text-white">
              <Book size={18} />
            </div>
            <span className="font-serif font-bold text-xl tracking-tight">Reflections</span>
          </div>
          
          {user && (
            <div className="flex items-center gap-4">
              <span className="text-sm text-stone-500 hidden sm:block">{user.email}</span>
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {view === 'auth' && (
            <motion.div 
              key="auth"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center min-h-[60vh] text-center"
            >
              <h1 className="text-4xl font-serif font-bold mb-4">Capture your story.</h1>
              <p className="text-stone-500 mb-8 max-w-md">
                A quiet place for your thoughts, memories, and daily reflections. 
                Securely stored and accessible only by you.
              </p>
              
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-stone-100 w-full max-w-md">
                <div className="flex gap-4 mb-8 border-b border-stone-100 pb-4">
                  <button 
                    onClick={() => setAuthMode('login')}
                    className={`flex-1 pb-2 text-sm font-medium transition-all ${authMode === 'login' ? 'text-stone-800 border-b-2 border-stone-800' : 'text-stone-400'}`}
                  >
                    Login
                  </button>
                  <button 
                    onClick={() => setAuthMode('signup')}
                    className={`flex-1 pb-2 text-sm font-medium transition-all ${authMode === 'signup' ? 'text-stone-800 border-b-2 border-stone-800' : 'text-stone-400'}`}
                  >
                    Sign Up
                  </button>
                </div>
                
                <AuthForm type={authMode} onSuccess={checkAuth} />
              </div>
            </motion.div>
          )}

          {view === 'list' && (
            <motion.div 
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-serif font-bold">Your Journal</h2>
                  <p className="text-stone-500">{entries.length} entries recorded</p>
                </div>
                <button 
                  onClick={() => {
                    setCurrentEntry({ title: '', content: '', date: new Date().toISOString().split('T')[0] });
                    setView('edit');
                  }}
                  className="flex items-center gap-2 bg-stone-800 text-white px-6 py-3 rounded-2xl font-medium hover:bg-stone-700 transition-all shadow-lg shadow-stone-200"
                >
                  <Plus size={20} /> New Entry
                </button>
              </div>

              {entries.length === 0 ? (
                <div className="text-center py-20 bg-stone-50/50 rounded-3xl border border-dashed border-stone-200">
                  <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
                    <Edit3 size={32} />
                  </div>
                  <h3 className="text-lg font-medium text-stone-600">No entries yet</h3>
                  <p className="text-stone-400">Start your journey by writing your first reflection.</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {entries.map((entry) => (
                    <motion.div 
                      key={entry.id}
                      layout
                      className="group bg-white p-6 rounded-3xl border border-stone-100 hover:border-stone-200 hover:shadow-md transition-all cursor-pointer relative"
                      onClick={() => {
                        setCurrentEntry(entry);
                        setView('edit');
                      }}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2 text-xs font-medium text-stone-400 uppercase tracking-wider">
                          <Calendar size={14} />
                          {new Date(entry.date).toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteEntry(entry.id);
                            }}
                            className="p-2 hover:bg-red-50 text-stone-400 hover:text-red-500 rounded-full transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                      <h3 className="text-xl font-serif font-bold mb-2 group-hover:text-stone-600 transition-colors">{entry.title}</h3>
                      <p className="text-stone-500 line-clamp-3 leading-relaxed">{entry.content}</p>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {view === 'edit' && (
            <motion.div 
              key="edit"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              <div className="flex items-center justify-between">
                <button 
                  onClick={() => setView('list')}
                  className="flex items-center gap-2 text-stone-500 hover:text-stone-800 transition-colors"
                >
                  <ChevronLeft size={20} /> Back to list
                </button>
                <button 
                  onClick={handleSaveEntry}
                  className="flex items-center gap-2 bg-stone-800 text-white px-6 py-2 rounded-xl font-medium hover:bg-stone-700 transition-all"
                >
                  <Save size={18} /> Save Entry
                </button>
              </div>

              <div className="space-y-6">
                <input
                  type="date"
                  value={currentEntry?.date || ''}
                  onChange={(e) => setCurrentEntry({ ...currentEntry, date: e.target.value })}
                  className="text-sm font-medium text-stone-400 bg-transparent border-none focus:ring-0 p-0"
                />
                <input
                  type="text"
                  placeholder="Entry Title"
                  value={currentEntry?.title || ''}
                  onChange={(e) => setCurrentEntry({ ...currentEntry, title: e.target.value })}
                  className="w-full text-4xl font-serif font-bold bg-transparent border-none focus:ring-0 p-0 placeholder:text-stone-200"
                />
                <textarea
                  placeholder="Write your thoughts here..."
                  value={currentEntry?.content || ''}
                  onChange={(e) => setCurrentEntry({ ...currentEntry, content: e.target.value })}
                  className="w-full min-h-[400px] text-lg leading-relaxed bg-transparent border-none focus:ring-0 p-0 placeholder:text-stone-200 resize-none"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-4xl mx-auto px-6 py-12 border-t border-stone-100 text-center">
        <p className="text-sm text-stone-400 font-serif italic">
          "The unexamined life is not worth living." — Socrates
        </p>
      </footer>
    </div>
  );
}
