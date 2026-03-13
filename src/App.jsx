import React, { useState, useRef, useEffect } from 'react';
import { Phone, Mail, MapPin, Building2, User, Calendar, Clock, Plus, Search, CheckCircle2, Edit2, X, Save, Target, TrendingUp, Users, Activity, MessageSquare, Car, PhoneCall, Send, Map, Navigation, Copy, ExternalLink, Settings, Link2, Check, Download, Upload, Camera, DollarSign, BarChart3, Image, Award, Percent, Database, RefreshCw, Cloud, Loader, LogOut, Lock, Menu, ChevronLeft } from 'lucide-react';
// Supabase Configuration
const SUPABASE_URL = 'https://pnpthbmixkrhhxhbefke.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBucHRoYm1peGtyaGh4aGJlZmtlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk4MTY5MjQsImV4cCI6MjA4NTM5MjkyNH0.6r-vuZgHt0CmnbOHw1vQSpEiEr3rGnOokxpuBYFncqc';
// Google Places API Configuration
const GOOGLE_API_KEY = 'AIzaSyCmunucwAAXwCT64ToA1SntwMxip0h5u7E';
// Google Places Search Helper
const searchHotels = async (location, radius = 25000) => {
  try {
    const query = `hotels motels inns lodging in ${location}`;
    const apiUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&type=lodging&key=${GOOGLE_API_KEY}`;
    const res = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(apiUrl));
    const data = await res.json();
    if (data.status === 'OK') {
      return data.results || [];
    } else if (data.error_message) {
      throw new Error(data.error_message);
    } else {
      throw new Error('No results found');
    }
  } catch (err) {
    console.error('Search error:', err);
    throw err;
  }
};
// Get place details (phone, website, etc)
const getPlaceDetails = async (placeId) => {
  try {
    const apiUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,formatted_phone_number,website,address_components&key=${GOOGLE_API_KEY}`;
    const res = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(apiUrl));
    const data = await res.json();
    return data.result || {};
  } catch (err) {
    console.error('Details error:', err);
    return {};
  }
};
// Supabase Auth helper
const supabaseAuth = {
  async signIn(email, password) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error_description || data.error);
    return data;
  },
  async signOut(accessToken) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${accessToken}` }
    });
  },
  async getUser(accessToken) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': `Bearer ${accessToken}` }
    });
    if (!res.ok) return null;
    return res.json();
  }
};
// Supabase API helper
const createSupabaseClient = (accessToken) => ({
  async fetch(endpoint, options = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
      ...options,
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Prefer': options.method === 'POST' ? 'return=representation' : 'return=minimal',
        ...options.headers
      }
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  },
  async getLeads() { return this.fetch('leads?select=*,activities(*),monthly_revenue(*)&order=created_at.desc'); },
  async createLead(lead) { return this.fetch('leads', { method: 'POST', body: JSON.stringify(lead) }); },
  async updateLead(id, updates) { return this.fetch(`leads?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(updates) }); },
  async deleteLead(id) { return this.fetch(`leads?id=eq.${id}`, { method: 'DELETE' }); },
  async createActivity(activity) { return this.fetch('activities', { method: 'POST', body: JSON.stringify(activity) }); },
  async createRevenue(revenue) { return this.fetch('monthly_revenue', { method: 'POST', body: JSON.stringify(revenue) }); },
  async getSettings() { const data = await this.fetch('settings?id=eq.1'); return data?.[0] || { daily_target: 20, commission_rate: 10, todays_calls: 0 }; },
  async updateSettings(updates) { return this.fetch('settings?id=eq.1', { method: 'PATCH', body: JSON.stringify(updates) }); }
});
const dbToApp = (lead) => ({
  id: lead.id, hotelName: lead.hotel_name, address: lead.address || '', city: lead.city || '', state: lead.state || 'NJ',
  contactName: lead.contact_name || '', role: lead.role || '', phone: lead.phone || '', email: lead.email || '',
  notes: lead.notes || '', stage: lead.stage || 'new', nextFollowUp: lead.next_follow_up, visitTime: lead.visit_time || null, commissionRate: lead.commission_rate || 10,
  assignedTo: lead.assigned_to || null,
  activities: (lead.activities || []).map(a => ({ id: a.id, type: a.type, outcome: a.outcome || '', notes: a.notes || '', date: a.date })),
  monthlyRevenue: (lead.monthly_revenue || []).map(r => ({ id: r.id, month: r.month, amount: parseFloat(r.amount) }))
});
const appToDb = (lead) => ({
  hotel_name: lead.hotelName, address: lead.address, city: lead.city, state: lead.state, contact_name: lead.contactName,
  role: lead.role, phone: lead.phone, email: lead.email, notes: lead.notes, stage: lead.stage,
  next_follow_up: lead.nextFollowUp || null, visit_time: lead.visitTime || null, commission_rate: lead.commissionRate,
  assigned_to: lead.assignedTo || null
});
const stages = [
  { id: 'new', label: 'New', color: '#6366f1', bg: '#eef2ff' },
  { id: 'contacted', label: 'Contacted', color: '#8b5cf6', bg: '#f5f3ff' },
  { id: 'interested', label: 'Interested', color: '#f59e0b', bg: '#fffbeb' },
  { id: 'pilot_proposed', label: 'Pilot Proposed', color: '#3b82f6', bg: '#eff6ff' },
  { id: 'pilot_active', label: 'Pilot Active', color: '#10b981', bg: '#ecfdf5' },
  { id: 'negotiating', label: 'Negotiating', color: '#ec4899', bg: '#fdf2f8' },
  { id: 'closed_won', label: 'Closed Won', color: '#059669', bg: '#d1fae5' },
  { id: 'closed_lost', label: 'Closed Lost', color: '#6b7280', bg: '#f3f4f6' },
  { id: 'not_now', label: 'Not Now', color: '#9ca3af', bg: '#f9fafb' }
];
const teamMembers = [
  { id: 'gael', name: 'Gael Shim', role: 'Sales Director', phone: '201-540-6096', address: '1590 Anderson Ave, Fort Lee, NJ 07024' },
  { id: 'martin', name: 'Martin Jacob', role: 'General Manager', phone: '201-540-6096', address: '951 Westgate Dr S, Fort Lee, NJ 07024' }
];
const emailTemplates = [
  { id: 'initial', name: 'Initial', subject: 'Complimentary Medfill Pilot for {{hotel}} Guests', body: `Hello {{contact}},\n\nMy name is {{sender}} from Medfill. We provide smart vending machines with OTC medications for hotels.\n\nWe offer a complimentary 60-90 day pilot program with no cost or commitment.\n\nI'd love to discuss details whenever convenient.\n\nBest regards,\n{{sender}}\n{{senderRole}}\nMedfill | Fort Lee, NJ\n{{senderPhone}}` },
  { id: 'followup1', name: 'Follow-up 1', subject: 'Following up: Medfill Pilot for {{hotel}}', body: `Hi {{contact}},\n\nI wanted to follow up on my previous email about Medfill's pilot program.\n\nWould you have 10 minutes this week to discuss?\n\nBest regards,\n{{sender}}\n{{senderPhone}}` },
  { id: 'followup2', name: 'Follow-up 2', subject: 'Quick question about {{hotel}}', body: `Hi {{contact}},\n\nI've reached out a couple times about our vending program.\n\nIf now isn't the right time, just let me know.\n\nThanks,\n{{sender}}\n{{senderPhone}}` }
];
const getHotelLabel = (reviewCount, rating) => {
  if (reviewCount >= 500 && rating >= 4) return { label: 'Hot', color: '#ef4444', bg: 'rgba(239,68,68,0.2)' };
  if (reviewCount >= 200) return { label: 'High Volume', color: '#f97316', bg: 'rgba(249,115,22,0.2)' };
  if (reviewCount >= 50) return { label: 'Medium', color: '#eab308', bg: 'rgba(234,179,8,0.2)' };
  return { label: 'Small', color: '#22c55e', bg: 'rgba(34,197,94,0.2)' };
};
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
};
// Login Component
function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handleLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    setError('');
    try {
      const data = await supabaseAuth.signIn(email, password);
      localStorage.setItem('medfill_token', data.access_token);
      localStorage.setItem('medfill_user', JSON.stringify(data.user));
      onLogin(data.access_token, data.user);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif', padding: '20px' }}>
      <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '360px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontWeight: '700', color: 'white', fontSize: '22px' }}>M</div>
          <h1 style={{ color: '#e2e8f0', fontSize: '20px', fontWeight: '700', marginBottom: '4px' }}>Medfill CRM</h1>
          <p style={{ color: '#64748b', fontSize: '13px' }}>Sign in to your account</p>
        </div>
        <div>
          {error && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '10px', marginBottom: '12px', color: '#fca5a5', fontSize: '12px' }}>{error}</div>}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '11px', fontWeight: '500', marginBottom: '4px' }}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#e2e8f0', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} placeholder="you@example.com"/>
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', color: '#94a3b8', fontSize: '11px', fontWeight: '500', marginBottom: '4px' }}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleLogin()} style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#e2e8f0', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} placeholder="••••••••"/>
          </div>
          <button onClick={handleLogin} disabled={loading} style={{ width: '100%', padding: '12px', background: loading ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', fontSize: '14px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            {loading ? <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }}/> Signing in...</> : <><Lock size={16}/> Sign In</>}
          </button>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
// Main App
export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  useEffect(() => {
    const savedToken = localStorage.getItem('medfill_token');
    const savedUser = localStorage.getItem('medfill_user');
    if (savedToken && savedUser) {
      supabaseAuth.getUser(savedToken).then(user => {
        if (user) { setToken(savedToken); setUser(JSON.parse(savedUser)); }
        else { localStorage.removeItem('medfill_token'); localStorage.removeItem('medfill_user'); }
        setCheckingAuth(false);
      });
    } else { setCheckingAuth(false); }
  }, []);
  const handleLogin = (accessToken, userData) => { setToken(accessToken); setUser(userData); };
  const handleLogout = async () => {
    if (token) await supabaseAuth.signOut(token);
    localStorage.removeItem('medfill_token'); localStorage.removeItem('medfill_user');
    setToken(null); setUser(null);
  };
  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#e2e8f0', fontFamily: 'system-ui' }}>
        <Loader size={36} style={{ animation: 'spin 1s linear infinite', color: '#10b981' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }
  if (!token || !user) return <LoginScreen onLogin={handleLogin} />;
  return <MedfillCRM token={token} user={user} onLogout={handleLogout} />;
}
// CRM Component
function MedfillCRM({ token, user, onLogout }) {
  const supabase = createSupabaseClient(token);
  const isMobile = useIsMobile();
  
  const [leads, setLeads] = useState([]);
  const [settings, setSettings] = useState({ daily_target: 20, commission_rate: 10, todays_calls: 0 });
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState('syncing');
  
  const [view, setView] = useState('pipeline');
  const [selectedLead, setSelectedLead] = useState(null);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('all');
  const [selectedForRoute, setSelectedForRoute] = useState([]);
  const [routePerson, setRoutePerson] = useState(teamMembers[0]);
  const [showMenu, setShowMenu] = useState(false);
  useEffect(() => { loadData(); }, []);
  const loadData = async () => {
    try {
      setLoading(true); setSyncStatus('syncing');
      const [leadsData, settingsData] = await Promise.all([supabase.getLeads(), supabase.getSettings()]);
      setLeads((leadsData || []).map(dbToApp));
      const today = new Date().toISOString().split('T')[0];
      if (settingsData.last_call_date !== today) {
        settingsData.todays_calls = 0; settingsData.last_call_date = today;
        await supabase.updateSettings({ todays_calls: 0, last_call_date: today });
      }
      setSettings(settingsData); setSyncStatus('connected');
    } catch (err) { console.error('Failed to load:', err); setSyncStatus('error'); }
    finally { setLoading(false); }
  };
  const filtered = leads.filter(l => {
    const matchSearch = l.hotelName.toLowerCase().includes(search.toLowerCase()) || l.contactName.toLowerCase().includes(search.toLowerCase()) || l.city.toLowerCase().includes(search.toLowerCase());
    const matchStage = filterStage === 'all' || l.stage === filterStage;
    return matchSearch && matchStage;
  });
  const todayFollowUps = leads.filter(l => l.nextFollowUp && l.nextFollowUp <= new Date().toISOString().split('T')[0]);
  const stats = { total: leads.length, active: leads.filter(l => !['closed_won', 'closed_lost'].includes(l.stage)).length, interested: leads.filter(l => l.stage === 'interested').length, won: leads.filter(l => l.stage === 'closed_won').length };
  const revenue = leads.filter(l => l.stage === 'closed_won').reduce((sum, l) => sum + (l.monthlyRevenue[l.monthlyRevenue.length - 1]?.amount || 0), 0);
  const updateLead = async (updated) => {
    try { setSyncStatus('syncing'); await supabase.updateLead(updated.id, appToDb(updated)); setLeads(leads.map(l => l.id === updated.id ? updated : l)); if (selectedLead?.id === updated.id) setSelectedLead(updated); setSyncStatus('connected'); }
    catch (err) { console.error('Failed:', err); setSyncStatus('error'); }
  };
  const addLead = async (data) => {
    try { setSyncStatus('syncing'); const dbLead = appToDb({ ...data, stage: 'new', commissionRate: settings.commission_rate }); const [created] = await supabase.createLead(dbLead); setLeads([{ ...data, id: created.id, activities: [], monthlyRevenue: [], stage: 'new', commissionRate: settings.commission_rate }, ...leads]); setModal(null); setSyncStatus('connected'); }
    catch (err) { console.error('Failed:', err); setSyncStatus('error'); }
  };
  const deleteLead = async (leadId) => {
    if (!window.confirm('Delete this lead?')) return;
    try { setSyncStatus('syncing'); await supabase.deleteLead(leadId); setLeads(leads.filter(l => l.id !== leadId)); setSelectedLead(null); setSyncStatus('connected'); }
    catch (err) { console.error('Failed:', err); setSyncStatus('error'); }
  };
  const addLeads = async (newLeads) => {
    try { setSyncStatus('syncing'); for (const lead of newLeads) { const [created] = await supabase.createLead(appToDb({ ...lead, stage: 'new', commissionRate: settings.commission_rate })); lead.id = created.id; lead.activities = []; lead.monthlyRevenue = []; lead.stage = 'new'; } setLeads([...newLeads, ...leads]); setModal(null); setSyncStatus('connected'); }
    catch (err) { console.error('Failed:', err); setSyncStatus('error'); }
  };
  const addActivity = async (leadId, activity) => {
    try {
      setSyncStatus('syncing');
      const [created] = await supabase.createActivity({ lead_id: leadId, type: activity.type, outcome: activity.outcome, notes: activity.notes, date: new Date().toISOString().split('T')[0] });
      const lead = leads.find(l => l.id === leadId);
      const updatedLead = { ...lead, activities: [...lead.activities, { id: created.id, ...activity, date: new Date().toISOString().split('T')[0] }], nextFollowUp: activity.followUpDate || lead.nextFollowUp };
      if (activity.followUpDate) await supabase.updateLead(leadId, { next_follow_up: activity.followUpDate });
      setLeads(leads.map(l => l.id === leadId ? updatedLead : l));
      if (selectedLead?.id === leadId) setSelectedLead(updatedLead);
      if (activity.type === 'call') { const newCalls = settings.todays_calls + 1; await supabase.updateSettings({ todays_calls: newCalls }); setSettings(s => ({ ...s, todays_calls: newCalls })); }
      setModal(null); setSyncStatus('connected');
    } catch (err) { console.error('Failed:', err); setSyncStatus('error'); }
  };
  const addRevenue = async (leadId, month, amount) => {
    try { setSyncStatus('syncing'); const [created] = await supabase.createRevenue({ lead_id: leadId, month, amount: parseFloat(amount) }); const lead = leads.find(l => l.id === leadId); const updatedLead = { ...lead, monthlyRevenue: [...lead.monthlyRevenue, { id: created.id, month, amount: parseFloat(amount) }] }; setLeads(leads.map(l => l.id === leadId ? updatedLead : l)); if (selectedLead?.id === leadId) setSelectedLead(updatedLead); setModal(null); setSyncStatus('connected'); }
    catch (err) { console.error('Failed:', err); setSyncStatus('error'); }
  };
  const updateSettings = async (updates) => { try { await supabase.updateSettings(updates); setSettings(s => ({ ...s, ...updates })); } catch (err) { console.error('Failed:', err); } };
  const openMaps = () => {
    const selectedLeads = leads.filter(l => selectedForRoute.includes(l.id));
    if (!selectedLeads.length) return;
    const homeAddress = encodeURIComponent(routePerson.address);
    const destinations = selectedLeads.map(l => encodeURIComponent(`${l.address}, ${l.city}, ${l.state}`));
    const waypointsStr = destinations.join('/');
    window.open(`https://www.google.com/maps/dir/${homeAddress}/${waypointsStr}/${homeAddress}`, '_blank');
  };
  const exportCSV = () => {
    const rows = [['Hotel', 'Contact', 'Role', 'Phone', 'Email', 'City', 'Stage', 'Notes'].join(',')];
    filtered.forEach(l => rows.push([l.hotelName, l.contactName, l.role, l.phone, l.email, l.city, l.stage, l.notes].map(v => `"${v || ''}"`).join(',')));
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'medfill_leads.csv'; a.click();
  };
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '12px', color: '#e2e8f0', fontFamily: 'system-ui' }}>
        <Loader size={36} style={{ animation: 'spin 1s linear infinite', color: '#10b981' }} />
        <div style={{ fontSize: '16px', fontWeight: '600' }}>Loading...</div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', fontFamily: 'system-ui, sans-serif', color: '#e2e8f0' }}>
      {/* Header */}
      <header style={{ background: 'rgba(15,23,42,0.95)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: isMobile ? '10px 12px' : '10px 16px', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '32px', height: '32px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', color: 'white', fontSize: '14px' }}>M</div>
            {!isMobile && <span style={{ fontSize: '16px', fontWeight: '600' }}>Medfill CRM</span>}
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '3px 6px', background: syncStatus === 'connected' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)', borderRadius: '4px', fontSize: '10px', color: syncStatus === 'connected' ? '#10b981' : '#f59e0b' }}>
              <Cloud size={10}/>{syncStatus === 'connected' ? 'Synced' : 'Syncing'}
            </div>
          </div>
          {!isMobile && (
            <nav style={{ display: 'flex', gap: '2px' }}>
              {['pipeline', 'list', 'find', 'schedule', 'map', 'accounts', 'reports'].map(v => (
                <button key={v} onClick={() => { setView(v); setSelectedLead(null); }} style={{ padding: '6px 10px', background: view === v ? 'rgba(16,185,129,0.2)' : 'transparent', border: view === v ? '1px solid rgba(16,185,129,0.3)' : '1px solid transparent', borderRadius: '5px', color: view === v ? '#10b981' : '#94a3b8', cursor: 'pointer', fontSize: '12px', fontWeight: '500', textTransform: 'capitalize' }}>{v === 'find' ? '🔍 Find' : v === 'schedule' ? '📅 Schedule' : v}</button>
              ))}
            </nav>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '6px', padding: '4px 8px', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', fontWeight: '600' }}><span style={{ color: settings.todays_calls >= settings.daily_target ? '#10b981' : '#f59e0b' }}>{settings.todays_calls}</span>/{settings.daily_target}</div>
              {!isMobile && <div style={{ fontSize: '9px', color: '#64748b' }}>Calls</div>}
            </div>
            <button onClick={() => setModal('add')} style={{ padding: '6px 10px', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '5px', color: 'white', cursor: 'pointer', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}><Plus size={14}/>{!isMobile && 'Add'}</button>
            {isMobile ? (
              <button onClick={() => setShowMenu(!showMenu)} style={{ padding: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', color: '#94a3b8', cursor: 'pointer' }}><Menu size={18}/></button>
            ) : (
              <>
                <button onClick={() => setModal('import')} style={{ padding: '6px 8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', color: '#94a3b8', cursor: 'pointer', fontSize: '11px' }}><Upload size={14}/></button>
                <button onClick={() => setModal('settings')} style={{ padding: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', color: '#94a3b8', cursor: 'pointer' }}><Settings size={14}/></button>
                <button onClick={onLogout} style={{ padding: '6px 8px', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '5px', color: '#f87171', cursor: 'pointer', fontSize: '11px' }}><LogOut size={14}/></button>
              </>
            )}
          </div>
        </div>
        {isMobile && (
          <nav style={{ display: 'flex', gap: '4px', marginTop: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            {['pipeline', 'list', 'find', 'schedule', 'map', 'accounts', 'reports'].map(v => (
              <button key={v} onClick={() => { setView(v); setSelectedLead(null); }} style={{ padding: '6px 12px', background: view === v ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.03)', border: view === v ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.05)', borderRadius: '5px', color: view === v ? '#10b981' : '#94a3b8', cursor: 'pointer', fontSize: '11px', fontWeight: '500', textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{v === 'find' ? '🔍 Find' : v === 'schedule' ? '📅' : v}</button>
            ))}
          </nav>
        )}
        {isMobile && showMenu && (
          <div style={{ position: 'absolute', top: '100%', right: '12px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '140px', zIndex: 200 }}>
            <button onClick={() => { setModal('import'); setShowMenu(false); }} style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '6px', color: '#e2e8f0', cursor: 'pointer', fontSize: '13px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}><Upload size={16}/>Import</button>
            <button onClick={() => { setModal('scan'); setShowMenu(false); }} style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '6px', color: '#e2e8f0', cursor: 'pointer', fontSize: '13px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}><Camera size={16}/>Scan Card</button>
            <button onClick={() => { setModal('settings'); setShowMenu(false); }} style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '6px', color: '#e2e8f0', cursor: 'pointer', fontSize: '13px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}><Settings size={16}/>Settings</button>
            <button onClick={() => { exportCSV(); setShowMenu(false); }} style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '6px', color: '#e2e8f0', cursor: 'pointer', fontSize: '13px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}><Download size={16}/>Export</button>
            <button onClick={() => { onLogout(); setShowMenu(false); }} style={{ padding: '10px', background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: '6px', color: '#f87171', cursor: 'pointer', fontSize: '13px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}><LogOut size={16}/>Logout</button>
          </div>
        )}
      </header>
      <main style={{ padding: isMobile ? '12px' : '16px', maxWidth: '100%', overflow: 'hidden' }}>
        {/* Stats */}
        {!selectedLead && view !== 'reports' && view !== 'accounts' && (
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : 'repeat(5, 1fr)', gap: '8px', marginBottom: '12px' }}>
            {[{ l: 'Total', v: stats.total, c: '#6366f1' }, { l: 'Active', v: stats.active, c: '#8b5cf6' }, { l: 'Interested', v: stats.interested, c: '#f59e0b' }, ...(!isMobile ? [{ l: 'Won', v: stats.won, c: '#10b981' }, { l: 'Follow-ups', v: todayFollowUps.length, c: '#ef4444' }] : [])].map((s, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontSize: '18px', fontWeight: '700', color: s.c }}>{s.v}</div>
                <div style={{ fontSize: '10px', color: '#64748b' }}>{s.l}</div>
              </div>
            ))}
          </div>
        )}
        {/* Search */}
        {!selectedLead && (view === 'pipeline' || view === 'list') && (
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '8px 10px' }}>
              <Search size={14} style={{ color: '#64748b' }}/>
              <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#e2e8f0', fontSize: '13px', minWidth: 0 }}/>
            </div>
            {!isMobile && (
              <>
                <select value={filterStage} onChange={e => setFilterStage(e.target.value)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '8px', color: '#e2e8f0', fontSize: '12px', cursor: 'pointer' }}>
                  <option value="all">All</option>
                  {stages.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <button onClick={loadData} style={{ padding: '8px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer' }}><RefreshCw size={14}/></button>
              </>
            )}
          </div>
        )}
        {/* Pipeline View */}
        {view === 'pipeline' && !selectedLead && (
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px' }}>
            {stages.filter(s => !['closed_lost', 'not_now'].includes(s.id)).map(stage => {
              const stageLeads = filtered.filter(l => l.stage === stage.id);
              return (
                <div key={stage.id} style={{ minWidth: isMobile ? '200px' : '220px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <div style={{ width: '6px', height: '6px', background: stage.color, borderRadius: '2px' }}/>
                      <span style={{ fontWeight: '600', fontSize: '11px' }}>{stage.label}</span>
                    </div>
                    <span style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 5px', borderRadius: '6px', fontSize: '9px' }}>{stageLeads.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {stageLeads.map(lead => {
                      const hasEmailed = lead.activities?.some(a => a.type === 'email');
                      return (
                        <div key={lead.id} onClick={() => setSelectedLead(lead)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '8px', cursor: 'pointer' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2px' }}>
                            <div style={{ fontWeight: '600', fontSize: '11px' }}>{lead.hotelName}</div>
                            <div style={{ display: 'flex', gap: '3px' }}>
                              {hasEmailed && (<span style={{ padding: '1px 5px', background: 'rgba(234,179,8,0.2)', color: '#fcd34d', borderRadius: '3px', fontSize: '8px', fontWeight: '600' }}>✉️</span>)}
                              {lead.assignedTo && (<span style={{ padding: '1px 5px', background: lead.assignedTo === 'gael' ? 'rgba(59,130,246,0.2)' : 'rgba(168,85,247,0.2)', color: lead.assignedTo === 'gael' ? '#60a5fa' : '#c084fc', borderRadius: '3px', fontSize: '8px', fontWeight: '600' }}>{lead.assignedTo === 'gael' ? 'G' : 'M'}</span>)}
                            </div>
                          </div>
                          <div style={{ fontSize: '10px', color: '#94a3b8' }}>{lead.city}</div>
                          <div style={{ fontSize: '9px', color: '#64748b' }}>{lead.contactName}</div>
                          {lead.nextFollowUp && <div style={{ marginTop: '4px', padding: '2px 4px', background: new Date(lead.nextFollowUp) <= new Date() ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)', borderRadius: '3px', fontSize: '8px', color: new Date(lead.nextFollowUp) <= new Date() ? '#fca5a5' : '#fcd34d', display: 'inline-block' }}>📅 {lead.nextFollowUp}</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {/* List View */}
        {view === 'list' && !selectedLead && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {filtered.map(lead => {
              const stage = stages.find(s => s.id === lead.stage);
              return (
                <div key={lead.id} onClick={() => setSelectedLead(lead)} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontWeight: '600', fontSize: '13px' }}>{lead.hotelName}</span>
                      {lead.assignedTo && (<span style={{ padding: '2px 6px', background: lead.assignedTo === 'gael' ? 'rgba(59,130,246,0.2)' : 'rgba(168,85,247,0.2)', color: lead.assignedTo === 'gael' ? '#60a5fa' : '#c084fc', borderRadius: '4px', fontSize: '9px', fontWeight: '600' }}>{lead.assignedTo === 'gael' ? 'Gael' : 'Martin'}</span>)}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{lead.contactName} • {lead.city}</div>
                  </div>
                  <span style={{ padding: '3px 8px', background: stage?.bg, color: stage?.color, borderRadius: '8px', fontSize: '10px', fontWeight: '600' }}>{stage?.label}</span>
                </div>
              );
            })}
          </div>
        )}
        {/* Find Leads View */}
        {view === 'find' && !selectedLead && (<FindLeadsView onAddLead={addLead} existingLeads={leads} isMobile={isMobile}/>)}
        {/* Schedule View */}
        {view === 'schedule' && !selectedLead && (<ScheduleView leads={leads} onUpdateLead={updateLead} isMobile={isMobile}/>)}
        {/* Map View */}
        {view === 'map' && !selectedLead && (
          <div>
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '16px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}><Map size={20} style={{ color: '#10b981' }}/><h3 style={{ fontSize: '14px', fontWeight: '600' }}>Smart Route Planner</h3></div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', color: '#94a3b8', marginBottom: '6px' }}>Starting From:</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {teamMembers.map(m => (
                    <button key={m.id} onClick={() => setRoutePerson(m)} style={{ flex: 1, padding: '10px', background: routePerson.id === m.id ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.05)', border: routePerson.id === m.id ? '2px solid #6366f1' : '2px solid transparent', borderRadius: '8px', cursor: 'pointer', textAlign: 'left' }}>
                      <div style={{ fontWeight: '600', fontSize: '12px', color: routePerson.id === m.id ? '#a5b4fc' : '#e2e8f0' }}>{m.name}</div>
                      <div style={{ fontSize: '9px', color: '#64748b', marginTop: '2px' }}>{m.address.split(',')[0]}</div>
                    </button>
                  ))}
                </div>
              </div>
              {selectedForRoute.length > 0 && (
                <button onClick={openMaps} style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontWeight: '600', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><Navigation size={16}/>Open Optimized Route ({selectedForRoute.length} stops)</button>
              )}
              {selectedForRoute.length === 0 && (<div style={{ textAlign: 'center', padding: '12px', color: '#64748b', fontSize: '12px' }}>Select hotels below to plan your route</div>)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>Available Leads ({filtered.filter(l => !['closed_lost'].includes(l.stage)).length})</span>
              {selectedForRoute.length > 0 && (<button onClick={() => setSelectedForRoute([])} style={{ fontSize: '11px', color: '#f87171', background: 'none', border: 'none', cursor: 'pointer' }}>Clear All</button>)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {filtered.filter(l => !['closed_lost'].includes(l.stage)).map((lead, idx) => (
                <div key={lead.id} onClick={() => setSelectedForRoute(p => p.includes(lead.id) ? p.filter(i => i !== lead.id) : [...p, lead.id])} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: selectedForRoute.includes(lead.id) ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)', border: selectedForRoute.includes(lead.id) ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', cursor: 'pointer' }}>
                  <div style={{ width: '22px', height: '22px', borderRadius: '6px', border: selectedForRoute.includes(lead.id) ? 'none' : '2px solid rgba(255,255,255,0.2)', background: selectedForRoute.includes(lead.id) ? '#10b981' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: '600', color: 'white' }}>{selectedForRoute.includes(lead.id) ? (selectedForRoute.indexOf(lead.id) + 1) : ''}</div>
                  <div style={{ flex: 1 }}><div style={{ fontWeight: '600', fontSize: '12px' }}>{lead.hotelName}</div><div style={{ fontSize: '10px', color: '#64748b' }}>{lead.address}, {lead.city}</div></div>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>{lead.city}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Accounts View */}
        {view === 'accounts' && !selectedLead && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '12px' }}>
              {[{ l: 'Revenue', v: `$${revenue}`, c: '#10b981' }, { l: 'Commission', v: `$${(revenue * settings.commission_rate / 100).toFixed(0)}`, c: '#a78bfa' }].map((s, i) => (
                <div key={i} style={{ background: `${s.c}15`, border: `1px solid ${s.c}30`, borderRadius: '8px', padding: '14px' }}>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>{s.l}</div>
                  <div style={{ fontSize: '20px', fontWeight: '700', color: s.c }}>{s.v}</div>
                </div>
              ))}
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '10px' }}>Active Accounts</h3>
              {leads.filter(l => l.stage === 'closed_won' || l.stage === 'pilot_active').length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: '#64748b', fontSize: '12px' }}>No active accounts yet</div>
              ) : (
                leads.filter(l => l.stage === 'closed_won' || l.stage === 'pilot_active').map(lead => (
                  <div key={lead.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', marginBottom: '6px' }}>
                    <div><div style={{ fontWeight: '600', fontSize: '12px' }}>{lead.hotelName}</div><div style={{ fontSize: '10px', color: '#64748b' }}>{lead.contactName}</div></div>
                    <button onClick={() => { setSelectedLead(lead); setModal('revenue'); }} style={{ padding: '5px 8px', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '5px', color: '#10b981', cursor: 'pointer', fontSize: '10px' }}>+ Rev</button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        {/* Reports View */}
        {view === 'reports' && !selectedLead && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '12px' }}>
              {[{ l: 'Conversion', v: `${stats.total > 0 ? ((stats.won / stats.total) * 100).toFixed(0) : 0}%` }, { l: 'Activities', v: leads.reduce((s, l) => s + l.activities.length, 0) }, { l: 'Pipeline', v: stats.active }, { l: 'Won', v: stats.won }].map((s, i) => (
                <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>{s.l}</div>
                  <div style={{ fontSize: '20px', fontWeight: '700' }}>{s.v}</div>
                </div>
              ))}
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '12px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '600', marginBottom: '10px' }}>By Stage</h3>
              {stages.map(s => {
                const count = leads.filter(l => l.stage === s.id).length;
                if (count === 0) return null;
                return (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <div style={{ width: '6px', height: '6px', background: s.color, borderRadius: '2px' }}/>
                    <span style={{ flex: 1, fontSize: '11px' }}>{s.label}</span>
                    <span style={{ fontWeight: '600', fontSize: '11px' }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* Lead Detail */}
        {selectedLead && (
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <button onClick={() => setSelectedLead(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '11px', padding: 0, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}><ChevronLeft size={14}/>Back</button>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '2px' }}>{selectedLead.hotelName}</h2>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>{selectedLead.city}, {selectedLead.state}</div>
                </div>
                <select value={selectedLead.stage} onChange={e => updateLead({ ...selectedLead, stage: e.target.value })} style={{ padding: '4px 8px', background: stages.find(s => s.id === selectedLead.stage)?.bg, border: 'none', borderRadius: '5px', color: stages.find(s => s.id === selectedLead.stage)?.color, fontWeight: '600', fontSize: '10px', cursor: 'pointer' }}>
                  {stages.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
            </div>
            <div style={{ padding: '12px' }}>
              {/* Assigned To Selector */}
              <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '10px', marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '10px', color: '#64748b', marginBottom: '6px' }}>ASSIGNED TO</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {teamMembers.map(m => (
                    <button key={m.id} onClick={() => updateLead({ ...selectedLead, assignedTo: m.id })} style={{ flex: 1, padding: '8px', background: selectedLead.assignedTo === m.id ? (m.id === 'gael' ? 'rgba(59,130,246,0.2)' : 'rgba(168,85,247,0.2)') : 'rgba(255,255,255,0.05)', border: selectedLead.assignedTo === m.id ? (m.id === 'gael' ? '2px solid #3b82f6' : '2px solid #a855f7') : '2px solid transparent', borderRadius: '6px', cursor: 'pointer', textAlign: 'center' }}>
                      <div style={{ fontWeight: '600', fontSize: '11px', color: selectedLead.assignedTo === m.id ? (m.id === 'gael' ? '#60a5fa' : '#c084fc') : '#94a3b8' }}>{m.name.split(' ')[0]}</div>
                    </button>
                  ))}
                  <button onClick={() => updateLead({ ...selectedLead, assignedTo: null })} style={{ padding: '8px 12px', background: !selectedLead.assignedTo ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.05)', border: !selectedLead.assignedTo ? '2px solid #64748b' : '2px solid transparent', borderRadius: '6px', cursor: 'pointer', color: '#64748b', fontSize: '11px' }}>None</button>
                </div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '14px' }}>{selectedLead.contactName?.charAt(0)}</div>
                  <div><div style={{ fontWeight: '600', fontSize: '13px' }}>{selectedLead.contactName}</div><div style={{ fontSize: '10px', color: '#64748b' }}>{selectedLead.role}</div></div>
                </div>
                <a href={`tel:${selectedLead.phone}`} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#60a5fa', textDecoration: 'none', fontSize: '12px', marginBottom: '4px' }}><Phone size={12}/>{selectedLead.phone}</a>
                <a href={`mailto:${selectedLead.email}`} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a78bfa', textDecoration: 'none', fontSize: '12px' }}><Mail size={12}/>{selectedLead.email}</a>
                {selectedLead.notes && <div style={{ marginTop: '8px', padding: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '5px', fontSize: '11px' }}>{selectedLead.notes}</div>}
                {selectedLead.nextFollowUp && <div style={{ marginTop: '6px', padding: '4px 8px', background: new Date(selectedLead.nextFollowUp) <= new Date() ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', borderRadius: '5px', fontSize: '10px', display: 'inline-block' }}>📅 {selectedLead.nextFollowUp}</div>}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '12px' }}>
                <a href={`tel:${selectedLead.phone}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '10px', background: 'rgba(59,130,246,0.2)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '6px', color: '#60a5fa', textDecoration: 'none', fontWeight: '600', fontSize: '11px' }}><Phone size={14}/>Call</a>
                <button onClick={() => setModal('email')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '10px', background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '6px', color: '#a78bfa', cursor: 'pointer', fontWeight: '600', fontSize: '11px' }}><Mail size={14}/>Email</button>
                <button onClick={() => setModal('activity')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', padding: '10px', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', color: '#10b981', cursor: 'pointer', fontWeight: '600', fontSize: '11px' }}><Plus size={14}/>Log</button>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '12px' }}>
                <h3 style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', marginBottom: '8px' }}>ACTIVITY</h3>
                {selectedLead.activities.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '16px', color: '#64748b', fontSize: '11px' }}>No activities</div>
                ) : (
                  selectedLead.activities.slice().reverse().slice(0, 5).map(a => (
                    <div key={a.id} style={{ display: 'flex', gap: '8px', paddingBottom: '8px', marginBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ width: '24px', height: '24px', background: 'rgba(99,102,241,0.2)', borderRadius: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Activity size={12} style={{ color: '#818cf8' }}/></div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontWeight: '600', fontSize: '11px', textTransform: 'capitalize' }}>{a.type}</span><span style={{ fontSize: '9px', color: '#64748b' }}>{a.date}</span></div>
                        {a.outcome && <div style={{ fontSize: '9px', color: '#94a3b8' }}>{a.outcome}</div>}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <button onClick={() => deleteLead(selectedLead.id)} style={{ width: '100%', marginTop: '12px', padding: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '6px', color: '#f87171', cursor: 'pointer', fontSize: '11px' }}>Delete Lead</button>
            </div>
          </div>
        )}
      </main>
      {/* Modals */}
      {modal === 'add' && <AddLeadModal onClose={() => setModal(null)} onAdd={addLead} isMobile={isMobile}/>}
      {modal === 'activity' && selectedLead && <ActivityModal lead={selectedLead} onClose={() => setModal(null)} onAdd={a => addActivity(selectedLead.id, a)} isMobile={isMobile}/>}
      {modal === 'email' && selectedLead && <EmailModal lead={selectedLead} templates={emailTemplates} onClose={() => setModal(null)} onSend={d => addActivity(selectedLead.id, { type: 'email', outcome: 'Sent', notes: d.subject })} isMobile={isMobile}/>}
      {modal === 'import' && <ImportModal onClose={() => setModal(null)} onImport={addLeads} isMobile={isMobile}/>}
      {modal === 'scan' && <ScanModal onClose={() => setModal(null)} onAdd={addLead} isMobile={isMobile}/>}
      {modal === 'revenue' && selectedLead && <RevenueModal lead={selectedLead} onClose={() => setModal(null)} onAdd={(m, a) => addRevenue(selectedLead.id, m, a)} isMobile={isMobile}/>}
      {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} settings={settings} updateSettings={updateSettings} isMobile={isMobile}/>}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
// Modal Components
const Modal = ({ title, onClose, children, isMobile }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent: 'center', zIndex: 1000 }}>
    <div style={{ background: '#1e293b', borderRadius: isMobile ? '16px 16px 0 0' : '12px', width: '100%', maxWidth: isMobile ? '100%' : '400px', maxHeight: isMobile ? '85vh' : '90vh', overflow: 'auto' }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#1e293b' }}>
        <h2 style={{ fontSize: '15px', fontWeight: '600' }}>{title}</h2>
        <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#94a3b8' }}><X size={16}/></button>
      </div>
      <div style={{ padding: '16px' }}>{children}</div>
    </div>
  </div>
);
const inputStyle = { width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none', boxSizing: 'border-box' };
const labelStyle = { display: 'block', fontSize: '11px', fontWeight: '500', color: '#94a3b8', marginBottom: '4px' };
function AddLeadModal({ onClose, onAdd, isMobile }) {
  const [f, setF] = useState({ hotelName: '', address: '', city: '', state: 'NJ', contactName: '', role: '', phone: '', email: '', notes: '' });
  const [saving, setSaving] = useState(false);
  return (
    <Modal title="Add Lead" onClose={onClose} isMobile={isMobile}>
      <form onSubmit={async e => { e.preventDefault(); setSaving(true); await onAdd(f); setSaving(false); }} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div><label style={labelStyle}>Hotel *</label><input required value={f.hotelName} onChange={e => setF({ ...f, hotelName: e.target.value })} style={inputStyle}/></div>
        <div><label style={labelStyle}>Contact *</label><input required value={f.contactName} onChange={e => setF({ ...f, contactName: e.target.value })} style={inputStyle}/></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div><label style={labelStyle}>Phone</label><input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} style={inputStyle}/></div>
          <div><label style={labelStyle}>Email</label><input value={f.email} onChange={e => setF({ ...f, email: e.target.value })} style={inputStyle}/></div>
        </div>
        <div><label style={labelStyle}>Address</label><input value={f.address} onChange={e => setF({ ...f, address: e.target.value })} style={inputStyle}/></div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
          <div><label style={labelStyle}>City</label><input value={f.city} onChange={e => setF({ ...f, city: e.target.value })} style={inputStyle}/></div>
          <div><label style={labelStyle}>State</label><input value={f.state} onChange={e => setF({ ...f, state: e.target.value })} style={inputStyle}/></div>
        </div>
        <button type="submit" disabled={saving} style={{ padding: '12px', background: saving ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', fontSize: '14px' }}>{saving ? 'Saving...' : 'Add Lead'}</button>
      </form>
    </Modal>
  );
}
function ActivityModal({ lead, onClose, onAdd, isMobile }) {
  const [f, setF] = useState({ type: 'call', outcome: '', notes: '', followUpDate: '' });
  const [saving, setSaving] = useState(false);
  const types = [{ id: 'call', l: '📞 Call' }, { id: 'email', l: '✉️ Email' }, { id: 'drop_in', l: '🚗 Visit' }, { id: 'meeting', l: '🤝 Meet' }];
  return (
    <Modal title="Log Activity" onClose={onClose} isMobile={isMobile}>
      <form onSubmit={async e => { e.preventDefault(); setSaving(true); await onAdd(f); setSaving(false); }} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
          {types.map(t => <button key={t.id} type="button" onClick={() => setF({ ...f, type: t.id })} style={{ padding: '10px', background: f.type === t.id ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)', border: f.type === t.id ? '2px solid #10b981' : '2px solid transparent', borderRadius: '6px', color: f.type === t.id ? '#10b981' : '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>{t.l}</button>)}
        </div>
        <div><label style={labelStyle}>Outcome</label>
          <select value={f.outcome} onChange={e => setF({ ...f, outcome: e.target.value })} style={inputStyle}>
            <option value="">Select...</option>
            {['Connected', 'Left voicemail', 'No answer', 'Left flyer', 'Meeting booked'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div><label style={labelStyle}>Notes</label><textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} rows={2}/></div>
        <div><label style={labelStyle}>Follow-up</label><input type="date" value={f.followUpDate} onChange={e => setF({ ...f, followUpDate: e.target.value })} style={inputStyle}/></div>
        <button type="submit" disabled={saving} style={{ padding: '12px', background: saving ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', fontSize: '14px' }}>{saving ? 'Saving...' : 'Save'}</button>
      </form>
    </Modal>
  );
}
function EmailModal({ lead, templates, onClose, onSend, isMobile }) {
  const [tpl, setTpl] = useState(templates[0]);
  const [sender, setSender] = useState(teamMembers[0]);
  const [subj, setSubj] = useState('');
  const [body, setBody] = useState('');
  useEffect(() => {
    const contactFirst = lead.contactName?.split(' ')[0] || '';
    setSubj(tpl.subject.replace('{{hotel}}', lead.hotelName).replace('{{contact}}', contactFirst));
    setBody(tpl.body
      .replace('{{hotel}}', lead.hotelName)
      .replace(/\{\{contact\}\}/g, contactFirst)
      .replace(/\{\{sender\}\}/g, sender.name)
      .replace(/\{\{senderRole\}\}/g, sender.role)
      .replace(/\{\{senderPhone\}\}/g, sender.phone)
    );
  }, [tpl, lead, sender]);
  return (
    <Modal title="Compose Email" onClose={onClose} isMobile={isMobile}>
      <div style={{ marginBottom: '12px' }}>
        <label style={labelStyle}>Sending As</label>
        <div style={{ display: 'flex', gap: '6px' }}>
          {teamMembers.map(m => (
            <button key={m.id} onClick={() => setSender(m)} style={{ flex: 1, padding: '8px', background: sender.id === m.id ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.05)', border: sender.id === m.id ? '2px solid #6366f1' : '2px solid transparent', borderRadius: '6px', color: sender.id === m.id ? '#a5b4fc' : '#94a3b8', cursor: 'pointer', fontSize: '11px', textAlign: 'center' }}>
              <div style={{ fontWeight: '600' }}>{m.name}</div>
              <div style={{ fontSize: '9px', opacity: 0.7 }}>{m.role}</div>
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '4px', marginBottom: '12px', flexWrap: 'wrap' }}>{templates.map(t => <button key={t.id} onClick={() => setTpl(t)} style={{ padding: '6px 10px', background: tpl.id === t.id ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)', border: tpl.id === t.id ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', color: tpl.id === t.id ? '#10b981' : '#94a3b8', cursor: 'pointer', fontSize: '10px' }}>{t.name}</button>)}</div>
      <div style={{ marginBottom: '10px' }}><label style={labelStyle}>Subject</label><input value={subj} onChange={e => setSubj(e.target.value)} style={inputStyle}/></div>
      <div style={{ marginBottom: '12px' }}><label style={labelStyle}>Message</label><textarea value={body} onChange={e => setBody(e.target.value)} rows={6} style={{ ...inputStyle, resize: 'vertical' }}/></div>
      <button onClick={() => { window.open(`https://mail.google.com/mail/?view=cm&to=${lead.email}&su=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`, '_blank'); onSend({ subject: subj }); }} style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #ea4335, #c5221f)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '600', cursor: 'pointer', fontSize: '14px' }}>Open in Gmail</button>
    </Modal>
  );
}
function ImportModal({ onClose, onImport, isMobile }) {
  const [parsed, setParsed] = useState([]);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);
  return (
    <Modal title="Import Leads" onClose={onClose} isMobile={isMobile}>
      <p style={{ color: '#94a3b8', fontSize: '11px', marginBottom: '12px' }}>CSV: Hotel, Contact, Role, Phone, Email, Address, City, State</p>
      <input type="file" ref={fileRef} accept=".csv" onChange={e => {
        const file = e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = evt => {
          const lines = evt.target.result.split('\n').filter(l => l.trim());
          const leads = lines.slice(1).map(line => {
            const v = line.split(',').map(x => x.replace(/^["']|["']$/g, '').trim());
            return { hotelName: v[0]||'', contactName: v[1]||'', role: v[2]||'', phone: v[3]||'', email: v[4]||'', address: v[5]||'', city: v[6]||'', state: v[7]||'NJ' };
          }).filter(l => l.hotelName || l.contactName);
          setParsed(leads);
        };
        reader.readAsText(file);
      }} style={{ display: 'none' }}/>
      <button onClick={() => fileRef.current?.click()} style={{ width: '100%', padding: '24px', border: '2px dashed rgba(255,255,255,0.2)', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', cursor: 'pointer', color: '#94a3b8', fontSize: '12px' }}><Upload size={20}/><br/>Upload CSV</button>
      {parsed.length > 0 && (
        <div style={{ marginTop: '12px' }}>
          <div style={{ padding: '8px', background: 'rgba(16,185,129,0.1)', borderRadius: '6px', marginBottom: '8px', color: '#10b981', fontWeight: '600', fontSize: '12px' }}>{parsed.length} leads found</div>
          <button onClick={async () => { setImporting(true); await onImport(parsed); setImporting(false); }} disabled={importing} style={{ width: '100%', padding: '12px', background: importing ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '600', cursor: importing ? 'not-allowed' : 'pointer', fontSize: '14px' }}>{importing ? 'Importing...' : `Import ${parsed.length}`}</button>
        </div>
      )}
    </Modal>
  );
}
function ScanModal({ onClose, onAdd, isMobile }) {
  const [img, setImg] = useState(null);
  const [f, setF] = useState({ hotelName: '', contactName: '', phone: '', email: '' });
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);
  return (
    <Modal title="Scan Card" onClose={onClose} isMobile={isMobile}>
      {!img ? (
        <div>
          <input type="file" ref={fileRef} accept="image/*" capture="environment" onChange={e => { const file = e.target.files[0]; if (file) { const r = new FileReader(); r.onload = ev => setImg(ev.target.result); r.readAsDataURL(file); } }} style={{ display: 'none' }}/>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button onClick={() => { fileRef.current?.setAttribute('capture', 'environment'); fileRef.current?.click(); }} style={{ padding: '24px', border: '2px dashed rgba(139,92,246,0.3)', borderRadius: '8px', background: 'rgba(139,92,246,0.1)', cursor: 'pointer', color: '#a78bfa', fontSize: '12px' }}><Camera size={20}/><br/>Camera</button>
            <button onClick={() => { fileRef.current?.removeAttribute('capture'); fileRef.current?.click(); }} style={{ padding: '24px', border: '2px dashed rgba(255,255,255,0.2)', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', cursor: 'pointer', color: '#94a3b8', fontSize: '12px' }}><Image size={20}/><br/>Upload</button>
          </div>
        </div>
      ) : (
        <div>
          <img src={img} alt="Card" style={{ width: '100%', maxHeight: '100px', objectFit: 'contain', borderRadius: '6px', marginBottom: '10px' }}/>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input placeholder="Hotel" value={f.hotelName} onChange={e => setF({ ...f, hotelName: e.target.value })} style={inputStyle}/>
            <input placeholder="Name" value={f.contactName} onChange={e => setF({ ...f, contactName: e.target.value })} style={inputStyle}/>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <input placeholder="Phone" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} style={inputStyle}/>
              <input placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} style={inputStyle}/>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button onClick={() => setImg(null)} style={{ padding: '10px', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer' }}>Retake</button>
              <button onClick={async () => { if (f.hotelName || f.contactName) { setSaving(true); await onAdd(f); setSaving(false); } }} disabled={saving} style={{ padding: '10px', background: saving ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '6px', color: 'white', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: '600' }}>{saving ? '...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
function RevenueModal({ lead, onClose, onAdd, isMobile }) {
  const [m, setM] = useState(new Date().toISOString().slice(0, 7));
  const [a, setA] = useState('');
  const [saving, setSaving] = useState(false);
  return (
    <Modal title="Add Revenue" onClose={onClose} isMobile={isMobile}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div><label style={labelStyle}>Month</label><input type="month" value={m} onChange={e => setM(e.target.value)} style={inputStyle}/></div>
        <div><label style={labelStyle}>Amount ($)</label><input type="number" value={a} onChange={e => setA(e.target.value)} placeholder="0" style={inputStyle}/></div>
        <button onClick={async () => { if (a) { setSaving(true); await onAdd(m, a); setSaving(false); } }} disabled={saving} style={{ padding: '12px', background: saving ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', fontSize: '14px' }}>{saving ? 'Saving...' : 'Add'}</button>
      </div>
    </Modal>
  );
}
function SettingsModal({ onClose, settings, updateSettings, isMobile }) {
  const [t, setT] = useState(settings.daily_target);
  const [c, setC] = useState(settings.commission_rate);
  return (
    <Modal title="Settings" onClose={onClose} isMobile={isMobile}>
      <div style={{ marginBottom: '16px' }}>
        <label style={labelStyle}>Daily Call Target</label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input type="number" value={t} onChange={e => setT(parseInt(e.target.value) || 0)} style={{ ...inputStyle, flex: 1 }}/>
          <button onClick={() => updateSettings({ daily_target: t })} style={{ padding: '10px 16px', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', color: '#10b981', cursor: 'pointer', fontWeight: '600' }}>Set</button>
        </div>
      </div>
      <div style={{ marginBottom: '16px' }}>
        <label style={labelStyle}>Commission %</label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input type="number" value={c} onChange={e => setC(parseFloat(e.target.value) || 0)} style={{ ...inputStyle, flex: 1 }}/>
          <button onClick={() => updateSettings({ commission_rate: c })} style={{ padding: '10px 16px', background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '6px', color: '#a78bfa', cursor: 'pointer', fontWeight: '600' }}>Set</button>
        </div>
      </div>
      <div style={{ padding: '12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontSize: '12px' }}><Cloud size={14}/>Connected to Supabase</div>
      </div>
    </Modal>
  );
}
// Find Leads View Component
function FindLeadsView({ onAddLead, existingLeads, isMobile }) {
  const [searchLocation, setSearchLocation] = useState('');
  const [radius, setRadius] = useState(25);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [addedIds, setAddedIds] = useState(new Set());
  const existingNames = new Set(existingLeads.map(l => l.hotelName.toLowerCase()));
  const handleSearch = async () => {
    if (!searchLocation.trim()) return;
    setLoading(true);
    setError('');
    setResults([]);
    try {
      const hotels = await searchHotels(searchLocation, radius * 1000);
      const detailedResults = await Promise.all(
        hotels.slice(0, 20).map(async (hotel) => {
          try {
            const details = await getPlaceDetails(hotel.place_id);
            let city = '', state = '';
            if (details.address_components) {
              for (const comp of details.address_components) {
                if (comp.types.includes('locality')) city = comp.long_name;
                if (comp.types.includes('administrative_area_level_1')) state = comp.short_name;
              }
            }
            return {
              id: hotel.place_id, name: hotel.name, address: details.formatted_address || hotel.vicinity,
              phone: details.formatted_phone_number || '', website: details.website || '',
              city, state, rating: hotel.rating, totalRatings: hotel.user_ratings_total,
              isExisting: existingNames.has(hotel.name.toLowerCase())
            };
          } catch (e) {
            return {
              id: hotel.place_id, name: hotel.name, address: hotel.vicinity,
              phone: '', website: '', city: '', state: '',
              rating: hotel.rating, totalRatings: hotel.user_ratings_total,
              isExisting: existingNames.has(hotel.name.toLowerCase())
            };
          }
        })
      );
      setResults(detailedResults);
    } catch (err) {
      setError(err.message || 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  const handleAddLead = async (hotel) => {
    setAddingId(hotel.id);
    try {
      await onAddLead({
        hotelName: hotel.name, address: hotel.address.split(',')[0] || hotel.address,
        city: hotel.city, state: hotel.state || 'NJ', phone: hotel.phone,
        contactName: '', role: '', email: '',
        notes: hotel.website ? `Website: ${hotel.website}` : ''
      });
      setAddedIds(prev => new Set([...prev, hotel.id]));
    } catch (err) {
      console.error('Failed to add lead:', err);
    } finally {
      setAddingId(null);
    }
  };
  return (
    <div>
      <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '10px', padding: '16px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}><Building2 size={20} style={{ color: '#10b981' }}/><h3 style={{ fontSize: '14px', fontWeight: '600' }}>Find Hotels & Motels Near...</h3></div>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
          <input type="text" value={searchLocation} onChange={e => setSearchLocation(e.target.value)} placeholder="City, address, or zip code..." onKeyDown={e => e.key === 'Enter' && handleSearch()} style={{ flex: 1, padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none' }}/>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>Radius:</span>
          <select value={radius} onChange={e => setRadius(Number(e.target.value))} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '5px', color: '#e2e8f0', fontSize: '12px', cursor: 'pointer' }}>
            <option value={5}>5 miles</option><option value={10}>10 miles</option><option value={25}>25 miles</option><option value={50}>50 miles</option>
          </select>
        </div>
        <button onClick={handleSearch} disabled={loading || !searchLocation.trim()} style={{ width: '100%', padding: '12px', background: loading ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '8px', color: 'white', fontSize: '14px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          {loading ? <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }}/> Searching...</> : <><Search size={16}/> Search Hotels</>}
        </button>
        {error && (<div style={{ marginTop: '10px', padding: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: '#fca5a5', fontSize: '12px' }}>{error}</div>)}
      </div>
      {results.length > 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', color: '#94a3b8' }}>{results.length} hotels found</span>
            <div style={{ display: 'flex', gap: '8px', fontSize: '9px' }}>
              <span style={{ color: '#ef4444' }}>● Hot</span><span style={{ color: '#f97316' }}>● High</span><span style={{ color: '#eab308' }}>● Med</span><span style={{ color: '#22c55e' }}>● Small</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {results.map(hotel => {
              const isAdded = addedIds.has(hotel.id) || hotel.isExisting;
              const isAdding = addingId === hotel.id;
              const hotelLabel = getHotelLabel(hotel.totalRatings || 0, hotel.rating || 0);
              return (
                <div key={hotel.id} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${hotelLabel.color}40`, borderLeft: `3px solid ${hotelLabel.color}`, borderRadius: '8px', padding: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                        <span style={{ fontWeight: '600', fontSize: '13px' }}>{hotel.name}</span>
                        <span style={{ padding: '2px 6px', background: hotelLabel.bg, color: hotelLabel.color, borderRadius: '4px', fontSize: '9px', fontWeight: '600' }}>{hotelLabel.label}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>{hotel.address}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                        {hotel.phone && (<a href={`tel:${hotel.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', background: 'rgba(59,130,246,0.1)', borderRadius: '4px', color: '#60a5fa', textDecoration: 'none', fontSize: '10px' }}><Phone size={10}/>{hotel.phone}</a>)}
                        {hotel.website && (<a href={hotel.website} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', background: 'rgba(139,92,246,0.1)', borderRadius: '4px', color: '#a78bfa', textDecoration: 'none', fontSize: '10px' }}><ExternalLink size={10}/>Website</a>)}
                        {hotel.rating && (<span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '3px 8px', background: 'rgba(245,158,11,0.1)', borderRadius: '4px', color: '#fcd34d', fontSize: '10px' }}>⭐ {hotel.rating} ({hotel.totalRatings} reviews)</span>)}
                      </div>
                    </div>
                    <button onClick={() => handleAddLead(hotel)} disabled={isAdded || isAdding} style={{ padding: '8px 12px', background: isAdded ? 'rgba(16,185,129,0.2)' : isAdding ? '#4b5563' : 'linear-gradient(135deg, #10b981, #059669)', border: isAdded ? '1px solid rgba(16,185,129,0.3)' : 'none', borderRadius: '6px', color: isAdded ? '#10b981' : 'white', cursor: isAdded || isAdding ? 'not-allowed' : 'pointer', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                      {isAdded ? <><Check size={12}/> Added</> : isAdding ? <Loader size={12} style={{ animation: 'spin 1s linear infinite' }}/> : <><Plus size={12}/> Add</>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {!loading && results.length === 0 && (
        <div style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
          <MapPin size={40} style={{ marginBottom: '12px', opacity: 0.5 }}/>
          <div style={{ fontSize: '13px' }}>Search for a location to find nearby hotels</div>
          <div style={{ fontSize: '11px', marginTop: '4px' }}>Try "Fort Lee, NJ" or "10001"</div>
        </div>
      )}
    </div>
  );
}
// Schedule View Component
function ScheduleView({ leads, onUpdateLead, isMobile }) {
  const [selectedWeek, setSelectedWeek] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [scheduleModal, setScheduleModal] = useState(null);
  const [selectedTime, setSelectedTime] = useState('09:00');
  const [routePerson, setRoutePerson] = useState(teamMembers[0]);
  const openDayRoute = (date) => {
    const dayLeads = getLeadsForDate(date);
    if (dayLeads.length === 0) return;
    const homeAddress = encodeURIComponent(routePerson.address);
    const destinations = dayLeads.map(l => encodeURIComponent(`${l.address}, ${l.city}, ${l.state}`));
    const waypointsStr = destinations.join('/');
    window.open(`https://www.google.com/maps/dir/${homeAddress}/${waypointsStr}/${homeAddress}`, '_blank');
  };
  const getWeekDates = (weekOffset) => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1 + (weekOffset * 7));
    const dates = [];
    for (let i = 0; i < 7; i++) { const date = new Date(startOfWeek); date.setDate(startOfWeek.getDate() + i); dates.push(date); }
    return dates;
  };
  const weekDates = getWeekDates(selectedWeek);
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const getLeadsForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return leads.filter(l => l.nextFollowUp === dateStr).sort((a, b) => (a.visitTime || '23:59').localeCompare(b.visitTime || '23:59'));
  };
  const scheduleLead = async (leadId, date, time) => {
    const lead = leads.find(l => l.id === leadId);
    if (lead) { await onUpdateLead({ ...lead, nextFollowUp: date, visitTime: time }); }
    setScheduleModal(null); setSelectedTime('09:00');
  };
  const unscheduleLead = async (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    if (lead && window.confirm(`Remove ${lead.hotelName} from schedule?`)) { await onUpdateLead({ ...lead, nextFollowUp: null, visitTime: null }); }
  };
  const formatDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const formatTime = (time) => {
    if (!time) return '';
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
  };
  const isToday = (date) => date.toDateString() === new Date().toDateString();
  const isPast = (date) => { const today = new Date(); today.setHours(0, 0, 0, 0); return date < today; };
  const schedulableLeads = leads.filter(l => !['closed_won', 'closed_lost'].includes(l.stage));
  const getMonthDays = (date) => {
    const year = date.getFullYear(); const month = date.getMonth();
    const firstDay = new Date(year, month, 1); const lastDay = new Date(year, month + 1, 0);
    const startPad = (firstDay.getDay() + 6) % 7; const days = [];
    for (let i = startPad - 1; i >= 0; i--) { days.push({ date: new Date(year, month, -i), isCurrentMonth: false }); }
    for (let i = 1; i <= lastDay.getDate(); i++) { days.push({ date: new Date(year, month, i), isCurrentMonth: true }); }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) { days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false }); }
    return days;
  };
  const monthDays = getMonthDays(selectedMonth);
  const monthName = selectedMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const timeOptions = [];
  for (let h = 7; h <= 19; h++) { timeOptions.push(`${h.toString().padStart(2, '0')}:00`); timeOptions.push(`${h.toString().padStart(2, '0')}:30`); }
  return (
    <div>
      <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '16px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Calendar size={20} style={{ color: '#10b981' }}/><h3 style={{ fontSize: '14px', fontWeight: '600' }}>Weekly Schedule</h3></div>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={() => setSelectedWeek(w => w - 1)} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>←</button>
            <button onClick={() => setSelectedWeek(0)} style={{ padding: '6px 10px', background: selectedWeek === 0 ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: selectedWeek === 0 ? '#10b981' : '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>Today</button>
            <button onClick={() => setSelectedWeek(w => w + 1)} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>→</button>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '10px' }}>
          <span style={{ fontSize: '11px', color: '#64748b' }}>Route from:</span>
          {teamMembers.map(m => (
            <button key={m.id} onClick={() => setRoutePerson(m)} style={{ padding: '4px 10px', background: routePerson.id === m.id ? (m.id === 'gael' ? 'rgba(59,130,246,0.2)' : 'rgba(168,85,247,0.2)') : 'rgba(255,255,255,0.05)', border: routePerson.id === m.id ? `1px solid ${m.id === 'gael' ? '#3b82f6' : '#a855f7'}` : '1px solid transparent', borderRadius: '4px', color: routePerson.id === m.id ? (m.id === 'gael' ? '#60a5fa' : '#c084fc') : '#94a3b8', cursor: 'pointer', fontSize: '11px', fontWeight: '500' }}>{m.name.split(' ')[0]}</button>
          ))}
        </div>
        <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '12px' }}>{formatDate(weekDates[0])} - {formatDate(weekDates[6])}{selectedWeek === 0 && ' (This Week)'}</div>
      </div>
      {/* Weekly Calendar Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(1, 1fr)' : 'repeat(7, 1fr)', gap: '8px', marginBottom: '20px' }}>
        {weekDates.map((date, idx) => {
          const dayLeads = getLeadsForDate(date);
          const dateStr = date.toISOString().split('T')[0];
          return (
            <div key={idx} style={{ background: isToday(date) ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.02)', border: isToday(date) ? '1px solid rgba(16,185,129,0.3)' : '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '10px', minHeight: isMobile ? 'auto' : '140px', opacity: isPast(date) ? 0.6 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div><div style={{ fontWeight: '600', fontSize: '11px', color: isToday(date) ? '#10b981' : '#e2e8f0' }}>{dayNames[idx]}</div><div style={{ fontSize: '10px', color: '#64748b' }}>{formatDate(date)}</div></div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {dayLeads.length > 0 && (<button onClick={(e) => { e.stopPropagation(); openDayRoute(date); }} style={{ padding: '4px 6px', background: 'rgba(16,185,129,0.2)', border: 'none', borderRadius: '4px', color: '#10b981', cursor: 'pointer', fontSize: '9px', display: 'flex', alignItems: 'center', gap: '2px' }}>🗺️ Route</button>)}
                  {!isPast(date) && (<button onClick={() => setScheduleModal(dateStr)} style={{ padding: '4px 8px', background: 'rgba(99,102,241,0.2)', border: 'none', borderRadius: '4px', color: '#a5b4fc', cursor: 'pointer', fontSize: '10px' }}>+ Add</button>)}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {dayLeads.map(lead => (
                  <div key={lead.id} onClick={() => unscheduleLead(lead.id)} style={{ padding: '5px 8px', background: lead.assignedTo === 'gael' ? 'rgba(59,130,246,0.15)' : lead.assignedTo === 'martin' ? 'rgba(168,85,247,0.15)' : 'rgba(99,102,241,0.15)', borderLeft: `3px solid ${lead.assignedTo === 'gael' ? '#3b82f6' : lead.assignedTo === 'martin' ? '#a855f7' : '#6366f1'}`, borderRadius: '4px', fontSize: '10px', cursor: 'pointer' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span style={{ fontWeight: '600', color: '#e2e8f0', fontSize: '10px' }}>{lead.hotelName}</span><span style={{ fontSize: '10px', color: '#64748b' }}>✕</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {lead.visitTime && <span style={{ color: '#10b981', fontSize: '9px', fontWeight: '600' }}>{formatTime(lead.visitTime)}</span>}
                      {lead.assignedTo && <span style={{ fontSize: '8px', color: lead.assignedTo === 'gael' ? '#60a5fa' : '#c084fc' }}>{lead.assignedTo === 'gael' ? 'Gael' : 'Martin'}</span>}
                    </div>
                  </div>
                ))}
                {dayLeads.length === 0 && !isMobile && (<div style={{ fontSize: '10px', color: '#4a5568', textAlign: 'center', padding: '8px' }}>No visits</div>)}
              </div>
            </div>
          );
        })}
      </div>
      {/* Monthly Calendar */}
      <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '600' }}>📅 Monthly Overview</h3>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1))} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>←</button>
            <button onClick={() => setSelectedMonth(new Date())} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>Today</button>
            <button onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1))} style={{ padding: '6px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#94a3b8', cursor: 'pointer', fontSize: '12px' }}>→</button>
          </div>
        </div>
        <div style={{ textAlign: 'center', marginBottom: '12px', fontWeight: '600', color: '#e2e8f0' }}>{monthName}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (<div key={i} style={{ textAlign: 'center', fontSize: '10px', color: '#64748b', padding: '4px' }}>{d}</div>))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
          {monthDays.map((day, idx) => {
            const dayLeads = getLeadsForDate(day.date);
            const hasVisits = dayLeads.length > 0;
            const isCurrentDay = isToday(day.date);
            return (
              <div key={idx} style={{ padding: '4px', minHeight: '40px', background: isCurrentDay ? 'rgba(16,185,129,0.2)' : hasVisits ? 'rgba(99,102,241,0.1)' : 'transparent', border: isCurrentDay ? '1px solid rgba(16,185,129,0.4)' : '1px solid rgba(255,255,255,0.03)', borderRadius: '4px', opacity: day.isCurrentMonth ? 1 : 0.3 }}>
                <div style={{ fontSize: '10px', color: isCurrentDay ? '#10b981' : '#94a3b8', textAlign: 'center' }}>{day.date.getDate()}</div>
                {hasVisits && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1px', justifyContent: 'center', marginTop: '2px' }}>
                    {dayLeads.slice(0, 3).map((l, i) => (<div key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', background: l.assignedTo === 'gael' ? '#3b82f6' : l.assignedTo === 'martin' ? '#a855f7' : '#6366f1' }}/>))}
                    {dayLeads.length > 3 && <span style={{ fontSize: '8px', color: '#64748b' }}>+{dayLeads.length - 3}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '12px', fontSize: '10px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }}/> Gael</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7' }}/> Martin</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#6366f1' }}/> Unassigned</span>
        </div>
      </div>
      {/* Schedule Modal with Time Picker */}
      {scheduleModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div style={{ background: '#1e293b', borderRadius: '12px', width: '100%', maxWidth: '400px', maxHeight: '80vh', overflow: 'auto' }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '15px', fontWeight: '600' }}>Schedule for {new Date(scheduleModal + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</h2>
              <button onClick={() => { setScheduleModal(null); setSelectedTime('09:00'); }} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#94a3b8' }}><X size={16}/></button>
            </div>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <label style={{ display: 'block', fontSize: '11px', color: '#94a3b8', marginBottom: '6px' }}>Visit Time</label>
              <select value={selectedTime} onChange={e => setSelectedTime(e.target.value)} style={{ width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px' }}>
                {timeOptions.map(t => (<option key={t} value={t}>{formatTime(t)}</option>))}
              </select>
            </div>
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Select a lead to schedule:</div>
              {schedulableLeads.map(lead => (
                <button key={lead.id} onClick={() => scheduleLead(lead.id, scheduleModal, selectedTime)} style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', border: lead.assignedTo ? `1px solid ${lead.assignedTo === 'gael' ? '#3b82f6' : '#a855f7'}` : '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: 'pointer', textAlign: 'left' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: '600', fontSize: '13px', color: '#e2e8f0' }}>{lead.hotelName}</span>
                    {lead.assignedTo && (<span style={{ padding: '2px 8px', background: lead.assignedTo === 'gael' ? 'rgba(59,130,246,0.2)' : 'rgba(168,85,247,0.2)', color: lead.assignedTo === 'gael' ? '#60a5fa' : '#c084fc', borderRadius: '4px', fontSize: '10px', fontWeight: '600' }}>{lead.assignedTo === 'gael' ? 'Gael' : 'Martin'}</span>)}
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8' }}>{lead.contactName} • {lead.city}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
