import { useState, useEffect, useRef, useCallback } from 'react';
import { vendorService } from '../../../../services/vendorService';
import { getFullImageUrl } from '../../../../utils/imageUrl';

export function useVendorMenu() {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    imageUrl: '',
  });

  const [uploadMode, setUploadMode] = useState('file');
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [dishToDelete, setDishToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const objectUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const fetchDishes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await vendorService.getDishes();
      setDishes(Array.isArray(data) ? data : data?.items || []);
    } catch (err) {
      console.error('فشل جلب أطباق المنيو من السيرفر:', err);
      setError('تعذر تحميل أطباق المنيو من الخادم.');
      setDishes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchDishes();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchDishes]);

  const handleOpenAddModal = () => {
    setEditingDish(null);
    setFormData({ name: '', description: '', price: '', imageUrl: '' });
    setSelectedFile(null);
    setImagePreview(null);
    setUploadMode('file');
    setSubmitError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (dish) => {
    setEditingDish(dish);
    setFormData({
      name: dish.name || '',
      description: dish.description || '',
      price: dish.price || '',
      imageUrl: dish.imageUrl || '',
    });
    setSelectedFile(null);
    setImagePreview(dish.imageUrl ? getFullImageUrl(dish.imageUrl) : null);
    setUploadMode(dish.imageUrl && !dish.imageUrl.startsWith('/uploads') ? 'url' : 'file');
    setSubmitError('');
    setIsModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setSubmitError('يرجى اختيار ملف صورة صالح (JPG, PNG, WebP).');
        return;
      }
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      setSelectedFile(file);
      setSubmitError('');
      const previewUrl = URL.createObjectURL(file);
      objectUrlRef.current = previewUrl;
      setImagePreview(previewUrl);
    }
  };

  const handleRemoveImage = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedFile(null);
    setImagePreview(null);
    setFormData((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleDeleteDish = (dishId) => {
    const target = dishes.find((d) => d.id === dishId);
    setDishToDelete(target || { id: dishId });
  };

  const handleConfirmDeleteDish = async () => {
    if (!dishToDelete) return;
    setDeleting(true);
    try {
      setError(null);
      await vendorService.deleteDish(dishToDelete.id);
      setDishes((prev) => prev.filter((d) => d.id !== dishToDelete.id));
      setDishToDelete(null);
      setSuccessMessage('تم حذف الصنف من القائمة بنجاح.');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error('فشل حذف الطبق:', err);
      setError(err.message || 'تعذر حذف الصنف من الخادم، يرجى المحاولة مرة أخرى.');
      setDishToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!formData.name.trim()) {
      setSubmitError('اسم الطبق مطلوب.');
      return;
    }
    if (!formData.description.trim()) {
      setSubmitError('الوصف ومكونات الوجبة مطلوبة.');
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      setSubmitError('يرجى إدخال سعر صالح للطبق.');
      return;
    }

    try {
      setSubmitting(true);
      let uploadedUrl = formData.imageUrl;

      if (uploadMode === 'file' && selectedFile) {
        const mediaForm = new FormData();
        mediaForm.append('file', selectedFile);
        try {
          const mediaRes = await vendorService.uploadDishMedia(mediaForm);
          if (mediaRes?.url || mediaRes?.imageUrl) {
            uploadedUrl = mediaRes.url || mediaRes.imageUrl;
          }
        } catch (mediaErr) {
          console.warn('Media upload warning, fallback to dish payload:', mediaErr);
        }
      }

      const dishPayload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: Number(formData.price),
        imageUrl: uploadedUrl,
      };

      if (editingDish) {
        await vendorService.updateDish(editingDish.id, dishPayload);
        setSuccessMessage('تم تحديث الصنف بنجاح.');
      } else {
        await vendorService.createDish(dishPayload);
        setSuccessMessage('تمت إضافة الصنف الجديد إلى المنيو بنجاح.');
      }

      setIsModalOpen(false);
      await fetchDishes();
      setTimeout(() => setSuccessMessage(''), 3500);
    } catch (err) {
      console.error('فشل حفظ الطبق:', err);
      setSubmitError(err.message || 'حدث خطأ أثناء حفظ الطبق بالسيرفر.');
    } finally {
      setSubmitting(false);
    }
  };

  return {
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
  };
}
