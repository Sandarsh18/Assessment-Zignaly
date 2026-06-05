const { UTXOSet } = require('./UTXOSet');
const { Mempool } = require('./Mempool');
const { Block, createGenesisBlock } = require('./Block');
const { Transaction } = require('./Transaction');
const { MINING_REWARD, DIFFICULTY_ADJUSTMENT_INTERVAL, TARGET_BLOCK_TIME_MS } = require('../config');
const { notImplemented } = require('../util/notImplemented');

/** @see tests/unit/core/Blockchain*.test.js and tests/integration/* */
class Blockchain {
  constructor(minerAddress, difficulty = 2) {
    this.difficulty = difficulty;
    this.mempool = new Mempool();
    this.utxoSet = new UTXOSet();
    this.chain = [];
    this.createGenesisBlock(minerAddress);
  }

  createGenesisBlock(minerAddress) {
    const coinbase = Transaction.coinbase(minerAddress, MINING_REWARD);
    const genesis = createGenesisBlock(coinbase, this.difficulty);
    this.chain = [genesis];
    this.utxoSet = new UTXOSet();
    this.utxoSet.applyBlock([coinbase]);
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  getDifficultyForNextBlock() {
    if (this.chain.length < DIFFICULTY_ADJUSTMENT_INTERVAL) return this.difficulty;
    const lastIndex = this.chain.length - 1;
    const startIndex = Math.max(0, lastIndex - DIFFICULTY_ADJUSTMENT_INTERVAL + 1);
    const timeSpan = this.chain[lastIndex].timestamp - this.chain[startIndex].timestamp;
    const expected = TARGET_BLOCK_TIME_MS * DIFFICULTY_ADJUSTMENT_INTERVAL;
    if (timeSpan < expected / 2) return this.difficulty + 1;
    if (timeSpan > expected * 2 && this.difficulty > 1) return this.difficulty - 1;
    return this.difficulty;
  }

  validateTransactionInContext(tx, utxoSnapshot) {
    const snapshot = utxoSnapshot || this.utxoSet.clone();
    if (tx.isCoinbase()) return { valid: true };
    // check inputs exist and amounts first (so tampering with outputs is detected as outputs exceeding inputs)
    let totalIn = 0;
    for (const input of tx.inputs) {
      const key = `${input.txId}:${input.outputIndex}`;
      const utxo = snapshot.utxos ? snapshot.utxos.get(key) : snapshot.get(key);
      if (!utxo) return { valid: false, reason: 'Referenced UTXO not found' };
      totalIn += utxo.amount;
    }
    const totalOut = tx.outputs.reduce((s, o) => s + o.amount, 0);
    if (totalOut > totalIn) return { valid: false, reason: 'Outputs exceed inputs' };
    if (typeof tx.verify === 'function' && !tx.verify()) return { valid: false, reason: 'Invalid signature' };
    return { valid: true };
  }

  getUtxoSnapshotIncludingMempool(excludeTxId = null) {
    const snapshot = this.utxoSet.clone();
    for (const tx of this.mempool.getPending()) {
      if (tx.id === excludeTxId) continue;
      snapshot.applyTransaction ? snapshot.applyTransaction(tx) : snapshot;
    }
    return snapshot;
  }

  addTransaction(transaction) {
    // validate against UTXO snapshot that includes mempool to prevent double-spend
    const snapshot = this.getUtxoSnapshotIncludingMempool();
    const result = this.validateTransactionInContext(transaction, snapshot);
    if (!result || !result.valid) throw new Error(result && result.reason ? result.reason : 'Invalid transaction');
    this.mempool.add(transaction);
  }

  minePendingTransactions(minerAddress) {
    const pending = this.mempool.getPending();
    // mining pending count and debug info
    const coinbase = Transaction.coinbase(minerAddress, MINING_REWARD);
    const txs = [coinbase, ...pending];
    const block = new Block(this.chain.length, Date.now(), txs, this.getLatestBlock().hash, 0, this.getDifficultyForNextBlock());
    block.mine();
    this.chain.push(block);
    this.utxoSet.applyBlock(txs);
    // debug: utxos after and balance
    this.mempool.removeMany(pending.map((t) => t.id));
    return block;
  }

  isChainValid() {
    for (let i = 0; i < this.chain.length; i++) {
      const prev = i === 0 ? null : this.chain[i - 1];
      if (!this.chain[i].isValid(prev)) return false;
    }
    return true;
  }

  getBalance(address) {
    return this.utxoSet.getBalance(address);
  }

  replaceChain(newChain) {
    // newChain may be serialized; if so, convert
    const candidate = Array.isArray(newChain) ? newChain : (newChain.chain || []);
    if (!candidate || candidate.length <= this.chain.length) return false;
    const blocks = candidate.map((b) => (b instanceof Block ? b : Block.fromJSON(b)));
    // validate candidate
    for (let i = 0; i < blocks.length; i++) {
      const prev = i === 0 ? null : blocks[i - 1];
      if (!blocks[i].isValid(prev)) return false;
    }
    // accept
    this.chain = blocks;
    // rebuild utxoSet
    const utxo = new UTXOSet();
    for (const blk of blocks) {
      const txs = blk.transactions;
      for (const tx of txs) utxo.applyTransaction(tx);
    }
    this.utxoSet = utxo;
    return true;
  }

  toJSON() {
    return { chain: this.chain.map((b) => b.toJSON()), utxoSet: this.utxoSet.toJSON() };
  }

  static fromJSON(data, minerAddress) {
    const bc = new Blockchain(minerAddress, data.chain && data.chain[0] ? data.chain[0].difficulty : 2);
    bc.chain = (data.chain || []).map((b) => Block.fromJSON(b));
    bc.utxoSet = UTXOSet.fromJSON(data.utxoSet || []);
    bc.mempool = new Mempool();
    return bc;
  }
}

module.exports = { Blockchain };
