const express = require('express');
const router = express.Router();
const {
    getConversations,
    getChatMessages,
    sendMessage,
    updateMessage,
    deleteMessage,
    deleteMessageForEveryone,
    deleteConversation,
} = require('../controllers/messageController');
const { protect, requireCompleteProfile } = require('../middleware/authMiddleware');

router.get('/conversations', protect, requireCompleteProfile, getConversations);
router.post('/send', protect, requireCompleteProfile, sendMessage);
router.put('/:messageId', protect, requireCompleteProfile, updateMessage);
router.delete('/:messageId/everyone', protect, requireCompleteProfile, deleteMessageForEveryone);
router.delete('/:messageId', protect, requireCompleteProfile, deleteMessage);
router.delete('/conversation/:userId', protect, requireCompleteProfile, deleteConversation);
router.get('/:userId', protect, requireCompleteProfile, getChatMessages);

module.exports = router;
