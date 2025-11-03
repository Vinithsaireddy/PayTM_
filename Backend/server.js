require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);

app.use(cors());

app.use(express.json());

// Simple SSE notifications endpoint (lightweight)
const clients = new Map(); // userId => res

app.get('/api/notify', (req, res) => {
  const token = req.query.token;
  if (!token) return res.status(401).send('no token');

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    res.writeHead(200, {
      Connection: 'keep-alive',
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache'
    });
    res.write(`data: ${JSON.stringify({ text: 'Connected to notifications' })}\n\n`);
    clients.set(payload.id, res);
    req.on('close', () => clients.delete(payload.id));
  } catch (e) {
    return res.status(401).send('invalid');
  }
});

function sendNotificationToUser(userId, payload) {
  const res = clients.get(String(userId));
  if (res) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

// Connect DB and mount routes
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> {
    console.log('Mongo connected');
    // mount routes
    app.use('/api/auth', require('./routes/auth'));
    app.use('/api/transactions', require('./routes/transactions')(sendNotificationToUser));
    // seed endpoint
    app.post('/api/seed-dummy', require('./seed'));
    const PORT = process.env.PORT || 4000;
    server.listen(PORT, ()=> console.log(`Server listening ${PORT}`));
  })
  .catch(err => { console.error(err); process.exit(1); });
