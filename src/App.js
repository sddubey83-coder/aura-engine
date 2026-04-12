import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, updateDoc, doc, where, getDoc,
  getDocs, deleteDoc
} from 'firebase/firestore';
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from 'firebase/auth';
import * as XLSX from 'xlsx';

const BACKEND_URL = "https://aura-backend-njyh.onrender.com";

// --- LOGIN UI (100% ORIGINAL) ---
const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => (
  <div style={{ background: '#000', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
    <div style={{ background: '#111', padding: '60px', borderRadius: '40px', textAlign: 'center', border: '2px solid #0070f3', width: '420px' }}>
      <h1 style={{ color: '#0070f3', fontSize: '36px', fontWeight: '900' }}>Aura Engine v100cr</h1>
      <p style={{ color: '#444', fontSize: '11px', letterSpacing: '2px', marginBottom: '40px' }}>SECURE ACCESS UNIT</p>
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '16px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px', marginBottom: '20px' }} />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '16px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px', marginBottom: '30px' }} />
      <button onClick={loginFunc} style={{ width: '100%', padding: '18px', background: '#0070f3', color: '#fff', borderRadius: '15px', fontWeight: '900', border: 'none', cursor: 'pointer' }}>AUTHORIZE</button>
    </div>
  </div>
);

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

  // ✅ AUTO-DIRECT LOGIC: Memory se portal mode uthayega
  const [portalMode, setPortalMode] = useState(() => {
    return localStorage.getItem('aura_portal') || 'selection';
  });

  const getValidNumber = (l) => l?.studentMobile || l?.mobile || l?.contact || "";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists()) setUserProfile(snap.data());
      } else {
        setUser(null);
        setPortalMode('selection');
        localStorage.removeItem('aura_portal');
      }
    });
    return () => unsub();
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
    alert("🪄 Syncing with Google CRM...");
    try {
      const res = await fetch(`${BACKEND_URL}/fetch-new-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: userProfile?.orgId || "sd_001" })
      });
      const d = await res.json();
      alert(d.success ? `✅ Sync Done!` : `ℹ️ ${d.message}`);
    } catch (e) { alert("❌ Backend Error."); }
  };

  const handlePortalSwitch = (mode) => {
    localStorage.setItem('aura_portal', mode);
    setPortalMode(mode);
  };

  const deleteLead = async (id) => { if (window.confirm("Delete?")) await deleteDoc(doc(db, "leads", id)); };
  const executeWA = (l) => window.open(`https://wa.me/91${getValidNumber(l)}?text=Hello...`);
  const executeCall = (l) => window.open(`tel:${getValidNumber(l)}`);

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
          <div onClick={() => handlePortalSwitch('corporate')} style={{ background: '#111', padding: '50px', borderRadius: '35px', border: '2px solid #0070f3', cursor: 'pointer', textAlign: 'center', width: '280px' }}>
            <div style={{ fontSize: '50px' }}>🏢</div><h2 style={{ color: '#fff' }}>CORPORATE</h2>
          </div>
          <div onClick={() => handlePortalSwitch('education')} style={{ background: '#111', padding: '50px', borderRadius: '35px', border: '2px solid #00ffcc', cursor: 'pointer', textAlign: 'center', width: '280px' }}>
            <div style={{ fontSize: '50px' }}>🎓</div><h2 style={{ color: '#fff' }}>COLLEGE</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', background: '#050505', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>

        <div style={{ background: '#111', padding: '45px', borderRadius: '35px', border: '1px solid #222', marginBottom: '40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: portalMode === 'corporate' ? '#0070f3' : '#00ffcc', fontSize: '40px', fontWeight: '900' }}>{portalMode.toUpperCase()} PANEL</h2>
            <button onClick={() => handlePortalSwitch('selection')} style={{ background: '#222', color: '#fff', padding: '12px 20px', borderRadius: '15px', border: 'none', cursor: 'pointer' }}>SWITCH UNIT</button>
          </div>
          <div style={{ display: 'flex', gap: '15px', marginTop: '40px' }}>
            <button onClick={handleAIDataFetch} style={{ background: '#6200ea', padding: '15px 30px', borderRadius: '18px', border: 'none', color: '#fff', fontWeight: 'bold' }}>FETCH DATA</button>
            <button onClick={() => { setEditingId('new'); setEditData({ status: 'Fresh', timeline: [] }); }} style={{ background: '#fff', color: '#000', padding: '15px 30px', borderRadius: '18px', border: 'none', fontWeight: 'bold' }}>+ ADD LEAD</button>
            <button onClick={() => { const ws = XLSX.utils.json_to_sheet(leads); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data"); XLSX.writeFile(wb, "SD_Export.xlsx"); }} style={{ background: '#2e7d32', color: '#fff', padding: '15px 30px', borderRadius: '18px', border: 'none' }}>EXPORT</button>
          </div>
        </div>

        <input type="text" placeholder="Search..." onChange={(e) => setSearchTerm(e.target.value)} style={{ width: '100%', padding: '25px', borderRadius: '30px', background: '#111', border: '1px solid #222', color: '#fff', marginBottom: '40px', fontSize: '18px' }} />

        <div style={{ background: '#111', borderRadius: '35px', border: '1px solid #222', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#1a1a1a', color: '#888', fontSize: '11px', textTransform: 'uppercase' }}>
              <tr><th style={{ padding: '30px' }}>SEL</th><th>IDENTITY</th><th>CONTACT</th><th>STAFF</th><th>STATUS</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              {leads.filter(l => l.name?.toLowerCase().includes(searchTerm.toLowerCase())).map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '30px' }}><input type="checkbox" style={{ width: '20px', height: '20px' }} /></td>
                  <td><b>{l.name}</b><br /><small>{l.courseName}</small></td>
                  <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{getValidNumber(l)}</td>
                  <td>
                    <select value={l.staffName || ''} onChange={(e) => updateDoc(doc(db, "leads", l.id), { staffName: e.target.value })} style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '8px', borderRadius: '10px' }}>
                      <option value="">Assign Staff</option><option value="Staff 1">Staff 1</option><option value="Staff 2">Staff 2</option>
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

        {/* --- FULL MODAL --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.98)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ background: '#111', padding: '50px', borderRadius: '45px', width: '95%', maxWidth: '900px', border: '2px solid #0070f3', maxHeight: '92vh', overflowY: 'auto' }}>
              <h3 style={{ color: '#0070f3', fontSize: '32px', fontWeight: '900', marginBottom: '30px' }}>Master Profile Update</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <input placeholder="Student Name" value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} style={{ padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Parent Name" value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} style={{ padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Contact" value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} style={{ padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Email" value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} style={{ padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Aadhar No" value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} style={{ padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input type="datetime-local" value={editData.followup || ''} onChange={e => setEditData({ ...editData, followup: e.target.value })} style={{ padding: '15px', borderRadius: '12px', background: '#000', border: '1px solid #333', color: '#fff' }} />

                <div style={{ gridColumn: 'span 2', background: '#000', padding: '20px', borderRadius: '20px', border: '1px solid #222' }}>
                  <label style={{ color: '#0070f3', fontWeight: 'bold' }}>SYSTEM LOGS</label>
                  <div style={{ maxHeight: '100px', overflowY: 'auto', margin: '15px 0' }}>
                    {editData.timeline?.map((t, i) => (<div key={i} style={{ fontSize: '12px', borderLeft: '2px solid #0070f3', paddingLeft: '15px', marginBottom: '10px' }}>{t.msg} ({t.date})</div>))}
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input placeholder="Log update..." value={newRemark} onChange={e => setNewRemark(e.target.value)} style={{ flex: 1, padding: '12px', background: '#111', border: '1px solid #333', color: '#fff', borderRadius: '10px' }} />
                    <button onClick={() => { if (!newRemark) return; setEditData({ ...editData, timeline: [...(editData.timeline || []), { date: new Date().toLocaleString(), msg: newRemark }] }); setNewRemark(""); }} style={{ background: '#0070f3', color: '#fff', padding: '0 25px', borderRadius: '12px', fontWeight: 'bold' }}>ADD</button>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
                <button onClick={handleMasterSave} style={{ flex: 2, padding: '20px', background: '#0070f3', color: '#fff', borderRadius: '25px', fontWeight: 'bold', border: 'none' }}>UPDATE MASTER</button>
                <button onClick={() => setEditingId(null)} style={{ flex: 1, padding: '20px', background: '#222', color: '#fff', borderRadius: '25px', border: 'none' }}>CANCEL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;