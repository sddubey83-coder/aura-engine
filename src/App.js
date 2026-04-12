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

// ✅ STEP 1: BACKEND URL
const BACKEND_URL = "https://aura-backend-njyh.onrender.com";

// --- LOGIN UI (100% ORIGINAL AS PROVIDED) ---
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
  const [portalMode, setPortalMode] = useState('selection');

  const getValidNumber = (lead) => {
    if (!lead) return "";
    let extracted = lead.studentMobile || lead.mobile || lead.Phone || lead.phone || lead.contact || "";
    return extracted.toString().trim();
  };

  const getValidEmail = (lead) => {
    if (!lead) return "";
    return lead.email || lead.Email || lead.studentEmail || "";
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) setUserProfile(userSnap.data());
      } else {
        setUser(null);
        setUserProfile(null);
        setPortalMode('selection');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (user && userProfile?.orgId) {
      const leadsCollection = collection(db, "leads");
      let leadsQuery;
      if (userProfile.role === 'staff') {
        leadsQuery = query(leadsCollection, where("orgId", "==", userProfile.orgId), where("staffName", "==", userProfile.name), orderBy("createdAt", "desc"));
      } else {
        leadsQuery = query(leadsCollection, where("orgId", "==", userProfile.orgId), orderBy("createdAt", "desc"));
      }
      const unsubscribe = onSnapshot(leadsQuery, (snapshot) => {
        const results = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setLeads(results);
      });
      return () => unsubscribe();
    }
  }, [user, userProfile]);

  useEffect(() => {
    const alarmInterval = setInterval(() => {
      const now = new Date();
      const currentStamp = now.toISOString().slice(0, 16);
      leads.forEach(lead => {
        if (lead.followup === currentStamp) {
          const dial = getValidNumber(lead);
          alert(`🔔 SYSTEM ALERT: CALL SCHEDULED\n\nName: ${lead.name}\nContact: ${dial}`);
          const leadRef = doc(db, "leads", lead.id);
          updateDoc(leadRef, { followup: "" });
        }
      });
    }, 60000);
    return () => clearInterval(alarmInterval);
  }, [leads]);

  const handleAIDataFetch = async () => {
    alert("🪄 Syncing with Global Database...");
    try {
      const response = await fetch(`${BACKEND_URL}/fetch-new-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors',
        body: JSON.stringify({ orgId: userProfile?.orgId || "sd_001" })
      });
      const data = await response.json();
      if (data.success) alert(`✅ Success! Data Imported.`);
      else alert(`ℹ️ Notice: ${data.message || 'No new leads.'}`);
    } catch (error) { alert("❌ Connection Error: Backend Offline."); }
  };

  const deleteLead = async (id) => {
    if (window.confirm("FATAL: Delete permanently?")) {
      await deleteDoc(doc(db, "leads", id));
    }
  };

  const handleBulkEmail = () => {
    if (selectedLeads.length === 0) return alert("Error: Select records first!");
    const emailList = selectedLeads.map(l => getValidEmail(l)).filter(e => e !== "").join(',');
    if (!emailList) return alert("Error: No valid emails!");
    window.location.href = `mailto:${emailList}?subject=Update&body=Dear Candidate...`;
  };

  const handleBulkSMS = () => {
    if (selectedLeads.length === 0) return alert("Error: Selection is empty!");
    alert(`AUTOMATION READY: Sending SMS to ${selectedLeads.length} contacts.`);
  };

  const executeWA = (lead, category) => {
    const contact = getValidNumber(lead);
    if (!contact) return alert("Fatal: Contact Missing!");
    let body = category === 'brochure' ? "Here is the College Brochure: [Link]" : category === 'location' ? "Office Map: [Link]" : "Hello...";
    window.open(`https://wa.me/91${contact}?text=${encodeURIComponent(body)}`);
  };

  const executeCall = (lead) => {
    const phone = getValidNumber(lead);
    if (!phone) return alert("Fatal: Mobile Missing!");
    window.open(`${BACKEND_URL}/make-call?to=${phone}`);
  };

  const handleSelection = (lead) => {
    const isSelected = selectedLeads.find(item => item.id === lead.id);
    if (isSelected) setSelectedLeads(selectedLeads.filter(item => item.id !== lead.id));
    else setSelectedLeads([...selectedLeads, lead]);
  };

  const handleMasterSave = async () => {
    const finalPayload = { ...editData, orgId: userProfile.orgId };
    if (editingId === 'new') {
      await addDoc(collection(db, "leads"), { ...finalPayload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(doc(db, "leads", editingId), finalPayload);
    }
    setEditingId(null);
  };

  if (!user) {
    return <LoginComponent email={email} setEmail={setEmail} password={password} setPassword={setPassword} loginFunc={() => signInWithEmailAndPassword(auth, email, password)} />;
  }

  // --- PORTAL SELECTION UI (GATEWAY) ---
  if (portalMode === 'selection') {
    return (
      <div style={{ background: '#050505', height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
        <h1 style={{ color: '#0070f3', fontSize: '48px', fontWeight: '900', marginBottom: '10px' }}>AURA ENGINE <span style={{ color: '#00ffcc' }}>v100cr</span></h1>
        <p style={{ color: '#555', marginBottom: '50px', letterSpacing: '2px' }}>GLOBAL COMMAND CENTER | SD SOLUTIONS</p>
        <div style={{ display: 'flex', gap: '30px' }}>
          <div onClick={() => setPortalMode('corporate')} style={{ background: '#111', padding: '50px', borderRadius: '35px', border: '2px solid #0070f3', cursor: 'pointer', textAlign: 'center', width: '280px', transition: '0.3s' }}>
            <div style={{ fontSize: '50px', marginBottom: '20px' }}>🏢</div>
            <h2 style={{ color: '#fff' }}>CORPORATE</h2>
            <p style={{ fontSize: '12px', color: '#555', marginTop: '10px' }}>Teleperformance, PolicyBazar & Sales</p>
          </div>
          <div onClick={() => setPortalMode('education')} style={{ background: '#111', padding: '50px', borderRadius: '35px', border: '2px solid #00ffcc', cursor: 'pointer', textAlign: 'center', width: '280px', transition: '0.3s' }}>
            <div style={{ fontSize: '50px', marginBottom: '20px' }}>🎓</div>
            <h2 style={{ color: '#fff' }}>EDUCATION</h2>
            <p style={{ fontSize: '12px', color: '#555', marginTop: '10px' }}>College Admissions & Student Hub</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', background: '#050505', minHeight: '100vh', color: '#ffffff', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '1350px', margin: '0 auto' }}>
        {/* --- HEADER (ORIGINAL STYLE) --- */}
        <div style={{ background: '#111111', padding: '45px', borderRadius: '35px', border: '1px solid #222222', marginBottom: '40px', boxShadow: '0px 10px 40px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: '0px', color: portalMode === 'corporate' ? '#0070f3' : '#00ffcc', fontSize: '40px', fontWeight: '900', letterSpacing: '-1px' }}>
                {portalMode === 'corporate' ? 'Corporate Center' : 'Admission Center'}
              </h2>
              <p style={{ color: '#555555', fontSize: '13px', marginTop: '8px' }}>
                Mode: {portalMode.toUpperCase()} | Org: {userProfile?.orgId} | <span onClick={() => setPortalMode('selection')} style={{ color: '#0070f3', cursor: 'pointer', fontWeight: 'bold' }}>[SWITCH UNIT]</span>
              </p>
            </div>
            <button onClick={() => signOut(auth)} style={{ background: 'transparent', border: '1px solid #333', color: '#555555', padding: '12px 25px', borderRadius: '15px', cursor: 'pointer', fontWeight: 'bold' }}>LOGOUT SYSTEM</button>
          </div>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', marginTop: '40px' }}>
            <button onClick={handleAIDataFetch} style={{ border: 'none', padding: '16px 30px', borderRadius: '18px', fontSize: '13px', fontWeight: '900', cursor: 'pointer', color: '#ffffff', background: '#6200ea' }}>🪄 FETCH DATA</button>
            <button onClick={() => { setEditingId('new'); setEditData({ status: 'Fresh', scholarship: 'No', timeline: [] }); }} style={{ border: 'none', padding: '16px 30px', borderRadius: '18px', fontSize: '13px', fontWeight: '900', cursor: 'pointer', color: '#000000', background: '#ffffff' }}>+ ADD LEAD</button>
            <button onClick={() => { const ws = XLSX.utils.json_to_sheet(leads); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Database"); XLSX.writeFile(wb, "SD_Global_Export.xlsx"); }} style={{ border: 'none', padding: '16px 30px', borderRadius: '18px', fontSize: '13px', fontWeight: '900', cursor: 'pointer', color: '#ffffff', background: '#2e7d32' }}>📤 EXPORT</button>
            <button onClick={handleBulkSMS} style={{ border: 'none', padding: '16px 30px', borderRadius: '18px', fontSize: '13px', fontWeight: '900', cursor: 'pointer', color: '#ffffff', background: '#d32f2f' }}>💬 SMS ({selectedLeads.length})</button>
          </div>
          <div style={{ display: 'flex', gap: '25px', marginTop: '45px' }}>
            <div style={{ background: '#000', padding: '30px', borderRadius: '25px', border: '1px solid #333', flex: '1' }}>
              <div style={{ fontSize: '11px', color: '#555', textTransform: 'uppercase' }}>TOTAL RECORDS</div>
              <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#0070f3' }}>{leads.length}</div>
            </div>
            <div style={{ background: '#000', padding: '30px', borderRadius: '25px', border: '1px solid #333', flex: '1' }}>
              <div style={{ fontSize: '11px', color: '#555', textTransform: 'uppercase' }}>HOT TARGETS</div>
              <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#ff1744' }}>{leads.filter(l => l.status === 'Hot').length}</div>
            </div>
          </div>
        </div>

        {/* SEARCH BAR (ORIGINAL) */}
        <div style={{ position: 'relative', marginBottom: '45px' }}>
          <span style={{ position: 'absolute', top: '-25px', left: '15px', color: '#555', fontSize: '12px' }}>🔍 Instant Search {portalMode}...</span>
          <input type="text" placeholder="Search name, contact or course..." onChange={(e) => setSearchTerm(e.target.value)} style={{ width: '100%', padding: '25px 35px', borderRadius: '30px', background: '#111111', border: '1px solid #222222', color: '#ffffff', boxSizing: 'border-box', outline: 'none', fontSize: '18px' }} />
        </div>

        {/* GRID TABLE (ALL ORIGINAL ACTIONS & COLUMNS) */}
        <div style={{ background: '#111111', borderRadius: '35px', overflowX: 'auto', border: '1px solid #222222' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#1a1a1a', color: '#888', fontSize: '12px', textTransform: 'uppercase' }}>
              <tr><th style={{ padding: '30px' }}>SEL</th><th>Identity</th><th>Contact</th><th>{portalMode === 'corporate' ? 'Field Info' : 'Merit Status'}</th><th>WA Automation</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {leads.filter(l => l.name?.toLowerCase().includes(searchTerm.toLowerCase()) || getValidNumber(l).includes(searchTerm)).map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '30px' }}><input type="checkbox" checked={!!selectedLeads.find(sl => sl.id === l.id)} onChange={() => handleSelection(l)} style={{ width: '22px', height: '22px', accentColor: '#0070f3' }} /></td>
                  <td><div style={{ fontWeight: 'bold', fontSize: '18px' }}>{l.name}</div><div style={{ fontSize: '12px', color: '#555555' }}>Staff: {l.staffName || 'Unassigned'} | {l.courseName}</div></td>
                  <td style={{ color: '#0070f3', fontWeight: 'bold' }}>{getValidNumber(l)}</td>
                  <td>
                    {portalMode === 'corporate' ? (
                      <span style={{ background: '#222', padding: '5px 10px', borderRadius: '8px', fontSize: '11px' }}>📍 {l.location || 'Indore'}</span>
                    ) : (
                      <span style={{ fontSize: '13px' }}>12th: {l.p12 || '0'}% | 10th: {l.p10 || '0'}%</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button onClick={() => executeWA(l, 'brochure')} style={{ background: '#25d366', border: 'none', padding: '12px 18px', borderRadius: '12px', color: '#fff', fontSize: '22px' }}>📄</button>
                      <button onClick={() => executeWA(l, 'location')} style={{ background: '#0070f3', border: 'none', padding: '12px 18px', borderRadius: '12px', color: '#fff', fontSize: '22px' }}>📍</button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '15px' }}>
                      <button onClick={() => executeCall(l)} style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '14px 22px', borderRadius: '15px', fontWeight: 'bold' }}>📞 CALL</button>
                      <button onClick={() => { setEditingId(l.id); setEditData(l); }} style={{ background: '#222', border: '1px solid #444', color: '#fff', padding: '14px 22px', borderRadius: '15px', fontWeight: 'bold' }}>EDIT</button>
                      <button onClick={() => deleteLead(l.id)} style={{ background: '#333', border: 'none', padding: '14px', borderRadius: '15px' }}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* --- FULL MODAL (RESTORED ALL 15+ ORIGINAL FIELDS) --- */}
        {editingId && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.98)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
            <div style={{ background: '#111111', padding: '50px 60px', borderRadius: '45px', width: '95%', maxWidth: '900px', border: '2px solid #0070f3', maxHeight: '92vh', overflowY: 'auto' }}>
              <h3 style={{ borderBottom: '2px solid #222222', paddingBottom: '25px', color: '#0070f3', fontSize: '32px', fontWeight: '900' }}>Master Profile Update</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '35px', marginTop: '35px' }}>
                <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: '11px', color: '#666', fontWeight: 'bold' }}>FOLLOW-UP ALERT</label><input type="datetime-local" style={{ width: '100%', padding: '18px', background: '#0a0a0a', border: '1px solid #222', color: '#ffffff', borderRadius: '18px' }} value={editData.followup || ''} onChange={e => setEditData({ ...editData, followup: e.target.value })} /></div>

                <div><label style={{ fontSize: '11px', color: '#444' }}>STUDENT NAME</label><input style={{ width: '100%', padding: '18px 20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.name || ''} onChange={e => setEditData({ ...editData, name: e.target.value })} /></div>
                <div><label style={{ fontSize: '11px', color: '#444' }}>PARENT NAME</label><input style={{ width: '100%', padding: '18px 20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.parentName || ''} onChange={e => setEditData({ ...editData, parentName: e.target.value })} /></div>
                <div><label style={{ fontSize: '11px', color: '#444' }}>CONTACT NO</label><input style={{ width: '100%', padding: '18px 20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.studentMobile || ''} onChange={e => setEditData({ ...editData, studentMobile: e.target.value })} /></div>
                <div><label style={{ fontSize: '11px', color: '#444' }}>EMAIL ID</label><input style={{ width: '100%', padding: '18px 20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.email || ''} onChange={e => setEditData({ ...editData, email: e.target.value })} /></div>
                <div><label style={{ fontSize: '11px', color: '#444' }}>AADHAR/PAN</label><input style={{ width: '100%', padding: '18px 20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.idNumber || ''} onChange={e => setEditData({ ...editData, idNumber: e.target.value })} /></div>

                <div style={{ display: 'flex', gap: '15px' }}>
                  <div style={{ flex: 1 }}><label style={{ fontSize: '11px', color: '#444' }}>10TH %</label><input style={{ width: '100%', padding: '18px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.p10 || ''} onChange={e => setEditData({ ...editData, p10: e.target.value })} /></div>
                  <div style={{ flex: 1 }}><label style={{ fontSize: '11px', color: '#444' }}>12TH %</label><input style={{ width: '100%', padding: '18px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.p12 || ''} onChange={e => setEditData({ ...editData, p12: e.target.value })} /></div>
                </div>

                <div><label style={{ fontSize: '11px', color: '#444' }}>SCHOLARSHIP</label><select style={{ width: '100%', padding: '18px 20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={editData.scholarship || 'No'} onChange={e => setEditData({ ...editData, scholarship: e.target.value })}><option value="No">No</option><option value="Yes">Yes</option></select></div>
                <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: '11px', color: '#0070f3' }}>PROCESS STATUS</label><select style={{ width: '100%', padding: '20px', background: '#1a1a1a', border: '1px solid #0070f3', color: '#fff', borderRadius: '20px' }} value={editData.status || 'Fresh'} onChange={e => setEditData({ ...editData, status: e.target.value })}><option value="Fresh">NEW ENQUIRY</option><option value="Hot">🔥 HOT TARGET</option><option value="Warm">WARM</option><option value="Admission Done">✅ COMPLETED</option></select></div>

                {/* LOGS / TIMELINE SECTION */}
                <div style={{ gridColumn: 'span 2', background: '#000', padding: '40px', borderRadius: '35px', border: '1px solid #333' }}>
                  <label style={{ fontSize: '15px', color: '#0070f3', fontWeight: 'bold' }}>SYSTEM LOGS</label>
                  <div style={{ maxHeight: '180px', overflowY: 'auto', marginBottom: '30px' }}>
                    {editData.timeline?.map((t, index) => (<div key={index} style={{ fontSize: '13px', borderLeft: '3px solid #0070f3', paddingLeft: '22px', marginBottom: '25px' }}><span style={{ color: '#555', fontWeight: 'bold', fontSize: '10px' }}>{t.date}</span><div style={{ marginTop: '6px' }}>{t.msg}</div></div>))}
                  </div>
                  <div style={{ display: 'flex', gap: '20px' }}><input placeholder="Latest update..." style={{ flex: 1, padding: '20px', background: '#0a0a0a', border: '1px solid #222', color: '#fff', borderRadius: '18px' }} value={newRemark} onChange={e => setNewRemark(e.target.value)} /><button onClick={() => { if (!newRemark) return; const log = { date: new Date().toLocaleString(), msg: newRemark }; setEditData({ ...editData, timeline: [...(editData.timeline || []), log] }); setNewRemark(""); }} style={{ background: '#0070f3', color: '#fff', padding: '0 45px', borderRadius: '18px', cursor: 'pointer', fontWeight: 'bold' }}>ADD LOG</button></div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '25px', marginTop: '50px' }}>
                <button onClick={handleMasterSave} style={{ flex: 2, padding: '25px', background: '#0070f3', color: '#fff', borderRadius: '25px', fontWeight: 'bold', fontSize: '20px', cursor: 'pointer', border: 'none' }}>UPDATE MASTER DATABASE</button>
                <button onClick={() => setEditingId(null)} style={{ flex: 1, padding: '25px', background: '#222', color: '#fff', borderRadius: '25px', fontWeight: 'bold', fontSize: '20px', cursor: 'pointer', border: 'none' }}>CANCEL</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;