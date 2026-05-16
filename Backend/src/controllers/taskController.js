const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Task = require('../models/Task');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { uploadsRoot } = require('../middleware/uploadMiddleware');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const normalizeDocuments = (documents) => {
  if (!documents) {
    return [];
  }

  if (!Array.isArray(documents)) {
    return null;
  }

  return documents.map((document) => ({
    originalName: document.originalName,
    fileName: document.fileName,
    mimeType: document.mimeType || 'application/pdf',
    size: document.size,
    storagePath: document.storagePath,
    uploadedAt: document.uploadedAt || new Date()
  }));
};

const sanitizeTask = (task) => ({
  id: task._id,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  dueDate: task.dueDate,
  assignedTo: task.assignedTo,
  createdBy: task.createdBy,
  documents: task.documents,
  createdAt: task.createdAt,
  updatedAt: task.updatedAt
});

const sanitizeDocument = (document) => ({
  id: document._id,
  originalName: document.originalName,
  fileName: document.fileName,
  mimeType: document.mimeType,
  size: document.size,
  storagePath: document.storagePath,
  uploadedAt: document.uploadedAt
});

const canManageTask = (task, user) => {
  if (!task || !user) {
    return false;
  }

  if (user.role === 'admin') {
    return true;
  }

  const userId = user._id?.toString?.() || user.id?.toString?.();
  const createdBy = task.createdBy?.toString?.();
  const assignedTo = task.assignedTo?.toString?.();

  return userId === createdBy || userId === assignedTo;
};

const buildTaskFilter = (query, currentUser) => {
  const filter = {};

  if (currentUser.role !== 'admin') {
    filter.$or = [{ createdBy: currentUser._id }, { assignedTo: currentUser._id }];
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.priority) {
    filter.priority = query.priority;
  }

  if (query.search) {
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { title: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } }
      ]
    });
  }

  if (query.assignedTo) {
    if (!isValidObjectId(query.assignedTo)) {
      filter._invalidAssignedTo = true;
    } else {
      filter.assignedTo = query.assignedTo;
    }
  }

  if (query.createdBy) {
    if (!isValidObjectId(query.createdBy)) {
      filter._invalidCreatedBy = true;
    } else {
      filter.createdBy = query.createdBy;
    }
  }

  if (query.dueBefore || query.dueAfter) {
    filter.dueDate = filter.dueDate || {};
    if (query.dueAfter) {
      filter.dueDate.$gte = new Date(query.dueAfter);
    }
    if (query.dueBefore) {
      filter.dueDate.$lte = new Date(query.dueBefore);
    }
  }

  return filter;
};

const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, dueDate, assignedTo, documents } = req.body;

  if (!title || !assignedTo) {
    return res.status(400).json({
      success: false,
      message: 'Title and assignedTo are required'
    });
  }

  if (!isValidObjectId(assignedTo)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid assignedTo user id'
    });
  }

  const assignee = await User.findById(assignedTo);

  if (!assignee) {
    return res.status(404).json({
      success: false,
      message: 'Assigned user not found'
    });
  }

  const normalizedDocuments = normalizeDocuments(documents);

  if (normalizedDocuments === null) {
    return res.status(400).json({
      success: false,
      message: 'documents must be an array'
    });
  }

  if (normalizedDocuments.length > 3) {
    return res.status(400).json({
      success: false,
      message: 'A task can have at most 3 documents'
    });
  }

  const task = await Task.create({
    title,
    description: description || '',
    status: status || 'todo',
    priority: priority || 'medium',
    dueDate: dueDate ? new Date(dueDate) : undefined,
    assignedTo,
    createdBy: req.user._id,
    documents: normalizedDocuments
  });

  const populatedTask = await Task.findById(task._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    task: sanitizeTask(populatedTask)
  });
});

const addTaskDocuments = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task id'
    });
  }

  const task = await Task.findById(id);

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found'
    });
  }

  if (!canManageTask(task, req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot modify this task'
    });
  }

  const files = req.files || [];

  if (files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'At least one PDF document is required'
    });
  }

  if (task.documents.length + files.length > 3) {
    files.forEach((file) => {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    });

    return res.status(400).json({
      success: false,
      message: 'A task can have at most 3 documents'
    });
  }

  const newDocuments = files.map((file) => ({
    originalName: file.originalname,
    fileName: file.filename,
    mimeType: file.mimetype,
    size: file.size,
    storagePath: file.path,
    uploadedAt: new Date()
  }));

  task.documents.push(...newDocuments);
  await task.save();

  const updatedTask = await Task.findById(id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  res.status(201).json({
    success: true,
    message: 'Documents uploaded successfully',
    task: sanitizeTask(updatedTask)
  });
});

const getTaskDocuments = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task id'
    });
  }

  const task = await Task.findById(id);

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found'
    });
  }

  if (!canManageTask(task, req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot access this task'
    });
  }

  res.status(200).json({
    success: true,
    taskId: task._id,
    documents: task.documents.map(sanitizeDocument)
  });
});

const downloadTaskDocument = asyncHandler(async (req, res) => {
  const { id, documentId } = req.params;

  if (!isValidObjectId(id) || !isValidObjectId(documentId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task id or document id'
    });
  }

  const task = await Task.findById(id);

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found'
    });
  }

  if (!canManageTask(task, req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot access this task'
    });
  }

  const document = task.documents.id(documentId);

  if (!document) {
    return res.status(404).json({
      success: false,
      message: 'Document not found'
    });
  }

  if (!fs.existsSync(document.storagePath)) {
    return res.status(404).json({
      success: false,
      message: 'Document file not found on server'
    });
  }

  return res.download(document.storagePath, document.originalName);
});

const getTasks = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = buildTaskFilter(req.query, req.user);

  if (filter._invalidAssignedTo || filter._invalidCreatedBy) {
    return res.status(400).json({
      success: false,
      message: 'Invalid user filter id'
    });
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role'),
    Task.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
    tasks: tasks.map(sanitizeTask)
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task id'
    });
  }

  const task = await Task.findById(id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found'
    });
  }

  if (!canManageTask(task, req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot access this task'
    });
  }

  res.status(200).json({
    success: true,
    task: sanitizeTask(task)
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task id'
    });
  }

  const task = await Task.findById(id);

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found'
    });
  }

  if (!canManageTask(task, req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot update this task'
    });
  }

  const { title, description, status, priority, dueDate, assignedTo, documents } = req.body;

  if (title !== undefined) {
    task.title = title;
  }

  if (description !== undefined) {
    task.description = description;
  }

  if (status !== undefined) {
    task.status = status;
  }

  if (priority !== undefined) {
    task.priority = priority;
  }

  if (dueDate !== undefined) {
    task.dueDate = dueDate ? new Date(dueDate) : undefined;
  }

  if (assignedTo !== undefined) {
    if (!isValidObjectId(assignedTo)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid assignedTo user id'
      });
    }

    const assignee = await User.findById(assignedTo);

    if (!assignee) {
      return res.status(404).json({
        success: false,
        message: 'Assigned user not found'
      });
    }

    task.assignedTo = assignedTo;
  }

  if (documents !== undefined) {
    const normalizedDocuments = normalizeDocuments(documents);

    if (normalizedDocuments === null) {
      return res.status(400).json({
        success: false,
        message: 'documents must be an array'
      });
    }

    if (normalizedDocuments.length > 3) {
      return res.status(400).json({
        success: false,
        message: 'A task can have at most 3 documents'
      });
    }

    task.documents = normalizedDocuments;
  }

  await task.save();

  const updatedTask = await Task.findById(id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role');

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    task: sanitizeTask(updatedTask)
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task id'
    });
  }

  const task = await Task.findById(id);

  if (!task) {
    return res.status(404).json({
      success: false,
      message: 'Task not found'
    });
  }

  if (!canManageTask(task, req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you cannot delete this task'
    });
  }

  task.documents.forEach((document) => {
    if (document.storagePath && fs.existsSync(document.storagePath)) {
      fs.unlinkSync(document.storagePath);
    }
  });

  const taskUploadDir = path.join(uploadsRoot, id);
  if (fs.existsSync(taskUploadDir)) {
    fs.rmSync(taskUploadDir, { recursive: true, force: true });
  }

  await task.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully'
  });
});

module.exports = {
  createTask,
  addTaskDocuments,
  getTaskDocuments,
  downloadTaskDocument,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask
};
