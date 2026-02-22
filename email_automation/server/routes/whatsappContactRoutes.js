const express = require('express');
const router = express.Router();
const { getContacts, addContact, uploadContacts, deleteContact, resendMessage, bulkDelete } = require('../controllers/whatsappContactController');
const { protect } = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

router.route('/').get(protect, getContacts).post(protect, addContact);
router.route('/upload').post(protect, upload.single('file'), uploadContacts);
router.delete('/:id', protect, deleteContact);
router.post('/bulk-delete', protect, bulkDelete);
router.post('/resend', protect, resendMessage);

module.exports = router;
