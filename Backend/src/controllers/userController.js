const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const search = (req.query.search || '').trim();

  const filter = {};

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-password'),
    User.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
    users: users.map(sanitizeUser)
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid user id'
    });
  }

  if (req.user.role !== 'admin' && req.user.id.toString() !== id) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you can only access your own profile'
    });
  }

  const user = await User.findById(id).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    user: sanitizeUser(user)
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required'
    });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'User already exists'
    });
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: role === 'admin' ? 'admin' : 'user'
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    user: sanitizeUser(user)
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid user id'
    });
  }

  if (req.user.role !== 'admin' && req.user.id.toString() !== id) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: you can only update your own profile'
    });
  }

  const user = await User.findById(id).select('+password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  const { name, email, password, role } = req.body;

  if (name !== undefined) {
    user.name = name;
  }

  if (email !== undefined) {
    const existingUser = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: id }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email is already in use'
      });
    }

    user.email = email.toLowerCase();
  }

  if (password !== undefined) {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
  }

  if (role !== undefined && req.user.role === 'admin') {
    user.role = role === 'admin' ? 'admin' : 'user';
  }

  await user.save();

  const updatedUser = await User.findById(id).select('-password');

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    user: sanitizeUser(updatedUser)
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid user id'
    });
  }

  const user = await User.findById(id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  await user.deleteOne();

  res.status(200).json({
    success: true,
    message: 'User deleted successfully'
  });
});

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
