'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('inventory allows selling exactly the remaining sellable quantity', () => {
  const products = [
    { id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 1, reserved: 0 },
    { id: 11, name: 'Byadgi Kashmiri Chilli Powder 500g', stock: 4, reserved: 3 }
  ];

  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check(products, [{ id: 11, qty: 1 }]), { ok: true });
});

test('inventory rejects quantities above sellable stock and counts repeated product lines together', () => {
  const products = [{ id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 3, reserved: 0 }];

  assert.equal(inventory.check(products, [{ id: 6, qty: 4 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 6, qty: 2 }, { id: 6, qty: 2 }]).ok, false);
});

test('inventory respects reserved units while allowing the exact unreserved remainder', () => {
  const products = [{ id: 11, name: 'Byadgi Kashmiri Chilli Powder 500g', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 11, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 11, qty: 2 }]).ok, false);
});

test('cancelling a pending order restores physical stock once', () => {
  const db = {
    nextOrderId: 1008,
    products: [
      { id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 1, reserved: 0 },
      { id: 4, name: 'Cold-Pressed Sunflower Oil 1L', stock: 8, reserved: 2 }
    ],
    orders: [{
      id: 1007,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: 6, qty: 2 }, { id: 4, qty: 2 }]
    }]
  };

  const result = orders.cancel(db, 1007, 'Cancelled at counter');
  assert.equal(result.ok, true);
  assert.equal(db.products[0].stock, 3);
  assert.equal(db.products[0].reserved, 0);
  assert.equal(db.products[1].stock, 10);
  assert.equal(db.products[1].reserved, 2);

  const secondResult = orders.cancel(db, 1007, 'Duplicate cancellation');
  assert.equal(secondResult.ok, false);
  assert.equal(db.products[0].stock, 3);
  assert.equal(db.products[1].stock, 10);
});
