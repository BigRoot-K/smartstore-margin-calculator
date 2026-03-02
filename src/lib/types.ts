export interface PlatformCategory {
  id: string;
  name: string;
  sales_fee_rate: number;
}

export interface PaymentMethod {
  id: string;
  name: string;
  fee_rate: number;
}

export interface PlatformRules {
  id: string;
  name: string;
  version: string;
  categories: PlatformCategory[];
  payment_methods: PaymentMethod[];
}

export type TaxType = 'general' | 'simplified';

export interface CalculationInput {
  sellingPrice: number;
  costPrice: number;
  shippingCost: number;
  packagingCost: number;
  salesFeeRate: number;
  paymentFeeRate: number;
  taxType: TaxType;
  /** 간이과세자 업종별 부가가치율 (소매업 기본값: 0.15) */
  simplifiedValueAddedRate: number;
}

export interface CalculationResult {
  sellingPrice: number;
  costPrice: number;
  shippingCost: number;
  packagingCost: number;
  salesFee: number;
  salesFeeRate: number;
  paymentFee: number;
  paymentFeeRate: number;
  totalPlatformFees: number;
  /** 매출 VAT (일반: 판매가×10/110 exact, 간이: vatPayable) */
  salesVat: number;
  /** 매입 VAT (일반: 매입가×10/110 exact, 간이: 0) */
  purchaseVat: number;
  vatPayable: number;
  totalCosts: number;
  netProfit: number;
  /** 순이익 / 판매가 (소수) */
  marginRate: number;
  /** 순이익 / 매입가 (소수) */
  roi: number;
  /** 손익분기 판매가 (연속 공식, 올림) */
  breakEvenPrice: number;
}
