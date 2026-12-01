'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(name, price, qty, hsn, gstRate) {
  return { name, sku: name.toUpperCase(), price, qty, hsn, gstRate };
}

function characterize(order, expectedInvoice, expectedCheckout) {
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual(invoiceFigures, expectedInvoice);
  assert.deepStrictEqual({
    subtotal: checkoutFigures.subtotal,
    discount: checkoutFigures.discount,
    tax: checkoutFigures.tax,
    cgst: checkoutFigures.cgst,
    sgst: checkoutFigures.sgst,
    total: checkoutFigures.total
  }, expectedCheckout);
}

test('CURRENT BEHAVIOUR: order #1001 invoice uses the supplied 5% and 12% rates without a coupon', function () {
  characterize({
    id: 1001,
    coupon: '',
    items: [
      line('Toor Dal', 165, 2, '0713', 5),
      line('Ghee', 140, 2, '0405', 12)
    ]
  }, {
    subtotal: 610,
    discount: 0,
    tax: 50.1,
    cgst: 25.05,
    sgst: 25.05,
    total: 660.1,
    rows: [
      { name: 'Toor Dal', sku: 'TOOR DAL', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 },
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', qty: 2, price: 140, gstPercent: 12, line: 280, lineTax: 33.6 }
    ]
  }, {
    subtotal: 610, discount: 0, tax: 50.1, cgst: 25.05, sgst: 25.05, total: 660.1
  });
});

test('INVOICE MATCHES CHECKOUT: order #1002 SAVE10 is applied before tax', function () {
  characterize({
    id: 1002,
    coupon: 'SAVE10',
    items: [
      line('Toor Dal', 165, 2, '0713', 5),
      line('Ghee', 140, 2, '0405', 12)
    ]
  }, {
    subtotal: 610,
    discount: 61,
    tax: 45.09,
    cgst: 22.55,
    sgst: 22.54,
    total: 594.09,
    rows: [
      { name: 'Toor Dal', sku: 'TOOR DAL', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 14.85 },
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', qty: 2, price: 140, gstPercent: 12, line: 280, lineTax: 30.24 }
    ]
  }, {
    subtotal: 610, discount: 61, tax: 45.09, cgst: 22.55, sgst: 22.54, total: 594.09
  });
});

test('INVOICE MATCHES CHECKOUT: order #1004 SAVE10 uses its ₹150 maximum discount', function () {
  characterize({
    id: 1004,
    coupon: 'SAVE10',
    items: [line('Ghee', 2240, 1, '0405', 12)]
  }, {
    subtotal: 2240,
    discount: 150,
    tax: 250.8,
    cgst: 125.4,
    sgst: 125.4,
    total: 2340.8,
    rows: [
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', qty: 1, price: 2240, gstPercent: 12, line: 2240, lineTax: 250.8 }
    ]
  }, {
    subtotal: 2240, discount: 150, tax: 250.8, cgst: 125.4, sgst: 125.4, total: 2340.8
  });
});

test('CURRENT BEHAVIOUR: order #1008 all-18% lines without a coupon produce matching totals', function () {
  characterize({
    id: 1008,
    coupon: '',
    items: [line('Packaged Tea', 140, 2, '0902', 18)]
  }, {
    subtotal: 280,
    discount: 0,
    tax: 50.4,
    cgst: 25.2,
    sgst: 25.2,
    total: 330.4,
    rows: [
      { name: 'Packaged Tea', sku: 'PACKAGED TEA', hsn: '0902', qty: 2, price: 140, gstPercent: 18, line: 280, lineTax: 50.4 }
    ]
  }, {
    subtotal: 280, discount: 0, tax: 50.4, cgst: 25.2, sgst: 25.2, total: 330.4
  });
});

test('INVOICE MATCHES CHECKOUT: HSN slabs and capped coupon discounts are applied before GST', function () {
  const cases = [
    {
      order: {
        id: 1001,
        coupon: '',
        items: [
          { name: 'Toor Dal', sku: 'TOOR DAL', price: 165, qty: 2, hsn: '0713' },
          { name: 'Ghee', sku: 'GHEE', price: 140, qty: 2, hsn: '0405' }
        ]
      }
    },
    {
      order: {
        id: 1004,
        coupon: 'SAVE10',
        items: [{ name: 'Ghee', sku: 'GHEE', price: 2240, qty: 1, hsn: '0405' }]
      }
    }
  ];

  cases.forEach(function (example) {
    const checkout = pricing.computeTotals(example.order.items, example.order.coupon);
    const invoiceFigures = invoice.computeInvoiceFigures(example.order);

    assert.deepStrictEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total
    }, {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total
    });
    assert.deepStrictEqual(invoiceFigures.rows.map(function (row) {
      return { gstPercent: row.gstPercent, line: row.line, lineTax: row.lineTax };
    }), checkout.lines.map(function (row) {
      return { gstPercent: row.gstPercent, line: row.gross, lineTax: row.tax };
    }));
  });
});
