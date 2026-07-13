import React, { useState, useEffect } from 'react';
import { dbService } from '../lib/supabase';
import { Product, Category, StoreSettings } from '../types';
import BarcodeScanner from './BarcodeScanner';
import { 
  Plus, Edit2, Trash2, Tag, LogOut, Barcode, Image, 
  Settings, FolderPlus, Grid, UserCheck, ShieldAlert, CheckCircle, 
  Search, X, Camera, HelpCircle, Store, Save
} from 'lucide-react';

interface AdminDashboardProps {
  adminEmail: string;
  onLogout: () => void;
}

type TabType = 'products' | 'categories' | 'add-product' | 'account' | 'store-settings';

export default function AdminDashboard({ adminEmail, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    storeName: 'مركز حسن للإلكترونيات',
    phone: '',
    address: '',
    welcomeMessage: ''
  });

  // Alerts
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Search/Filters
  const [productSearch, setProductSearch] = useState<string>('');

  // Forms
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  
  // Product Form State
  const [prodName, setProdName] = useState<string>('');
  const [prodDesc, setProdDesc] = useState<string>('');
  const [prodPrice, setProdPrice] = useState<string>('');
  const [prodBarcode, setProdBarcode] = useState<string>('');
  const [prodCategory, setProdCategory] = useState<string>('');
  const [prodImage, setProdImage] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');

  // Category Form State
  const [newCatName, setNewCatName] = useState<string>('');

  // Admin Account Settings
  const [accountEmail, setAccountEmail] = useState<string>(adminEmail);
  const [accountPassword, setAccountPassword] = useState<string>('');
  const [accountConfirmPassword, setAccountConfirmPassword] = useState<string>('');

  // Load baseline data on mount
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      const prods = await dbService.getProducts();
      const cats = await dbService.getCategories();
      const settings = await dbService.getStoreSettings();
      setProducts(prods);
      setCategories(cats);
      setStoreSettings(settings);
    } catch (err) {
      console.error('Error loading baseline dashboard data:', err);
    }
  };

  const handleLogout = async () => {
    if (window.confirm('هل أنت متأكد من رغبتك في تسجيل الخروج؟')) {
      await dbService.signOut();
      onLogout();
    }
  };

  const resetProductForm = () => {
    setEditingProduct(null);
    setProdName('');
    setProdDesc('');
    setProdPrice('');
    setProdBarcode('');
    setProdCategory('');
    setProdImage('');
    setImageFile(null);
    setImagePreviewUrl('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setProdName(product.name);
    setProdDesc(product.description || '');
    setProdPrice(product.price.toString());
    setProdBarcode(product.barcode);
    setProdCategory(product.category || '');
    setProdImage(product.image_url || '');
    setImagePreviewUrl(product.image_url || '');
    setActiveTab('add-product'); // open form tab
  };

  // Handle local file picker for product image
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      // create a temporary preview url
      const preview = URL.createObjectURL(file);
      setImagePreviewUrl(preview);
    }
  };

  // Product insertion/update submit
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!prodName.trim()) {
      setErrorMsg('الرجاء إدخال اسم المنتج.');
      return;
    }
    if (!prodPrice || parseFloat(prodPrice) <= 0) {
      setErrorMsg('الرجاء إدخال سعر صحيح للمنتج.');
      return;
    }
    if (!prodBarcode.trim()) {
      setErrorMsg('الرجاء إدخال رقم باركود مميز للمنتج.');
      return;
    }

    setActionLoading(true);

    try {
      // 1. Check if barcode is unique (except when editing same product)
      const existingWithBarcode = await dbService.getProductByBarcode(prodBarcode);
      if (existingWithBarcode && (!editingProduct || editingProduct.barcode !== prodBarcode)) {
        setErrorMsg('رقم الباركود هذا مسجل مسبقاً لمنتج آخر. يرجى إدخال باركود فريد.');
        setActionLoading(false);
        return;
      }

      // 2. Upload image file if provided, otherwise keep existing/text URL
      let finalImageUrl = prodImage;
      if (imageFile) {
        finalImageUrl = await dbService.uploadProductImage(imageFile);
      }

      const productPayload = {
        name: prodName.trim(),
        description: prodDesc.trim(),
        price: parseFloat(prodPrice),
        barcode: prodBarcode.trim(),
        category: prodCategory,
        image_url: finalImageUrl
      };

      if (editingProduct) {
        // Update product
        await dbService.updateProduct(editingProduct.id, productPayload);
        setSuccessMsg('تم تحديث المنتج بنجاح في النظام!');
      } else {
        // Create product
        await dbService.createProduct(productPayload);
        setSuccessMsg('تم إضافة المنتج بنجاح إلى قاعدة البيانات!');
      }

      // Reload products list
      const updatedProds = await dbService.getProducts();
      setProducts(updatedProds);

      setTimeout(() => {
        resetProductForm();
        setActiveTab('products');
      }, 1500);

    } catch (err: any) {
      console.error('Error submitting product:', err);
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ المنتج.');
    } finally {
      setActionLoading(false);
    }
  };

  // Product Delete
  const handleDeleteProduct = async (id: string, name: string) => {
    if (window.confirm(`هل أنت متأكد من حذف المنتج: "${name}"؟`)) {
      try {
        await dbService.deleteProduct(id);
        const updated = await dbService.getProducts();
        setProducts(updated);
        setSuccessMsg('تم حذف المنتج بنجاح.');
        setTimeout(() => setSuccessMsg(''), 2000);
      } catch (err) {
        setErrorMsg('فشل حذف المنتج من قاعدة البيانات.');
      }
    }
  };

  // Category Add
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setActionLoading(true);
    try {
      await dbService.createCategory(newCatName.trim());
      const updated = await dbService.getCategories();
      setCategories(updated);
      setNewCatName('');
      setSuccessMsg('تمت إضافة التصنيف الجديد بنجاح!');
      setTimeout(() => setSuccessMsg(''), 2000);
    } catch (err: any) {
      setErrorMsg('فشل إضافة التصنيف الجديد.');
    } finally {
      setActionLoading(false);
    }
  };

  // Category Delete
  const handleDeleteCategory = async (id: string, name: string) => {
    if (window.confirm(`هل أنت متأكد من حذف تصنيف: "${name}"؟ سينفصل هذا التصنيف عن المنتجات الحالية.`)) {
      try {
        await dbService.deleteCategory(id);
        const updated = await dbService.getCategories();
        setCategories(updated);
        setSuccessMsg('تم حذف التصنيف بنجاح.');
        setTimeout(() => setSuccessMsg(''), 2000);
      } catch (err) {
        setErrorMsg('فشل حذف التصنيف.');
      }
    }
  };

  // Store settings update
  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await dbService.updateStoreSettings(storeSettings);
      setSuccessMsg('تم حفظ وتحديث بيانات المحل بنجاح!');
      setTimeout(() => setSuccessMsg(''), 2000);
    } catch (err) {
      setErrorMsg('فشل في حفظ إعدادات المحل.');
    } finally {
      setActionLoading(false);
    }
  };

  // Admin Credentials Change
  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!accountEmail.trim()) {
      setErrorMsg('الرجاء إدخال بريد إلكتروني صحيح.');
      return;
    }

    if (accountPassword) {
      if (accountPassword.length < 6) {
        setErrorMsg('يجب أن تكون كلمة المرور من 6 أحرف على الأقل.');
        return;
      }
      if (accountPassword !== accountConfirmPassword) {
        setErrorMsg('كلمتا المرور غير متطابقتين.');
        return;
      }
    }

    setActionLoading(true);
    try {
      await dbService.updateAdminAccount(accountEmail, accountPassword || undefined);
      setSuccessMsg('تم تحديث بيانات حساب المشرف بنجاح!');
      setAccountPassword('');
      setAccountConfirmPassword('');
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل تحديث بيانات الحساب.');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter products list based on search
  const filteredProducts = products.filter(p => {
    const search = productSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(search) || 
      p.barcode.toLowerCase().includes(search) ||
      (p.category && p.category.toLowerCase().includes(search))
    );
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-8 items-start">
      
      {/* Sidebar Navigation */}
      <div className="w-full md:w-64 shrink-0 bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex flex-col gap-5">
        <div className="border-b border-slate-100 pb-4 text-right">
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">المشرف الحالي</p>
          <p className="text-sm font-bold text-slate-800 truncate mt-1">{adminEmail}</p>
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-2 border border-emerald-100">
            <UserCheck className="w-3 h-3" />
            جلسة إدارية نشطة
          </span>
        </div>

        {/* Menu Buttons */}
        <nav className="flex flex-col gap-1.5">
          <button
            onClick={() => { setActiveTab('products'); resetProductForm(); }}
            className={`w-full text-right px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
              activeTab === 'products'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Grid className="w-4 h-4 shrink-0" />
            عرض جميع المنتجات
          </button>

          <button
            onClick={() => { resetProductForm(); setActiveTab('add-product'); }}
            className={`w-full text-right px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
              activeTab === 'add-product' && !editingProduct
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            إضافة منتج جديد
          </button>

          <button
            onClick={() => { setActiveTab('categories'); resetProductForm(); }}
            className={`w-full text-right px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
              activeTab === 'categories'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <FolderPlus className="w-4 h-4 shrink-0" />
            إدارة التصنيفات
          </button>

          <button
            onClick={() => { setActiveTab('store-settings'); resetProductForm(); }}
            className={`w-full text-right px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
              activeTab === 'store-settings'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" />
            إدارة بيانات المحل
          </button>

          <button
            onClick={() => { setActiveTab('account'); resetProductForm(); }}
            className={`w-full text-right px-4 py-3 rounded-xl text-sm font-bold flex items-center gap-3 transition-colors ${
              activeTab === 'account'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/10'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            إعدادات الحساب
          </button>
        </nav>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 w-full bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm">
        
        {/* Global Notifications */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-4 rounded-xl flex items-start gap-3 mb-6">
            <ShieldAlert className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm p-4 rounded-xl flex items-start gap-3 mb-6">
            <CheckCircle className="w-5 h-5 shrink-0 text-emerald-500 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Render Active Tab */}
        
        {/* TAB 1: ALL PRODUCTS LIST */}
        {activeTab === 'products' && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">إدارة وعرض المنتجات</h3>
                <p className="text-xs text-slate-500 mt-1">تعديل وحذف المنتجات الحالية أو البحث عنها في النظام.</p>
              </div>
              
              {/* Search filter */}
              <div className="relative max-w-sm w-full">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ابحث بالاسم، التصنيف أو الباركود..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl pr-10 pl-4 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-100 flex flex-col items-center justify-center gap-3">
                <Grid className="w-10 h-10 text-slate-300 stroke-1" />
                <p className="text-sm font-semibold text-slate-500">لا يوجد منتجات تطابق بحثك حالياً.</p>
                <button
                  onClick={() => { resetProductForm(); setActiveTab('add-product'); }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-500 hover:underline"
                >
                  أضف أول منتج الآن
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-right border-collapse text-xs md:text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                      <th className="p-4">صورة المنتج</th>
                      <th className="p-4">اسم المنتج</th>
                      <th className="p-4">التصنيف</th>
                      <th className="p-4">رقم الباركود</th>
                      <th className="p-4">السعر</th>
                      <th className="p-4 text-center">العمليات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4">
                          <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-100 shrink-0">
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">لا صورة</div>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-900 line-clamp-1">{p.name}</p>
                          <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{p.description || 'لا يوجد وصف'}</p>
                        </td>
                        <td className="p-4">
                          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs">
                            {p.category || 'غير مصنف'}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-slate-700">{p.barcode}</td>
                        <td className="p-4 font-bold text-blue-600 font-mono">
                          {new Intl.NumberFormat('ar-PS', { style: 'currency', currency: 'ILS' }).format(p.price)}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEditClick(p)}
                              className="p-2 rounded-lg hover:bg-slate-100 text-blue-600 hover:text-blue-700 transition-colors"
                              title="تعديل المنتج"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="p-2 rounded-lg hover:bg-red-50 text-red-600 hover:text-red-700 transition-colors"
                              title="حذف المنتج"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ADD / EDIT PRODUCT */}
        {activeTab === 'add-product' && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {editingProduct ? 'تعديل بيانات المنتج' : 'إضافة منتج جديد'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {editingProduct ? 'تعديل مواصفات المنتج وحفظها في قاعدة البيانات.' : 'إدخال معلومات منتج جديد متوفر في المحل.'}
                </p>
              </div>
              
              <button
                type="button"
                onClick={() => { resetProductForm(); setActiveTab('products'); }}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1.5"
              >
                <X className="w-4 h-4" />
                إلغاء والعودة
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Right Inputs Column */}
                <div className="flex flex-col gap-4">
                  {/* Product Name */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500">اسم المنتج *</label>
                    <input
                      type="text"
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="مثال: آيفون 15 برو ماكس 256 جيجابايت"
                      required
                      className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                    />
                  </div>

                  {/* Product Price */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500">سعر المنتج (شيكل جديد) *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="مثال: 4500"
                      required
                      className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                    />
                  </div>

                  {/* Product Barcode */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5 justify-between">
                      <span>رقم الباركود / رمز المنتج *</span>
                      <span className="text-[10px] text-blue-500 font-normal">يجب أن يكون مميزاً</span>
                    </label>
                    <div className="relative">
                      <Barcode className="w-5 h-5 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={prodBarcode}
                        onChange={(e) => setProdBarcode(e.target.value)}
                        placeholder="امسح أو اكتب رقم الباركود هنا..."
                        required
                        className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl pr-11 pl-12 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setIsScannerOpen(true)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-blue-600 hover:text-blue-500 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 z-10"
                        title="مسح الباركود بالكاميرا"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Product Category select */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500">تصنيف المنتج</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-950 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                    >
                      <option value="">-- اختر التصنيف --</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Left Upload Image & Description Column */}
                <div className="flex flex-col gap-4">
                  {/* Product Description */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500">وصف المنتج وتفاصيله</label>
                    <textarea
                      value={prodDesc}
                      onChange={(e) => setProdDesc(e.target.value)}
                      placeholder="أدخل المواصفات التقنية، الضمان، محتويات العلبة..."
                      rows={4}
                      className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all resize-none leading-relaxed"
                    />
                  </div>

                  {/* Product Image upload */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 flex items-center justify-between">
                      <span>صورة المنتج</span>
                      <span className="text-[10px] text-slate-400">يمكنك رفع ملف أو وضع رابط مباشر</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                      {/* Image preview box */}
                      <div className="aspect-video sm:aspect-square bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center overflow-hidden relative">
                        {imagePreviewUrl ? (
                          <>
                            <img src={imagePreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => { setImageFile(null); setImagePreviewUrl(''); setProdImage(''); }}
                              className="absolute top-1.5 left-1.5 bg-red-600/80 hover:bg-red-600 text-white p-1 rounded-full text-xs transition-colors"
                              title="حذف الصورة"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </>
                        ) : (
                          <div className="flex flex-col items-center text-slate-400 text-center p-2 gap-1.5">
                            <Image className="w-6 h-6 stroke-1" />
                            <span className="text-[10px]">لا توجد صورة</span>
                          </div>
                        )}
                      </div>

                      {/* File picker & URL inputs */}
                      <div className="sm:col-span-2 flex flex-col gap-2">
                        {/* File Upload picker */}
                        <div className="relative">
                          <input
                            type="file"
                            accept="image/*"
                            id="file-upload"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                          <label
                            htmlFor="file-upload"
                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 px-4 rounded-xl text-xs text-center border border-slate-200 cursor-pointer transition-colors flex items-center justify-center gap-2"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            اختر ملف صورة للرفع
                          </label>
                        </div>

                        {/* URL input */}
                        <input
                          type="text"
                          value={prodImage}
                          onChange={(e) => { setProdImage(e.target.value); setImagePreviewUrl(e.target.value); }}
                          placeholder="أو ضع رابط صورة مباشر هنا..."
                          className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="border-t border-slate-100 pt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { resetProductForm(); setActiveTab('products'); }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  إلغاء والعودة
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-300 text-white font-bold px-8 py-3 rounded-xl text-xs transition-colors shadow-lg shadow-blue-500/10 flex items-center gap-2 cursor-pointer"
                >
                  {actionLoading ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>{editingProduct ? 'حفظ التعديلات' : 'إضافة المنتج'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: MANAGE CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="flex flex-col gap-6">
            <div className="border-b border-slate-100 pb-5">
              <h3 className="text-xl font-extrabold text-slate-900">إدارة تصنيفات المنتجات</h3>
              <p className="text-xs text-slate-500 mt-1">إضافة تصنيفات مخصصة لتنظيم منتجات المحل بسهولة.</p>
            </div>

            {/* Category Add Form */}
            <form onSubmit={handleCategorySubmit} className="flex gap-2.5 max-w-md">
              <input
                type="text"
                placeholder="اسم التصنيف الجديد (مثال: كابلات USB)..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                required
                className="flex-1 bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
              <button
                type="submit"
                disabled={actionLoading}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl text-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة</span>
              </button>
            </form>

            {/* Categories List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 mt-4">
              {categories.map((cat) => (
                <div 
                  key={cat.id} 
                  className="bg-slate-50/50 border border-slate-100/80 rounded-2xl p-4 flex items-center justify-between group hover:border-blue-500/20 hover:bg-white transition-all duration-300"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center font-bold">
                      <Tag className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-slate-800 text-sm">{cat.name}</span>
                  </div>

                  <button
                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                    className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                    title="حذف التصنيف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: STORE SETTINGS */}
        {activeTab === 'store-settings' && (
          <div className="flex flex-col gap-6">
            <div className="border-b border-slate-100 pb-5">
              <h3 className="text-xl font-extrabold text-slate-900">إدارة بيانات ومعلومات المحل</h3>
              <p className="text-xs text-slate-500 mt-1">تعديل بيانات الاتصال والعنوان التي تظهر للزوار في واجهة الموقع.</p>
            </div>

            <form onSubmit={handleSettingsSubmit} className="flex flex-col gap-5 max-w-2xl">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">اسم المحل التجاري</label>
                <input
                  type="text"
                  value={storeSettings.storeName}
                  onChange={(e) => setStoreSettings({ ...storeSettings, storeName: e.target.value })}
                  placeholder="مركز حسن للإلكترونيات"
                  required
                  className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">رقم الهاتف أو الواتساب</label>
                  <input
                    type="text"
                    value={storeSettings.phone}
                    onChange={(e) => setStoreSettings({ ...storeSettings, phone: e.target.value })}
                    placeholder="0599000000"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all text-left font-mono"
                    dir="ltr"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">عنوان المحل بالتفصيل</label>
                  <input
                    type="text"
                    value={storeSettings.address}
                    onChange={(e) => setStoreSettings({ ...storeSettings, address: e.target.value })}
                    placeholder="مثال: نابلس، شارع فلسطين، مقابل البنك العربي"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">رسالة ترحيبية أو إعلان الزوار</label>
                <textarea
                  value={storeSettings.welcomeMessage}
                  onChange={(e) => setStoreSettings({ ...storeSettings, welcomeMessage: e.target.value })}
                  placeholder="رسالة تظهر في واجهة الموقع للترحيب بالزبائن..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all resize-none leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl text-xs transition-colors shadow-lg shadow-blue-500/10 flex items-center justify-center gap-2 self-start mt-2 cursor-pointer"
              >
                {actionLoading ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  <>
                    <Save className="w-4.5 h-4.5" />
                    <span>حفظ التعديلات للواجهة</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: ACCOUNT SETTINGS */}
        {activeTab === 'account' && (
          <div className="flex flex-col gap-6">
            <div className="border-b border-slate-100 pb-5">
              <h3 className="text-xl font-extrabold text-slate-900">إعدادات حساب المشرف</h3>
              <p className="text-xs text-slate-500 mt-1">تغيير البريد الإلكتروني الخاص بتسجيل الدخول أو تحديث كلمة المرور.</p>
            </div>

            <form onSubmit={handleAccountSubmit} className="flex flex-col gap-5 max-w-md">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">البريد الإلكتروني الحالي / الجديد</label>
                <input
                  type="email"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  required
                  disabled={actionLoading}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-950 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>

              <div className="border-t border-slate-100/80 pt-4 mt-2 flex flex-col gap-4">
                <p className="text-xs font-semibold text-slate-400">تغيير كلمة المرور (اختياري - اتركه فارغاً إذا كنت لا ترغب بتغييرها):</p>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={accountPassword}
                    onChange={(e) => setAccountPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={actionLoading}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">تأكيد كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={accountConfirmPassword}
                    onChange={(e) => setAccountConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={actionLoading}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-xl px-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl text-xs transition-colors shadow-lg shadow-blue-500/10 flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {actionLoading ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  'تحديث بيانات الحساب'
                )}
              </button>
            </form>
          </div>
        )}

      </div>

      {isScannerOpen && (
        <BarcodeScanner
          onScanSuccess={(barcode) => {
            setProdBarcode(barcode);
            setIsScannerOpen(false);
          }}
          onClose={() => setIsScannerOpen(false)}
        />
      )}
    </div>
  );
}
