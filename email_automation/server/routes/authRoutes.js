const express = require('express');
const router = express.Router();
const { protect, superAdmin } = require('../middleware/authMiddleware');
const { loginAdmin, getProfile, updateProfile, getAdmins, addAdmin, deleteAdmin } = require('../controllers/authController');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, path.join(__dirname, '../../client/public/uploads'));
    },
    filename(req, file, cb) {
        cb(null, `admin-${Date.now()}${path.extname(file.originalname)}`);
    },
});

const upload = multer({
    storage,
    fileFilter: function (req, file, cb) {
        const filetypes = /jpeg|jpg|png|webp/;
        const allow = filetypes.test(path.extname(file.originalname).toLowerCase()) && filetypes.test(file.mimetype);
        if (allow) {
            return cb(null, true);
        } else {
            cb('Error: Images Only!');
        }
    }
});

router.post('/login', loginAdmin);
router.route('/profile').get(protect, getProfile).put(protect, upload.single('image'), updateProfile);
router.route('/admins').get(protect, superAdmin, getAdmins).post(protect, superAdmin, addAdmin);
router.route('/admins/:id').delete(protect, superAdmin, deleteAdmin);

module.exports = router;
