const express = require('express');
const {
  createTask,
  addTaskDocuments,
  getTaskDocuments,
  downloadTaskDocument,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { uploadDocuments } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getTasks);
router.post('/', createTask);
router.get('/:id/documents', getTaskDocuments);
router.post('/:id/documents', uploadDocuments.array('documents', 3), addTaskDocuments);
router.get('/:id/documents/:documentId', downloadTaskDocument);
router.get('/:id', getTaskById);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

module.exports = router;
