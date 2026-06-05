const { MerkleTree } = require('./MerkleTree');
const { hashObject, meetsDifficulty } = require('../crypto/hash');
const { notImplemented } = require('../util/notImplemented');
/** @see tests/unit/core/Block*.test.js */
class Block {
  constructor(
    index,
    timestamp,
    transactions,
    previousHash,
    nonce = 0,
    difficulty = 2,
    hash = null
  ) {
    this.index = index;
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = nonce;
    this.difficulty = difficulty;
    this.merkleRoot = null;
    this.hash = hash;
  }

  computeMerkleRoot() {
    if (!this.transactions || this.transactions.length === 0) return null;
    const ids = this.transactions.map((t) => (t.id ? t.id : (t.id = t.calculateId())));
    const tree = new MerkleTree(ids);
    return tree.root;
  }

  calculateHash() {
    const root = this.computeMerkleRoot();
    this.merkleRoot = root;
    const txIds = this.transactions.map((t) => t.id);
    this.hash = hashObject({ index: this.index, timestamp: this.timestamp, txIds, previousHash: this.previousHash, nonce: this.nonce, difficulty: this.difficulty, merkleRoot: this.merkleRoot });
    return this.hash;
  }

  mine() {
    this.merkleRoot = this.computeMerkleRoot();
    while (true) {
      this.calculateHash();
      if (meetsDifficulty(this.hash, this.difficulty)) break;
      this.nonce += 1;
    }
    return this.hash;
  }

  isValid(previousBlock) {
    // check previous hash link
    if (previousBlock) {
      if (this.previousHash !== previousBlock.hash) return false;
    } else {
      if (this.previousHash !== '0') return false;
    }
    // validate merkle root
    const expectedRoot = (() => {
      // compute expected root without mutating existing merkleRoot
      if (!this.transactions || this.transactions.length === 0) return null;
      const ids = this.transactions.map((t) => t.id);
      const tree = new MerkleTree(ids);
      return tree.root;
    })();
    if (this.merkleRoot !== expectedRoot) return false;
    // validate hash
    const calc = hashObject({ index: this.index, timestamp: this.timestamp, txIds: this.transactions.map((t) => t.id), previousHash: this.previousHash, nonce: this.nonce, difficulty: this.difficulty, merkleRoot: this.merkleRoot });
    if (calc !== this.hash) return false;
    if (!meetsDifficulty(this.hash, this.difficulty)) return false;
    return true;
  }

  toJSON() {
    return {
      index: this.index,
      timestamp: this.timestamp,
      transactions: this.transactions.map((t) => (t.toJSON ? t.toJSON() : t)),
      previousHash: this.previousHash,
      nonce: this.nonce,
      difficulty: this.difficulty,
      merkleRoot: this.merkleRoot,
      hash: this.hash,
    };
  }

  static fromJSON(data) {
    const { Transaction } = require('./Transaction');
    const txs = (data.transactions || []).map((t) => Transaction.fromJSON ? Transaction.fromJSON(t) : t);
    const b = new Block(data.index, data.timestamp, txs, data.previousHash, data.nonce, data.difficulty, data.hash);
    b.merkleRoot = data.merkleRoot;
    return b;
  }
}

function createGenesisBlock(coinbaseTx, difficulty = 2) {
  const block = new Block(0, Date.now(), [coinbaseTx], '0', 0, difficulty);
  block.mine();
  return block;
}

module.exports = { Block, createGenesisBlock };
