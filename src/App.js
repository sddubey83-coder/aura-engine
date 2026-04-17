import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection, query, where, orderBy, onSnapshot,
  updateDoc, doc, addDoc, deleteDoc, serverTimestamp, limit, getDocs, writeBatch
} from 'firebase/firestore';
import * as XLSX from 'xlsx';

// --- MASTER DATA ---
const consultantList = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
const categoryList = ["Gen", "OBC", "SC", "ST"];
const levelList = ["UG", "PG", "Diploma", "PhD"];
const courseList = ["Engineering", "Management", "Law", "Pharmacy", "Other"];
const statusList = ["new", "interested", "admission done", "Hot", "doc pending", "ring not receive", "not interested"];
const sourceTypes = ["School", "College", "Coaching", "Direct", "Social Media", "Reference"];

function App() {
  const [user, setUser] = useState(null);
  const [leads, setLeads] = useState([]);
  const [showAI, setShowAI] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingLead, setEditingLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAllLeads, setShowAllLeads] = useState(false);
  const [lastDoc, setLastDoc] = useState(null);
  const [filters, setFilters] = useState({
    course: 'all', status: 'all', category: 'all', consultant: 'all', city: '', level: 'all'
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
    return () => unsub();
  }, []);

  // --- 🚀 SMART FETCHING LOGIC ---
  useEffect(() => {
    if (!user) return;
    let q;
    if (filters.status === 'ALL_ENTITIES') {
      if (user.email === "sddubey83@gmail.com") {
        q = query(collection(db, "leads"), where("orgId", "==", "sd_001"), orderBy("createdAt", "desc"), limit(50));
      } else {
        q = query(collection(db, "leads"), where("orgId", "==", "sd_001"), where("consultant", "==", user.email.split('@')[0].toUpperCase()), orderBy("createdAt", "desc"), limit(50));
      }
    } else {
      q = query(
        collection(db, "leads"),
        where("orgId", "==", "sd_001"),
        ...(filters.status === 'all' ? [where("status", "==", "new")] :
          filters.status === 'hot' ? [] : [where("status", "==", filters.status)]),
        orderBy("createdAt", "desc"),
        limit(50)
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLeads(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      // 🔥 YE ZAROORI HAI: Taki fetchMoreLeads ko last document mile
      if (snapshot.docs.length > 0) {
        setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      }
    });
    return () => unsubscribe();
  }, [user, filters.status]);


  const fetchMoreLeads = async () => {
    if (!lastDoc) return;
    const q = query(
      collection(db, "leads"),
      where("orgId", "==", "sd_001"),
      ...(showAllLeads ? [] : [where("status", "==", "new")]),
      orderBy("createdAt", "desc"),
      startAfter(lastDoc),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const nextLeads = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    setLeads([...leads, ...nextLeads]);
    setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
  };

  const handleTitanLogin = async () => {
    const pass = prompt("ENTER TITAN ACCESS CODE:");
    if (!pass) return;
    try { await signInWithEmailAndPassword(auth, "sddubey83@gmail.com", pass); }
    catch (e) { alert("Access Denied!"); }
  };

  const exportToExcel = (data, fileName) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reports");
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  };

  const getReportData = (period) => {
    const now = new Date();
    return leads.filter(l => {
      if (!l.createdAt) return false;
      const leadDate = l.createdAt.toDate();
      const diffDays = Math.ceil(Math.abs(now - leadDate) / (1000 * 60 * 60 * 24));
      if (period === 'daily') return diffDays <= 1;
      if (period === 'weekly') return diffDays <= 7;
      if (period === 'monthly') return diffDays <= 30;
      return true;
    });
  };

  const deleteSingleLead = async (id, name) => {
    if (window.confirm(`🚨 Delete ${name.toUpperCase()}?`)) {
      await deleteDoc(doc(db, "leads", id));
    }
  };

  const bulkDeleteAllLeads = async () => {
    if (window.confirm("🚨 DANGER: Wipe ALL Data Permanently?")) {
      const q = query(collection(db, "leads"), where("orgId", "==", "sd_001"));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      alert("Database Cleared!");
    }
  };

  const saveLead = async (e) => {
    e.preventDefault();
    const payload = { ...editingLead, orgId: "sd_001", updatedAt: serverTimestamp() };
    if (editingLead.id) await updateDoc(doc(db, "leads", editingLead.id), payload);
    else await addDoc(collection(db, "leads"), { ...payload, createdAt: serverTimestamp() });
    setEditingLead(null);
  };

  // --- IS POORE BLOCK KO REPLACE KAREIN ---
  const filteredLeads = leads.filter(l => {
    const s = searchTerm.toLowerCase();
    const matchSearch = (l.name?.toLowerCase().includes(s) || l.studentMobile?.includes(s));

    // 🔥 Stats Boxes ke click ko handle karne wala logic
    const matchStatus =
      filters.status === 'all' ||
      filters.status === 'ALL_ENTITIES' ||
      (filters.status === 'hot' ? Number(l.percent12) > 75 : l.status === filters.status);

    return matchSearch && matchStatus &&
      (filters.course === 'all' || l.course === filters.course) &&
      (filters.category === 'all' || l.category === filters.category) &&
      (filters.level === 'all' || l.level === filters.level) &&
      (filters.consultant === 'all' || l.consultant === filters.consultant) &&
      (filters.city === '' || l.city?.toLowerCase().includes(filters.city.toLowerCase()));
  });

  if (loading) return <div className="h-screen bg-[#000814] flex items-center justify-center text-[#00ffcc] font-black italic">SYSTEM INITIALIZING...</div>;

  if (!user) {
    return (
      <div className="h-screen bg-[#000814] flex flex-col items-center justify-center text-center">
        <h1 className="text-[#00ffcc] text-6xl font-black italic mb-10 tracking-tighter">TITAN v3</h1>
        <button onClick={handleTitanLogin} className="bg-[#00ffcc] text-black px-16 py-6 rounded-2xl font-black text-2xl shadow-[0_0_50px_rgba(0,255,204,0.3)]">DECRYPT ACCESS</button>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#000814] text-white font-sans overflow-hidden">

      {/* SIDEBAR */}
      <aside className="w-80 bg-[#001d3d] p-6 flex flex-col gap-3 border-r border-white/5 overflow-y-auto shrink-0">
        <h2 className="text-[#00ffcc] font-black italic text-2xl mb-6">AURASYNK</h2>

        <label className="text-[9px] text-gray-500 font-bold uppercase ml-1">1. Course</label>
        <select className="bg-black/40 p-2 rounded-lg text-xs border border-white/10" value={filters.course} onChange={e => setFilters({ ...filters, course: e.target.value })}><option value="all">ALL COURSES</option>{courseList.map(c => <option key={c} value={c}>{c}</option>)}</select>

        <label className="text-[9px] text-gray-500 font-bold uppercase ml-1">2. Status</label>
        <select className="bg-black/40 p-2 rounded-lg text-xs border border-white/10" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}><option value="all">ALL STATUS</option>{statusList.map(s => <option key={s} value={s}>{s}</option>)}</select>

        <label className="text-[9px] text-gray-500 font-bold uppercase ml-1">3. Category</label>
        <select className="bg-black/40 p-2 rounded-lg text-xs border border-white/10" value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })}><option value="all">ALL CATEGORIES</option>{categoryList.map(c => <option key={c} value={c}>{c}</option>)}</select>

        <label className="text-[9px] text-gray-500 font-bold uppercase ml-1">4. Level</label>
        <select className="bg-black/40 p-2 rounded-lg text-xs border border-white/10" value={filters.level} onChange={e => setFilters({ ...filters, level: e.target.value })}><option value="all">ALL LEVELS</option>{levelList.map(l => <option key={l} value={l}>{l}</option>)}</select>

        <label className="text-[9px] text-gray-500 font-bold uppercase ml-1">5. Consultant</label>
        <select className="bg-black/40 p-2 rounded-lg text-xs border border-white/10" value={filters.consultant} onChange={e => setFilters({ ...filters, consultant: e.target.value })}><option value="all">ALL CONSULTANTS</option>{consultantList.map(c => <option key={c} value={c}>{c}</option>)}</select>

        <label className="text-[9px] text-gray-500 font-bold uppercase ml-1">6. City Filter</label>
        <input className="bg-black/40 p-2 rounded-lg text-xs border border-white/10" placeholder="Type city..." value={filters.city} onChange={e => setFilters({ ...filters, city: e.target.value })} />

        <button onClick={() => setEditingLead({ name: '', studentMobile: '', status: 'new', currentStatus: 'Processing', course: 'Engineering', level: 'UG', scholarship: 'N', consultant: 'A', parentsName: '', parentsMobile: '', dob: '', enrolment: '', percent10: '', percent12: '', sourceType: 'Direct', sourceName: '', city: '', pincode: '', followUpDate: '', followUpTime: '', remarks: '', category: 'Gen' })} className="bg-[#00ffcc] text-black font-black py-4 rounded-xl text-xs uppercase mt-4 shadow-lg shadow-[#00ffcc]/10">+ NEW LEAD</button>
        <button onClick={bulkDeleteAllLeads} className="text-red-500/50 hover:text-red-500 text-[9px] font-black border border-red-500/10 p-2 rounded uppercase mt-2">Bulk Wipe Database</button>
        <button onClick={() => signOut(auth)} className="mt-auto bg-white/5 py-3 rounded-xl text-[10px] font-bold">LOGOUT</button>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden bg-[#000814]">

        {/* --- 🚀 TITAN SMART CONTROL HEADER --- */}
        <header className="p-6 border-b border-white/5 bg-[#001d3d]/30 flex justify-between items-center shrink-0">
          <div className="w-full max-w-xl">
            <h2 className="text-xl font-black italic tracking-tighter mb-2 uppercase text-gray-500 tracking-[0.2em]">Control Center</h2>
            <input
              className="w-full bg-black/40 border border-white/10 p-3 rounded-2xl text-sm outline-none focus:border-[#00ffcc]/50 transition-all"
              placeholder="Search leads by name or mobile..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-4 items-center">
            {/* 🔔 Follow-up Alert */}
            <div className="relative group cursor-help mr-2">
              <span className="text-2xl">🔔</span>
              <span className="absolute -top-1 -right-1 bg-red-600 text-[10px] px-1.5 rounded-full font-black animate-bounce">
                {leads.filter(l => l.followUpDate === new Date().toISOString().split('T')[0]).length}
              </span>
              {/* Hover karne par list dikhegi */}
              <div className="absolute hidden group-hover:block top-10 right-0 bg-[#001d3d] border border-[#00ffcc]/30 p-4 rounded-2xl w-64 z-[999] shadow-[0_0_40px_rgba(0,0,0,0.8)] text-xs backdrop-blur-xl">
                <p className="font-black text-[#00ffcc] mb-2 uppercase italic border-b border-white/10 pb-1">Today's Missions:</p>
                <div className="max-h-40 overflow-y-auto">
                  {leads.filter(l => l.followUpDate === new Date().toISOString().split('T')[0]).length > 0 ? (
                    leads.filter(l => l.followUpDate === new Date().toISOString().split('T')[0]).map(l => (
                      <div key={l.id} className="border-b border-white/5 py-2 flex justify-between items-center">
                        <span className="font-bold">📞 {l.name}</span>
                        <span className="text-[8px] opacity-50">{l.studentMobile}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 py-2 italic text-center">No missions for today.</p>
                  )}
                </div>
              </div>
            </div>

            {/* 🔄 SMART MODE TOGGLE (Aapka purana button) */}
            <div className="flex flex-col items-end gap-1">
              <button
                onClick={() => {
                  setShowAllLeads(!showAllLeads);
                  setLeads([]);
                }}
                className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl active:scale-95 ${showAllLeads
                  ? 'bg-orange-600 text-white shadow-orange-900/20'
                  : 'bg-blue-600 text-white shadow-blue-900/20'
                  }`}
              >
                {showAllLeads ? '📁 Viewing: All History' : '✨ Viewing: Fresh Only'}
              </button>

              {/* ⬇️ FETCH NEXT 50 */}
              <button
                onClick={fetchMoreLeads}
                className="text-[9px] font-black text-gray-500 hover:text-[#00ffcc] uppercase tracking-tighter transition-colors"
              >
                Fetch Next 50 leads +
              </button>
            </div>

            {/* AI & TOTAL COUNT */}
            <button onClick={() => setShowAI(true)} className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 rounded-2xl font-black text-xs uppercase shadow-lg hover:scale-105 transition-all">
              Titan AI
            </button>

            <div className="bg-black/40 border border-white/10 px-6 py-2 rounded-2xl text-right min-w-[80px]">
              <p className="text-[9px] text-gray-500 font-bold uppercase leading-none mb-1">In Queue</p>
              <p className="text-[#00ffcc] font-black text-xl leading-none">{filteredLeads.length}</p>
            </div>
          </div>
        </header>

        {/* --- 📈 UPGRADED STATS BAR (6 Boxes) --- */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 px-8 py-4 shrink-0 bg-[#000814]">
          {[
            { label: 'All Leads 🌍', color: 'text-white', key: 'ALL_ENTITIES', val: leads.length },
            { label: 'Fresh ✨', color: 'text-blue-400', key: 'new', val: leads.filter(l => l.status === 'new').length },
            { label: 'Hot 🔥', color: 'text-orange-500', key: 'hot', val: leads.filter(l => l.percent12 > 75).length },
            { label: 'Pending', color: 'text-yellow-400', key: 'interested', val: leads.filter(l => l.status === 'interested').length },
            { label: 'Docs', color: 'text-purple-400', key: 'doc pending', val: leads.filter(l => l.status === 'doc pending').length },
            { label: 'Admissions ✅', color: 'text-green-500', key: 'admission done', val: leads.filter(l => l.status === 'admission done').length }
          ].map((stat) => (
            <div
              key={stat.label}
              onClick={() => setFilters({ ...filters, status: stat.key })}
              className={`cursor-pointer h-20 rounded-[24px] flex flex-col items-center justify-center transition-all border ${filters.status === stat.key ? 'bg-[#00ffcc]/20 border-[#00ffcc]' : 'bg-[#001d3d]/60 border-white/5'
                }`}
            >
              <p className="text-[8px] font-black uppercase tracking-widest text-gray-500 mb-1">{stat.label}</p>
              <p className={`text-xl font-black ${stat.color}`}>{stat.val}</p>
            </div>
          ))}
        </div>
        {/* TABLE */}
        <div className="flex-1 overflow-auto px-8 pb-8">
          <table className="w-full text-left border-separate border-spacing-y-3">
            <thead>
              <tr className="text-[10px] text-gray-500 font-black uppercase tracking-widest">
                <th className="px-6 py-4">Student</th><th>Hub</th><th>Track</th><th>Status</th><th className="text-right px-6">Operations</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map(l => (
                <tr key={l.id} className="bg-[#001d3d]/50 hover:bg-[#003566]/50 transition-all border border-white/5 group">
                  <td className="px-6 py-5">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <p className="font-black text-lg group-hover:text-[#00ffcc] transition-all tracking-tighter uppercase">
                          {l.name}
                        </p>
                        {l.percent12 > 75 && l.status === 'interested' && (
                          <span className="animate-pulse bg-orange-600 text-white text-[8px] px-2 py-1 rounded-md font-black uppercase italic">
                            Hot Lead
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500 font-bold italic mt-0.5">
                        📍 {l.city || 'INDORE'} • {l.updatedAt ? new Date(l.updatedAt.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'NEW'}
                      </p>
                    </div>
                  </td>
                  <td className="p-4 flex gap-5 text-xl items-center">
                    {/* 📞 Call Button */}
                    <a
                      href={`tel:${l.studentMobile}`}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:scale-125 transition-all cursor-pointer"
                      title="Call Student"
                    >
                      📞
                    </a>

                    {/* 💬 WhatsApp with Pre-filled Message */}
                    <a
                      href={`https://wa.me/91${l.studentMobile}?text=Hello%20${l.name},%20this%20is%20regarding%20your%20admission%20at%20SD%20Solutions.`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="hover:scale-125 transition-all cursor-pointer"
                      title="WhatsApp"
                    >
                      <span className="text-green-500">💬</span>
                    </a>

                    {/* ✉️ SMS Button (Native Mobile SMS) */}
                    <a
                      href={`sms:${l.studentMobile}?body=Hello%20${l.name},%20SD%20Solutions%20welcomes%20you.%20Please%20contact%20us%20for%20admission%20queries.`}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:scale-125 transition-all cursor-pointer"
                      title="Send SMS"
                    >
                      <span className="text-blue-400">✉️</span>
                    </a>
                  </td>
                  <td className="text-[10px] font-bold">{l.level} - {l.course}</td>
                  <td><span className="bg-yellow-500/10 text-yellow-400 px-2 py-1 rounded text-[9px] font-black uppercase">{l.status}</span></td>
                  <td className="px-6 text-right space-x-4">
                    <button onClick={() => setEditingLead(l)} className="text-[#00ffcc] text-xs font-black uppercase hover:underline">Edit</button>
                    <button onClick={() => deleteSingleLead(l.id, l.name)} className="text-red-500 text-xs font-black uppercase hover:underline">Del</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* MODAL */}
        {/* --- 🛠️ FULL TITAN INTELLIGENCE MODAL (All 22 Fields) --- */}
        {editingLead && (
          <div className="fixed inset-0 bg-black/95 flex items-center justify-center p-4 z-[100] overflow-y-auto">
            <div className="bg-[#001d3d] w-full max-w-6xl p-8 rounded-[40px] border border-[#00ffcc]/30 shadow-2xl my-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-[#00ffcc] text-2xl font-black italic uppercase tracking-tighter">Modify Lead Intelligence</h3>
                <span className="text-[10px] text-gray-500 font-bold">UID: {editingLead.id || 'NEW_ENTITY'}</span>
              </div>

              <form onSubmit={saveLead} className="grid grid-cols-4 gap-5">
                {/* Row 1: Basic Info */}
                <div className="col-span-2 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">1. Student Name</label><input required className="bg-black/40 p-3 rounded-xl border border-white/10 text-white" value={editingLead.name} onChange={e => setEditingLead({ ...editingLead, name: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">2. Student Mobile</label><input required className="bg-black/40 p-3 rounded-xl border border-white/10 text-white" value={editingLead.studentMobile} onChange={e => setEditingLead({ ...editingLead, studentMobile: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">3. Date of Birth</label><input type="date" className="bg-black/40 p-3 rounded-xl border border-white/10 text-white" value={editingLead.dob || ''} onChange={e => setEditingLead({ ...editingLead, dob: e.target.value })} /></div>

                {/* Row 2: Family Info */}
                <div className="col-span-2 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">4. Parent's Name</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.parentsName || ''} onChange={e => setEditingLead({ ...editingLead, parentsName: e.target.value })} /></div>
                <div className="col-span-2 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">5. Parent's Mobile</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.parentsMobile || ''} onChange={e => setEditingLead({ ...editingLead, parentsMobile: e.target.value })} /></div>

                {/* Row 3: Academic Performance */}
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">6. Enrolment No.</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.enrolment || ''} onChange={e => setEditingLead({ ...editingLead, enrolment: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">7. 10th Score (%)</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.percent10 || ''} onChange={e => setEditingLead({ ...editingLead, percent10: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-orange-400 font-bold uppercase">8. 12th Score (%) 🔥</label><input className="bg-black/40 p-3 rounded-xl border border-orange-500/20 text-orange-200" value={editingLead.percent12 || ''} onChange={e => setEditingLead({ ...editingLead, percent12: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 font-bold uppercase">9. Scholarship Eligible</label><select className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.scholarship} onChange={e => setEditingLead({ ...editingLead, scholarship: e.target.value })}><option value="N">NO</option><option value="Y">YES</option></select></div>

                {/* Row 4: Course Details */}
                <div className="col-span-1"><label className="text-[9px] text-gray-400 uppercase font-bold">10. Academic Level</label><select className="w-full bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.level} onChange={e => setEditingLead({ ...editingLead, level: e.target.value })}>{levelList.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                <div className="col-span-1"><label className="text-[9px] text-gray-400 uppercase font-bold">11. Preferred Course</label><select className="w-full bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.course} onChange={e => setEditingLead({ ...editingLead, course: e.target.value })}>{courseList.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="col-span-1"><label className="text-[9px] text-gray-400 uppercase font-bold">12. Lead Source Type</label><select className="w-full bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.sourceType || 'Direct'} onChange={e => setEditingLead({ ...editingLead, sourceType: e.target.value })}>{sourceTypes.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 uppercase font-bold">13. Source Name/Ref</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.sourceName || ''} onChange={e => setEditingLead({ ...editingLead, sourceName: e.target.value })} /></div>

                {/* Row 5: Geography & Category */}
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 uppercase font-bold">14. City</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.city || ''} onChange={e => setEditingLead({ ...editingLead, city: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-gray-400 uppercase font-bold">15. Pincode</label><input className="bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.pincode || ''} onChange={e => setEditingLead({ ...editingLead, pincode: e.target.value })} /></div>
                <div className="col-span-1"><label className="text-[9px] text-gray-400 uppercase font-bold">16. Category</label><select className="w-full bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.category} onChange={e => setEditingLead({ ...editingLead, category: e.target.value })}>{categoryList.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
                <div className="col-span-1"><label className="text-[9px] text-gray-400 uppercase font-bold">17. Assigned Consultant</label><select className="w-full bg-black/40 p-3 rounded-xl border border-white/10" value={editingLead.consultant} onChange={e => setEditingLead({ ...editingLead, consultant: e.target.value })}>{consultantList.map(c => <option key={c} value={c}>{c}</option>)}</select></div>

                {/* Row 6: Workflow & Tracking */}
                <div className="col-span-1"><label className="text-[9px] text-[#00ffcc] uppercase font-bold tracking-widest">18. Pipeline Status</label><select className="w-full bg-black/40 p-3 rounded-xl border border-[#00ffcc]/30 text-[#00ffcc] font-bold" value={editingLead.status} onChange={e => setEditingLead({ ...editingLead, status: e.target.value })}>{statusList.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-purple-400 uppercase font-bold">19. Follow-Up Date</label><input type="date" className="w-full bg-black/40 p-3 rounded-xl border border-purple-500/20 text-white" value={editingLead.followUpDate || ''} onChange={e => setEditingLead({ ...editingLead, followUpDate: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-purple-400 uppercase font-bold">20. Follow-Up Time</label><input type="time" className="w-full bg-black/40 p-3 rounded-xl border border-purple-500/20 text-white" value={editingLead.followUpTime || ''} onChange={e => setEditingLead({ ...editingLead, followUpTime: e.target.value })} /></div>
                <div className="col-span-1 flex flex-col gap-1"><label className="text-[9px] text-cyan-400 uppercase font-bold italic">21. Internal Tag</label><input className="bg-black/40 p-3 rounded-xl border border-cyan-500/20 text-cyan-200" value={editingLead.currentStatus || ''} onChange={e => setEditingLead({ ...editingLead, currentStatus: e.target.value })} placeholder="e.g. In Review" /></div>

                {/* Row 7: Final Remarks */}
                <div className="col-span-4 flex flex-col gap-1"><label className="text-[9px] text-gray-500 uppercase font-bold">22. Final Remarks / Observations</label><textarea rows="2" className="bg-black/40 p-3 rounded-xl border border-white/10 text-xs text-white" value={editingLead.remarks || ''} onChange={e => setEditingLead({ ...editingLead, remarks: e.target.value })} placeholder="Enter detailed notes here..."></textarea></div>

                <div className="col-span-4 flex gap-4 mt-4">
                  <button type="submit" className="flex-1 bg-[#00ffcc] text-black font-black py-4 rounded-2xl uppercase shadow-2xl hover:scale-[1.01] transition-all">Synchronize to Cloud</button>
                  <button type="button" onClick={() => setEditingLead(null)} className="px-10 bg-white/5 text-gray-400 font-bold py-4 rounded-2xl uppercase hover:bg-red-500/10 hover:text-red-500 transition-all">Abort</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* AI ANALYTICS */}
        {showAI && (
          <div className="fixed inset-0 bg-black/95 flex items-center justify-center p-6 z-[150] backdrop-blur-xl">
            <div className="bg-[#001d3d] w-full max-w-5xl rounded-[40px] border border-purple-500/30 p-12">
              <div className="flex justify-between items-center mb-10"><h2 className="text-2xl font-black text-[#00ffcc] uppercase italic">Titan AI</h2><button onClick={() => setShowAI(false)} className="text-gray-500 font-bold hover:text-white transition-colors">CLOSE [X]</button></div>
              <div className="grid grid-cols-3 gap-8">
                {['daily', 'weekly', 'monthly'].map(p => (
                  <div key={p} className="bg-black/40 p-10 rounded-[40px] border border-white/5 text-center transition-all hover:border-[#00ffcc]/30">
                    <h3 className="text-gray-500 text-[10px] uppercase font-bold mb-4">{p} Report</h3>
                    <div className="text-6xl font-black text-[#00ffcc] mb-8">{getReportData(p).length}</div>
                    <button onClick={() => exportToExcel(getReportData(p), `${p}_report`)} className="w-full text-[10px] bg-[#00ffcc] text-black py-4 rounded-xl font-black uppercase shadow-lg">Download XLSX</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;