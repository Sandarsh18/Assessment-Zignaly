# Blockchain Home Task — Advanced (Node.js)

**Coding assessment:** implement a blockchain in `src/`. **Tests define the requirements** — your submission is complete when `npm test` passes (89 tests).

## What you must implement (coding)

Implement files under `src/` (stubs throw `Not implemented`). The test suite is your spec.

| Area | Files | Advanced topics |
|------|-------|-----------------|
| Crypto | `src/crypto/hash.js`, `keyPair.js` | SHA-256, ECDSA secp256k1, sign/verify |
| Core | `src/core/*.js` | Blocks, PoW, Merkle root, UTXO, mempool, wallet |
| Chain | `src/core/Blockchain.js` | Genesis, mining, validation, difficulty retargeting, chain replace |
| Network | `src/network/P2PServer.js` | WebSocket sync (longest valid chain) |
| Storage | `src/storage/persistence.js` | Save/load chain JSON |

**Already wired for you** (focus on blockchain logic, not HTTP boilerplate):

- `src/config.js` — constants  
- `src/api/server.js` — REST endpoints  
- `src/index.js` — starts API + P2P  

## Pass criteria

```bash
npm install
npm test    # all 89 tests green
npm start   # API on :3001, P2P on :6001
```

## Suggested order

1. `crypto/hash` → `crypto/keyPair`  
2. `MerkleTree` → `Transaction` → `UTXOSet`  
3. `Block` → `Mempool` → `Wallet` → `Blockchain`  
4. `persistence` → `P2PServer`  
5. Run full suite: `npm test`

Run one group at a time, e.g. `npm test -- tests/unit/crypto`.

## Architecture (add to your submission)

After implementation, add a short **Architecture** section below (or in a comment at the top of this file) describing:

- How a transaction moves: wallet → mempool → block → UTXO set  
- How PoW and difficulty adjustment work  
- How P2P chooses the canonical chain  

This is documentation of **your** code, not a substitute for implementation.

---

## Architecture

- Transaction flow: a `Wallet` builds and signs a `Transaction` using available UTXOs; signed transactions enter the `Mempool`; miners collect mempool transactions, prepend a coinbase transaction (reward), assemble a `Block` and run Proof-of-Work; when a block is mined it is appended to the local `Blockchain` and the `UTXOSet` is updated (spent outputs removed, new outputs added); mined transactions are removed from the mempool.

- Proof-of-Work & difficulty: mining increments a `nonce` until the block hash (SHA-256 over block header, merkle root, etc.) has the required number of leading zeros defined by `difficulty`. Difficulty retargeting is implemented over a sliding `DIFFICULTY_ADJUSTMENT_INTERVAL` comparing actual time span to the `TARGET_BLOCK_TIME_MS` and incrementing or decrementing difficulty to steer block rate.

- P2P canonical chain selection: peers broadcast their chain via WebSocket; on receiving a peer chain the node validates it (`isChainValid`) and adopts the longer valid chain (longest valid chain rule). Transactions from replaced/old blocks are reconciled via the UTXO set rebuild and mempool.

---

## To-do list (check off as you complete)

### 1. Project setup

- [x] Node.js project with `package.json` (provided)
- [x] CommonJS (`require`), scripts, `.gitignore` (provided)
- [x] You can run `npm install`, `npm test`, `npm start` locally

### 2. Cryptography

- [x] SHA-256 hashing for blocks and data
- [x] ECDSA key pair generation (secp256k1)
- [x] Sign transaction payloads
- [x] Verify signatures before accepting transactions
- [x] Wallet address derived from public key

### 3. Block & chain

- [x] `Block`: index, timestamp, transactions, previous hash, nonce, hash, difficulty
- [x] Merkle root of transaction IDs per block
- [x] Proof of Work (mine until hash meets difficulty)
- [x] Genesis block (index 0, previous hash `"0"`)
- [x] `Blockchain`: append blocks, get latest block
- [x] Validate block links and PoW
- [x] Validate full chain (`isChainValid`)

### 4. Transactions & UTXO

- [x] `Transaction`: inputs, outputs, id, timestamp
- [x] Coinbase transaction (mining reward)
- [x] Create transfer transactions (recipient, amount, change)
- [x] UTXO set: track unspent outputs
- [x] Spend UTXOs when transaction is confirmed
- [x] Balance per address from UTXOs
- [x] Reject spending non-existent or already-spent UTXOs
- [x] Mempool for pending transactions
- [x] Prevent double-spend in mempool (same UTXO twice)

### 5. Mining

- [x] Collect mempool transactions + coinbase reward
- [x] Mine block with configurable difficulty
- [x] Clear mined transactions from mempool
- [x] Difficulty adjustment over time

### 6. Wallet

- [x] Generate wallet (key pair + address)
- [x] Create and sign outgoing transactions
- [x] Select UTXOs to fund a payment

### 7. Network & API

- [x] REST API works with your blockchain (`npm test -- tests/api`)
- [x] P2P WebSocket: broadcast chain and transactions
- [x] Replace local chain with longer valid peer chain
- [x] Optional peer: `PEER_HOST`, `PEER_PORT`

### 8. Persistence

- [x] Save blockchain state to JSON file
- [x] Load blockchain state from JSON file

### 9. Tests

- [x] All unit, integration, API, P2P, and storage tests pass (`npm test`)

### 10. Submit

- [x] Clean repo (no secrets, no `node_modules` committed)
- [x] `npm test` passes on a fresh clone
- [x] README includes your architecture notes + how to run
- [x] Optional: curl demo or Postman collection

---

## Quick start

```bash
npm install
npm test
npm start
```

```bash
curl http://localhost:3001/wallet
curl -X POST http://localhost:3001/mine
curl http://localhost:3001/blocks
```

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3001 | HTTP API |
| `P2P_PORT` | 6001 | WebSocket P2P |
| `DIFFICULTY` | 2 | Initial PoW difficulty |
| `PEER_HOST` / `PEER_PORT` | — | Connect to peer |

## API (implemented in `src/api` — uses your blockchain)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/blocks` | Full chain |
| GET | `/chain/length` | Block count |
| GET | `/balance?address=` | UTXO balance |
| GET | `/mempool` | Pending transactions |
| GET | `/wallet` | Miner address |
| POST | `/mine` | Mine block |
| POST | `/transactions` | `{ "recipient", "amount" }` |

## Project layout

```
src/
  crypto/       ← implement
  core/         ← implement
  network/      ← implement
  storage/      ← implement
  api/          provided
  config.js     provided
tests/          provided (do not modify)
```
