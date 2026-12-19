import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToShonchoyCart,
  computeShonchoyBill,
  createInitialShonchoyState,
  payPartialCustomerDue,
  recordShonchoySale,
  removeItemFromShonchoyCart,
  settleCustomerDue,
} from './shonchoyDemo';

test('Shonchoy billing computes partial cash and customer due (baki) accurately', () => {
  let state = createInitialShonchoyState();
  // Starts with 1x Miniket Rice (380 BDT) for Sample Account A at 50% cash paid
  const initialBill = computeShonchoyBill(state);
  assert.equal(initialBill.subtotalBdt, 380);
  assert.equal(initialBill.cashPaidBdt, 190);
  assert.equal(initialBill.addedDueBdt, 190);

  state = addItemToShonchoyCart(state, 'soybean-2l'); // +340 -> 720
  const updatedBill = computeShonchoyBill(state);
  assert.equal(updatedBill.itemCount, 2);
  assert.equal(updatedBill.subtotalBdt, 720);
  assert.equal(updatedBill.cashPaidBdt, 360);
  assert.equal(updatedBill.addedDueBdt, 360);

  state = removeItemFromShonchoyCart(state, 'soybean-2l');
  assert.equal(state.cartQtyById['soybean-2l'], undefined);
  assert.equal(computeShonchoyBill(state).subtotalBdt, 380);
});

test('Walk-in cash customer enforces 100% cash paid with zero baki', () => {
  const state = {
    ...createInitialShonchoyState(),
    selectedCustomerId: 'walk-in',
    cashPaidRatio: 0 as const,
  };
  const bill = computeShonchoyBill(state);
  assert.equal(bill.cashPaidBdt, 380);
  assert.equal(bill.addedDueBdt, 0);
});

test('recordShonchoySale deducts stock, increments customer due, supports partial settlement, and clears cart', () => {
  const initial = createInitialShonchoyState();
  const next = recordShonchoySale(initial);
  assert.equal(next.stockById['miniket-5kg'], 17);
  assert.equal(next.dueByCustomerId['karim-store'], 650 + 190);
  assert.deepEqual(next.cartQtyById, {});
  assert.equal(next.recentSales.length, 1);

  const partial = payPartialCustomerDue(next, 'karim-store', 200);
  assert.equal(partial.dueByCustomerId['karim-store'], 640);

  const overpaid = payPartialCustomerDue(partial, 'karim-store', 9999);
  assert.equal(overpaid.dueByCustomerId['karim-store'], 0);

  const settled = settleCustomerDue(next, 'karim-store');
  assert.equal(settled.dueByCustomerId['karim-store'], 0);
});
