/** GOLDMASTER cost notation, shared by the Stock page and barcode labels. */
export function convertToStockCode(value: number): string {
  if (!Number.isFinite(value)) return '';
  const digits = 'GOLDMASTER';
  return Math.floor(value).toString().replace(/\d/g, digit => digits[Number(digit)]);
}
