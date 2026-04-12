import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, updateDoc, doc, where, getDoc,
  deleteDoc
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import * as XLSX from 'xlsx';

// --- THEME CONSTANTS (Blue Dominant, Green Glow) ---
const THEME = {
  bg: '#000814', // Deep Blue-Black
  surface: '#001d3d', // Dominant Blue
  accent: '#00ffcc', // Green Glow
  text: '#ffffff', // White Element
  border: '#003566'
};

const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => (
  <div style={{ background: THEME.bg, height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
    <div style={{ background: THEME.surface, padding: '60px', borderRadius: '40px', textAlign: 'center', border: `2px solid ${THEME.accent}`, width: '420px', boxShadow: `0 0 50px ${THEME.accent}33` }}>
      <h1 style={{ color: THEME.text, fontSize: '35px', fontWeight: '900' }}>AURASYNK <span style={{ color: THEME.accent }}>AI</span></h1>
      <p style={{ color: THEME.accent, fontSize: '10px', letterSpacing: '4px', marginBottom: '40px' }}>AUTOMATION SaaS ENGINE</p>
      <input type="email" placeholder="SaaS Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '16px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px', marginBottom: '20px' }} />
      <input type="password" placeholder="Access Key" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '16px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px', marginBottom: '30px' }} />
      <button onClick={loginFunc} style={{ width: '100%', padding: '18px', background: `linear-gradient(45deg, #0070f3, ${THEME.accent})`, color: '#000', borderRadius: '15px', fontWeight: '900', border: 'none', cursor: 'pointer' }}>INITIALIZE AURASYNK</button>
    </div>
  </div>
);

function App() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [leads, setLeads] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // ✅ Link Detection (Consultant vs Direct)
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

  // ✅ Lead Fetch Automation (Live Firestore Listener)
  useEffect(() => {
    if (user && userProfile?.orgId) {
      const q = query(collection(db, "leads"), where("orgId", "==", userProfile.orgId), orderBy("createdAt", "desc"));
      return onSnapshot(q, (s) => setLeads(s.docs.map(d => ({ id: d.id, ...d.data() }))));
    }
  }, [user, userProfile]);

  const handleCall = (l) => {
    const num = l.studentMobile || l.mobile;
    window.location.href = `tel:${num}`;
  };

  const handleMasterSave = async () => {
    const sourceTag = isConsultantMode ? 'Consultant' : (editData.source || 'Website');
    const finalData = { ...editData, orgId: userProfile.orgId, source: sourceTag };

    if (editingId === 'new') await addDoc(collection(db, "leads"), { ...finalData, createdAt: serverTimestamp() });
    else await updateDoc(doc(db, "leads", editingId), finalData);
    setEditingId(null);
  };

  if (!user) return <LoginComponent email={email} setEmail={setEmail} password={password} setPassword={setPassword} loginFunc={() => signInWithEmailAndPassword(auth, email, password)} />;

  const filteredLeads = leads.filter(l => activeFilter === 'all' || l.status === activeFilter);

  return (
    <div style={{ background: THEME.bg, minHeight: '100vh', color: THEME.text, fontFamily: 'sans-serif', padding: '30px' }}>
      <div style={{ maxWidth: '1750px', margin: '0 auto' }}>

        {/* --- DYNAMIC DASHBOARD HEADER --- */}
        <div style={{ background: THEME.surface, padding: '40px', borderRadius: '35px', border: `1px solid ${THEME.border}`, marginBottom: '30px', boxShadow: `0 10px 30px rgba(0,255,204,0.05)` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '35px' }}>
            <h1 style={{ margin: 0, fontWeight: '900', fontSize: '35px' }}>AURASYNK <span style={{ color: THEME.accent }}>TECH PRO</span></h1>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button style={{ background: '#fff', color: '#000', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>IMPORT</button>
              <button onClick={() => { setEditingId('new'); setEditData({ status: 'new' }); }} style={{ background: '#0070f3', color: '#fff', padding: '12px 25px', borderRadius: '12px', fontWeight: 'bold' }}>+ ADD NEW LEAD</button>
              <button style={{ background: THEME.border, color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '12px' }}>BULK SMS</button>
              <button style={{ background: THEME.border, color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '12px' }}>BULK EMAIL</button>
              <button onClick={() => { const ws = XLSX.utils.json_to_sheet(leads); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data"); XLSX.writeFile(wb, "AuraSync_Data.xlsx"); }} style={{ background: '#2e7d32', color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '12px' }}>EXPORT</button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => setActiveFilter('interested')} style={{ flex: 1, padding: '15px', borderRadius: '15px', background: activeFilter === 'interested' ? THEME.accent : '#000', color: activeFilter === 'interested' ? '#000' : '#fff', fontWeight: 'bold', border: 'none' }}>INTERESTED</button>
            <button onClick={() => setActiveFilter('admission done')} style={{ flex: 1, padding: '15px', borderRadius: '15px', background: activeFilter === 'admission done' ? THEME.accent : '#000', color: activeFilter === 'admission done' ? '#000' : '#fff', fontWeight: 'bold', border: 'none' }}>ADMISSION DONE</button>
            <button onClick={() => setActiveFilter('doc. pending')} style={{ flex: 1, padding: '15px', borderRadius: '15px', background: activeFilter === 'doc. pending' ? THEME.accent : '#000', color: activeFilter === 'doc. pending' ? '#000' : '#fff', fontWeight: 'bold', border: 'none' }}>DOCS PENDING</button>
            <button onClick={() => setActiveFilter('all')} style={{ padding: '15px 40px', borderRadius: '15px', background: '#222', color: '#fff', border: 'none' }}>SHOW ALL</button>
          </div>
        </div>

        {/* --- AUTOMATED DATA TABLE --- */}
        <div style={{ background: THEME.surface, borderRadius: '30px', overflow: 'hidden', border: `1px solid ${THEME.border}` }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#003566', color: THEME.accent, textTransform: 'uppercase', fontSize: '11px' }}>
              <tr>
                <th style={{ padding: '25px' }}>SEL</th>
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
                <tr key={l.id} style={{ borderBottom: `1px solid ${THEME.bg}`, transition: '0.3s' }}>
                  <td style={{ padding: '25px' }}><input type="checkbox" style={{ accentColor: THEME.accent }} /></td>
                  <td><b>{l.name}</b><br /><small style={{ color: '#0070f3' }}>Source: {l.source}</small></td>
                  <td>{l.enrolment || 'N/A'}</td>
                  <td style={{ color: THEME.accent, fontWeight: 'bold' }}>{l.studentMobile || l.mobile}</td>
                  <td>
                    <select value={l.staffType || 'Direct'} onChange={(e) => updateDoc(doc(db, "leads", l.id), { staffType: e.target.value })} style={{ background: '#000', color: '#fff', border: `1px solid ${THEME.border}`, padding: '8px', borderRadius: '10px' }}>
                      <option value="Direct">Direct</option><option value="Consultant">Consultant</option>
                    </select>
                  </td>
                  <td>
                    <span style={{ padding: '6px 15px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', background: l.status === 'admission done' ? THEME.accent : '#111', color: l.status === 'admission done' ? '#000' : '#fff' }}>
                      {(l.status || 'NEW').toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button onClick={() => window.open(`https://wa.me/91${l.studentMobile || l.mobile}`)} style={{ background: '#25d366', border: 'none', padding: '10px', borderRadius: '12px' }}>WA</button>
                      <button onClick={() => handleCall(l)} style={{ background: '#0070f3', border: 'none', padding: '10px 15px', borderRadius: '12px', color: '#fff', fontWeight: 'bold' }}>📞 CALL</button>
                      <button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#fff', color: '#000', border: 'none', padding: '10px 15px', borderRadius: '12px', fontWeight: 'bold' }}>EDIT</button>
                      <button onClick={() => deleteDoc(doc(db, "leads", l.id))} style={{ background: '#333', border: 'none', padding: '10px 15px', borderRadius: '12px', color: '#fff' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* --- EXTREME EDIT MENU (AURASYNC MASTER FORM) --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,8,20,0.95)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(10px)' }}>
            <div style={{ background: THEME.surface, padding: '50px', borderRadius: '45px', width: '95%', maxWidth: '1100px', border: `2px solid ${THEME.accent}`, maxHeight: '90vh', overflowY: 'auto' }}>
              <h2 style={{ color: THEME.accent, marginBottom: '35px', fontWeight: '900' }}>AURASYNC STUDENT MASTER RECORD</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>

                {/* Consultant Extra Field Logic */}
                {(isConsultantMode || editData.staffType === 'Consultant') && (
                  <input placeholder="Consultant Name" value={editData.consultantName || ''} onChange={e => setEditData({ ...editData, consultantName: e.target.value })} style={{ gridColumn: 'span 3', padding: '18px', background: '#000', border: `1px solid ${THEME.accent}`, color: '#fff', borderRadius: '15px' }} />
                )}

                <input placeholder="Student Name" value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Enrolment Number" value={editData.enrolment || ''} onChange={e => setEditData({ ...editData, enrolment: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Student Mobile" value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Parents Name" value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Parent Mobile" value={editData.parentMobile || ''} onChange={e => setEditData({ ...editData, parentMobile: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Student Email ID" value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Photo ID (Aadhar / PAN)" value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />

                <select value={editData.scholarship || 'no'} onChange={e => setEditData({ ...editData, scholarship: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }}>
                  <option value="no">Scholarship: NO</option><option value="yes">Scholarship: YES</option>
                </select>

                <div style={{ display: 'flex', gap: '5px' }}>
                  <input placeholder="10th %" value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} style={{ width: '50%', padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                  <input placeholder="12th %" value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} style={{ width: '50%', padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                </div>

                <select value={editData.level || 'UG'} onChange={e => setEditData({ ...editData, level: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }}>
                  <option value="UG">Undergraduate (UG)</option><option value="PG">Postgraduate (PG)</option>
                </select>

                <input placeholder="Course" value={editData.course || ''} onChange={e => setEditData({ ...editData, course: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="City" value={editData.city || ''} onChange={e => setEditData({ ...editData, city: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Pincode" value={editData.pincode || ''} onChange={e => setEditData({ ...editData, pincode: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />

                <select value={editData.status || 'new'} onChange={e => setEditData({ ...editData, status: e.target.value })} style={{ gridColumn: 'span 3', padding: '22px', background: '#000', border: `2px solid ${THEME.accent}`, color: THEME.accent, borderRadius: '20px', fontWeight: 'bold', fontSize: '18px' }}>
                  <option value="new">NEW LEAD</option>
                  <option value="interested">INTERESTED</option>
                  <option value="not interested">NOT INTERESTED</option>
                  <option value="admission done">ADMISSION DONE</option>
                  <option value="doc. pending">DOCS PENDING</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
                <button onClick={handleMasterSave} style={{ flex: 1, padding: '25px', background: `linear-gradient(45deg, #0070f3, ${THEME.accent})`, color: '#000', borderRadius: '25px', fontWeight: '900', border: 'none', fontSize: '18px' }}>SYNC TO AURASYNK MASTER</button>
                <button onClick={() => setEditingId(null)} style={{ padding: '25px 60px', background: '#111', color: '#fff', borderRadius: '25px', border: '1px solid #333' }}>CLOSE</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;