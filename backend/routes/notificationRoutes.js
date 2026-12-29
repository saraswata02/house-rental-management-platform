const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead, markAllAsRead, deleteNotification, clearReadNotifications } = require('../controllers/notificationController');
const { protect, requireCompleteProfile } = require('../middleware/authMiddleware');

router.get('/', protect, requireCompleteProfile, getNotifications);
router.patch('/read-all', protect, requireCompleteProfile, markAllAsRead);
router.delete('/clear-read', protect, requireCompleteProfile, clearReadNotifications);
router.patch('/:id/read', protect, requireCompleteProfile, markAsRead);
router.delete('/:id', protect, requireCompleteProfile, deleteNotification);

module.exports = router;
