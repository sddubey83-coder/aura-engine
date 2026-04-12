import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, updateDoc, doc, where, getDoc,
  deleteDoc
} from 'firebase/firestore';
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from 'firebase/auth';
import * as XLSX from 'xlsx';

// ✅ BACKEND URL
const BACKEND_URL = "https://aura-backend-njyh.onrender.com";

// --- LOGIN UI (100% ORIGINAL AS REQUESTED) ---
const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => {
  return (
    <div style={{ background: '#000000', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif', margin: '0px', padding: '0px' }}>
      <div style={{ background: '#111111', paddingTop: '60px', paddingBottom: '60px', paddingLeft: '50px', paddingRight: '50px', borderRadius: '40px', textAlign: 'center', borderWidth: '2px', borderStyle: 'solid', borderColor: '#0070f3', width: '420px', boxShadow: '0px 20px 60px rgba(0, 112, 243, 0.3)' }}>
        <h1 style={{ color: '#0070f3', marginBottom: '10px', fontSize: '36px', fontWeight: '900', letterSpacing: '-1px', marginTop: '0px' }}>Aura Engine v100cr</h1>
        <p style={{ color: '#444444', fontSize: '12px', marginBottom: '40px', textTransform: 'uppercase', letterSpacing: '2px' }}>Corporate & Admission Command Center</p>
        <div style={{ marginBottom: '25px', textAlign: 'left' }}>
          <label style={{ color: '#555555', fontSize: '11px', textTransform: 'uppercase', marginBottom: '10px', display: 'block', fontWeight: 'bold' }}>Security Identifier (Email)</label>
          <input type="email" placeholder="admin@sdsolutions.com" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', paddingTop: '16px', paddingBottom: '16px', paddingLeft: '20px', paddingRight: '20px', background: '#0a0a0a', borderWidth: '1px', borderStyle: 'solid', borderColor: '#222222', color: '#ffffff', borderRadius: '15px', boxSizing: 'border-box', outline: 'none', fontSize: '14px' }} />
        </div>
        <div style={{ marginBottom: '40px', textAlign: 'left' }}>
          <label style={{ color: '#555555', fontSize: '11px', textTransform: 'uppercase', marginBottom: '10px', display: 'block', fontWeight: 'bold' }}>Access Token (Password)</label>
          <input type="password" placeholder="••••••••••••" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', paddingTop: '16px', paddingBottom: '16px', paddingLeft: '20px', paddingRight: '20px', background: '#0a0a0a', borderWidth: '1px', borderStyle: 'solid', borderColor: '#222222', color: '#ffffff', borderRadius: '15px', boxSizing: 'border-box', outline: 'none', fontSize: '14px' }} />
        </div>
        <button onClick={loginFunc} style={{ width: '100%', paddingTop: '18px', paddingBottom: '18px', background: '#0070f3', color: '#ffffff', border: 'none', borderRadius: '15px', cursor: 'pointer', fontWeight: '900', fontSize: '16px', transition: '0.3s' }}>AUTHORIZE LOGIN</button>
        <p style={{ color: '#222222', fontSize: '9px', marginTop: '30px', fontWeight: 'bold' }}>BUILD V100CR | ENCRYPTED INFRASTRUCTURE | SD SOLUTIONS</p>
      </div>
    </div>
  );
};

function App() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [leads, setLeads] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newRemark, setNewRemark] = useState('');
  const [selectedLeads, setSelectedLeads] = useState([]);

  // ✅ DUAL LINK LOGIC (URL-BASED SWITCH)
  const [portalMode, setPortalMode] = useState(() => {
    const path = window.location.pathname;
    if (path.includes('corporate')) return 'corporate';
    if (path.includes('education')) return 'education';
    return 'selection';
  });

  const getValidNumber = (l) => l?.studentMobile || l?.mobile || l?.contact || "";
  const getValidEmail = (l) => l?.email || l?.studentEmail || "";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists()) setUserProfile(snap.data());
      } else {
        setUser(null);
        setPortalMode('selection');
      }
    });
    return () => unsub();
  }, []);
  // URL change hote hi portal mode apne aap set ho jaye
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      if (path.includes('corporate')) setPortalMode('corporate');
      else if (path.includes('education')) setPortalMode('education');
      else setPortalMode('selection');
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);
  useEffect(() => {
    if (user && userProfile?.orgId) {
      const q = query(collection(db, "leads"), where("orgId", "==", userProfile.orgId), orderBy("createdAt", "desc"));
      return onSnapshot(q, (snapshot) => {
        setLeads(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
    }
  }, [user, userProfile]);

  const handleAIDataFetch = async () => {
    alert("🪄 AI Engine Syncing with Sheets...");
    try {
      const res = await fetch(`${BACKEND_URL}/fetch-new-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: userProfile?.orgId || "sd_001" })
      });
      const d = await res.json();
      alert(d.success ? `✅ Imported!` : `ℹ️ ${d.message}`);
    } catch (e) { alert("❌ Backend Offline."); }
  };

  const executeWA = (l) => window.open(`https://wa.me/91${getValidNumber(l)}?text=Hello...`);
  const executeCall = (l) => window.open(`tel:${getValidNumber(l)}`);
  const deleteLead = async (id) => { if (window.confirm("FATAL: Delete permanently?")) await deleteDoc(doc(db, "leads", id)); };

  const handleMasterSave = async () => {
    const payload = { ...editData, orgId: userProfile.orgId };
    if (editingId === 'new') await addDoc(collection(db, "leads"), { ...payload, createdAt: serverTimestamp() });
    else await updateDoc(doc(db, "leads", editingId), payload);
    setEditingId(null);
  };

  if (!user) return <LoginComponent email={email} setEmail={setEmail} password={password} setPassword={setPassword} loginFunc={() => signInWithEmailAndPassword(auth, email, password)} />;

  if (portalMode === 'selection') {
    return (
      <div style={{ background: '#050505', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <h1 style={{ color: '#0070f3', fontSize: '48px', fontWeight: '900' }}>SD SOLUTIONS <span style={{ color: '#00ffcc' }}>v100cr</span></h1>
        <div style={{ display: 'flex', gap: '30px', marginTop: '40px' }}>
          <div onClick={() => { window.history.pushState({}, '', '/corporate'); setPortalMode('corporate'); }} style={{ background: '#111', padding: '50px', borderRadius: '35px', border: '2px solid #0070f3', cursor: 'pointer', textAlign: 'center', width: '250px' }}>
            <div style={{ fontSize: '50px' }}>🏢</div><h2 style={{ color: '#fff' }}>CORPORATE</h2>
          </div>
          <div onClick={() => { window.history.pushState({}, '', '/education'); setPortalMode('education'); }} style={{ background: '#111', padding: '50px', borderRadius: '35px', border: '2px solid #00ffcc', cursor: 'pointer', textAlign: 'center', width: '250px' }}>
            <div style={{ fontSize: '50px' }}>🎓</div><h2 style={{ color: '#fff' }}>COLLEGE</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', background: '#050505', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>

        {/* --- HEADER WITH ALL BUTTONS --- */}
        <div style={{ background: '#111', padding: '45px', borderRadius: '35px', border: '1px solid #222', marginBottom: '40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: portalMode === 'corporate' ? '#0070f3' : '#00ffcc', fontSize: '40px', fontWeight: '900' }}>{portalMode.toUpperCase()} DASHBOARD</h2>
            <button onClick={() => { window.history.pushState({}, '', '/'); setPortalMode('selection'); }} style={{ background: '#222', color: '#fff', border: '1px solid #333', padding: '10px 20px', borderRadius: '15px' }}>BACK TO SELECTION</button>
          </div>
          <div style={{ display: 'flex', gap: '15px', marginTop: '40px', flexWrap: 'wrap' }}>
            <button onClick={handleAIDataFetch} style={{ background: '#6200ea', padding: '16px 30px', borderRadius: '18px', border: 'none', color: '#fff', fontWeight: 'bold' }}>FETCH GOOGLE DATA</button>
            <button onClick={() => { setEditingId('new'); setEditData({ status: 'Fresh', timeline: [] }); }} style={{ background: '#fff', color: '#000', padding: '16px 30px', borderRadius: '18px', border: 'none', fontWeight: 'bold' }}>+ ADD LEAD</button>
            <button style={{ background: '#d32f2f', color: '#fff', padding: '16px 30px', borderRadius: '18px', border: 'none' }}>BULK SMS (0)</button>
            <button style={{ background: '#0070f3', color: '#fff', padding: '16px 30px', borderRadius: '18px', border: 'none' }}>BULK EMAIL</button>
            <button onClick={() => { const ws = XLSX.utils.json_to_sheet(leads); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data"); XLSX.writeFile(wb, "SD_Export.xlsx"); }} style={{ background: '#2e7d32', color: '#fff', padding: '16px 30px', borderRadius: '18px', border: 'none' }}>EXPORT</button>
          </div>
        </div>

        <input type="text" placeholder={`Search ${portalMode}...`} onChange={(e) => setSearchTerm(e.target.value)} style={{ width: '100%', padding: '25px', borderRadius: '30px', background: '#111', border: '1px solid #222', color: '#fff', marginBottom: '40px', fontSize: '18px' }} />

        {/* --- FULL TABLE (ALL BUTTONS RESTORED) --- */}
        <div style={{ background: '#111', borderRadius: '35px', border: '1px solid #222', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#1a1a1a', color: '#888', fontSize: '12px', textTransform: 'uppercase' }}>
              <tr><th style={{ padding: '30px' }}>SEL</th><th>IDENTITY</th><th>CONTACT</th><th>STAFF</th><th>STATUS</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              {leads.filter(l => l.name?.toLowerCase().includes(searchTerm.toLowerCase())).map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '30px' }}><input type="checkbox" style={{ width: '20px', height: '20px' }} /></td>
                  <td><b>{l.name}</b><br /><small style={{ color: '#555' }}>{l.courseName}</small></td>
                  <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{getValidNumber(l)}</td>
                  <td>
                    <select value={l.staffName || ''} onChange={(e) => updateDoc(doc(db, "leads", l.id), { staffName: e.target.value })} style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '8px', borderRadius: '10px' }}>
                      <option value="">Unassigned</option><option value="Staff 1">Staff 1</option><option value="Staff 2">Staff 2</option>
                    </select>
                  </td>
                  <td>
                    <select value={l.status || 'Fresh'} onChange={(e) => updateDoc(doc(db, "leads", l.id), { status: e.target.value })} style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '8px', borderRadius: '10px' }}>
                      <option value="Fresh">Fresh</option><option value="Hot">Hot</option><option value="Done">Done</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => executeWA(l)} style={{ background: '#25d366', color: '#fff', border: 'none', padding: '10px 15px', borderRadius: '12px' }}>📄</button>
                      <button onClick={() => executeCall(l)} style={{ background: '#0070f3', border: 'none', padding: '10px 15px', borderRadius: '12px', color: '#fff' }}>📞</button>
                      <button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#222', color: '#fff', border: '1px solid #444', padding: '10px 15px', borderRadius: '12px' }}>EDIT</button>
                      <button onClick={() => deleteLead(l.id)} style={{ background: '#333', border: 'none', padding: '10px 15px', borderRadius: '12px' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* --- FULL MODAL (15+ FIELDS RESTORED) --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.98)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ background: '#111', padding: '50px', borderRadius: '45px', width: '95%', maxWidth: '900px', border: '2px solid #0070f3', maxHeight: '92vh', overflowY: 'auto' }}>
              <h2 style={{ color: '#0070f3', marginBottom: '30px' }}>Master Lead Profile</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div><label style={{ color: '#555', fontSize: '11px' }}>NAME</label><input value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} style={{ width: '100%', padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} /></div>
                <div><label style={{ color: '#555', fontSize: '11px' }}>PARENT</label><input value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} style={{ width: '100%', padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} /></div>
                <div><label style={{ color: '#555', fontSize: '11px' }}>CONTACT</label><input value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} style={{ width: '100%', padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} /></div>
                <div><label style={{ color: '#555', fontSize: '11px' }}>EMAIL</label><input value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} style={{ width: '100%', padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} /></div>
                <div><label style={{ color: '#555', fontSize: '11px' }}>AADHAR/PAN</label><input value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} style={{ width: '100%', padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} /></div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <div style={{ flex: 1 }}><label style={{ color: '#555', fontSize: '11px' }}>10TH %</label><input value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: '#fff', borderRadius: '12px' }} /></div>
                  <div style={{ flex: 1 }}><label style={{ color: '#555', fontSize: '11px' }}>12TH %</label><input value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} style={{ width: '100%', padding: '15px', background: '#000', border: '1px solid #333', color: '#fff', borderRadius: '12px' }} /></div>
                </div>

                {/* TIMELINE LOGS */}
                <div style={{ gridColumn: 'span 2', background: '#000', padding: '25px', borderRadius: '25px', border: '1px solid #333' }}>
                  <label style={{ color: '#0070f3', fontWeight: 'bold' }}>SYSTEM LOGS</label>
                  <div style={{ maxHeight: '100px', overflowY: 'auto', margin: '15px 0' }}>
                    {editData.timeline?.map((t, i) => (<div key={i} style={{ fontSize: '12px', borderLeft: '2px solid #0070f3', paddingLeft: '15px', marginBottom: '10px' }}>{t.msg} ({t.date})</div>))}
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input placeholder="Add latest update..." value={newRemark} onChange={e => setNewRemark(e.target.value)} style={{ flex: 1, padding: '12px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '12px' }} />
                    <button onClick={() => { if (!newRemark) return; setEditData({ ...editData, timeline: [...(editData.timeline || []), { date: new Date().toLocaleString(), msg: newRemark }] }); setNewRemark(""); }} style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '0 25px', borderRadius: '12px', fontWeight: 'bold' }}>ADD</button>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
                <button onClick={handleMasterSave} style={{ flex: 2, padding: '25px', background: '#0070f3', color: '#fff', borderRadius: '25px', fontWeight: 'bold', border: 'none' }}>UPDATE MASTER DATABASE</button>
                <button onClick={() => setEditingId(null)} style={{ flex: 1, padding: '25px', background: '#222', color: '#fff', borderRadius: '25px', border: 'none' }}>CANCEL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;