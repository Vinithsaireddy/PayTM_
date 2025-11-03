const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

module.exports = function(sendNotificationToUser){
  const router = express.Router();

  // auth middleware
  router.use(async (req,res,next) => {
    const h = req.headers.authorization;
    if(!h) return res.status(401).json({ message:'no auth' });
    const token = h.split(' ')[1];
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = payload;
      next();
    } catch (e) { return res.status(401).json({ message:'invalid token' }); }
  });

  // get balance
  router.get('/', async (req,res) => {
    const u = await User.findById(req.user.id).select('balance name email');
    res.json({ balance: u.balance, name: u.name, email: u.email });
  });

  // get transactions (history)
  router.get('/history', async (req,res) => {
    const list = await Transaction.find({ $or: [{from: req.user.id},{to: req.user.id}] }).sort({createdAt:-1}).limit(200);
    res.json(list);
  });

  // simplified root for frontend compatibility: GET /api/transactions -> history
  router.get('/', async (req,res) => {
    const list = await Transaction.find({ $or: [{from: req.user.id},{to: req.user.id}] }).sort({createdAt:-1}).limit(200);
    res.json(list);
  });

  // send money (requires pin)
  router.post('/send', async (req,res) => {
    const session = await mongoose.startSession();
    try {
      const { toEmail, amount, pin } = req.body;
      if (!toEmail || !amount || !pin) return res.status(400).json({ message:'missing fields' });
      const amt = Number(amount);
      if (amt <= 0) return res.status(400).json({ message: 'invalid amount' });

      const sender = await User.findById(req.user.id);
      if (!sender) return res.status(404).json({ message:'sender not found' });

      const pinOk = await bcrypt.compare(String(pin), sender.pinHash);
      if (!pinOk) return res.status(403).json({ message: 'invalid PIN' });

      const recipient = await User.findOne({ email: toEmail });
      if (!recipient) return res.status(404).json({ message: 'recipient not found' });

      // use transaction to ensure atomicity (requires replica set in Mongo)
      await session.withTransaction(async () => {
        const s = await User.findOneAndUpdate(
          { _id: sender._id, balance: { $gte: amt } },
          { $inc: { balance: -amt } },
          { new: true, session }
        );
        if (!s) throw new Error('insufficient');

        await User.findByIdAndUpdate(recipient._id, { $inc: { balance: amt } }, { session });

        await Transaction.create([{
          from: sender._id,
          to: recipient._id,
          amount: amt,
          type: 'send'
        }], { session });

        await Transaction.create([{
          from: sender._id,
          to: recipient._id,
          amount: amt,
          type: 'receive'
        }], { session });
      });

      // send server-sent event notification if recipient connected
      sendNotificationToUser(String(recipient._id), { text: `You received ₹${amt} from ${sender.name}` });

      res.json({ ok: true, message: 'sent' });
    } catch (e) {
      console.error(e);
      if (e.message === 'insufficient') return res.status(400).json({ message: 'insufficient balance' });
      res.status(500).json({ message: e.message || 'server error' });
    } finally {
      session.endSession();
    }
  });

  // topup endpoint (seed/credit)
  router.post('/topup', async (req,res) => {
    const { amount } = req.body;
    const amt = Number(amount);
    if (!amt || amt <= 0) return res.status(400).json({ message:'invalid amount' });
    const user = await User.findByIdAndUpdate(req.user.id, { $inc: { balance: amt } }, { new: true });
    await Transaction.create({ from: null, to: user._id, amount: amt, type: 'topup' });
    res.json({ ok: true, balance: user.balance });
  });

  return router;
};
