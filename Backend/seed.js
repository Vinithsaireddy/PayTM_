// route handler for /api/seed-dummy (POST)
// creates several dummy users with initial balance for testing
const bcrypt = require('bcrypt');
const User = require('./models/User');

module.exports = async function(req,res){
  try {
    const defaults = [
      { name: 'Alice', email: 'alice@example.com', balance: 1000 },
      { name: 'Bob', email: 'bob@example.com', balance: 800 },
      { name: 'Charlie', email: 'charlie@example.com', balance: 1200 }
    ];
    const pw = 'Password123!';
    const pin = '1234';
    const passwordHash = await bcrypt.hash(pw, 12);
    const pinHash = await bcrypt.hash(pin, 12);

    for (const d of defaults) {
      await User.findOneAndUpdate({ email: d.email }, {
        name: d.name,
        email: d.email,
        passwordHash,
        pinHash,
        balance: d.balance
      }, { upsert: true });
    }

    return res.json({ ok: true, note: 'created dummy users (pw: Password123!, pin: 1234)' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'seed failed' });
  }
};
