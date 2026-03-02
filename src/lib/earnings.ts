export const PLATFORM_FEE_PERCENT = 0.15;

export function calcPlatformFee(total: number): number {
  return Math.round(total * PLATFORM_FEE_PERCENT * 100) / 100;
}

export function calcProviderEarnings(total: number): number {
  return Math.round(total * (1 - PLATFORM_FEE_PERCENT) * 100) / 100;
}
