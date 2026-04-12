import React, { useState, useEffect } from 'react';
import { db, auth } from './firebase';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, updateDoc, doc, where, getDoc,
  deleteDoc
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import * as XLSX from 'xlsx';

const BACKEND_URL = "https://aura-backend-njyh.onrender.com";

// --- AUTH UI (BLUE DOMINANT, GREEN GLOW, WHITE ELEMENTS) ---
const LoginComponent = ({ email, setEmail, password, setPassword, loginFunc }) => (
  <div style={{ background: 'radial-gradient(circle, #001f3f 0%, #000814 100%)', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
    <div style={{ background: 'rgba(0, 31, 63, 0.6)', padding: '60px', borderRadius: '40px', textAlign: 'center', border: '2px solid #00ffcc', width: '420px', boxShadow: '0 0 40px rgba(0, 255, 204, 0.3)', backdropFilter: 'blur(10px)' }}>
      <h1 style={{ color: '#fff', fontSize: '35px', fontWeight: '900', letterSpacing: '2px' }}>AURASYNK <span style={{ color: '#00ffcc' }}>TECH</span></h1>
      <p style={{ color: '#fff', fontSize: '10px', letterSpacing: '4px', marginBottom: '40px', opacity: 0.8 }}>SaaS + AI EXTREME CRM</p>
      <input type="email" placeholder="SaaS ID" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '16px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px', marginBottom: '20px' }} />
      <input type="password" placeholder="Secure Access" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '16px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px', marginBottom: '30px' }} />
      <button onClick={loginFunc} style={{ width: '100%', padding: '18px', background: 'linear-gradient(45deg, #0070f3, #00ffcc)', color: '#000', borderRadius: '15px', fontWeight: '900', border: 'none', cursor: 'pointer', boxShadow: '0 0 20px rgba(0, 255, 204, 0.4)' }}>INITIALIZE ENGINE</button>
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

  // ✅ Link Detection: Website/Social (#/) vs Consultant (#/consultant)
  const isConsultantLink = window.location.hash.includes('consultant');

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
      alert("☎️ AI Connected: AuraSync Calling...");
    } catch (e) { window.location.href = `tel:${num}`; }
  };

  const handleMasterSave = async () => {
    // Dynamic Source Tagging
    const finalSource = isConsultantLink ? 'Consultant' : (editData.source || 'Website');
    const data = { ...editData, orgId: userProfile.orgId, source: finalSource };

    if (editingId === 'new') await addDoc(collection(db, "leads"), { ...data, createdAt: serverTimestamp() });
    else await updateDoc(doc(db, "leads", editingId), data);
    setEditingId(null);
  };

  if (!user) return <LoginComponent email={email} setEmail={setEmail} password={password} setPassword={setPassword} loginFunc={() => signInWithEmailAndPassword(auth, email, password)} />;

  const filteredLeads = leads.filter(l => filter === 'all' || l.status === filter);

  return (
    <div style={{ background: '#000814', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif', padding: '30px' }}>
      <div style={{ maxWidth: '1700px', margin: '0 auto' }}>

        {/* --- HEADER DASHBOARD (BLUE & GREEN THEME) --- */}
        <div style={{ background: '#001f3f', padding: '40px', borderRadius: '35px', border: '1px solid #0070f3', marginBottom: '30px', boxShadow: '0 10px 40px rgba(0,112,243,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
            <h1 style={{ margin: 0, fontWeight: '900', color: '#fff' }}>AURASYNK <span style={{ color: '#00ffcc' }}>TECHNOLOGY</span></h1>
            <button onClick={() => signOut(auth)} style={{ background: '#ff1744', border: 'none', padding: '12px 25px', borderRadius: '15px', color: '#fff', fontWeight: 'bold' }}>SYSTEM LOGOUT</button>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button style={{ background: '#fff', color: '#000', padding: '14px 28px', borderRadius: '15px', fontWeight: '900' }}>IMPORT</button>
            <button onClick={() => { setEditingId('new'); setEditData({ status: 'new', timeline: [] }); }} style={{ background: '#0070f3', color: '#fff', padding: '14px 28px', borderRadius: '15px', fontWeight: '900' }}>+ ADD NEW LEAD</button>
            <button style={{ background: '#003566', color: '#fff', padding: '14px 28px', borderRadius: '15px', border: '1px solid #0070f3' }}>BULK SMS</button>
            <button style={{ background: '#003566', color: '#fff', padding: '14px 28px', borderRadius: '15px', border: '1px solid #0070f3' }}>BULK EMAIL</button>
            <button onClick={() => { const ws = XLSX.utils.json_to_sheet(leads); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Data"); XLSX.writeFile(wb, "AuraSync_Export.xlsx"); }} style={{ background: '#2e7d32', color: '#fff', padding: '14px 28px', borderRadius: '15px' }}>EXPORT</button>
            <div style={{ width: '2px', background: '#003566', margin: '0 10px' }}></div>
            <button onClick={() => setFilter('interested')} style={{ background: filter === 'interested' ? '#00ffcc' : '#111', color: filter === 'interested' ? '#000' : '#fff', padding: '14px 28px', borderRadius: '15px', fontWeight: '900' }}>INTERESTED</button>
            <button onClick={() => setFilter('admission done')} style={{ background: filter === 'admission done' ? '#00ffcc' : '#111', color: filter === 'admission done' ? '#000' : '#fff', padding: '14px 28px', borderRadius: '15px', fontWeight: '900' }}>ADMISSION DONE</button>
            <button onClick={() => setFilter('doc. pending')} style={{ background: filter === 'doc. pending' ? '#00ffcc' : '#111', color: filter === 'doc. pending' ? '#000' : '#fff', padding: '14px 28px', borderRadius: '15px', fontWeight: '900' }}>DOCS PENDING</button>
            <button onClick={() => setFilter('all')} style={{ background: '#222', color: '#fff', padding: '14px 28px', borderRadius: '15px' }}>ALL</button>
          </div>
        </div>

        {/* --- MAIN AUTOMATED TABLE --- */}
        <div style={{ background: '#001220', borderRadius: '30px', overflow: 'hidden', border: '1px solid #003566' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#001f3f', color: '#00ffcc', fontSize: '12px', textTransform: 'uppercase' }}>
              <tr>
                <th style={{ padding: '25px' }}>SEL</th>
                <th>IDENTITY</th>
                <th>ENROLMENT</th>
                <th>MOBILE</th>
                <th>STAFF / SOURCE</th>
                <th>STATUS</th>
                <th>WA</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #001f3f', transition: '0.3s' }}>
                  <td style={{ padding: '25px' }}><input type="checkbox" style={{ accentColor: '#00ffcc' }} /></td>
                  <td><b>{l.name}</b><br /><small style={{ color: '#0070f3' }}>{l.source || 'Website'}</small></td>
                  <td>{l.enrolment || 'N/A'}</td>
                  <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{l.studentMobile || l.mobile}</td>
                  <td>
                    <select value={l.staffType || 'Direct'} onChange={(e) => updateDoc(doc(db, "leads", l.id), { staffType: e.target.value })} style={{ background: '#000', color: '#fff', border: '1px solid #0070f3', padding: '8px', borderRadius: '10px' }}>
                      <option value="Direct">Direct</option><option value="Consultant">Consultant</option>
                    </select>
                  </td>
                  <td><span style={{ padding: '6px 16px', borderRadius: '25px', background: l.status === 'admission done' ? '#00ffcc' : '#111', color: l.status === 'admission done' ? '#000' : '#fff', fontSize: '11px', fontWeight: 'bold' }}>{l.status.toUpperCase()}</span></td>
                  <td><button onClick={() => window.open(`https://wa.me/91${l.studentMobile || l.mobile}`)} style={{ background: '#25d366', border: 'none', padding: '10px', borderRadius: '12px', color: '#fff' }}>WA</button></td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleCall(l)} style={{ background: '#0070f3', border: 'none', padding: '10px 18px', borderRadius: '12px', color: '#fff', fontWeight: 'bold' }}>📞 CALL</button>
                      <button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#fff', border: 'none', padding: '10px 18px', borderRadius: '12px', color: '#000', fontWeight: 'bold' }}>EDIT</button>
                      <button onClick={() => deleteDoc(doc(db, "leads", l.id))} style={{ background: '#333', border: 'none', padding: '10px 18px', borderRadius: '12px', color: '#fff' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* --- EXTREME EDIT MENU (SaaS MASTER) --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,8,20,0.98)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ background: '#001f3f', padding: '50px', borderRadius: '45px', width: '95%', maxWidth: '1100px', border: '2px solid #00ffcc', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 0 60px rgba(0,255,204,0.2)' }}>
              <h2 style={{ color: '#00ffcc', marginBottom: '35px', fontWeight: '900' }}>AURASYNC MASTER STUDENT PROFILE</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '25px' }}>

                {/* Consultant Extra Column */}
                {(isConsultantLink || editData.source === 'Consultant') && (
                  <input placeholder="Consultant / Agent Name" value={editData.consultantName || ''} onChange={e => setEditData({ ...editData, consultantName: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #00ffcc', color: '#fff', borderRadius: '15px', gridColumn: 'span 3' }} />
                )}

                <input placeholder="Student Name" value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Enrolment Number" value={editData.enrolment || ''} onChange={e => setEditData({ ...editData, enrolment: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Mobile Number" value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Parents Name" value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Parent Mobile" value={editData.parentMobile || ''} onChange={e => setEditData({ ...editData, parentMobile: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Student Email ID" value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Photo ID (Aadhar/PAN)" value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />

                <select value={editData.scholarship || 'no'} onChange={e => setEditData({ ...editData, scholarship: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }}>
                  <option value="no">Scholarship: NO</option><option value="yes">Scholarship: YES</option>
                </select>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <input placeholder="10th %" value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} style={{ width: '50%', padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                  <input placeholder="12th %" value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} style={{ width: '50%', padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                </div>

                <select value={editData.level || 'UG'} onChange={e => setEditData({ ...editData, level: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }}>
                  <option value="UG">UG (Undergraduate)</option><option value="PG">PG (Postgraduate)</option>
                </select>

                <input placeholder="Course" value={editData.course || ''} onChange={e => setEditData({ ...editData, course: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="City" value={editData.city || ''} onChange={e => setEditData({ ...editData, city: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />
                <input placeholder="Pincode" value={editData.pincode || ''} onChange={e => setEditData({ ...editData, pincode: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #0070f3', color: '#fff', borderRadius: '15px' }} />

                <select value={editData.status || 'new'} onChange={e => setEditData({ ...editData, status: e.target.value })} style={{ padding: '18px', background: '#000', border: '1px solid #00ffcc', color: '#fff', borderRadius: '15px', fontWeight: 'bold', gridColumn: 'span 3' }}>
                  <option value="new">NEW LEAD</option>
                  <option value="interested">INTERESTED</option>
                  <option value="not interested">NOT INTERESTED</option>
                  <option value="admission done">ADMISSION DONE</option>
                  <option value="doc. pending">DOCUMENT PENDING</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '20px', marginTop: '40px' }}>
                <button onClick={handleMasterSave} style={{ flex: 1, padding: '22px', background: 'linear-gradient(45deg, #0070f3, #00ffcc)', color: '#000', borderRadius: '20px', fontWeight: '900', border: 'none', cursor: 'pointer', fontSize: '18px' }}>SYNC TO AURASYNK MASTER</button>
                <button onClick={() => setEditingId(null)} style={{ padding: '22px 50px', background: '#111', color: '#fff', borderRadius: '20px', border: '1px solid #333' }}>CANCEL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;