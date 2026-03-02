import type { CalculationInput, CalculationResult } from './types';

/**
 * 마진 계산 핵심 로직
 *
 * 판매가 기준: VAT 포함가 (소비자가)
 *
 * [일반과세자]
 *   매출공급가 = 판매가 ÷ 1.1
 *   매출VAT    = 판매가 × 10/110
 *   매입VAT    = 매입가 × 10/110  (세금계산서 수취 가정)
 *   납부VAT    = 매출VAT - 매입VAT  (음수 = 환급)
 *
 * [간이과세자]
 *   납부VAT = 판매가 × 부가가치율(15%) × 10% = 판매가 × 1.5%
 */
export function calculate(input: CalculationInput): CalculationResult {
  const {
    sellingPrice,
    costPrice,
    shippingCost,
    packagingCost,
    salesFeeRate,
    paymentFeeRate,
    taxType,
    simplifiedValueAddedRate,
  } = input;

  // 플랫폼 수수료 (VAT 포함 판매가 기준)
  const salesFee = sellingPrice * salesFeeRate;
  const paymentFee = sellingPrice * paymentFeeRate;
  const totalPlatformFees = salesFee + paymentFee;

  // 부가세 계산 (exact 값을 보존 후 납부액만 절사)
  let salesVat = 0;
  let purchaseVat = 0;
  let vatPayable = 0;

  if (taxType === 'general') {
    // 일반과세자: exact 값 보존 (UI 표시용), 납부액만 원 미만 절사
    salesVat = sellingPrice * 10 / 110;
    purchaseVat = costPrice * 10 / 110;
    vatPayable = Math.trunc(salesVat - purchaseVat);
  } else {
    // 간이과세자: 판매가 × 부가가치율(15%) × 10% = 판매가 × 0.015 (원 미만 절사)
    vatPayable = Math.trunc(sellingPrice * simplifiedValueAddedRate * 0.1);
    salesVat = vatPayable;   // 납부액 = 매출VAT (공제 없음)
    purchaseVat = 0;
  }

  const totalCosts = costPrice + shippingCost + packagingCost + totalPlatformFees + vatPayable;
  const netProfit = sellingPrice - totalCosts;
  const marginRate = sellingPrice > 0 ? netProfit / sellingPrice : 0;
  const roi = costPrice > 0 ? netProfit / costPrice : 0;

  // 손익분기 판매가 (연속 공식, 원 단위 올림)
  // 일반: BE = (매입가×100/110 + 기타비용) / (1 - 수수료율합 - 10/110)
  // 간이: BE = (매입가 + 기타비용) / (1 - 수수료율합 - 부가가치율×10%)
  const totalFeeRate = salesFeeRate + paymentFeeRate;
  const fixedCosts = shippingCost + packagingCost;
  let breakEvenPrice = 0;
  if (taxType === 'general') {
    const numerator = costPrice * (100 / 110) + fixedCosts;
    const denominator = 1 - totalFeeRate - (10 / 110);
    breakEvenPrice = denominator > 0 ? Math.ceil(numerator / denominator) : 0;
  } else {
    const numerator = costPrice + fixedCosts;
    const denominator = 1 - totalFeeRate - simplifiedValueAddedRate * 0.1;
    breakEvenPrice = denominator > 0 ? Math.ceil(numerator / denominator) : 0;
  }

  return {
    sellingPrice,
    costPrice,
    shippingCost,
    packagingCost,
    salesFee,
    salesFeeRate,
    paymentFee,
    paymentFeeRate,
    totalPlatformFees,
    salesVat,
    purchaseVat,
    vatPayable,
    totalCosts,
    netProfit,
    marginRate,
    roi,
    breakEvenPrice,
  };
}
