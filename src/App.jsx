import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  LayoutDashboard, TrendingDown, TrendingUp, PlusCircle,
  Calendar, IndianRupee, Filter, PieChart as PieChartIcon, LogOut, Loader2
} from 'lucide-react';

// --- SUPABASE CONFIGURATION ---
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// --- AUTHENTICATION PAGE ---
function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/');
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage('Check your email for the confirmation link!');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 border border-slate-200">
        <div className="flex justify-center mb-6"><IndianRupee size={48} className="text-[#e67e22]" /></div>
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800">{isLogin ? 'Welcome Back' : 'Create an Account'}</h2>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm mb-4">{error}</div>}
        {message && <div className="bg-green-50 text-green-600 p-3 rounded-md text-sm mb-4">{message}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-md p-2 focus:ring-2 focus:ring-[#e67e22] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Password (min 6 chars)</label>
            <input type="password" required minLength="6" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-md p-2 focus:ring-2 focus:ring-[#e67e22] outline-none" />
          </div>
          <button type="submit" disabled={loading} className="w-full bg-[#2c3e50] text-white p-2 rounded-md hover:bg-slate-800 transition font-bold disabled:opacity-70">
            {loading ? 'Processing...' : (isLogin ? 'Log In' : 'Sign Up')}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-600">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setIsLogin(!isLogin)} className="text-[#e67e22] font-bold hover:underline">
            {isLogin ? 'Register' : 'Log In'}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- MAIN DASHBOARD COMPONENT ---
function BudgetApp({ user }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterYear, setFilterYear] = useState('All');
  const [filterMonth, setFilterMonth] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');

  const EXPENSE_CATEGORIES = ['Home', 'Transportation', 'Utilities', 'Food', 'Lending', 'Travel', 'Debt', 'Other'];
  const INCOME_CATEGORIES = ['Paycheck', 'Bonus', 'Savings', 'Other'];
  const COLORS = ['#2c3e50', '#e67e22', '#27ae60', '#e74c3c', '#8e44ad', '#f1c40f', '#16a085', '#95a5a6'];

  // Fetch data from Supabase
  useEffect(() => {
    fetchTransactions();
  }, [user]);

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
    } catch (err) {
      console.error("Error fetching transactions:", err.message);
    } finally {
      setLoading(false);
    }
  };

  const addTransaction = async (newTx) => {
    try {
      const docData = { ...newTx, user_id: user.id };
      const { data, error } = await supabase
        .from('transactions')
        .insert([docData])
        .select();

      if (error) throw error;
      if (data) {
        setTransactions([data[0], ...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)));
      }
    } catch (err) {
      console.error("Error adding transaction:", err.message);
      alert("Failed to add transaction. Check console.");
    }
  };

  const deleteTransaction = async (id) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setTransactions(transactions.filter(t => t.id !== id));
    } catch (err) { console.error("Error deleting:", err.message); }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);

  // Data processing
  const filteredData = useMemo(() => transactions.filter(t => {
    const d = new Date(t.date);
    return (filterYear === 'All' || d.getFullYear().toString() === filterYear) &&
      (filterMonth === 'All' || (d.getMonth() + 1).toString().padStart(2, '0') === filterMonth) &&
      (filterCategory === 'All' || t.category === filterCategory);
  }), [transactions, filterYear, filterMonth, filterCategory]);

  const kpis = useMemo(() => {
    let income = 0, expense = 0;
    filteredData.forEach(t => t.type === 'income' ? income += Number(t.amount) : expense += Number(t.amount));
    return { income, expense, balance: income - expense };
  }, [filteredData]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-[#e67e22]"><Loader2 className="animate-spin w-12 h-12" /></div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <nav className="bg-[#2c3e50] text-white p-4 shadow-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <IndianRupee className="text-[#e67e22] w-8 h-8" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">Budget Master</h1>
          </div>

          <div className="flex gap-2 bg-slate-800 p-1 rounded-lg">
            <button onClick={() => setActiveTab('dashboard')} className={`px-4 py-2 rounded-md text-sm font-medium ${activeTab === 'dashboard' ? 'bg-[#e67e22]' : 'hover:bg-slate-700'}`}>Dashboard</button>
            <button onClick={() => setActiveTab('income')} className={`px-4 py-2 rounded-md text-sm font-medium ${activeTab === 'income' ? 'bg-[#e67e22]' : 'hover:bg-slate-700'}`}>Income</button>
            <button onClick={() => setActiveTab('expenses')} className={`px-4 py-2 rounded-md text-sm font-medium ${activeTab === 'expenses' ? 'bg-[#e67e22]' : 'hover:bg-slate-700'}`}>Expenses</button>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <span className="hidden md:inline text-slate-300">{user.email}</span>
            <button onClick={handleLogout} className="flex items-center gap-1 text-red-400 hover:text-red-300">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-xl border border-slate-200"><p className="text-sm text-slate-500 uppercase">Net Balance</p><h2 className={`text-3xl font-bold ${kpis.balance >= 0 ? 'text-[#2c3e50]' : 'text-red-600'}`}>{formatCurrency(kpis.balance)}</h2></div>
              <div className="bg-white p-6 rounded-xl border border-slate-200"><p className="text-sm text-slate-500 uppercase">Total Income</p><h2 className="text-3xl font-bold text-green-600">{formatCurrency(kpis.income)}</h2></div>
              <div className="bg-white p-6 rounded-xl border border-slate-200"><p className="text-sm text-slate-500 uppercase">Total Expenses</p><h2 className="text-3xl font-bold text-red-600">{formatCurrency(kpis.expense)}</h2></div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500">
              Filters and Detailed Charts activate here when data is added.
            </div>
          </div>
        )}
        {activeTab === 'expenses' && <TransactionSheet type="expense" transactions={transactions} categories={EXPENSE_CATEGORIES} onAdd={addTransaction} onDelete={deleteTransaction} />}
        {activeTab === 'income' && <TransactionSheet type="income" transactions={transactions} categories={INCOME_CATEGORIES} onAdd={addTransaction} onDelete={deleteTransaction} />}
      </main>
    </div>
  );
}

// Transaction Tracker Component
function TransactionSheet({ type, transactions, categories, onAdd, onDelete }) {
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState(categories[0]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd({ type, amount: parseFloat(amount), description: desc, category: cat, date });
    setAmount(''); setDesc('');
  };

  const filteredTxs = transactions.filter(t => t.type === type);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-4">
        <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="border p-2 rounded focus:outline-none focus:ring-2 focus:ring-[#e67e22]" />
        <input type="text" required placeholder="Description" value={desc} onChange={e => setDesc(e.target.value)} className="border p-2 rounded sm:col-span-2 focus:outline-none focus:ring-2 focus:ring-[#e67e22]" />
        <select value={cat} onChange={e => setCat(e.target.value)} className="border p-2 rounded focus:outline-none focus:ring-2 focus:ring-[#e67e22]">{categories.map(c => <option key={c}>{c}</option>)}</select>
        <input type="number" step="0.01" required placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} className="border p-2 rounded focus:outline-none focus:ring-2 focus:ring-[#e67e22]" />
        <button className="bg-[#2c3e50] text-white p-2 rounded sm:col-span-5 font-bold hover:bg-slate-800 transition-colors">Add {type}</button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b">
            <tr><th className="p-4">Date</th><th className="p-4">Category</th><th className="p-4">Description</th><th className="p-4 text-right">Amount</th><th className="p-4 text-center">Action</th></tr>
          </thead>
          <tbody>
            {filteredTxs.length === 0 ? <tr><td colSpan="5" className="p-8 text-center text-slate-400">No entries found</td></tr> : null}
            {filteredTxs.map(t => (
              <tr key={t.id} className="border-b hover:bg-slate-50">
                <td className="p-4">{t.date}</td><td className="p-4">{t.category}</td><td className="p-4">{t.description}</td>
                <td className="p-4 text-right font-mono">₹{t.amount}</td>
                <td className="p-4 text-center"><button onClick={() => onDelete(t.id)} className="text-red-400 hover:text-red-600 font-bold">✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- APP ROUTER WRAPPER ---
export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    // Get the initial session state
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setCheckingAuth(false);
    });

    // Listen for auth changes (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (checkingAuth) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="animate-spin w-8 h-8 text-[#e67e22]" /></div>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <AuthPage />} />
        <Route path="/" element={user ? <BudgetApp user={user} /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}
