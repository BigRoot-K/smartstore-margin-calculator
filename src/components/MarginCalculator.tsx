import { useState, useMemo } from 'react';
import smartstoreRules from '../lib/rules/smartstore.json';
import { calculate } from '../lib/calculator';
import type { PlatformRules, TaxType, CalculationResult } from '../lib/types';

const rules = smartstoreRules as PlatformRules;

// ─── 유틸 함수 ────────────────────────────────────────────────

function formatKRW(amount: number): string {
  return new Intl.NumberFormat('ko-KR').format(Math.round(Math.abs(amount)));
}

function formatRate(rate: number): string {
  return `${(rate * 100).toFixed(2)}%`;
}

function parseInput(value: string): number {
  return parseInt(value.replace(/,/g, ''), 10) || 0;
}

// ─── 서브 컴포넌트 ─────────────────────────────────────────────

interface InputFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
}

function InputField({ label, value, onChange, placeholder = '0', hint }: InputFieldProps) {
  const displayValue = value ? parseInt(value).toLocaleString('ko-KR') : '';

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    onChange(raw);
  }

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent pr-8 transition"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm select-none">원</span>
      </div>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

// ─── 결과 패널 서브 컴포넌트 ───────────────────────────────────

interface SectionProps {
  title: string;
  children: React.ReactNode;
  variant?: 'default' | 'profit' | 'loss';
}

function Section({ title, children, variant = 'default' }: SectionProps) {
  const borderClass =
    variant === 'profit' ? 'border-emerald-200' :
    variant === 'loss'   ? 'border-red-200'     :
    'border-gray-200';
  const headerClass =
    variant === 'profit' ? 'bg-emerald-50 border-emerald-200' :
    variant === 'loss'   ? 'bg-red-50 border-red-200'         :
    'bg-gray-50 border-gray-200';

  return (
    <div className={`rounded-xl border ${borderClass} overflow-hidden mb-3`}>
      <div className={`px-4 py-2 border-b ${headerClass}`}>
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{title}</span>
      </div>
      <div className="px-4 py-3 space-y-2">
        {children}
      </div>
    </div>
  );
}

interface RowProps {
  label: string;
  hint?: string;
  value: string;
  valueClass?: string;
  bold?: boolean;
  divider?: boolean;
}

function Row({ label, hint, value, valueClass, bold, divider }: RowProps) {
  return (
    <div className={`flex justify-between items-baseline ${divider ? 'border-t border-gray-100 pt-2 mt-1' : ''}`}>
      <div className="flex items-baseline gap-1">
        <span className={`text-sm ${bold ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>{label}</span>
        {hint && <span className="text-xs text-gray-400">({hint})</span>}
      </div>
      <span className={`text-sm tabular-nums ${bold ? 'font-semibold' : ''} ${valueClass ?? 'text-gray-700'}`}>
        {value}
      </span>
    </div>
  );
}

// ─── 메인 컴포넌트 ─────────────────────────────────────────────

export default function MarginCalculator() {
  const [taxType, setTaxType] = useState<TaxType>('general');
  const [sellingPrice, setSellingPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [shippingCost, setShippingCost] = useState('');
  const [packagingCost, setPackagingCost] = useState('');
  const [categoryId, setCategoryId] = useState('other');
  const [paymentMethodId, setPaymentMethodId] = useState('naverpay_card');

  const category = useMemo(
    () => rules.categories.find(c => c.id === categoryId)!,
    [categoryId]
  );
  const paymentMethod = useMemo(
    () => rules.payment_methods.find(p => p.id === paymentMethodId)!,
    [paymentMethodId]
  );

  const result = useMemo<CalculationResult | null>(() => {
    const sp = parseInput(sellingPrice);
    const cp = parseInput(costPrice);
    if (sp === 0 || cp === 0) return null;

    return calculate({
      sellingPrice: sp,
      costPrice: cp,
      shippingCost: parseInput(shippingCost),
      packagingCost: parseInput(packagingCost),
      salesFeeRate: category.sales_fee_rate,
      paymentFeeRate: paymentMethod.fee_rate,
      taxType,
      simplifiedValueAddedRate: 0.15,
    });
  }, [sellingPrice, costPrice, shippingCost, packagingCost, category, paymentMethod, taxType]);

  const profitPositive = result ? result.netProfit >= 0 : true;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">

        {/* 헤더 */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">마진 계산기</h1>
          <p className="text-sm text-gray-500 mt-1">이커머스 판매 마진을 실시간으로 계산하세요</p>
        </div>

        {/* 플랫폼 탭 */}
        <div className="flex gap-2 mb-6">
          <button className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold shadow-sm">
            스마트스토어
          </button>
          <button
            className="px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-400 text-sm font-medium cursor-not-allowed"
            disabled
            title="쿠팡 지원 준비 중"
          >
            쿠팡 (준비중)
          </button>
        </div>

        {/* 2열 그리드 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* ── 입력 패널 ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-5">판매 정보 입력</h2>

            {/* 과세 유형 토글 */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">과세 유형</label>
              <div className="flex rounded-xl border border-gray-200 overflow-hidden">
                <button
                  onClick={() => setTaxType('general')}
                  className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                    taxType === 'general'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  일반과세자
                </button>
                <button
                  onClick={() => setTaxType('simplified')}
                  className={`flex-1 py-2.5 text-sm font-medium transition-colors border-l border-gray-200 ${
                    taxType === 'simplified'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  간이과세자
                </button>
              </div>
              {taxType === 'simplified' && (
                <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                  소매업 부가가치율 15% 적용 · 연매출 8천만원 미만 사업자 기준
                </p>
              )}
              {taxType === 'general' && (
                <p className="mt-2 text-xs text-gray-400">
                  매입 세금계산서 수취 시 매입 VAT 공제 반영됩니다
                </p>
              )}
            </div>

            {/* 가격 입력 */}
            <InputField
              label="판매가 (VAT 포함, 소비자가)"
              value={sellingPrice}
              onChange={setSellingPrice}
              placeholder="판매가를 입력하세요"
              hint="스마트스토어에 등록된 실제 판매 가격"
            />
            <InputField
              label="매입가 (VAT 포함)"
              value={costPrice}
              onChange={setCostPrice}
              placeholder="매입가를 입력하세요"
            />
            <InputField
              label="배송비 (판매자 부담)"
              value={shippingCost}
              onChange={setShippingCost}
            />
            <InputField
              label="포장비 / 기타비용"
              value={packagingCost}
              onChange={setPackagingCost}
            />

            {/* 카테고리 선택 */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">카테고리</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              >
                {rules.categories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} — 판매수수료 {(cat.sales_fee_rate * 100).toFixed(0)}%
                  </option>
                ))}
              </select>
            </div>

            {/* 결제 수단 선택 */}
            <div className="mb-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">결제 수단</label>
              <select
                value={paymentMethodId}
                onChange={(e) => setPaymentMethodId(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              >
                {rules.payment_methods.map(method => (
                  <option key={method.id} value={method.id}>
                    {method.name} — 수수료 {(method.fee_rate * 100).toFixed(2)}%
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ── 결과 패널 ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-5">마진 분석</h2>

            {result ? (
              <>
                {/* ── [수수료] 섹션 ── */}
                <Section title="수수료">
                  <Row
                    label="카테고리 수수료"
                    hint={formatRate(result.salesFeeRate)}
                    value={`-${formatKRW(result.salesFee)}원`}
                  />
                  <Row
                    label="결제 수수료"
                    hint={formatRate(result.paymentFeeRate)}
                    value={`-${formatKRW(result.paymentFee)}원`}
                  />
                  <Row
                    label="총 수수료"
                    value={`-${formatKRW(result.totalPlatformFees)}원`}
                    bold
                    divider
                  />
                </Section>

                {/* ── [세금] 섹션 ── */}
                <Section title="세금">
                  {taxType === 'general' ? (
                    <>
                      <Row
                        label="매출 VAT"
                        value={`${formatKRW(result.salesVat)}원`}
                        valueClass="text-gray-600"
                      />
                      <Row
                        label="매입 VAT"
                        hint="공제"
                        value={`-${formatKRW(result.purchaseVat)}원`}
                        valueClass="text-gray-600"
                      />
                      <Row
                        label={result.vatPayable < 0 ? '납부 부가세 (환급)' : '납부 부가세'}
                        value={
                          result.vatPayable < 0
                            ? `+${formatKRW(result.vatPayable)}원`
                            : `-${formatKRW(result.vatPayable)}원`
                        }
                        valueClass={result.vatPayable < 0 ? 'text-emerald-600' : 'text-gray-900'}
                        bold
                        divider
                      />
                    </>
                  ) : (
                    <Row
                      label="납부 부가세"
                      hint="소매업 1.5%"
                      value={`-${formatKRW(result.vatPayable)}원`}
                      bold
                    />
                  )}
                </Section>

                {/* ── [최종] 섹션 ── */}
                <Section
                  title="최종"
                  variant={profitPositive ? 'profit' : 'loss'}
                >
                  {/* 순이익 — 크게 강조 */}
                  <div className="flex justify-between items-baseline">
                    <span className={`text-sm font-semibold ${profitPositive ? 'text-emerald-800' : 'text-red-800'}`}>
                      순이익
                    </span>
                    <span className={`text-2xl font-bold tabular-nums ${profitPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                      {result.netProfit < 0 ? '-' : '+'}{formatKRW(result.netProfit)}원
                    </span>
                  </div>
                  {/* 마진율 */}
                  <div className="flex justify-between items-baseline">
                    <span className={`text-sm font-semibold ${profitPositive ? 'text-emerald-800' : 'text-red-800'}`}>
                      마진율
                    </span>
                    <span className={`text-xl font-bold tabular-nums ${profitPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                      {(result.marginRate * 100).toFixed(2)}%
                    </span>
                  </div>
                  {/* 손익분기 판매가 */}
                  <Row
                    label="손익분기 판매가"
                    value={`${formatKRW(result.breakEvenPrice)}원`}
                    valueClass="text-gray-900"
                    bold
                    divider
                  />
                </Section>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-72 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-gray-400 text-sm font-medium">판매가와 매입가를 입력하면</p>
                <p className="text-gray-400 text-sm">마진이 자동으로 계산됩니다</p>
              </div>
            )}
          </div>
        </div>

        {/* 푸터 주석 */}
        <p className="text-center text-xs text-gray-400 mt-6 leading-relaxed">
          수수료 기준: 2024년 스마트스토어 기본 수수료 &nbsp;·&nbsp;
          간이과세자는 소매업(부가가치율 15%) 기준 &nbsp;·&nbsp;
          실제 납부세액은 사업자 유형에 따라 다를 수 있습니다
        </p>
      </div>
    </div>
  );
}
