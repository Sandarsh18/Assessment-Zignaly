const crypto = require('crypto');

function sha256(data) {
  return crypto.createHash('sha256').update(String(data)).digest('hex');
}

function hashObject(obj) {
  // preserve key insertion order (JSON.stringify does this for plain objects)
  return sha256(JSON.stringify(obj));
}

function meetsDifficulty(hash, difficulty) {
  if (!hash || difficulty <= 0) return true;
  return hash.startsWith('0'.repeat(difficulty));
}

module.exports = { sha256, hashObject, meetsDifficulty };
