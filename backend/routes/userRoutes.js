const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, completeProfile, addToWishlist, removeFromWishlist, getPublicProfile, uploadProfilePicture, upgradeSubscription } = require('../controllers/userController');
const { protect, requireCompleteProfile } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.post('/profile/complete', protect, completeProfile);
router.post('/upgrade-subscription', protect, requireCompleteProfile, upgradeSubscription);
router.post('/profile/picture', protect, upload.single('profilePicture'), uploadProfilePicture);
router.post('/wishlist/:propertyId', protect, requireCompleteProfile, addToWishlist);
router.delete('/wishlist/:propertyId', protect, requireCompleteProfile, removeFromWishlist);
// Public — must be LAST to avoid matching /profile or /wishlist as :userId
router.get('/:userId', getPublicProfile);

module.exports = router;
