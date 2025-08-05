const crypto = require('crypto');

const generateShortCode = () => {
  return crypto.randomBytes(3).toString('hex'); // 6-character short code
};

module.exports = generateShortCode;
