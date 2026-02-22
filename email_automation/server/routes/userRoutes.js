const express = require('express');
const router = express.Router();
const { getUsers, addUser, uploadUsers, deleteUser, resendEmail, bulkDelete } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

router.route('/').get(protect, getUsers).post(protect, addUser);
router.route('/upload').post(protect, upload.single('file'), uploadUsers);
router.delete('/:id', protect, deleteUser);
router.post('/bulk-delete', protect, bulkDelete);
router.post('/resend', protect, resendEmail);

module.exports = router;
