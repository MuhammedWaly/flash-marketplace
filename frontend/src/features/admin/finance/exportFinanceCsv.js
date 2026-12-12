/**
 * تصدير جدول المستحقات المالية كملف CSV مع الحماية من CSV Formula Injection
 */
export function exportFinanceCsv(merchants) {
  if (!merchants || merchants.length === 0) return false;

  const sanitizeCsvCell = (value) => {
    let str = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headers = [
    'اسم المطعم',
    'المالك',
    'نسبة العمولة %',
    'إجمالي المبيعات (ج.م)',
    'عمولة المنصة (ج.م)',
    'الرصيد المتاح للصرف (ج.م)',
  ];

  const rows = merchants.map((m) => [
    sanitizeCsvCell(m.storeName || ''),
    sanitizeCsvCell(m.ownerName || ''),
    Number(m.commissionRate || 0),
    Number(m.totalSales || 0),
    Number(m.totalCommissionPaid || 0),
    Number(m.balance || 0),
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `flash_finance_ledger_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
