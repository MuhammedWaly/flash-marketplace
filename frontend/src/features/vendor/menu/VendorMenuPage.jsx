import { Plus, CheckCircle2 } from 'lucide-react';
import { Button, Modal, PageLoader } from '../../../components/ui';
import { DishFormModal } from './components/DishFormModal';
import { VendorDishTableRow } from './components/VendorDishTableRow';
import { useVendorMenu } from './hooks/useVendorMenu';

export function VendorMenuPage() {
  const {
    dishes,
    loading,
    error,
    successMessage,
    isModalOpen,
    setIsModalOpen,
    editingDish,
    formData,
    setFormData,
    uploadMode,
    setUploadMode,
    imagePreview,
    submitting,
    submitError,
    dishToDelete,
    setDishToDelete,
    deleting,
    fetchDishes,
    handleOpenAddModal,
    handleOpenEditModal,
    handleFileChange,
    handleRemoveImage,
    handleDeleteDish,
    handleConfirmDeleteDish,
    handleSubmitForm,
  } = useVendorMenu();

  return (
    <div className="p-6 max-w-6xl space-y-6 font-readex">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-rule">
        <div>
          <h1 className="text-xl font-bold text-ink">إدارة قائمة الطعام (المنيو)</h1>
          <p className="text-xs text-ink-muted mt-0.5">
            أضف، عدّل، أو احذف أطباق مطعمك وتحكم في الأسعار والصور المعروضة للعملاء
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={16} />}
          onClick={handleOpenAddModal}
        >
          إضافة طبق جديد
        </Button>
      </div>

      {successMessage && (
        <div className="p-3 bg-success-light border border-success/20 text-success text-xs font-medium rounded-xl flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-danger-light border border-danger/20 text-danger text-xs font-medium rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={fetchDishes} className="underline font-bold cursor-pointer">
            إعادة المحاولة
          </button>
        </div>
      )}

      {loading ? (
        <PageLoader />
      ) : (
        <div className="bg-surface border border-rule rounded-xl overflow-x-auto shadow-2xs">
          {dishes.length > 0 ? (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-20">الصورة</th>
                  <th>اسم الصنف</th>
                  <th>الوصف</th>
                  <th>السعر</th>
                  <th className="text-center w-28">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {dishes.map((dish) => (
                  <VendorDishTableRow
                    key={dish.id}
                    dish={dish}
                    onEdit={handleOpenEditModal}
                    onDelete={handleDeleteDish}
                  />
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <p className="text-sm font-semibold text-ink mb-1">قائمة المنيو فارغة حالياً</p>
              <p className="text-xs text-ink-muted mb-4">
                ابدأ بإضافة أول صنف وسيقوم السيرفر بتعيين صورة تلقائية إذا لم ترفع صورة.
              </p>
              <Button variant="primary" size="sm" onClick={handleOpenAddModal}>
                + إضافة أول صنف الآن
              </Button>
            </div>
          )}
        </div>
      )}

      <DishFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingDish={editingDish}
        formData={formData}
        onFormDataChange={setFormData}
        uploadMode={uploadMode}
        onUploadModeChange={setUploadMode}
        imagePreview={imagePreview}
        submitting={submitting}
        submitError={submitError}
        onFileSelect={handleFileChange}
        onRemoveImage={handleRemoveImage}
        onSubmit={handleSubmitForm}
      />

      <Modal
        isOpen={Boolean(dishToDelete)}
        onClose={() => !deleting && setDishToDelete(null)}
        title="تأكيد حذف الصنف"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setDishToDelete(null)}
            >
              تراجع
            </Button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDeleteDish}
              className="px-4 py-2 rounded-lg bg-danger text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {deleting ? 'جاري الحذف...' : 'حذف الصنف'}
            </button>
          </div>
        }
      >
        <p className="text-xs text-ink-secondary leading-relaxed">
          هل أنت متأكد من حذف{' '}
          <strong className="text-ink">{dishToDelete?.name || 'هذا الصنف'}</strong> من قائمة الطعام؟
          لا يمكن التراجع عن هذا الإجراء.
        </p>
      </Modal>
    </div>
  );
}
