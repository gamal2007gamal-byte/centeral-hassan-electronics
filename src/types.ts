export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  barcode: string;
  image_url: string;
  category: string;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  address: string;
  welcomeMessage: string;
}
