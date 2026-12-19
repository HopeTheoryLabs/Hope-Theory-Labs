import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  SHONCHOY_SAMPLE_CUSTOMERS,
  SHONCHOY_SAMPLE_PRODUCTS,
  addItemToShonchoyCart,
  computeShonchoyBill,
  createInitialShonchoyState,
  payPartialCustomerDue,
  recordShonchoySale,
  removeItemFromShonchoyCart,
  settleCustomerDue,
  type ShonchoyDemoState,
} from '../utils/shonchoyDemo';
import { getGeometricTabTransition } from '../utils/tabMotion';

interface ShonchoyMiniDemoProps {
  isBn: boolean;
  onInspectDiagram?: () => void;
}

const PAY_RATIOS: ReadonlyArray<{ value: 1 | 0.5 | 0; labelEn: string; labelBn: string }> = [
  { value: 1, labelEn: 'Full cash', labelBn: 'নগদ ১০০%' },
  { value: 0.5, labelEn: '50% + due', labelBn: 'আংশিক + বাকি' },
  { value: 0, labelEn: 'Full due', labelBn: 'সম্পূর্ণ বাকি' },
];

export function ShonchoyMiniDemo({ isBn, onInspectDiagram }: ShonchoyMiniDemoProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const tabTransition = getGeometricTabTransition(prefersReduced);
  const [state, setState] = useState<ShonchoyDemoState>(() => createInitialShonchoyState());
  const [showReceipt, setShowReceipt] = useState(false);

  const bill = computeShonchoyBill(state);
  const activeCustomer =
    SHONCHOY_SAMPLE_CUSTOMERS.find((c) => c.id === state.selectedCustomerId) ??
    SHONCHOY_SAMPLE_CUSTOMERS[0];
  const currentDue = state.dueByCustomerId[activeCustomer.id] ?? 0;

  const cartLines = SHONCHOY_SAMPLE_PRODUCTS.filter((p) => (state.cartQtyById[p.id] ?? 0) > 0).map(
    (p) => {
      const qty = state.cartQtyById[p.id] ?? 0;
      return {
        id: p.id,
        name: isBn ? p.nameBn : p.nameEn,
        qty,
        lineTotal: qty * p.priceBdt,
      };
    },
  );

  return (
    <div className="shonchoy-demo-stack" data-testid="shonchoy-mini-demo">
      <div
        className="shonchoy-terminal"
        aria-label={
          isBn
            ? 'সঞ্চয় বিলিং ও বাকি খাতা নমুনা প্রিভিউ'
            : 'Shonchoy billing and dues interactive sample preview'
        }
      >
        <div className="shonchoy-top">
          <span className="shonchoy-brand">সঞ্চয় · SHONCHOY</span>
          <div className="shonchoy-top-right">
            <span className="shonchoy-sample-note">
              {isBn ? 'অফলাইন-প্রথম পিওএস' : 'Offline-first POS'}
            </span>
            <button
              type="button"
              className={`shonchoy-receipt-toggle${showReceipt ? ' is-active' : ''}`}
              aria-pressed={showReceipt}
              onClick={() => setShowReceipt((v) => !v)}
            >
              {showReceipt
                ? isBn
                  ? 'রসিদ লুকান'
                  : 'Hide receipt'
                : isBn
                  ? 'রসিদ প্রিভিউ'
                  : 'Thermal receipt'}
            </button>
          </div>
        </div>

        <div
          className="shonchoy-customer-bar"
          role="group"
          aria-label={isBn ? 'গ্রাহক হিসাব' : 'Customer account'}
        >
          {SHONCHOY_SAMPLE_CUSTOMERS.map((cust) => {
            const active = cust.id === state.selectedCustomerId;
            return (
              <button
                key={cust.id}
                type="button"
                aria-pressed={active}
                className={`shonchoy-cust-btn${active ? ' is-active' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, selectedCustomerId: cust.id }))}
              >
                {active && (
                  <motion.span
                    layoutId="geo-shonchoy-customer"
                    className="geo-tab-frame"
                    transition={tabTransition}
                    aria-hidden="true"
                  />
                )}
                <span className="geo-tab-label">{isBn ? cust.nameBn : cust.nameEn}</span>
              </button>
            );
          })}
        </div>

        <div className="shonchoy-due-strip">
          <div>
            <span className="shonchoy-kicker">
              {isBn ? 'বর্তমান বাকি (খাতা)' : 'Current customer due'}
            </span>
            <strong className="shonchoy-due-amount" data-testid="shonchoy-current-due">
              ৳{currentDue.toLocaleString('en-US')}
            </strong>
          </div>
          {currentDue > 0 && (
            <div className="shonchoy-due-actions">
              {currentDue > 200 && (
                <button
                  type="button"
                  className="shonchoy-settle-btn is-quiet"
                  onClick={() => setState((prev) => payPartialCustomerDue(prev, activeCustomer.id, 200))}
                >
                  {isBn ? '৳২০০ জমা' : 'Pay ৳200'}
                </button>
              )}
              <button
                type="button"
                className="shonchoy-settle-btn"
                onClick={() => setState((prev) => settleCustomerDue(prev, activeCustomer.id))}
              >
                {isBn ? 'সম্পূর্ণ পরিশোধ' : 'Settle full'}
              </button>
            </div>
          )}
        </div>

        <div className="shonchoy-products">
          {SHONCHOY_SAMPLE_PRODUCTS.map((product) => {
            const stock = state.stockById[product.id] ?? 0;
            const qty = state.cartQtyById[product.id] ?? 0;
            return (
              <div key={product.id} className={`shonchoy-prod-row${qty > 0 ? ' has-qty' : ''}`}>
                <button
                  type="button"
                  className="shonchoy-prod-main"
                  disabled={qty >= stock}
                  onClick={() => setState((prev) => addItemToShonchoyCart(prev, product.id))}
                >
                  <span className="shonchoy-prod-info">
                    <strong>{isBn ? product.nameBn : product.nameEn}</strong>
                    <span>
                      ৳{product.priceBdt} · {isBn ? `স্টক ${stock}` : `Stock ${stock}`}
                    </span>
                  </span>
                </button>
                <div className="shonchoy-prod-stepper">
                  {qty > 0 && (
                    <button
                      type="button"
                      className="shonchoy-qty-btn"
                      aria-label={isBn ? 'পরিমাণ কমান' : `Remove one ${product.nameEn}`}
                      onClick={() => setState((prev) => removeItemFromShonchoyCart(prev, product.id))}
                    >
                      −
                    </button>
                  )}
                  <b className="shonchoy-prod-qty">{qty > 0 ? `${qty} ×` : '0'}</b>
                  <button
                    type="button"
                    className="shonchoy-qty-btn"
                    disabled={qty >= stock}
                    aria-label={isBn ? 'পরিমাণ বাড়ান' : `Add one ${product.nameEn}`}
                    onClick={() => setState((prev) => addItemToShonchoyCart(prev, product.id))}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {state.selectedCustomerId !== 'walk-in' && (
          <div
            className="shonchoy-pay-bar"
            role="group"
            aria-label={isBn ? 'পেমেন্টের ধরন' : 'Payment split'}
          >
            {PAY_RATIOS.map((opt) => {
              const active = state.cashPaidRatio === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  className={`shonchoy-pay-btn${active ? ' is-active' : ''}`}
                  onClick={() => setState((prev) => ({ ...prev, cashPaidRatio: opt.value }))}
                >
                  {active && (
                    <motion.span
                      layoutId="geo-shonchoy-pay"
                      className="geo-tab-plate"
                      transition={tabTransition}
                      aria-hidden="true"
                    />
                  )}
                  <span className="geo-tab-label">{isBn ? opt.labelBn : opt.labelEn}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="shonchoy-summary" aria-live="polite">
          <div>
            <span>{isBn ? 'বিল মোট' : 'Bill total'}</span>
            <strong>৳{bill.subtotalBdt.toLocaleString('en-US')}</strong>
          </div>
          <div>
            <span>{isBn ? 'নগদ জমা' : 'Cash received'}</span>
            <strong>৳{bill.cashPaidBdt.toLocaleString('en-US')}</strong>
          </div>
          <div>
            <span>{isBn ? 'নতুন বাকি' : 'Added to due'}</span>
            <strong className={bill.addedDueBdt > 0 ? 'is-accent' : undefined}>
              ৳{bill.addedDueBdt.toLocaleString('en-US')}
            </strong>
          </div>
        </div>

        {showReceipt && (
          <div className="shonchoy-thermal-receipt" data-surface="paper" aria-live="polite">
            <div className="shonchoy-receipt-head">
              <strong>{isBn ? 'সঞ্চয় · নমুনা ক্যাশ মেমো' : 'SHONCHOY · SAMPLE RECEIPT'}</strong>
              <span>
                {isBn ? activeCustomer.nameBn : activeCustomer.nameEn}
              </span>
            </div>
            {cartLines.length === 0 ? (
              <p className="shonchoy-receipt-empty">
                {isBn ? 'রসিদ দেখতে অন্তত একটি পণ্য যোগ করুন।' : 'Add items above to preview live 58mm receipt.'}
              </p>
            ) : (
              <ul className="shonchoy-receipt-lines" role="list">
                {cartLines.map((line) => (
                  <li key={line.id}>
                    <span>
                      {line.qty} × {line.name}
                    </span>
                    <b>৳{line.lineTotal.toLocaleString('en-US')}</b>
                  </li>
                ))}
              </ul>
            )}
            <div className="shonchoy-receipt-totals">
              <span>
                {isBn ? 'নগদ:' : 'Cash:'} ৳{bill.cashPaidBdt.toLocaleString('en-US')}
              </span>
              <span>
                {isBn ? 'নতুন মোট বাকি:' : 'Projected due:'} ৳
                {(currentDue + bill.addedDueBdt).toLocaleString('en-US')}
              </span>
            </div>
          </div>
        )}

        <div className="shonchoy-actions">
          <button
            type="button"
            className="shonchoy-record-btn"
            disabled={bill.itemCount === 0}
            onClick={() => setState((prev) => recordShonchoySale(prev))}
          >
            {isBn ? 'বিক্রয় ও লেজার সংরক্ষণ করুন' : 'Record sale & update stock'}
          </button>
          <button
            type="button"
            className="shonchoy-reset-btn"
            onClick={() => setState(createInitialShonchoyState())}
          >
            {isBn ? 'রিসেট' : 'Reset'}
          </button>
        </div>

        {state.recentSales.length > 0 && (
          <div className="shonchoy-log" aria-live="polite">
            <span className="shonchoy-kicker">
              {isBn ? 'সর্বশেষ নমুনা বিক্রয়' : 'Latest sample entry'}
            </span>
            <p>
              {state.recentSales[0].id} · ৳{state.recentSales[0].totalBdt.toLocaleString('en-US')}{' '}
              (
              {isBn
                ? `নগদ ৳${state.recentSales[0].cashPaidBdt}, বাকি ৳${state.recentSales[0].addedDueBdt}`
                : `cash ৳${state.recentSales[0].cashPaidBdt}, due ৳${state.recentSales[0].addedDueBdt}`}
              )
            </p>
          </div>
        )}
      </div>

      {onInspectDiagram && (
        <button
          type="button"
          className="diagram-inline-btn phone-blueprint-btn"
          onClick={onInspectDiagram}
        >
          {isBn ? 'আর্কিটেকচার ডায়াগ্রাম দেখুন' : 'Inspect architecture diagram'}{' '}
          <span aria-hidden="true">⤢</span>
        </button>
      )}
    </div>
  );
}
