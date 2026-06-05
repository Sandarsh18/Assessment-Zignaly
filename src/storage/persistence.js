const fs = require('fs/promises');
const { Blockchain } = require('../core/Blockchain');

/** @see tests/storage/persistence.test.js */
async function saveChain(filePath, blockchain) {
  const data = JSON.stringify(blockchain.toJSON());
  await fs.writeFile(filePath, data, 'utf8');
}

async function loadChain(filePath, minerAddress) {
  const raw = await fs.readFile(filePath, 'utf8');
  const data = JSON.parse(raw);
  return Blockchain.fromJSON(data, minerAddress);
}

module.exports = { saveChain, loadChain };
