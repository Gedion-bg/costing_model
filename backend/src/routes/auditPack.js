// backend/src/routes/auditPack.js
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const crypto = require('crypto');
const { verifyToken, authorize } = require('../middleware/auth');
const auditPackService = require('../services/auditPackService');

const upload = multer({ storage: multer.memoryStorage() });

router.use(verifyToken);

router.post('/generate', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { period } = req.body;
    if (!period) return res.status(400).json({ error: 'Period is required (YYYY-MM-01)' });
    const result = await auditPackService.generateAuditPack(period, req.user.id);
    const base = `${req.protocol}://${req.get('host')}`;
    const downloadPath = `/api/v1/audit-pack/download/${result.fileName}`;
    const absoluteDownloadUrl = `${base}${downloadPath}`;

    res.json({
      success: true,
      fileHash: result.fileHash,
      downloadUrl: absoluteDownloadUrl,
      fileName: result.fileName,
      fileSizeKb: result.fileSizeKb,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/download/:filename', authorize('EXECUTIVE', 'FINANCE', 'AUDITOR'), (req, res) => {
  const filePath = path.join(__dirname, '../../reports/audit-packs', req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
  res.download(filePath);
});

router.get('/history', authorize('EXECUTIVE', 'FINANCE', 'AUDITOR'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const result = await auditPackService.getAuditPackHistory({ page, limit, search });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/verify', authorize('EXECUTIVE', 'FINANCE', 'AUDITOR'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const hash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
    const isValid = await auditPackService.verifyHash(hash);
    res.status(isValid ? 200 : 400).json({
      verified: isValid,
      message: isValid ? 'VERIFIED – This file matches the official record.' : 'FAILED – This file has been modified or is not recognized.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const success = await auditPackService.deletePack(req.params.id);
    res.status(success ? 200 : 404).json({ success, message: success ? 'Audit pack deleted.' : 'Audit pack not found.' });
  } catch (err) {
    next(err);
  }
});

router.post('/cleanup', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const days = parseInt(req.body.days) || 90;
    const deletedCount = await auditPackService.cleanupOldPacks(days);
    res.json({ success: true, deletedCount, message: `Deleted ${deletedCount} old audit pack(s).` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;