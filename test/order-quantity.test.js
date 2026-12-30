'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const store = require('../lib/store');

const handlers = {};
const expressStub = {
  Router: function () {
    return {
      get: function (path, handler) {
        handlers['GET ' + path] = handler;
      },
      post: function (path, handler) {
        handlers['POST ' + path] = handler;
      }
    };
  }
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'express') return expressStub;
  return originalLoad.call(this, request, parent, isMain);
};
try {
  require('../routes/orders');
} finally {
  Module._load = originalLoad;
}

function makeDb() {
  return {
    nextOrderId: 1009,
    nextSettlementId: 505,
    products: [{ id: 1, sku: 'TEST-1', name: 'Test product', hsn: '1006', price: 100, stock: 10, reserved: 0 }],
    orders: [],
    customers: [{ id: 2, name: 'Test customer', openingBalance: 0, totalBilled: 0, totalSettled: 0, balance: 0, creditLimit: 5000 }],
    settlements: [],
    auditLog: []
  };
}

function makeResponse() {
  return {
    statusCode: 200,
    body: null,
    status: function (code) { this.statusCode = code; return this; },
    json: function (body) { this.body = body; return this; }
  };
}

function withMemoryStore(db, callback) {
  const originals = { read: store.read, write: store.write, appendAudit: store.appendAudit };
  let writes = 0;
  store.read = function () { return db; };
  store.write = function () { writes++; };
  store.appendAudit = function () {};
  try {
    callback(function () { return writes; });
  } finally {
    store.read = originals.read;
    store.write = originals.write;
    store.appendAudit = originals.appendAudit;
  }
}

test('POST /orders rejects invalid quantities without changing stock or order history', () => {
  for (const quantity of [0, -1, 1.5, 'invalid']) {
    const db = makeDb();
    withMemoryStore(db, (getWrites) => {
      const res = makeResponse();
      handlers['POST /orders']({ body: {
        items: [{ id: 1, qty: quantity }],
        paymentMode: 'khata',
        customerId: 2
      } }, res);

      assert.equal(res.statusCode, 400, 'quantity ' + JSON.stringify(quantity));
      assert.equal(db.products[0].stock, 10);
      assert.equal(db.orders.length, 0);
      assert.equal(db.customers[0].totalBilled, 0);
      assert.equal(getWrites(), 0);
    });
  }
});

test('POST /orders accepts a valid whole quantity and deducts exactly that stock', () => {
  const db = makeDb();
  withMemoryStore(db, (getWrites) => {
    const res = makeResponse();
    handlers['POST /orders']({ body: { items: [{ id: 1, qty: '3' }] } }, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.items[0].qty, 3);
    assert.equal(db.products[0].stock, 7);
    assert.equal(db.orders.length, 1);
    assert.equal(getWrites(), 1);
  });
});
