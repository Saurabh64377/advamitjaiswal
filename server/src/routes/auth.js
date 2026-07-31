import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { Admin } from '../models/index.js';
import { protect, signToken } from '../middleware/auth.js';
const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true });

router.post('/login', limiter, async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email: email?.toLowerCase() });
  if (!admin || !(await bcrypt.compare(password || '', admin.password))) return res.status(401).json({ message: 'Invalid email or password' });
  admin.lastLogin = new Date(); await admin.save();
  res.json({ token: signToken(admin._id), admin: { id: admin._id, name: admin.name, email: admin.email } });
});
router.get('/me', protect, (req, res) => res.json(req.admin));
router.put('/profile', protect, async (req, res) => {
  const admin = await Admin.findById(req.admin._id);
  if (req.body.name) admin.name = req.body.name;
  if (req.body.email) admin.email = req.body.email;
  if (req.body.password) admin.password = await bcrypt.hash(req.body.password, 12);
  await admin.save(); res.json({ message: 'Profile updated' });
});
export default router;