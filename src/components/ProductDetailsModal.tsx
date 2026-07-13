import { Product } from '../types';
import { X, Tag, Barcode, Calendar, ShoppingBag } from 'lucide-react';

interface ProductDetailsModalProps {
  product: Product;
  onClose: () => void;
  title?: string;
}

export default function ProductDetailsModal({ product, onClose, title = 'تفاصيل المنتج' }: ProductDetailsModalProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ar-PS', { style: 'currency', currency: 'ILS' }).format(price);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl relative flex flex-col border border-slate-100 max-h-[90vh]">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 left-4 z-10 bg-slate-900/40 hover:bg-slate-900/60 text-white p-2 rounded-full transition-colors backdrop-blur-sm"
          title="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Product Image Panel */}
        <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
          {product.image_url ? (
            <img 
              src={product.image_url} 
              alt={product.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 gap-2">
              <ShoppingBag className="w-12 h-12 stroke-1" />
              <span className="text-xs">لا تتوفر صورة للمنتج</span>
            </div>
          )}
          
          {/* Category Badge overlay */}
          {product.category && (
            <div className="absolute bottom-4 right-4 bg-blue-600/90 text-white text-xs px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
              <Tag className="w-3.5 h-3.5" />
              <span>{product.category}</span>
            </div>
          )}
        </div>

        {/* Product Body */}
        <div className="p-6 md:p-8 overflow-y-auto flex-1 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {/* Tag alert */}
            <span className="text-[11px] font-bold tracking-widest text-blue-600 uppercase">
              {title}
            </span>
            <h3 className="text-xl md:text-2xl font-black text-slate-900 leading-tight">
              {product.name}
            </h3>
          </div>

          {/* Pricing Row */}
          <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between border border-slate-100/50">
            <div className="flex flex-col">
              <span className="text-xs text-slate-400">سعر المنتج</span>
              <span className="text-2xl font-black text-blue-600">
                {formatPrice(product.price)}
              </span>
            </div>
            
            <div className="flex flex-col items-end">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Barcode className="w-3.5 h-3.5" />
                رقم الباركود
              </span>
              <span className="text-sm font-mono font-bold text-slate-800 mt-1">
                {product.barcode}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-slate-400">تفاصيل ومواصفات المنتج:</span>
            <p className="text-slate-600 text-sm md:text-base leading-relaxed whitespace-pre-line bg-slate-50/50 p-4 rounded-2xl border border-dashed border-slate-100">
              {product.description || 'لا يوجد مواصفات أو تفاصيل مدرجة لهذا المنتج.'}
            </p>
          </div>

          {/* Metadata */}
          <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              تاريخ الإدراج: {formatDate(product.created_at)}
            </span>
            <span className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md text-[10px]">
              متاح حالياً
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
