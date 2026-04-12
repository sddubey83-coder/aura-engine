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

// --- AUTH UI (BLUE DOMINANT & GREEN GLOW) ---
const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => (
  <div style={{ background: 'radial-gradient(circle, #001f3f 0%, #000 100%)', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
    <div style={{ background: 'rgba(0, 31, 63, 0.8)', padding: '60px', borderRadius: '40px', textAlign: 'center', border: '2px solid #00ffcc', width: '420px', boxShadow: '0 0 50px rgba(0, 255, 204, 0.2)' }}>
      <h1 style={{ color: '#fff', fontSize: '32px', fontWeight: '900' }}>AURASYNC <span style={{ color: '#00ffcc' }}>AI</span></h1>
      <p style={{ color: '#0070f3', fontSize: '10px', letterSpacing: '3px', marginBottom: '40px' }}>EXTREME SAAS ENGINE</p>
      <input type="email" placeholder="SaaS Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '16px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px', marginBottom: '20px' }} />
      <input type="password" placeholder="Access Key" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '16px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px', marginBottom: '30px' }} />
      <button onClick={loginFunc} style={{ width: '100%', padding: '18px', background: 'linear-gradient(45deg, #0070f3, #00ffcc)', color: '#000', borderRadius: '15px', fontWeight: '900', border: 'none', cursor: 'pointer' }}>AUTHORIZE SYSTEM</button>
    </div>
  </div>
);

function App() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [leads, setLeads] = useState([]);
  const [filter, setFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newRemark, setNewRemark] = useState('');

  // 1. Unified Logic for Consultant vs Direct
  const isConsultantMode = window.location.hash.includes('consultant');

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

  const handleCall = async (l) => {
    const num = l.studentMobile || l.mobile;
    try {
      await fetch(`${BACKEND_URL}/make-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: `+91${num}`, orgId: userProfile?.orgId })
      });
      alert("☎️ AI Sync: Calling...");
    } catch (e) { window.location.href = `tel:${num}`; }
  };

  const handleMasterSave = async () => {
    const data = { ...editData, orgId: userProfile.orgId, source: isConsultantMode ? 'Consultant' : (editData.source || 'Website') };
    if (editingId === 'new') await addDoc(collection(db, "leads"), { ...data, createdAt: serverTimestamp() });
    else await updateDoc(doc(db, "leads", editingId), data);
    setEditingId(null);
  };

  if (!user) return <LoginComponent email={email} setEmail={setEmail} password={password} setPassword={setPassword} loginFunc={() => signInWithEmailAndPassword(auth, email, password)} />;

  const filteredLeads = leads.filter(l => filter === 'all' || l.status === filter);

  return (
    <div style={{ background: '#000814', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif', padding: '30px' }}>
      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>

        {/* --- HEADER DASHBOARD --- */}
        <div style={{ background: '#001d3d', padding: '40px', borderRadius: '30px', border: '1px solid #003566', marginBottom: '30px', boxShadow: '0 10px 30px rgba(0,255,204,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1 style={{ margin: 0, fontWeight: '900', color: '#00ffcc' }}>AURASYNC <span style={{ color: '#fff' }}>DASHBOARD</span></h1>
            <button onClick={() => signOut(auth)} style={{ background: '#ff1744', border: 'none', padding: '10px 20px', borderRadius: '10px', color: '#fff' }}>LOGOUT</button>
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '30px', flexWrap: 'wrap' }}>
            <button style={{ background: '#fff', color: '#000', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>IMPORT</button>
            <button onClick={() => { setEditingId('new'); setEditData({ status: 'new', timeline: [] }); }} style={{ background: '#0070f3', color: '#fff', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>+ ADD NEW LEAD</button>
            <button style={{ background: '#003566', color: '#fff', padding: '12px 25px', borderRadius: '12px' }}>BULK SMS</button>
            <button style={{ background: '#003566', color: '#fff', padding: '12px 25px', borderRadius: '12px' }}>BULK EMAIL</button>
            <button onClick={() => setFilter('interested')} style={{ background: '#00ffcc', color: '#000', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>INTERESTED</button>
            <button onClick={() => setFilter('admission done')} style={{ background: '#00ffcc', color: '#000', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>ADMISSION DONE</button>
            <button onClick={() => setFilter('doc. pending')} style={{ background: '#00ffcc', color: '#000', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>DOCS PENDING</button>
            <button onClick={() => setFilter('all')} style={{ background: '#222', color: '#fff', padding: '12px 25px', borderRadius: '12px' }}>ALL LEADS</button>
          </div>
        </div>

        {/* --- MAIN TABLE --- */}
        <div style={{ background: '#001d3d', borderRadius: '25px', overflow: 'hidden', border: '1px solid #003566' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#003566', color: '#00ffcc', fontSize: '12px', textTransform: 'uppercase' }}>
              <tr>
                <th style={{ padding: '20px' }}>SEL</th>
                <th>IDENTITY</th>
                <th>ENROLMENT</th>
                <th>MOBILE</th>
                <th>STAFF / SOURCE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #001d3d', background: 'rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '20px' }}><input type="checkbox" /></td>
                  <td><b>{l.name}</b><br /><small style={{ color: '#888' }}>{l.course}</small></td>
                  <td>{l.enrolment || 'N/A'}</td>
                  <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{l.studentMobile || l.mobile}</td>
                  <td>
                    <select value={l.staffType || 'Direct'} style={{ background: '#000', color: '#fff', border: '1px solid #0070f3', padding: '5px', borderRadius: '5px' }}>
                      <option value="Direct">Direct</option>
                      <option value="Consultant">Consultant</option>
                    </select>
                  </td>
                  <td><span style={{ padding: '5px 15px', borderRadius: '20px', background: l.status === 'admission done' ? '#00ffcc' : '#111', color: l.status === 'admission done' ? '#000' : '#fff', fontSize: '12px' }}>{l.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleCall(l)} style={{ background: '#0070f3', border: 'none', padding: '8px 15px', borderRadius: '8px', color: '#fff' }}>📞 CALL</button>
                      <button onClick={() => window.open(`https://wa.me/91${l.studentMobile || l.mobile}`)} style={{ background: '#25d366', border: 'none', padding: '8px 15px', borderRadius: '8px', color: '#fff' }}>WA</button>
                      <button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#222', border: '1px solid #444', padding: '8px 15px', borderRadius: '8px', color: '#fff' }}>EDIT</button>
                      <button onClick={() => deleteDoc(doc(db, "leads", l.id))} style={{ background: '#333', border: 'none', padding: '8px 15px', borderRadius: '8px', color: '#fff' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* --- EXTREME EDIT MODAL --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ background: '#001d3d', padding: '50px', borderRadius: '40px', width: '90%', maxWidth: '1000px', border: '2px solid #00ffcc', maxHeight: '90vh', overflowY: 'auto' }}>
              <h2 style={{ color: '#00ffcc', marginBottom: '30px' }}>MASTER STUDENT PROFILE</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
                {isConsultantMode && <input placeholder="Consultant Name" value={editData.consultantName || ''} onChange={e => setEditData({ ...editData, consultantName: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px', gridColumn: 'span 3' }} />}
                <input placeholder="Student Name" value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Enrolment" value={editData.enrolment || ''} onChange={e => setEditData({ ...editData, enrolment: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Mobile" value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Parent Name" value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Parent Mobile" value={editData.parentMobile || ''} onChange={e => setEditData({ ...editData, parentMobile: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Email ID" value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Aadhar/PAN (ID)" value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <select value={editData.scholarship || 'no'} onChange={e => setEditData({ ...editData, scholarship: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }}>
                  <option value="no">Scholarship: NO</option><option value="yes">Scholarship: YES</option>
                </select>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <input placeholder="10%" value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} style={{ width: '50%', padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                  <input placeholder="12%" value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} style={{ width: '50%', padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                </div>
                <select value={editData.level || 'UG'} onChange={e => setEditData({ ...editData, level: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }}>
                  <option value="UG">UG</option><option value="PG">PG</option>
                </select>
                <input placeholder="Course" value={editData.course || ''} onChange={e => setEditData({ ...editData, course: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="City" value={editData.city || ''} onChange={e => setEditData({ ...editData, city: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <input placeholder="Pincode" value={editData.pincode || ''} onChange={e => setEditData({ ...editData, pincode: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '10px' }} />
                <select value={editData.status || 'new'} onChange={e => setEditData({ ...editData, status: e.target.value })} style={{ padding: '15px', background: '#000', border: '1px solid #00ffcc', color: '#fff', borderRadius: '10px', fontWeight: 'bold' }}>
                  <option value="new">NEW</option><option value="interested">INTERESTED</option><option value="not interested">NOT INTERESTED</option>
                  <option value="admission done">ADMISSION DONE</option><option value="doc. pending">DOCS PENDING</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
                <button onClick={handleMasterSave} style={{ flex: 1, padding: '20px', background: 'linear-gradient(45deg, #0070f3, #00ffcc)', color: '#000', borderRadius: '20px', fontWeight: 'bold', border: 'none' }}>UPDATE STUDENT RECORD</button>
                <button onClick={() => setEditingId(null)} style={{ padding: '20px 40px', background: '#222', color: '#fff', borderRadius: '20px', border: 'none' }}>CANCEL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;