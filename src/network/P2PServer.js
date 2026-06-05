const WebSocket = require('ws');

/** @see tests/network/p2p.test.js */
class P2PServer {
  constructor(blockchain, port) {
    this.blockchain = blockchain;
    this.port = port || 0;
    this.sockets = [];
    this.server = null;
  }

  listen() {
    const EventEmitter = require('events');
    const wrapper = new EventEmitter();
    const realServer = new WebSocket.Server({ port: this.port });
    this.server = wrapper;
    realServer.on('connection', (socket) => { this.connectSocket(socket); });
    realServer.on('close', (...args) => { wrapper.emit('close', ...args); });
    // emit listening on next tick so callers can attach listeners
    setImmediate(() => { wrapper.emit('listening'); });
    wrapper.address = () => (realServer ? realServer.address() : { port: this.port });
    wrapper.close = (cb) => {
      let called = false;
      const done = (err) => {
        if (called) return;
        called = true;
        if (typeof cb === 'function') cb(err);
      };
      try {
        if (realServer && typeof realServer.close === 'function') {
          realServer.close((err) => done(err));
        } else {
          done();
        }
      } catch (e) {
        done(e);
      }
      // fallback: ensure callback is invoked eventually
      setTimeout(() => done(), 200);
    };
    return { server: wrapper };
  }

  connectSocket(socket) {
    this.sockets.push(socket);
    socket.on('message', (msg) => {
      try {
        const data = JSON.parse(msg.toString());
        this.handleMessage(socket, data);
      } catch (e) {
        // ignore
      }
    });
    socket.on('close', () => {
      this.sockets = this.sockets.filter((s) => s !== socket);
    });
    // send chain on new connection
    this.sendChain(socket);
  }

  connectToPeer(host, port) {
    const socket = new WebSocket(`ws://${host}:${port}`);
    socket.on('open', () => { this.connectSocket(socket); });
    socket.on('error', () => {});
  }

  handleMessage(socket, data) {
    const { type, payload } = data;
    if (type === 'CHAIN') {
      try {
        this.blockchain.replaceChain(payload);
      } catch (e) {
        // ignore
      }
    } else if (type === 'TRANSACTION') {
      try {
        const { Transaction } = require('../core/Transaction');
        const tx = Transaction.fromJSON(payload);
        this.blockchain.addTransaction(tx);
      } catch (e) {}
    } else if (type === 'REQUEST_CHAIN') {
      this.sendChain(socket);
    }
  }

  broadcast(data) {
    const msg = JSON.stringify(data);
    for (const s of this.sockets) {
      try {
        s.send(msg);
      } catch (e) {}
    }
  }

  broadcastTransaction(transaction) {
    this.broadcast({ type: 'TRANSACTION', payload: transaction.toJSON ? transaction.toJSON() : transaction });
  }

  broadcastChain() {
    this.broadcast({ type: 'CHAIN', payload: this.blockchain.toJSON().chain });
  }

  sendChain(socket) {
    try {
      const payload = this.blockchain.toJSON().chain;
      socket.send(JSON.stringify({ type: 'CHAIN', payload }));
    } catch (e) {}
  }
}

module.exports = { P2PServer };
