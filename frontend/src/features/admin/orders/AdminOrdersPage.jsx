import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../../services/adminService';
import { Button, Input, Tabs, Pagination } from '../../../components/ui';
import { AdminOrdersTable } from './AdminOrdersTable';
import { AdminOrderDetailsModal } from './AdminOrderDetailsModal';
import { Search, RefreshCw, AlertCircle } from 'lucide-react';

const ORDER_STATUS_TABS = [
  { id: 'all', label: 'كافة الطلبات' },
  { id: 'placed', label: 'جديد (Placed)' },
  { id: 'preparing', label: 'قيد التحضير' },
  { id: 'outfordelivery', label: 'في الطريق' },
  { id: 'delivered', label: 'تم التسليم' },
  { id: 'cancelled', label: 'ملغية' },
];

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getPlatformOrders({
        status: statusFilter === 'all' ? undefined : statusFilter,
        searchTerm: searchTerm.trim() || undefined,
        pageNumber,
        pageSize: 10,
      });

      const items = Array.isArray(res) ? res : res?.items || [];
      setOrders(items);
      setTotalCount(res?.totalCount ?? items.length);
      setTotalPages(
        res?.totalPages || Math.max(1, Math.ceil((res?.totalCount ?? items.length) / 10))
      );
    } catch (err) {
      console.error('فشل جلب طلبات المنصة:', err);
      setError(err.message || 'تعذر تحميل طلبات المنصة من الخادم حالياً.');
      setOrders([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, pageNumber, searchTerm]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchOrders();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOrders]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-rule">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-ink tracking-tight">مراقبة طلبات المنصة الحية</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-accent-light text-accent text-xs font-bold border border-accent/20">
              {totalCount} طلب
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-1 leading-relaxed">
            متابعة شاملة لجميع الأوردرات الصادرة والواردة عبر كافة المطاعم الشريكة في Flash لحظة بلحظة
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          onClick={fetchOrders}
        >
          تحديث القائمة
        </Button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-danger-light border border-danger/30 text-danger text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-4 rounded-2xl border border-rule shadow-xs">
        <Tabs
          tabs={ORDER_STATUS_TABS}
          activeTab={statusFilter}
          onChange={(tabId) => {
            setStatusFilter(tabId);
            setPageNumber(1);
          }}
          variant="pills"
        />

        <div className="relative w-full md:w-72">
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث برقم الطلب، اسم المطعم، العميل..."
            className="text-xs pl-8"
          />
          <Search size={14} className="absolute left-3 top-3 text-ink-faint pointer-events-none" />
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-rule overflow-hidden shadow-xs">
        <AdminOrdersTable
          loading={loading}
          orders={orders}
          onSelectOrder={setSelectedOrder}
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

      <AdminOrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
