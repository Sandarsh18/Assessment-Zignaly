const { notImplemented } = require('../util/notImplemented');
/** @see tests/unit/core/UTXOSet.test.js */
class UTXOSet {
  constructor() {
    this.utxos = new Map();
  }

  static key(txId, outputIndex) {
    return `${txId}:${outputIndex}`;
  }

  add(tx) {
    if (!tx.id) tx.id = tx.calculateId ? tx.calculateId() : tx.id;
    tx.outputs.forEach((out, idx) => {
      const key = UTXOSet.key(tx.id, idx);
      this.utxos.set(key, { txId: tx.id, outputIndex: idx, address: out.address, amount: out.amount });
    });
  }

  spend(tx) {
    for (const input of tx.inputs) {
      const key = UTXOSet.key(input.txId, input.outputIndex);
      this.utxos.delete(key);
    }
  }

  applyTransaction(tx) {
    if (!tx) return;
    if (!tx.isCoinbase()) this.spend(tx);
    this.add(tx);
  }

  applyBlock(transactions) {
    for (const tx of transactions) this.applyTransaction(tx);
  }

  getBalance(address) {
    let sum = 0;
    for (const v of this.utxos.values()) if (v.address === address) sum += v.amount;
    return sum;
  }

  getUnspentForAddress(address) {
    const res = [];
    for (const v of this.utxos.values()) if (v.address === address) res.push({ txId: v.txId, outputIndex: v.outputIndex, amount: v.amount });
    return res;
  }

  has(txId, outputIndex) {
    return this.utxos.has(UTXOSet.key(txId, outputIndex));
  }

  clone() {
    const copy = new UTXOSet();
    copy.utxos = new Map(this.utxos);
    return copy;
  }

  toJSON() {
    return Array.from(this.utxos.entries());
  }

  static fromJSON(entries) {
    const set = new UTXOSet();
    for (const [k, v] of entries) set.utxos.set(k, v);
    return set;
  }
}

module.exports = { UTXOSet };
