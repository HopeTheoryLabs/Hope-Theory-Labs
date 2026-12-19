export interface ShonchoyProduct {
  id: string;
  nameEn: string;
  nameBn: string;
  unitEn: string;
  unitBn: string;
  priceBdt: number;
  initialStock: number;
}

export interface ShonchoyCustomer {
  id: string;
  nameEn: string;
  nameBn: string;
  initialDueBdt: number;
}

export interface ShonchoySaleRecord {
  id: string;
  customerId: string;
  totalBdt: number;
  cashPaidBdt: number;
  addedDueBdt: number;
  itemCount: number;
}

export interface ShonchoyDemoState {
  stockById: Record<string, number>;
  dueByCustomerId: Record<string, number>;
  cartQtyById: Record<string, number>;
  selectedCustomerId: string;
  cashPaidRatio: 1 | 0.5 | 0;
  recentSales: ShonchoySaleRecord[];
}

export const SHONCHOY_SAMPLE_PRODUCTS: readonly ShonchoyProduct[] = [
  {
    id: 'miniket-5kg',
    nameEn: 'Miniket Rice (5 kg)',
    nameBn: 'মিনিকেট চাল (৫ কেজি)',
    unitEn: 'bag',
    unitBn: 'ব্যাগ',
    priceBdt: 380,
    initialStock: 18,
  },
  {
    id: 'soybean-2l',
    nameEn: 'Soybean Oil (2 L)',
    nameBn: 'সয়াবিন তেল (২ লিটার)',
    unitEn: 'bottle',
    unitBn: 'বোতল',
    priceBdt: 340,
    initialStock: 12,
  },
  {
    id: 'lentil-1kg',
    nameEn: 'Deshi Masoor Dal (1 kg)',
    nameBn: 'দেশি মসুর ডাল (১ কেজি)',
    unitEn: 'pack',
    unitBn: 'প্যাক',
    priceBdt: 145,
    initialStock: 24,
  },
  {
    id: 'tea-400g',
    nameEn: 'Sylhet Black Tea (400 g)',
    nameBn: 'সিলেট চা পাতা (৪০০ গ্রাম)',
    unitEn: 'box',
    unitBn: 'প্যাকেট',
    priceBdt: 210,
    initialStock: 9,
  },
];

export const SHONCHOY_SAMPLE_CUSTOMERS: readonly ShonchoyCustomer[] = [
  {
    id: 'walk-in',
    nameEn: 'Walk-in Cash Customer',
    nameBn: 'নগদ গ্রাহক',
    initialDueBdt: 0,
  },
  {
    id: 'karim-store',
    nameEn: 'Sample Account A (Regular)',
    nameBn: 'নমুনা হিসাব ক (নিয়মিত)',
    initialDueBdt: 650,
  },
  {
    id: 'mirpur-mess',
    nameEn: 'Sample Account B (Monthly)',
    nameBn: 'নমুনা হিসাব খ (মাসিক)',
    initialDueBdt: 1420,
  },
];

export function createInitialShonchoyState(): ShonchoyDemoState {
  const stockById: Record<string, number> = {};
  for (const p of SHONCHOY_SAMPLE_PRODUCTS) {
    stockById[p.id] = p.initialStock;
  }
  const dueByCustomerId: Record<string, number> = {};
  for (const c of SHONCHOY_SAMPLE_CUSTOMERS) {
    dueByCustomerId[c.id] = c.initialDueBdt;
  }
  return {
    stockById,
    dueByCustomerId,
    cartQtyById: { 'miniket-5kg': 1 },
    selectedCustomerId: 'karim-store',
    cashPaidRatio: 0.5,
    recentSales: [],
  };
}

export function addItemToShonchoyCart(state: ShonchoyDemoState, productId: string): ShonchoyDemoState {
  const available = state.stockById[productId] ?? 0;
  const currentQty = state.cartQtyById[productId] ?? 0;
  if (currentQty >= available) return state;
  return {
    ...state,
    cartQtyById: {
      ...state.cartQtyById,
      [productId]: currentQty + 1,
    },
  };
}

export function computeShonchoyBill(state: ShonchoyDemoState): {
  itemCount: number;
  subtotalBdt: number;
  cashPaidBdt: number;
  addedDueBdt: number;
} {
  let itemCount = 0;
  let subtotalBdt = 0;
  for (const p of SHONCHOY_SAMPLE_PRODUCTS) {
    const qty = state.cartQtyById[p.id] ?? 0;
    if (qty > 0) {
      itemCount += qty;
      subtotalBdt += qty * p.priceBdt;
    }
  }
  const effectiveRatio = state.selectedCustomerId === 'walk-in' ? 1 : state.cashPaidRatio;
  const cashPaidBdt = Math.round(subtotalBdt * effectiveRatio);
  const addedDueBdt = Math.max(0, subtotalBdt - cashPaidBdt);
  return { itemCount, subtotalBdt, cashPaidBdt, addedDueBdt };
}

export function recordShonchoySale(state: ShonchoyDemoState): ShonchoyDemoState {
  const bill = computeShonchoyBill(state);
  if (bill.itemCount <= 0) return state;

  const nextStock = { ...state.stockById };
  for (const p of SHONCHOY_SAMPLE_PRODUCTS) {
    const qty = state.cartQtyById[p.id] ?? 0;
    if (qty > 0) {
      nextStock[p.id] = Math.max(0, (nextStock[p.id] ?? 0) - qty);
    }
  }

  const nextDues = { ...state.dueByCustomerId };
  if (bill.addedDueBdt > 0) {
    nextDues[state.selectedCustomerId] = (nextDues[state.selectedCustomerId] ?? 0) + bill.addedDueBdt;
  }

  const sale: ShonchoySaleRecord = {
    id: `S-${state.recentSales.length + 1}`,
    customerId: state.selectedCustomerId,
    totalBdt: bill.subtotalBdt,
    cashPaidBdt: bill.cashPaidBdt,
    addedDueBdt: bill.addedDueBdt,
    itemCount: bill.itemCount,
  };

  return {
    ...state,
    stockById: nextStock,
    dueByCustomerId: nextDues,
    cartQtyById: {},
    recentSales: [sale, ...state.recentSales].slice(0, 3),
  };
}

export function removeItemFromShonchoyCart(
  state: ShonchoyDemoState,
  productId: string,
): ShonchoyDemoState {
  const currentQty = state.cartQtyById[productId] ?? 0;
  if (currentQty <= 0) return state;
  const nextQty = currentQty - 1;
  const nextCart = { ...state.cartQtyById };
  if (nextQty === 0) {
    delete nextCart[productId];
  } else {
    nextCart[productId] = nextQty;
  }
  return {
    ...state,
    cartQtyById: nextCart,
  };
}

export function settleCustomerDue(state: ShonchoyDemoState, customerId: string): ShonchoyDemoState {
  if ((state.dueByCustomerId[customerId] ?? 0) <= 0) return state;
  return {
    ...state,
    dueByCustomerId: {
      ...state.dueByCustomerId,
      [customerId]: 0,
    },
  };
}

export function payPartialCustomerDue(
  state: ShonchoyDemoState,
  customerId: string,
  amountBdt: number,
): ShonchoyDemoState {
  const current = state.dueByCustomerId[customerId] ?? 0;
  if (current <= 0 || amountBdt <= 0) return state;
  return {
    ...state,
    dueByCustomerId: {
      ...state.dueByCustomerId,
      [customerId]: Math.max(0, current - Math.round(amountBdt)),
    },
  };
}
