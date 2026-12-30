'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const ledger = require('../lib/ledger');
const dates = require('../lib/dates');

function orderIds(db, filters) {
  return orders.list(db, filters).map((order) => order.id);
}

test('order history sorts DD/MM/YYYY dates newest first', () => {
  const db = {
    orders: [
      { id: 1001, date: '28/12/2021' },
      { id: 1004, date: '30/01/2022' },
      { id: 1007, date: '04/03/2022' },
      { id: 1008, date: '15/03/2022' }
    ]
  };

  assert.deepEqual(orderIds(db, {}), [1008, 1007, 1004, 1001]);
});

test('order history applies ISO date range boundaries to stored DD/MM/YYYY dates', () => {
  const db = {
    orders: [
      { id: 1001, date: '28/12/2021' },
      { id: 1002, date: '05/01/2022' },
      { id: 1003, date: '14/01/2022' },
      { id: 1004, date: '30/01/2022' },
      { id: 1005, date: '02/02/2022' },
      { id: 1006, date: '31/01/2022' },
      { id: 1009, date: '01/01/2022' }
    ]
  };

  assert.deepEqual(orderIds(db, { from: '2022-01-01', to: '2022-01-31' }), [1006, 1004, 1003, 1002, 1009]);
});

test('date keys sort both supported date formats chronologically', () => {
  assert.equal(dates.normalizeDateKey('28/12/2021'), '2021-12-28');
  assert.equal(dates.normalizeDateKey('2022-01-01'), '2022-01-01');
  assert.equal(dates.getFiscalYear('31/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
});

test('Khata settlement converts a request string to a number before updating totals', () => {
  const db = {
    nextSettlementId: 505,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: []
  };

  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'Counter payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('Khata settlement rejects nonnumeric amounts without changing the account', () => {
  const customer = {
    id: 1,
    name: 'Meera Joshi',
    openingBalance: 450,
    totalBilled: 1982.01,
    totalSettled: 1200,
    balance: 1232.01
  };
  const db = { customers: [customer], settlements: [], nextSettlementId: 505 };

  const result = ledger.recordSettlement(db, 1, 'not money', 'upi', 'Bad input');
  assert.equal(result.ok, false);
  assert.equal(customer.totalSettled, 1200);
  assert.equal(customer.balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});
