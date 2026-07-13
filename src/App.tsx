import React, { useState, useEffect } from 'react';
import { dbService } from './lib/supabase';
import { Product, Category, StoreSettings } from './types';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductDetailsModal from './components/ProductDetailsModal';
import BarcodeScanner from './components/BarcodeScanner';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import { 
  Search, ScanLine, Tag, MapPin, Phone, HelpCircle, 
  ShieldAlert, Sparkles, ShoppingBag, X, Info
} from 'lucide-react';

export default function App() {
  // Session States
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isAdminView, setIsAdminView] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);

  // Core Data
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    storeName: 'مركز حسن للإلكترونيات',
    phone: '',
    address: '',
    welcomeMessage: ''
  });

  // UI / Interactive States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [scanErrorMsg, setScanErrorMsg] = useState<string>('');
  
  // Load initial session
  useEffect(() => {
    checkSession();
  }, []);

  // Reload storefront data when admin panel is closed or on mount (to sync changes)
  useEffect(() => {
    if (!isAdminView) {
      loadStoreData();
    }
  }, [isAdminView]);

  const checkSession = async () => {
    try {
      const email = await dbService.getCurrentSessionUserEmail();
      if (email) {
        setAdminEmail(email);
      }
    } catch (err) {
      console.error('Session loading failed:', err);
    }
  };

  const loadStoreData = async () => {
    try {
      const prods = await dbService.getProducts();
      const cats = await dbService.getCategories();
      const settings = await dbService.getStoreSettings();
      setProducts(prods);
      setCategories(cats);
      setStoreSettings(settings);
    } catch (err) {
      console.error('Error loading store assets:', err);
    }
  };

  const handleAdminSuccess = (email: string) => {
    setAdminEmail(email);
    setIsAdminView(true);
    setShowLoginModal(false);
    loadStoreData(); // refresh products in case any changed
  };

  const handleLogoutSuccess = () => {
    setAdminEmail(null);
    setIsAdminView(false);
    loadStoreData(); // reload visitor products
  };

  // Barcode search / scan callback
  const handleBarcodeScanned = async (barcode: string) => {
    setScanErrorMsg('');
    try {
      const matched = await dbService.getProductByBarcode(barcode);
      setIsScannerOpen(false);
      if (matched) {
        setScannedProduct(matched);
      } else {
        // Set error indicating the barcode is missing from database
        setScanErrorMsg(`المنتج غير موجود`);
      }
    } catch (err) {
      console.error('Error querying scanned barcode:', err);
      setScanErrorMsg('حدث خطأ أثناء البحث عن الباركود في قاعدة البيانات.');
      setIsScannerOpen(false);
    }
  };

  // Nav actions
  const toggleAdminView = async () => {
    if (adminEmail) {
      if (isAdminView) {
        // Leaving the control panel: end the session immediately
        try {
          await dbService.signOut();
        } catch (err) {
          console.error('Error signing out on leave:', err);
        }
        setAdminEmail(null);
        setIsAdminView(false);
        loadStoreData();
      } else {
        setIsAdminView(true);
      }
    } else {
      setShowLoginModal(true);
    }
  };

  const handleHomeClick = async () => {
    if (isAdminView) {
      // Leaving the control panel: end the session immediately
      try {
        await dbService.signOut();
      } catch (err) {
        console.error('Error signing out on home click:', err);
      }
      setAdminEmail(null);
    }
    setIsAdminView(false);
    setSelectedCategory('');
    setSearchQuery('');
  };

  // Filter products for homepage list
  const filteredProducts = products.filter((p) => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.barcode.includes(searchQuery);
    
    const matchesCategory = 
      !selectedCategory || p.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 font-sans selection:bg-blue-600 selection:text-white">
      
      {/* Navigation bar */}
      <Navbar 
        adminEmail={adminEmail}
        isAdminView={isAdminView}
        onAdminClick={toggleAdminView}
        onHomeClick={handleHomeClick}
      />

      {/* Render Admin Panel Workspace if toggled */}
      {isAdminView && adminEmail ? (
        <AdminDashboard 
          adminEmail={adminEmail}
          onLogout={handleLogoutSuccess}
        />
      ) : (
        /* Visitor Storefront Layout */
        <main className="flex-1 pb-16 flex flex-col">
          
          {/* Hero Showcase panel */}
          <section className="bg-slate-900 text-white py-12 md:py-16 relative overflow-hidden border-b border-slate-800">
            {/* Visual ambient accent */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.08)_0,transparent_100%)]"></div>
            
            <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 flex flex-col items-center text-center gap-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 text-blue-400 text-xs font-bold rounded-full border border-blue-500/20">
                <Sparkles className="w-3.5 h-3.5" />
                مرحباً بكم في مركزنا التجاري
              </span>
              
              <h2 className="text-3xl md:text-5xl font-black tracking-tight font-sans">
                {storeSettings.storeName || 'مركز حسن للإلكترونيات'}
              </h2>
              
              <p className="text-sm md:text-base text-slate-400 max-w-2xl leading-relaxed">
                {storeSettings.welcomeMessage || 'تصفح تشكيلة واسعة من أحدث الأجهزة الذكية وملحقاتها بأسعار منافسة وجودة لا تضاهى.'}
              </p>

              {/* Grid of contact specs */}
              <div className="flex flex-wrap items-center justify-center gap-6 mt-3 text-xs text-slate-400 font-semibold">
                {storeSettings.phone && (
                  <a 
                    href={`tel:${storeSettings.phone}`}
                    className="flex items-center gap-2 bg-slate-800/40 px-3.5 py-1.5 rounded-full border border-slate-800 hover:border-blue-500/30 hover:text-white transition-all"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-500" />
                    <span>هاتف: {storeSettings.phone}</span>
                  </a>
                )}
                
                {storeSettings.address && (
                  <div className="flex items-center gap-2 bg-slate-800/40 px-3.5 py-1.5 rounded-full border border-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-blue-500" />
                    <span>العنوان: {storeSettings.address}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Core Interactive Search & Filter Deck */}
          <section className="bg-white border-b border-slate-100 shadow-sm sticky top-20 z-30 py-5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
              
              {/* Dynamic Product Lookup & Barcode trigger */}
              <div className="w-full md:max-w-2xl flex items-center gap-3">
                
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="w-4.5 h-4.5 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="ابحث باسم المنتج أو رقم الباركود الخاص به..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-950 placeholder-slate-400 rounded-2xl pr-11 pl-4 py-3 text-xs md:text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Laser scan button */}
                <button
                  onClick={() => { setIsScannerOpen(true); setScanErrorMsg(''); }}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs md:text-sm px-5 py-3 rounded-2xl transition-all shadow-md shadow-blue-500/10 flex items-center gap-2 shrink-0 cursor-pointer animate-pulse-subtle"
                >
                  <ScanLine className="w-4.5 h-4.5 shrink-0" />
                  <span className="hidden sm:inline">مسح الباركود بالكاميرا</span>
                  <span className="sm:hidden">مسح</span>
                </button>

              </div>

              {/* Categorical filters scrolling row */}
              <div className="w-full md:w-auto flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                <button
                  onClick={() => setSelectedCategory('')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    !selectedCategory
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                  }`}
                >
                  الكل ({products.length})
                </button>
                {categories.map((cat) => {
                  const count = products.filter(p => p.category === cat.name).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        selectedCategory === cat.name
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat.name} ({count})
                    </button>
                  );
                })}
              </div>

            </div>
          </section>

          {/* Main Showcase / Products Gallery Grid */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex-1 flex flex-col gap-8 w-full">
            
            {/* Feedback for barcode search warning or Scan errors */}
            {scanErrorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl flex items-start gap-3.5 max-w-xl mx-auto w-full">
                <ShieldAlert className="w-5.5 h-5.5 text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-extrabold text-sm">المنتج غير موجود في النظام</p>
                  <p className="text-xs mt-1 text-red-600/80">لم نتمكن من العثور على أي منتج مسجل بالباركود الممسوح في قاعدة بيانات المحل.</p>
                </div>
                <button 
                  onClick={() => setScanErrorMsg('')}
                  className="text-red-500 hover:text-red-800 text-xs font-bold"
                >
                  إغلاق
                </button>
              </div>
            )}

            {/* Title headers */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-blue-600" />
                <h3 className="font-extrabold text-lg md:text-xl text-slate-900">
                  {selectedCategory ? `منتجات قسم ${selectedCategory}` : 'أحدث الأجهزة والمنتجات'}
                </h3>
              </div>
              <span className="text-xs text-slate-500 font-bold">عرض {filteredProducts.length} منتج</span>
            </div>

            {/* Product Cards List */}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center justify-center p-8 gap-4 max-w-md mx-auto w-full">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400">
                  <Search className="w-8 h-8 stroke-1" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">المنتج غير موجود في النظام</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    لم نتمكن من العثور على منتجات مطابقة لمعايير البحث الحالية. يرجى التأكد من الاسم أو الباركود.
                  </p>
                </div>
                {searchQuery || selectedCategory ? (
                  <button
                    onClick={() => { setSearchQuery(''); setSelectedCategory(''); }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-xl transition-all"
                  >
                    عرض جميع المنتجات
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard 
                    key={product.id}
                    product={product}
                    onClick={(p) => setSelectedProduct(p)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Helpful Help Box for visitors */}
          <section className="bg-slate-100/50 border-t border-slate-100 py-12 text-center mt-auto">
            <div className="max-w-xl mx-auto px-4 flex flex-col items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-slate-100 shadow-sm">
                <Info className="w-5 h-5 text-blue-600" />
              </div>
              <h4 className="font-extrabold text-sm text-slate-900">كيف يعمل نظام مسح الباركود؟</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                اضغط على زر الكاميرا الأخضر في الأعلى، واسمح للموقع بالوصول للكاميرا، ثم ضع رمز الباركود أو الـ QR Code الموجود على علبة منتجك أمام العدسة لتظهر لك تفاصيله وسعره ومواصفاته فوراً.
              </p>
            </div>
          </section>

        </main>
      )}

      {/* MODAL 1: Admin Login Gate */}
      {showLoginModal && (
        <AdminLogin 
          onLoginSuccess={handleAdminSuccess}
          onClose={() => setShowLoginModal(false)}
        />
      )}

      {/* MODAL 2: Camera Barcode Scanner Viewport */}
      {isScannerOpen && (
        <BarcodeScanner 
          onScanSuccess={handleBarcodeScanned}
          onClose={() => setIsScannerOpen(false)}
        />
      )}

      {/* MODAL 3: Scanned Product Details modal */}
      {scannedProduct && (
        <ProductDetailsModal 
          product={scannedProduct}
          title="تم العثور على المنتج بنجاح!"
          onClose={() => setScannedProduct(null)}
        />
      )}

      {/* MODAL 4: User Selected Product details modal */}
      {selectedProduct && (
        <ProductDetailsModal 
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {/* Visual footer details */}
      <footer className="bg-slate-900 text-slate-500 py-6 border-t border-slate-800 text-center text-xs">
        <p>© {new Date().getFullYear()} {storeSettings.storeName || 'مركز حسن للإلكترونيات'}. جميع الحقوق محفوظة.</p>
        <p className="text-[10px] text-slate-600 mt-1">نظام إدارة المحلات والمخازن الذكي - مدعوم بتقنيات الويب الحديثة</p>
      </footer>

    </div>
  );
}
