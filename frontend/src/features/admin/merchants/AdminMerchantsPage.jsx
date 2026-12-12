import { useState } from "react";
import { useAdminMerchants } from "./useAdminMerchants";
import { MerchantsTable } from "./MerchantsTable";
import { MerchantKycModal } from "./MerchantKycModal";
import { RejectReasonModal } from "./RejectReasonModal";
import { Tabs, Pagination, Input } from "../../../components/ui";
import { Search, AlertCircle, CheckCircle2 } from "lucide-react";

export function AdminMerchantsPage() {
  const {
    merchants,
    totalCount,
    totalPages,
    pageNumber,
    setPageNumber,
    statusFilter,
    setStatusFilter,
    searchTerm,
    setSearchTerm,
    loading,
    error,
    stats,
    approveMerchant,
    rejectMerchant,
    toggleStatus,
  } = useAdminMerchants();

  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [rejectingMerchant, setRejectingMerchant] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  const showFeedback = (text, type = "success") => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleApprove = async (id) => {
    const res = await approveMerchant(id);
    if (res.success) {
      showFeedback("تم اعتماد وتفعيل المطعم بنجاح.");
      window.dispatchEvent(new CustomEvent("admin-merchants-updated"));
      if (selectedMerchant?.id === id) setSelectedMerchant(null);
    } else {
      showFeedback(res.error, "danger");
    }
  };

  const handleRejectConfirm = async (reason) => {
    if (!rejectingMerchant) return;
    const res = await rejectMerchant(rejectingMerchant.id, reason);
    if (res.success) {
      showFeedback("تم رفض اعتماد المطعم وإخطاره بالأسباب.");
      window.dispatchEvent(new CustomEvent("admin-merchants-updated"));
      setRejectingMerchant(null);
      if (selectedMerchant?.id === rejectingMerchant.id) setSelectedMerchant(null);
    } else {
      showFeedback(res.error, "danger");
    }
  };

  const handleToggle = async (id, currentActive) => {
    const res = await toggleStatus(id);
    if (res.success) {
      showFeedback(currentActive ? "تم تجميد المطعم مؤقتاً." : "تمت إعادة تنشيط المطعم بنجاح.");
    } else {
      showFeedback(res.error, "danger");
    }
  };

  const tabs = [
    { id: "pending", label: "بانتظار الاعتماد", count: stats.pending },
    { id: "approved", label: "المعتمدة والنشطة", count: stats.approved },
    { id: "suspended", label: "الموقوفة" },
    { id: "all", label: "جميع المطاعم", count: stats.total },
  ];

  return (
    <div className="space-y-6 animate-fade-in font-readex">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-rule">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-ink tracking-tight">اعتماد ومراجعة المطاعم (KYC)</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-accent-light text-accent text-xs font-bold border border-accent/20">
              {totalCount} مطعم
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            مراجعة طلبات الانضمام الجديدة، التحقق من بيانات المالك والمقر الجغرافي، وإصدار قرارات الاعتماد
          </p>
        </div>

        {feedbackMsg && (
          <div
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 ${
              feedbackMsg.type === "danger"
                ? "bg-danger-light text-danger border-danger/30"
                : "bg-success-light text-success border-success/20"
            }`}
          >
            {feedbackMsg.type === "danger" ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
            <span>{feedbackMsg.text}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-danger-light border border-danger/30 text-danger text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface p-4 rounded-2xl border border-rule shadow-xs">
        <Tabs
          tabs={tabs}
          activeTab={statusFilter}
          onChange={(tabId) => {
            setStatusFilter(tabId);
            setPageNumber(1);
          }}
          variant="pills"
        />

        <div className="relative w-full lg:w-72 shrink-0">
          <Input
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPageNumber(1);
            }}
            placeholder="بحث باسم المطعم، المالك، الهاتف..."
            className="text-xs !pl-9"
          />
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-rule overflow-hidden shadow-xs">
        <MerchantsTable
          loading={loading}
          merchants={merchants}
          onSelectMerchant={setSelectedMerchant}
          onApprove={handleApprove}
          onToggleStatus={handleToggle}
        />

        {totalPages > 1 && (
          <div className="p-4 border-t border-rule flex justify-center">
            <Pagination
              currentPage={pageNumber}
              totalPages={totalPages}
              onPageChange={setPageNumber}
            />
          </div>
        )}
      </div>

      <MerchantKycModal
        isOpen={!!selectedMerchant}
        merchant={selectedMerchant}
        onClose={() => setSelectedMerchant(null)}
        onApprove={handleApprove}
        onOpenReject={(m) => setRejectingMerchant(m)}
      />

      <RejectReasonModal
        isOpen={!!rejectingMerchant}
        merchantName={rejectingMerchant?.storeName}
        onClose={() => setRejectingMerchant(null)}
        onConfirm={handleRejectConfirm}
      />
    </div>
  );
}
