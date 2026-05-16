const test = require('node:test');
const assert = require('node:assert/strict');
const { notFound, errorHandler } = require('../src/middleware/errorHandler');

test('notFound sets 404 and forwards route error', () => {
  const req = { originalUrl: '/missing' };
  let statusCode = 200;
  let forwardedError = null;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    }
  };

  notFound(req, res, (error) => {
    forwardedError = error;
  });

  assert.equal(statusCode, 404);
  assert.match(forwardedError.message, /Route not found - \/missing/);
});

test('errorHandler returns a 500 payload for uncaught errors', () => {
  const req = {};
  let statusCode = 200;
  let jsonBody = null;

  const res = {
    statusCode: 200,
    status(code) {
      statusCode = code;
      this.statusCode = code;
      return this;
    },
    json(payload) {
      jsonBody = payload;
      return this;
    }
  };

  const error = new Error('bad things');
  errorHandler(error, req, res, () => {});

  assert.equal(statusCode, 500);
  assert.equal(jsonBody.success, false);
  assert.equal(jsonBody.message, 'bad things');
});
