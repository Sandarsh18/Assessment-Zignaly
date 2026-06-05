const { sha256 } = require('../crypto/hash');

/** @see tests/unit/core/MerkleTree.test.js */
class MerkleTree {
  constructor(leaves = []) {
    this.leaves = leaves.map((l) => sha256(l));
    if (this.leaves.length === 0) {
      this.root = null;
      this.layers = [];
      return;
    }
    this.layers = [this.leaves];
    while (this.layers[0].length > 1) {
      const layer = this.layers[0];
      const next = [];
      for (let i = 0; i < layer.length; i += 2) {
        const left = layer[i];
        const right = i + 1 < layer.length ? layer[i + 1] : layer[i];
        next.push(sha256(left + right));
      }
      this.layers.unshift(next);
    }
    this.root = this.layers[0][0];
  }

  getProof(index) {
    if (index < 0 || index >= this.leaves.length) return null;
    const proof = [];
    let idx = index;
    for (let layerIndex = this.layers.length - 1; layerIndex > 0; layerIndex--) {
      const layer = this.layers[layerIndex];
      const isRight = idx % 2 === 1;
      const pairIndex = isRight ? idx - 1 : idx + 1;
      const pair = pairIndex < layer.length ? layer[pairIndex] : layer[idx];
      proof.push({ sibling: pair, position: isRight ? 'left' : 'right' });
      idx = Math.floor(idx / 2);
    }
    return proof;
  }

  static verify(leaf, proof, root) {
    if (!root) return false;
    let hash = sha256(leaf);
    for (const p of proof) {
      if (p.position === 'left') {
        hash = sha256(p.sibling + hash);
      } else {
        hash = sha256(hash + p.sibling);
      }
    }
    return hash === root;
  }
}

module.exports = { MerkleTree };
