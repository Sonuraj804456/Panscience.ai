const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uploadsRoot = path.join(__dirname, '..', '..', 'uploads', 'tasks');

const ensureDirectory = (dirPath) => {
  fs.mkdirSync(dirPath, { recursive: true });
};

const parseContentDisposition = (value) => {
  const result = {};
  value.split(';').forEach((part) => {
    const [key, rawVal] = part.trim().split('=');
    if (!rawVal) {
      return;
    }
    result[key] = rawVal.replace(/^"|"$/g, '');
  });
  return result;
};

const parseMultipart = (buffer, boundary) => {
  const parts = [];
  const boundaryBuffer = Buffer.from(`--${boundary}`);
  const boundaryEndBuffer = Buffer.from(`--${boundary}--`);

  let cursor = buffer.indexOf(boundaryBuffer);
  while (cursor !== -1) {
    cursor += boundaryBuffer.length;

    if (buffer.slice(cursor, cursor + 2).toString() === '--') {
      break;
    }

    if (buffer.slice(cursor, cursor + 2).toString() === '\r\n') {
      cursor += 2;
    }

    const headerEnd = buffer.indexOf(Buffer.from('\r\n\r\n'), cursor);
    if (headerEnd === -1) {
      break;
    }

    const headerText = buffer.slice(cursor, headerEnd).toString('utf8');
    const headers = {};

    headerText.split('\r\n').forEach((line) => {
      const index = line.indexOf(':');
      if (index === -1) {
        return;
      }
      const key = line.slice(0, index).trim().toLowerCase();
      const value = line.slice(index + 1).trim();
      headers[key] = value;
    });

    let contentStart = headerEnd + 4;
    let nextBoundary = buffer.indexOf(Buffer.from(`\r\n--${boundary}`), contentStart);
    if (nextBoundary === -1) {
      nextBoundary = buffer.indexOf(boundaryEndBuffer, contentStart);
    }
    if (nextBoundary === -1) {
      nextBoundary = buffer.length;
    }

    const content = buffer.slice(contentStart, nextBoundary);
    parts.push({ headers, content });

    cursor = buffer.indexOf(boundaryBuffer, nextBoundary);
  }

  return parts;
};

const uploadDocuments = {
  array: (fieldName, maxCount = 3) => {
    return (req, res, next) => {
      const contentType = req.headers['content-type'] || '';
      if (!contentType.startsWith('multipart/form-data')) {
        return res.status(400).json({
          success: false,
          message: 'Content-Type must be multipart/form-data'
        });
      }

      const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
      if (!boundaryMatch) {
        return res.status(400).json({
          success: false,
          message: 'Multipart boundary not found'
        });
      }

      const boundary = boundaryMatch[1] || boundaryMatch[2];
      const chunks = [];
      let received = 0;
      const limitBytes = 30 * 1024 * 1024;

      req.on('data', (chunk) => {
        received += chunk.length;
        if (received > limitBytes) {
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });

      req.on('end', () => {
        const body = Buffer.concat(chunks);
        const parts = parseMultipart(body, boundary);
        const files = [];
        const taskId = req.params.id || 'unassigned';
        const destination = path.join(uploadsRoot, taskId);
        ensureDirectory(destination);

        for (const part of parts) {
          const disposition = part.headers['content-disposition'];
          if (!disposition) {
            continue;
          }

          const dispositionInfo = parseContentDisposition(disposition);
          if (dispositionInfo.name !== fieldName || !dispositionInfo.filename) {
            continue;
          }

          const mimeType = part.headers['content-type'] || 'application/octet-stream';
          const isPdf =
            mimeType === 'application/pdf' ||
            path.extname(dispositionInfo.filename).toLowerCase() === '.pdf';

          if (!isPdf) {
            return res.status(400).json({
              success: false,
              message: 'Only PDF documents are allowed'
            });
          }

          if (files.length >= maxCount) {
            return res.status(400).json({
              success: false,
              message: `A maximum of ${maxCount} documents are allowed`
            });
          }

          const safeOriginal = dispositionInfo.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
          const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
          const storedName = `${uniqueSuffix}-${safeOriginal}`;
          const storagePath = path.join(destination, storedName);

          const content = Buffer.from(part.content);
          fs.writeFileSync(storagePath, content);

          files.push({
            fieldname: fieldName,
            originalname: dispositionInfo.filename,
            filename: storedName,
            mimetype: mimeType,
            size: content.length,
            path: storagePath
          });
        }

        req.files = files;
        next();
      });

      req.on('error', (error) => {
        next(error);
      });
    };
  }
};

module.exports = {
  uploadDocuments,
  ensureDirectory,
  uploadsRoot
};
