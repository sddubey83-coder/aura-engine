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

const BACKEND_URL = "https://aura-backend-njyh.onrender.com";

// --- SaaS AUTH INTERFACE ---
const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => (
  <div style={{ background: '#000', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
    <div style={{ background: '#111', padding: '60px', borderRadius: '40px', textAlign: 'center', border: '2px solid #0070f3', width: '420px', boxShadow: '0 20px 60px rgba(0, 112, 243, 0.3)' }}>
      <h1 style={{ color: '#0070f3', fontSize: '32px', fontWeight: '900' }}>Aura Engine AI v100cr</h1>
      <p style={{ color: '#444', fontSize: '10px', letterSpacing: '2px', marginBottom: '40px' }}>SaaS MULTI-TENANT PRO | SD SOLUTIONS</p>
      <input type="email" placeholder="SaaS ID / Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '16px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px', marginBottom: '20px' }} />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '16px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px', marginBottom: '30px' }} />
      <button onClick={loginFunc} style={{ width: '100%', padding: '18px', background: '#0070f3', color: '#fff', borderRadius: '15px', fontWeight: '900', border: 'none', cursor: 'pointer' }}>LOGIN TO SaaS</button>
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

  useEffect(() => {
    onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists()) setUserProfile(snap.data());
      } else setUser(null);
    });
  }, []);

  useEffect(() => {
    if (user && userProfile?.orgId) {
      const q = query(collection(db, "leads"), where("orgId", "==", userProfile.orgId), orderBy("createdAt", "desc"));
      return onSnapshot(q, (s) => setLeads(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    }
  }, [user, userProfile]);

  // ✅ AI TWILIO CALLING (No More 404 Errors)
  const handleCall = async (l) => {
    const num = l.studentMobile || l.mobile || l.contact || "";
    if (!num) return alert("Contact Missing!");
    try {
      const response = await fetch(`${BACKEND_URL}/make-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: `+91${num}`, orgId: userProfile?.orgId })
      });
      if (response.ok) alert("☎️ AI Connecting...");
      else throw new Error();
    } catch (e) { window.location.href = `tel:${num}`; }
  };

  const handleWA = (l, msg) => window.open(`https://wa.me/91${l.studentMobile || l.mobile || l.contact || ""}?text=${encodeURIComponent(msg)}`);

  const handleMasterSave = async () => {
    const p = { ...editData, orgId: userProfile.orgId };
    if (editingId === 'new') await addDoc(collection(db, "leads"), { ...p, createdAt: serverTimestamp() });
    else await updateDoc(doc(db, "leads", editingId), p);
    setEditingId(null);
  };

  if (!user) return <LoginComponent email={email} setEmail={setEmail} password={password} setPassword={setPassword} loginFunc={() => signInWithEmailAndPassword(auth, email, password)} />;

  return (
    <div style={{ padding: '40px', background: '#050505', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>

        {/* --- ULTIMATE SaaS HEADER --- */}
        <div style={{ background: '#111', padding: '45px', borderRadius: '35px', border: '1px solid #222', marginBottom: '40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ color: '#0070f3', fontSize: '38px', fontWeight: '900' }}>SD SOLUTIONS <span style={{ color: '#fff', fontSize: '14px' }}>SaaS AI ENGINE</span></h2>
            <button onClick={() => signOut(auth)} style={{ background: '#222', color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '15px' }}>LOGOUT</button>
          </div>
          <div style={{ display: 'flex', gap: '15px', marginTop: '40px', flexWrap: 'wrap' }}>
            <button onClick={() => alert("🪄 AI Sync: Processing Leads...")} style={{ background: '#6200ea', color: '#fff', padding: '16px 30px', borderRadius: '18px', border: 'none', fontWeight: 'bold' }}>AI FETCH</button>
            <button onClick={() => { setEditingId('new'); setEditData({ status: 'Fresh', timeline: [] }); }} style={{ background: '#fff', color: '#000', padding: '16px 30px', borderRadius: '18px', border: 'none', fontWeight: 'bold' }}>+ ADD LEAD</button>
            <button style={{ background: '#d32f2f', color: '#fff', padding: '16px 30px', borderRadius: '18px', border: 'none', fontWeight: 'bold' }}>BULK AI SMS</button>
            <button onClick={() => { const ws = XLSX.utils.json_to_sheet(leads); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data"); XLSX.writeFile(wb, "SaaS_Master_Export.xlsx"); }} style={{ background: '#2e7d32', color: '#fff', padding: '16px 30px', borderRadius: '18px', border: 'none', fontWeight: 'bold' }}>EXPORT</button>
          </div>
        </div>

        <div style={{ background: '#111', padding: '30px', borderRadius: '25px', borderLeft: `5px solid #0070f3`, marginBottom: '40px' }}>
          <label style={{ fontSize: '11px', color: '#555' }}>MASTER TENANT DATABASE</label>
          <h1 style={{ fontSize: '48px', margin: '0' }}>{leads.length} <span style={{ fontSize: '18px', color: '#00ffcc' }}>Leads Active</span></h1>
        </div>

        <input type="text" placeholder="AI Smart Search..." onChange={(e) => setSearchTerm(e.target.value)} style={{ width: '100%', padding: '25px', borderRadius: '30px', background: '#111', border: '1px solid #222', color: '#fff', marginBottom: '40px', fontSize: '18px' }} />

        {/* --- MASTER TABLE --- */}
        <div style={{ background: '#111', borderRadius: '35px', border: '1px solid #222', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#1a1a1a', color: '#888', textTransform: 'uppercase', fontSize: '11px' }}>
              <tr><th style={{ padding: '30px' }}>IDENTITY</th><th>CONTACT</th><th>STAFF</th><th>AI STATUS</th><th>WA</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              {leads.filter(l => (l.name + (l.studentMobile || l.mobile || '') + (l.status || '')).toLowerCase().includes(searchTerm.toLowerCase())).map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '30px' }}><b>{l.name}</b><br /><small style={{ color: '#555' }}>{l.courseName || 'General Lead'}</small></td>
                  <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{l.studentMobile || l.mobile || l.contact}</td>
                  <td>
                    <select value={l.staffName || ''} onChange={(e) => updateDoc(doc(db, "leads", l.id), { staffName: e.target.value })} style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '8px', borderRadius: '10px' }}>
                      <option value="">Assign Staff</option><option value="Staff_Alpha">Staff_Alpha</option><option value="Staff_Beta">Staff_Beta</option>
                    </select>
                  </td>
                  <td>
                    <span style={{ padding: '5px 12px', borderRadius: '20px', fontSize: '12px', background: l.status === 'Hot' ? '#ff1744' : '#222', color: '#fff' }}>
                      {l.status || 'Fresh'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleWA(l, "📄 Your details are ready...")} style={{ background: '#25d366', color: '#fff', border: 'none', padding: '10px 15px', borderRadius: '12px' }}>📄</button>
                      <button onClick={() => handleWA(l, "📍 Track location...")} style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '10px 15px', borderRadius: '12px' }}>📍</button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleCall(l)} style={{ background: '#0070f3', border: 'none', padding: '10px 15px', borderRadius: '12px', color: '#fff', fontWeight: 'bold' }}>📞 CALL</button>
                      <button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#222', color: '#fff', border: '1px solid #444', padding: '10px 15px', borderRadius: '12px' }}>EDIT</button>
                      <button onClick={() => deleteDoc(doc(db, "leads", l.id))} style={{ background: '#333', border: 'none', padding: '10px 15px', borderRadius: '12px' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* --- ADVANCED SaaS MODAL --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.98)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ background: '#111111', padding: '50px 60px', borderRadius: '45px', width: '95%', maxWidth: '900px', border: '2px solid #0070f3', maxHeight: '92vh', overflowY: 'auto' }}>
              <h3 style={{ color: '#0070f3', fontSize: '32px', fontWeight: '900', marginBottom: '30px' }}>MASTER SaaS PROFILE</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '25px' }}>
                <input placeholder="Name" value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Parent Name" value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Mobile" value={editData.studentMobile || editData.mobile || editData.contact || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Email" value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <input placeholder="Aadhar/ID" value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }} />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input placeholder="10%" value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} style={{ flex: 1, padding: '15px', background: '#000', border: '1px solid #333', color: '#fff', borderRadius: '12px' }} />
                  <input placeholder="12%" value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} style={{ flex: 1, padding: '15px', background: '#000', border: '1px solid #333', color: '#fff', borderRadius: '12px' }} />
                </div>
                <select value={editData.scholarship || 'No'} onChange={e => setEditData({ ...editData, scholarship: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }}><option value="No">No Scholarship</option><option value="Yes">Yes Scholarship</option></select>
                <input type="datetime-local" value={editData.followup || ''} onChange={e => setEditData({ ...editData, followup: e.target.value })} style={{ padding: '18px', borderRadius: '15px', background: '#000', border: '1px solid #333', color: '#fff' }} />

                <div style={{ gridColumn: 'span 2', background: '#000', padding: '30px', borderRadius: '25px', border: '1px solid #333' }}>
                  <label style={{ color: '#0070f3', fontWeight: 'bold' }}>AI INTERACTION HISTORY</label>
                  <div style={{ maxHeight: '150px', overflowY: 'auto', margin: '20px 0' }}>
                    {editData.timeline?.map((t, i) => (<div key={i} style={{ fontSize: '13px', borderLeft: '3px solid #0070f3', paddingLeft: '15px', marginBottom: '10px' }}>{t.msg} ({t.date})</div>))}
                  </div>
                  <div style={{ display: 'flex', gap: '15px' }}>
                    <input placeholder="Add AI Remark..." value={newRemark} onChange={e => setNewRemark(e.target.value)} style={{ flex: 1, padding: '15px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px' }} />
                    <button onClick={() => { if (!newRemark) return; setEditData({ ...editData, timeline: [...(editData.timeline || []), { date: new Date().toLocaleString(), msg: newRemark }] }); setNewRemark(""); }} style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '0 30px', borderRadius: '15px', fontWeight: 'bold' }}>ADD</button>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
                <button onClick={handleMasterSave} style={{ flex: 2, padding: '25px', background: '#0070f3', color: '#fff', borderRadius: '25px', fontWeight: 'bold', border: 'none' }}>SYNC SaaS MASTER</button>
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