import React from 'react';
import { Product } from '../types';
import { Tag, Barcode, Calendar } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onClick: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onClick }) => {
  // Format price in Israeli Shekels (commonly used in Palestine/Arabic stores) or general currency
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ar-PS', { style: 'currency', currency: 'ILS' }).format(price);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div 
      onClick={() => onClick(product)}
      className="bg-white rounded-2xl border border-slate-100 hover:border-blue-500/30 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col group h-full"
    >
      {/* Product Image */}
      <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
        {product.image_url ? (
          <img 
            src={product.image_url} 
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-400 text-xs">
            لا توجد صورة
          </div>
        )}
        
        {/* Category Badge */}
        {product.category && (
          <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md text-white text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-white/10">
            <Tag className="w-3 h-3 text-blue-400" />
            <span>{product.category}</span>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div>
          <h4 className="font-bold text-slate-900 text-sm md:text-base line-clamp-1 group-hover:text-blue-600 transition-colors">
            {product.name}
          </h4>
          <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
            {product.description || 'لا يوجد وصف متاح للمنتج.'}
          </p>
        </div>

        {/* Barcode and Price Section */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between">
          <div className="flex flex-col gap-1.5">
            <span className="text-xl font-extrabold text-blue-600 tracking-tight">
              {formatPrice(product.price)}
            </span>
            <div className="flex items-center gap-1 text-slate-400 font-mono text-[10px]">
              <Barcode className="w-3.5 h-3.5 shrink-0" />
              <span className="font-semibold">{product.barcode}</span>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>{formatDate(product.created_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
