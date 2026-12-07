/** GOLDMASTER cost notation, shared by the Stock page and barcode labels. */
export function convertToStockCode(value: number): string {
  if (!Number.isFinite(value)) return '';
  // 1 through 9 map to GOLDMASTE, and 0 maps to R.
  const digits = 'RGOLDMASTE';
  return Math.floor(value).toString().replace(/\d/g, digit => digits[Number(digit)]);
}
