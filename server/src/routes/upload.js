import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { protect } from '../middleware/auth.js';
import { Media } from '../models/index.js';

const router = Router();
const allowedMimeTypes = /^(image|video)\/|^application\/(pdf|msword|vnd\.openxmlformats-officedocument|vnd\.ms-excel|vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet)$/;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 }, fileFilter: (_req, file, cb) => cb(null, allowedMimeTypes.test(file.mimetype)) });

cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
const hasCloudinary = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
const kindFor = mime => mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : 'raw';

async function storeFile(req, file) {
  const resourceType = kindFor(file.mimetype);
  if (hasCloudinary()) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: 'advocate-cms', resource_type: resourceType, use_filename: true, unique_filename: true }, (error, value) => error ? reject(error) : resolve(value));
      stream.end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id, resourceType: result.resource_type, format: result.format, bytes: result.bytes, storage: 'cloudinary', folder: 'advocate-cms' };
  }

  const uploadDir = path.resolve('uploads');
  await mkdir(uploadDir, { recursive: true });
  const extension = path.extname(file.originalname).toLowerCase();
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extension}`;
  const localPath = path.join(uploadDir, filename);
  await writeFile(localPath, file.buffer);
  return { url: `${req.protocol}://${req.get('host')}/uploads/${filename}`, publicId: filename, resourceType, format: extension.slice(1), bytes: file.size, storage: 'local', localPath };
}

async function removeStoredFile(media) {
  if (!media) return;
  if (media.storage === 'cloudinary' && media.publicId) await cloudinary.uploader.destroy(media.publicId, { resource_type: media.resourceType || 'image' });
  if (media.storage === 'local' && media.localPath) await unlink(media.localPath).catch(error => { if (error.code !== 'ENOENT') throw error; });
}

router.use(protect);
router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose an image, video, PDF, or Office document up to 50 MB.' });
  const stored = await storeFile(req, req.file);
  const media = await Media.create({ ...stored, name: req.body.name || path.parse(req.file.originalname).name, originalName: req.file.originalname, mimeType: req.file.mimetype, alt: req.body.alt || '' });
  res.status(201).json(media);
});
router.post('/:id/replace', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose a replacement file.' });
  const media = await Media.findById(req.params.id);
  if (!media) return res.status(404).json({ message: 'Media not found' });
  const stored = await storeFile(req, req.file);
  await removeStoredFile(media);
  Object.assign(media, stored, { originalName: req.file.originalname, mimeType: req.file.mimetype, name: req.body.name || media.name });
  await media.save();
  res.json(media);
});
router.put('/:id', async (req, res) => {
  const media = await Media.findByIdAndUpdate(req.params.id, { name: req.body.name, alt: req.body.alt }, { new: true, runValidators: true });
  if (!media) return res.status(404).json({ message: 'Media not found' });
  res.json(media);
});
router.delete('/:id', async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) return res.status(404).json({ message: 'Media not found' });
  await removeStoredFile(media);
  await media.deleteOne();
  res.json({ message: 'Media deleted' });
});

export default router;