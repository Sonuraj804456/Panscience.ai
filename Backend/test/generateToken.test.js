const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const generateToken = require('../src/utils/generateToken');

test('generateToken signs the provided user id', () => {
  process.env.JWT_SECRET = 'test-secret';
  process.env.JWT_EXPIRES_IN = '1h';

  const token = generateToken('user-123');
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  assert.equal(decoded.userId, 'user-123');
});

test('generateToken throws without JWT_SECRET', () => {
  const originalSecret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;

  assert.throws(() => generateToken('user-123'), /JWT_SECRET is not defined/);

  process.env.JWT_SECRET = originalSecret;
});
