import { useState } from 'react';
import { useAdminFinance } from './useAdminFinance';
import { FinanceKpiGrid } from './FinanceKpiGrid';
import { MerchantFinanceTable } from './MerchantFinanceTable';
import { CommissionEditModal } from './CommissionEditModal';
import { RecordPayoutModal } from './RecordPayoutModal';
import { exportFinanceCsv } from './exportFinanceCsv';
import { Button, Input } from '../../../components/ui';
import { formatMoney } from '../../../utils/formatters';
import { Download, Search, AlertCircle, CheckCircle2 } from 'lucide-react';

export function AdminFinancePage() {
  const {
    overview,
    merchants,
    searchTerm,
    setSearchTerm,
    loading,
    error,
    updateCommission,
    recordPayout,
  } = useAdminFinance();

  const [balanceFilter, setBalanceFilter] = useState('pending');
  const [editingMerchant, setEditingMerchant] = useState(null);
  const [payoutMerchant, setPayoutMerchant] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  const showFeedback = (text, type = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleCommissionSave = async (merchantId, newRate) => {
    const res = await updateCommission(merchantId, newRate);
    if (res.success) showFeedback(`تم تحديث عمولة المنصة إلى ${newRate}%.`);
    return res;
  };

  const handlePayoutConfirm = async (payload) => {
    const res = await recordPayout(payload);
    if (res.success) showFeedback(`تم تسجيل سداد مبلغ ${formatMoney(payload.amount)} ج.م للتاجر.`);
    return res;
  };

  const handleExportCsv = () => {
    if (exportFinanceCsv(merchants)) {
      showFeedback('تم تصدير كشف الحسابات بصيغة CSV بنجاح.');
    }
  };

  const pendingCount = (merchants || []).filter((m) => Number(m.balance || 0) > 0).length;
  const settledCount = (merchants || []).filter((m) => Number(m.balance || 0) <= 0).length;

  const filteredMerchants = (merchants || []).filter((m) => {
    const balance = Number(m.balance || 0);
    if (balanceFilter === 'pending') return balance > 0;
    if (balanceFilter === 'settled') return balance <= 0;
    return true;
  });

  return (
    <div className="space-y-8 animate-fade-in font-readex">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-rule">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-ink tracking-tight">المالية والعمولات وسداد الأرباح</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-accent-light text-accent text-xs font-bold border border-accent/20">
              سجل التسويات
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            متابعة إيرادات المنصة من العمولات، إدارة نسب الشراكة مع المطاعم، وتسجيل تسويات المستحقات
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            icon={<Download size={14} />}
            onClick={handleExportCsv}
            disabled={!merchants || merchants.length === 0}
          >
            تصدير كشف حساب (CSV)
          </Button>

          {feedbackMsg && (
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                feedbackMsg.type === 'danger'
                  ? 'bg-danger-light text-danger border-danger/30'
                  : 'bg-success-light text-success border-success/20'
              }`}
            >
              {feedbackMsg.type === 'danger' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
              <span>{feedbackMsg.text}</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-danger-light border border-danger/30 text-danger text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <FinanceKpiGrid overview={overview} />

      <div className="bg-surface rounded-2xl border border-rule overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 border-b border-rule flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-ink">مستحقات المطاعم الشريكة</h2>
              <p className="text-[11px] text-ink-muted mt-0.5">
                سجل المبيعات، عمولة المنصة، والأرصدة القابلة للتحويل الفوري
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث باسم المطعم أو المالك..."
                className="text-xs !pl-9"
              />
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rule/50">
            {[
              { id: 'pending', label: 'بانتظار السداد فقط', count: pendingCount, activeCls: 'bg-amber-100 text-amber-950 border-amber-300 font-bold' },
              { id: 'settled', label: 'تمت التسوية بالكامل', count: settledCount, activeCls: 'bg-emerald-100 text-emerald-950 border-emerald-300 font-bold' },
              { id: 'all', label: 'كل المطاعم', count: merchants.length, activeCls: 'bg-ink text-surface border-ink font-bold' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBalanceFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2 border ${
                  balanceFilter === tab.id
                    ? `${tab.activeCls} shadow-2xs`
                    : 'bg-paper text-ink-muted hover:bg-paper-subtle hover:text-ink border-rule/60 font-medium'
                }`}
              >
                {tab.id === 'pending' && (
                  <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse shrink-0" />
                )}
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-black/10">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <MerchantFinanceTable
          loading={loading}
          merchants={filteredMerchants}
          balanceFilter={balanceFilter}
          onEditCommission={setEditingMerchant}
          onOpenPayout={setPayoutMerchant}
        />
      </div>

      <CommissionEditModal
        isOpen={!!editingMerchant}
        merchant={editingMerchant}
        onClose={() => setEditingMerchant(null)}
        onSave={handleCommissionSave}
      />

      <RecordPayoutModal
        isOpen={!!payoutMerchant}
        merchant={payoutMerchant}
        onClose={() => setPayoutMerchant(null)}
        onConfirm={handlePayoutConfirm}
      />
    </div>
  );
}
