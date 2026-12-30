'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn) {
  return { name, price, qty, hsn, gstRate: null };
}

function assertFigures(order, expectedInvoice, expectedCheckout) {
  const actualInvoice = invoice.computeInvoiceFigures(order);
  const actualCheckout = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual({
    subtotal: actualInvoice.subtotal,
    discount: actualInvoice.discount,
    tax: actualInvoice.tax,
    cgst: actualInvoice.cgst,
    sgst: actualInvoice.sgst,
    total: actualInvoice.total,
    gstPercents: actualInvoice.rows.map((row) => row.gstPercent)
  }, expectedInvoice);
  assert.deepEqual({
    subtotal: actualCheckout.subtotal,
    discount: actualCheckout.discount,
    tax: actualCheckout.tax,
    cgst: actualCheckout.cgst,
    sgst: actualCheckout.sgst,
    total: actualCheckout.total
  }, expectedCheckout);
}

test('invoice #1001 uses its 5% and 12% HSN slabs', () => {
  const order = {
    coupon: '',
    items: [item('Rice', 640, 1, '1006'), item('Ghee', 450, 1, '0405')]
  };
  assertFigures(order,
    { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176, gstPercents: [5, 12] },
    { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176 });
});

test('invoice #1002 applies SAVE10 before 5% GST', () => {
  const order = {
    coupon: 'SAVE10',
    items: [item('Rice', 640, 1, '1006'), item('Sunflower oil', 190, 2, '1512')]
  };
  assertFigures(order,
    { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9, gstPercents: [5, 5] },
    { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 });
});

test('invoice #1004 applies the SAVE10 ₹150 cap before 5% GST', () => {
  const order = {
    coupon: 'SAVE10',
    items: [item('Groundnut oil', 1120, 2, '1508')]
  };
  assertFigures(order,
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, gstPercents: [5] },
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 });
});

test('invoice #1008 matches 18% GST with no coupon', () => {
  const order = {
    coupon: '',
    items: [item('Tea', 140, 1, '0902'), item('Kokum concentrate', 180, 2, '2106')]
  };
  assertFigures(order,
    { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, gstPercents: [18, 18] },
    { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 });
});

test('invoice #1007 matches 12% and 5% HSN slabs with no coupon', () => {
  const order = {
    coupon: '',
    items: [item('Ghee', 450, 2, '0405'), item('Sunflower oil', 190, 2, '1512')]
  };
  assertFigures(order,
    { subtotal: 1280, discount: 0, tax: 127, cgst: 63.5, sgst: 63.5, total: 1407, gstPercents: [12, 5] },
    { subtotal: 1280, discount: 0, tax: 127, cgst: 63.5, sgst: 63.5, total: 1407 });
});


test('invoice figures match checkout HSN slabs and pre-tax coupon discounts', () => {
  const cases = [
    { coupon: '', items: [item('Rice', 640, 1, '1006'), item('Ghee', 450, 1, '0405')] },
    { coupon: 'SAVE10', items: [item('Rice', 640, 1, '1006'), item('Sunflower oil', 190, 2, '1512')] },
    { coupon: 'SAVE10', items: [item('Groundnut oil', 1120, 2, '1508')] },
    { coupon: '', items: [item('Tea', 140, 1, '0902'), item('Kokum concentrate', 180, 2, '2106')] }
  ];

  for (const order of cases) {
    const actualInvoice = invoice.computeInvoiceFigures(order);
    const actualCheckout = pricing.computeTotals(order.items, order.coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total
    }, {
      subtotal: actualCheckout.subtotal,
      discount: actualCheckout.discount,
      tax: actualCheckout.tax,
      cgst: actualCheckout.cgst,
      sgst: actualCheckout.sgst,
      total: actualCheckout.total
    });
    assert.deepEqual(actualInvoice.rows.map((row) => row.gstPercent), actualCheckout.lines.map((line) => line.gstPercent));
    assert.deepEqual(actualInvoice.rows.map((row) => row.lineTax), actualCheckout.lines.map((line) => line.tax));
  }
});
