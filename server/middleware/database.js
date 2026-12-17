const connectDB = require('../config/db');

module.exports = async function database(req, res, next) {
  try {
    await connectDB();
    next();
  } catch {
    res.status(503).json({ message: 'Database connection failed' });
  }
};
