import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [leads, setLeads] = useState([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Indore');

  // 📊 PHASE 2: ANALYTICS LOGIC
  const totalLeads = leads.length;
  const hotLeads = leads.filter(l => l.lead_score >= 80).length;
  const convertedLeads = leads.filter(l => l.status === 'converted' || l.status === 'CONVERTED').length;
  const indoreLeads = leads.filter(l => l.source === 'Indore').length;
  const ujjainLeads = leads.filter(l => l.source === 'Ujjain').length;
  const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : 0;

  // SMART FILTERING
  const filteredLeads = leads.filter(l => {
    const matchesSearch = l.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.parent_phone.includes(searchTerm);
    const matchesStatus = filterStatus === 'all' || l.status.toLowerCase() === filterStatus.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const fetchLeads = async () => {
    try {
      const res = await axios.get('http://10.237.51.121:5000/api/leads');
      setLeads(res.data);
    } catch (err) { console.log("Check Backend!"); }
  };

  useEffect(() => { fetchLeads(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await axios.post('http://10.237.51.121:5000/api/add-lead', {
      student_name: name, parent_phone: phone, source: city
    });
    setName(''); setPhone(''); fetchLeads();
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#f4f7f6', minHeight: '100vh', fontFamily: 'Segoe UI' }}>
      <h1 style={{ textAlign: 'center', color: '#2c3e50' }}>🚀 AuraCRM AI-Dashboard</h1>

      {/* 🧠 ANALYTICS CARDS */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '30px', flexWrap: 'wrap' }}>
        <div style={{ background: 'white', padding: '15px 25px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: '5px solid #3498db' }}>
          <p style={{ margin: 0, color: '#7f8c8d', fontSize: '14px' }}>Total Enquiries</p>
          <h2 style={{ margin: '5px 0', color: '#2c3e50' }}>{totalLeads}</h2>
        </div>
        <div style={{ background: 'white', padding: '15px 25px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: '5px solid #e74c3c' }}>
          <p style={{ margin: 0, color: '#7f8c8d', fontSize: '14px' }}>🔥 Hot Pipeline</p>
          <h2 style={{ margin: '5px 0', color: '#e74c3c' }}>{hotLeads}</h2>
        </div>
        <div style={{ background: 'white', padding: '15px 25px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: '5px solid #2ecc71' }}>
          <p style={{ margin: 0, color: '#7f8c8d', fontSize: '14px' }}>Conversion Rate</p>
          <h2 style={{ margin: '5px 0', color: '#2ecc71' }}>{conversionRate}%</h2>
        </div>
        <div style={{ background: 'white', padding: '15px 25px', borderRadius: '10px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', borderLeft: '5px solid #f1c40f' }}>
          <p style={{ margin: 0, color: '#7f8c8d', fontSize: '14px' }}>Indore / Ujjain</p>
          <h2 style={{ margin: '5px 0', color: '#2c3e50' }}>{indoreLeads} / {ujjainLeads}</h2>
        </div>
      </div>

      {/* 🧩 LEAD CAPTURE FORM */}
      <div style={{ background: 'white', padding: '20px', borderRadius: '10px', maxWidth: '700px', margin: '0 auto 40px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <input placeholder="Student Name" value={name} onChange={e => setName(e.target.value)} required style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ddd', flex: '1' }} />
          <input placeholder="Parent Phone" value={phone} onChange={e => setPhone(e.target.value)} required style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ddd', flex: '1' }} />
          <select value={city} onChange={e => setCity(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ddd' }}>
            <option value="Indore">Indore</option>
            <option value="Ujjain">Ujjain</option>
            <option value="Other">Other</option>
          </select>
          <button type="submit" style={{ padding: '10px 20px', background: '#2ecc71', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>+ Capture Lead</button>
        </form>
      </div>

      {/* 🚀 SEARCH & BULK ACTION */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px', marginBottom: '30px' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input
            placeholder="🔍 Search Name or Phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '12px', width: '350px', borderRadius: '25px', border: '1px solid #ddd', outline: 'none', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ padding: '10px', borderRadius: '25px', border: '1px solid #ddd' }}>
            <option value="all">All Status</option>
            <option value="new">New</option>
            <option value="called">Called</option>
            <option value="converted">Converted</option>
          </select>
        </div>
        <button
          onClick={() => {
            const hotList = leads.filter(l => l.lead_score >= 80);
            if (hotList.length === 0) return alert("Bhai, abhi koi Hot Lead nahi hai!");
            hotList.forEach(l => {
              window.open(`https://wa.me/91${l.parent_phone}?text=Namaste%20${l.student_name},%20Admission%20ke%20liye%20humne%20apka%20slot%20book%20kar%20diya%20hai.`, '_blank');
            });
          }}
          style={{ padding: '12px 30px', backgroundColor: '#e74c3c', color: 'white', border: 'none', borderRadius: '50px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 15px rgba(231, 76, 60, 0.3)' }}
        >
          ⚡ Nuke All Hot Leads (Bulk WhatsApp)
        </button>
      </div>

      {/* 🧬 MASTER INTELLIGENCE TABLE */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
          <thead style={{ backgroundColor: '#2c3e50', color: 'white' }}>
            <tr>
              <th style={{ padding: '15px' }}>Student Intel</th>
              <th style={{ padding: '15px' }}>Contact Action</th>
              <th style={{ padding: '15px' }}>AI Score & Flag</th>
              <th style={{ padding: '15px' }}>Current Status</th>
              <th style={{ padding: '15px' }}>AI Recommendation 🧠</th>
              <th style={{ padding: '15px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredLeads.map(l => (
              <tr key={l.id} style={{ textAlign: 'center', borderBottom: '1px solid #eee', backgroundColor: l.lead_score >= 80 ? '#fff5f5' : 'white' }}>
                <td style={{ padding: '12px' }}>
                  <div style={{ fontWeight: 'bold' }}>{l.student_name}</div>
                  <div style={{ fontSize: '12px', color: '#7f8c8d' }}>{l.source}</div>
                </td>
                <td style={{ padding: '12px' }}>
                  <a href={`https://wa.me/91${l.parent_phone}`} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', background: '#25D366', color: 'white', padding: '8px 15px', borderRadius: '5px', fontSize: '12px', fontWeight: 'bold' }}>WhatsApp 💬</a>
                </td>
                <td style={{ padding: '12px' }}>
                  <div style={{ fontWeight: 'bold', color: l.lead_score >= 80 ? '#e74c3c' : '#27ae60' }}>{l.lead_score}%</div>
                  {l.lead_score >= 80 ? <div style={{ color: '#e74c3c', fontSize: '11px', fontWeight: 'bold' }}>🚀 PRIORITY</div> : <div style={{ color: '#95a5a6', fontSize: '11px' }}>⏳ WARM</div>}
                </td>
                <td style={{ padding: '12px' }}>
                  <select
                    value={l.status.toLowerCase()}
                    onChange={async (e) => {
                      await axios.post('http://localhost:5000/api/update-status', { id: l.id, newStatus: e.target.value });
                      fetchLeads();
                    }}
                    style={{ padding: '5px', borderRadius: '5px' }}
                  >
                    <option value="new">NEW</option>
                    <option value="called">CALLED</option>
                    <option value="converted">CONVERTED</option>
                    <option value="lost">LOST</option>
                  </select>
                </td>
                <td style={{ padding: '12px', fontStyle: 'italic', color: '#34495e', fontWeight: 'bold', fontSize: '13px' }}>
                  {l.next_action || "Calculating..."}
                </td>
                <td style={{ padding: '12px' }}>
                  <button onClick={async () => { if (window.confirm("Delete?")) { await axios.get(`http://localhost:5000/api/delete-lead/${l.id}`); fetchLeads(); } }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 💰 FINANCE MODULE: FEE RECOVERY */}
      <div style={{ marginTop: '50px', background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
        <h2 style={{ color: '#27ae60', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>💸 Fee Recovery Agent</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: '#2ecc71', color: 'white' }}>
            <tr>
              <th style={{ padding: '12px' }}>Student Name</th>
              <th style={{ padding: '12px' }}>Total Fees</th>
              <th style={{ padding: '12px' }}>Paid</th>
              <th style={{ padding: '12px' }}>Balance Due</th>
              <th style={{ padding: '12px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {leads.filter(l => l.status.toLowerCase() === 'converted').map(l => (
              <tr key={l.id} style={{ textAlign: 'center', borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: '500' }}>{l.student_name}</td>
                <td>₹{l.total_fees || 50000}</td>
                <td style={{ color: '#27ae60', fontWeight: 'bold' }}>₹{l.paid_amount || 0}</td>
                <td style={{ color: '#e74c3c', fontWeight: 'bold' }}>₹{(l.total_fees || 50000) - (l.paid_amount || 0)}</td>
                <td style={{ padding: '12px' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                    <button
                      onClick={async () => {
                        const amount = prompt("Kitni fees jama hui? (Amount likho)");
                        if (amount && !isNaN(amount)) {
                          await axios.post('http://10.237.51.121:5000/api/pay-fees', { lead_id: l.id, amount: parseInt(amount) });
                          fetchLeads();
                          alert("Fees Updated! ✅");
                        }
                      }}
                      style={{ background: '#2ecc71', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                    >💵 Collect</button>
                    <button onClick={() => window.open(`https://wa.me/91${l.parent_phone}?text=Namaste%20${l.student_name},%20Aapka%20balance%20₹${(l.total_fees || 50000) - (l.paid_amount || 0)}%20pending%20hai.`)} style={{ background: '#f1c40f', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>🔔 Remind</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.filter(l => l.status.toLowerCase() === 'converted').length === 0 && <p style={{ textAlign: 'center', padding: '20px', color: '#bdc3c7' }}>No converted admissions yet.</p>}
      </div>
    </div>
  );
}

export default App;