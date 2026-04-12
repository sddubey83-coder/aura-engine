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

// --- LOGIN UI (ORIGINAL) ---
const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => {
  return (
    <div style={{ background: '#000', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
      <div style={{ background: '#111', padding: '60px', borderRadius: '40px', textAlign: 'center', border: '2px solid #0070f3', width: '420px' }}>
        <h1 style={{ color: '#0070f3', fontSize: '36px', fontWeight: '900' }}>Aura Engine v100cr</h1>
        <p style={{ color: '#444', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '10px' }}>SD SOLUTIONS GLOBAL</p>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '15px', margin: '20px 0 10px 0', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px' }} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '15px', margin: '10px 0 30px 0', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '15px' }} />
        <button onClick={loginFunc} style={{ width: '100%', padding: '18px', background: '#0070f3', color: '#fff', border: 'none', borderRadius: '15px', fontWeight: 'bold' }}>AUTHORIZE</button>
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
  const [portalMode, setPortalMode] = useState('selection');

  const getValidNumber = (lead) => lead?.studentMobile || lead?.mobile || lead?.contact || "";
  const getValidEmail = (lead) => lead?.email || lead?.studentEmail || "";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) setUserProfile(userSnap.data());
      } else {
        setUser(null);
        setPortalMode('selection');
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
        <h1 style={{ color: '#0070f3', fontSize: '48px', fontWeight: '900' }}>AURA ENGINE <span style={{ color: '#00ffcc' }}>v100cr</span></h1>
        <div style={{ display: 'flex', gap: '30px', marginTop: '40px' }}>
          <div onClick={() => setPortalMode('corporate')} style={{ background: '#111', padding: '50px', borderRadius: '30px', border: '2px solid #0070f3', cursor: 'pointer', textAlign: 'center', width: '250px' }}>
            <h2 style={{ color: '#fff' }}>🏢 CORPORATE</h2>
          </div>
          <div onClick={() => setPortalMode('education')} style={{ background: '#111', padding: '50px', borderRadius: '30px', border: '2px solid #00ffcc', cursor: 'pointer', textAlign: 'center', width: '250px' }}>
            <h2 style={{ color: '#fff' }}>🎓 EDUCATION</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', background: '#050505', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>
      <div style={{ background: '#111', padding: '40px', borderRadius: '30px', border: '1px solid #222', marginBottom: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ color: portalMode === 'corporate' ? '#0070f3' : '#00ffcc', fontSize: '32px' }}>{portalMode.toUpperCase()} UNIT</h2>
          <button onClick={() => setPortalMode('selection')} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontWeight: 'bold' }}>← CHANGE UNIT</button>
        </div>
        <div style={{ display: 'flex', gap: '15px' }}>
          <button onClick={() => { setEditingId('new'); setEditData({ status: 'Fresh', timeline: [] }); }} style={{ padding: '15px 30px', borderRadius: '15px', background: '#fff', color: '#000', fontWeight: 'bold' }}>+ ADD LEAD</button>
          <button onClick={() => signOut(auth)} style={{ padding: '15px 30px', borderRadius: '15px', background: '#333', color: '#fff', border: 'none' }}>LOGOUT</button>
        </div>
      </div>

      <input type="text" placeholder={`Quick Search ${portalMode}...`} onChange={(e) => setSearchTerm(e.target.value)} style={{ width: '100%', padding: '20px', borderRadius: '20px', background: '#111', border: '1px solid #222', color: '#fff', marginBottom: '30px', fontSize: '18px' }} />

      <div style={{ background: '#111', borderRadius: '30px', border: '1px solid #222', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: '#1a1a1a', color: '#555', fontSize: '12px' }}>
            <tr><th style={{ padding: '25px' }}>NAME</th><th>CONTACT</th><th>INFO</th><th>STATUS</th><th>ACTIONS</th></tr>
          </thead>
          <tbody>
            {leads.filter(l => l.name?.toLowerCase().includes(searchTerm.toLowerCase())).map(l => (
              <tr key={l.id} style={{ borderBottom: '1px solid #222' }}>
                <td style={{ padding: '25px' }}><b>{l.name}</b><br /><small>{l.courseName}</small></td>
                <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{getValidNumber(l)}</td>
                <td>{portalMode === 'corporate' ? (l.location || 'Indore') : `${l.p12 || 0}% Mark`}</td>
                <td>{l.status}</td>
                <td><button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px' }}>EDIT</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- MASTER EDIT MODAL (RE-ADDED ALL MISSING FEATURES) --- */}
      {editingId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ background: '#111', padding: '50px', borderRadius: '40px', width: '90%', maxWidth: '850px', border: '2px solid #0070f3', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ color: '#0070f3', fontSize: '28px', marginBottom: '30px' }}>Master Profile: {editData.name || 'New Lead'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '25px' }}>
              <div><label style={{ color: '#555', fontSize: '11px' }}>FULL NAME</label><input style={{ width: '100%', padding: '15px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '12px' }} value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} /></div>
              <div><label style={{ color: '#555', fontSize: '11px' }}>PHONE</label><input style={{ width: '100%', padding: '15px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '12px' }} value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} /></div>

              {portalMode === 'education' && (
                <>
                  <div><label style={{ color: '#555', fontSize: '11px' }}>10TH %</label><input style={{ width: '100%', padding: '15px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '12px' }} value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} /></div>
                  <div><label style={{ color: '#555', fontSize: '11px' }}>12TH %</label><input style={{ width: '100%', padding: '15px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '12px' }} value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} /></div>
                </>
              )}

              <div style={{ gridColumn: 'span 2' }}><label style={{ color: '#555', fontSize: '11px' }}>PIPELINE STATUS</label>
                <select style={{ width: '100%', padding: '15px', background: '#1a1a1a', border: '1px solid #0070f3', color: '#fff', borderRadius: '12px' }} value={editData.status || 'Fresh'} onChange={e => setEditData({ ...editData, status: e.target.value })}>
                  <option value="Fresh">NEW LEAD</option>
                  <option value="Hot">🔥 HOT TARGET</option>
                  <option value="Admission Done">✅ COMPLETED</option>
                </select>
              </div>

              {/* TIMELINE LOGS (RESTORED) */}
              <div style={{ gridColumn: 'span 2', background: '#000', padding: '25px', borderRadius: '20px', border: '1px solid #333' }}>
                <label style={{ color: '#0070f3', fontWeight: 'bold' }}>SYSTEM LOGS</label>
                <div style={{ maxHeight: '150px', overflowY: 'auto', margin: '15px 0' }}>
                  {editData.timeline?.map((t, i) => (
                    <div key={i} style={{ fontSize: '12px', borderLeft: '2px solid #0070f3', paddingLeft: '15px', marginBottom: '10px' }}>
                      <span style={{ color: '#555' }}>{t.date}</span><br />{t.msg}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input placeholder="Add latest update..." style={{ flex: 1, padding: '12px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '10px' }} value={newRemark} onChange={e => setNewRemark(e.target.value)} />
                  <button onClick={() => { if (!newRemark) return; setEditData({ ...editData, timeline: [...(editData.timeline || []), { date: new Date().toLocaleString(), msg: newRemark }] }); setNewRemark(""); }} style={{ background: '#0070f3', color: '#fff', padding: '0 20px', borderRadius: '10px' }}>ADD</button>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
              <button onClick={handleMasterSave} style={{ flex: 2, padding: '20px', background: '#0070f3', color: '#fff', borderRadius: '15px', fontWeight: 'bold' }}>UPDATE DATABASE</button>
              <button onClick={() => setEditingId(null)} style={{ flex: 1, padding: '20px', background: '#222', color: '#fff', borderRadius: '15px' }}>CANCEL</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;