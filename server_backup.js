const express = require('express');
const twilio = require('twilio');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// --- TWILIO KEYS YAHA DAALEIN ---
const client = new twilio('YOUR_SID', 'YOUR_TOKEN');

app.post('/api/twilio', async (req, res) => {
    const { to, name, actionType } = req.body;
    const targetNumber = to.startsWith('+') ? to : `+91${to}`;

    try {
        if (actionType === 'sms') {
            await client.messages.create({
                body: `Hello ${name}, SD Solutions mein aapka swagat hai!`,
                from: 'YOUR_TWILIO_NUMBER',
                to: targetNumber
            });
        } else if (actionType === 'call') {
            await client.calls.create({
                twiml: `<Response><Say>Hello ${name}, call from SD Solutions.</Say></Response>`,
                from: 'YOUR_TWILIO_NUMBER',
                to: targetNumber
            });
        }
        res.status(200).json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(5000, () => console.log("Twilio Server running on Port 5000"));