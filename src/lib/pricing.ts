import { PricingRule, ServiceType } from '@/types/logistics';

export interface PriceEstimateInput {
  serviceType: ServiceType;
  weightKg: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  isInterstate?: boolean;
  isCod?: boolean;
  rules: PricingRule[];
  taxPercent?: number;
}

export interface PriceEstimateBreakdown {
  baseRate: number;
  chargeableWeightKg: number;
  weightCharge: number;
  zoneSurcharge: number;
  codFee: number;
  subtotal: number;
  tax: number;
  total: number;
  estimatedDays: string;
}

export function calculateShippingPrice(input: PriceEstimateInput): PriceEstimateBreakdown {
  const rule = input.rules.find((r) => r.serviceType === input.serviceType) || input.rules[0];
  const l = input.lengthCm || 20;
  const w = input.widthCm || 15;
  const h = input.heightCm || 10;
  const volumetricWeight = (l * w * h) / 5000;
  const chargeableWeightKg = Math.max(0.5, Number(Math.max(input.weightKg, volumetricWeight).toFixed(2)));

  const baseRate = rule.baseRate;
  const weightCharge = Math.round(chargeableWeightKg * rule.perKgRate);
  const zoneSurcharge = input.isInterstate ? Math.round(baseRate * 0.25) : 0;
  const codFee = input.isCod ? rule.codFee : 0;

  const subtotal = baseRate + weightCharge + zoneSurcharge + codFee;
  const taxRate = (input.taxPercent ?? 12) / 100;
  const tax = Math.round(subtotal * taxRate);
  const total = subtotal + tax;

  return {
    baseRate,
    chargeableWeightKg,
    weightCharge,
    zoneSurcharge,
    codFee,
    subtotal,
    tax,
    total,
    estimatedDays: rule.estimatedDays,
  };
}

export function generateTrackingNumber(prefix = 'SLX'): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${year}-${rand}`;
}

export function generateOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
