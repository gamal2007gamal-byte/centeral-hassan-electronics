import { createClient } from '@supabase/supabase-js';
import { Product, Category, StoreSettings } from '../types';

// Detect if Supabase environment variables are available and clean any quotes
const rawUrl = (import.meta as any).env.VITE_SUPABASE_URL || '';
const rawKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

const cleanUrl = rawUrl.replace(/['"]/g, '').trim();
const cleanKey = rawKey.replace(/['"]/g, '').trim();

// Track if connection failed to avoid unhandled Failed to fetch console logs on subsequent visits.
// We keep this in memory so that refreshing the page always retries the Supabase connection.
let isSupabaseOffline = false;

// Clear the old stale localStorage flag to ensure clean state
try {
  localStorage.removeItem('supabase_connection_failed');
} catch (e) {}

export const isSupabaseConfigured = !!(
  cleanUrl && 
  cleanKey && 
  cleanUrl !== 'https://your-supabase-project.supabase.co' &&
  cleanKey !== 'your-anon-key' &&
  !cleanUrl.includes('your-supabase-project') &&
  !cleanKey.includes('your-anon-key')
);

// Initialize Supabase client if configured
export const supabase = isSupabaseConfigured
  ? createClient(cleanUrl, cleanKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: false, // Prevent background token-refresh fetches that could throw unhandled fetch errors
        detectSessionInUrl: false
      }
    })
  : null;

function shouldUseSupabase(): boolean {
  return isSupabaseConfigured && !isSupabaseOffline && supabase !== null;
}

function markSupabaseOffline(err?: any) {
  const errorMessage = err?.message || String(err);
  const isNetworkError = !err ||
    errorMessage.includes('fetch') ||
    errorMessage.includes('Network') ||
    errorMessage.includes('Failed to') ||
    err?.status === 0 ||
    err?.name === 'TypeError';

  if (isNetworkError && !isSupabaseOffline) {
    isSupabaseOffline = true;
    console.warn('⚠️ Supabase connection failed. Switched temporarily to local browser storage mode. Refresh the page to retry.', err);
  }
}

// ==========================================
// LOCAL STORAGE FALLBACK ENGINE
// ==========================================

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'هواتف ذكية', slug: 'smartphones', created_at: new Date().toISOString() },
  { id: '2', name: 'شواحن وكابلات', slug: 'chargers', created_at: new Date().toISOString() },
  { id: '3', name: 'سماعات وصوتيات', slug: 'audio', created_at: new Date().toISOString() },
  { id: '4', name: 'إكسسوارات', slug: 'accessories', created_at: new Date().toISOString() },
  { id: '5', name: 'شاشات وتلفزيونات', slug: 'screens', created_at: new Date().toISOString() },
];

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'مركز حسن للإلكترونيات',
  phone: '0599000000',
  address: 'شارع فلسطين، مقابل البنك الوطني',
  welcomeMessage: 'أهلاً بكم في مركز حسن للإلكترونيات. جودة متميزة وأسعار منافسة!'
};

// Helper to initialize local storage
const initLocalStorage = () => {
  if (!localStorage.getItem('products')) {
    localStorage.setItem('products', JSON.stringify([]));
  }
  if (!localStorage.getItem('categories')) {
    localStorage.setItem('categories', JSON.stringify(DEFAULT_CATEGORIES));
  }
  if (!localStorage.getItem('store_settings')) {
    localStorage.setItem('store_settings', JSON.stringify(DEFAULT_SETTINGS));
  }
};

initLocalStorage();

// File helper to convert File to Base64 for local storage persistence
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

// ==========================================
// UNIFIED DATABASE SERVICE
// ==========================================

export const dbService = {
  /**
   * Check if Supabase is active
   */
  isRealSupabase(): boolean {
    return shouldUseSupabase();
  },

  // ------------------------------------------
  // PRODUCTS CRUD
  // ------------------------------------------

  async getProducts(): Promise<Product[]> {
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (error) {
          console.warn('Note: fetch from Supabase failed (using local fallback):', error.message);
          markSupabaseOffline(error);
          return JSON.parse(localStorage.getItem('products') || '[]');
        }
        return data || [];
      } catch (err) {
        console.warn('Network or fetch error from Supabase in getProducts (using local fallback):', err);
        markSupabaseOffline(err);
        return JSON.parse(localStorage.getItem('products') || '[]');
      }
    } else {
      return JSON.parse(localStorage.getItem('products') || '[]');
    }
  },

  async getProductByBarcode(barcode: string): Promise<Product | null> {
    const cleanBarcode = barcode.trim();
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('products')
          .select('*')
          .eq('barcode', cleanBarcode)
          .maybeSingle();
        
        if (error) {
          console.warn('Note: searching barcode in Supabase failed (using local fallback):', error);
          markSupabaseOffline(error);
          const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
          return local.find(p => p.barcode.trim() === cleanBarcode) || null;
        }
        return data;
      } catch (err) {
        console.warn('Network or fetch error from Supabase in getProductByBarcode (using local fallback):', err);
        markSupabaseOffline(err);
        const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
        return local.find(p => p.barcode.trim() === cleanBarcode) || null;
      }
    } else {
      const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
      return local.find(p => p.barcode.trim() === cleanBarcode) || null;
    }
  },

  async createProduct(product: Omit<Product, 'id' | 'created_at'>): Promise<Product> {
    const newProduct: Product = {
      ...product,
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
      created_at: new Date().toISOString()
    };

    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('products')
          .insert([product])
          .select()
          .single();
        
        if (error) {
          console.warn('Could not insert into Supabase products table (using local fallback):', error.message);
          markSupabaseOffline(error);
          const local = JSON.parse(localStorage.getItem('products') || '[]');
          local.unshift(newProduct);
          localStorage.setItem('products', JSON.stringify(local));
          return newProduct;
        }
        return data;
      } catch (err) {
        console.warn('Network or fetch error from Supabase in createProduct (using local fallback):', err);
        markSupabaseOffline(err);
        const local = JSON.parse(localStorage.getItem('products') || '[]');
        local.unshift(newProduct);
        localStorage.setItem('products', JSON.stringify(local));
        return newProduct;
      }
    } else {
      const local = JSON.parse(localStorage.getItem('products') || '[]');
      local.unshift(newProduct);
      localStorage.setItem('products', JSON.stringify(local));
      return newProduct;
    }
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('products')
          .update(updates)
          .eq('id', id)
          .select()
          .single();
        
        if (error) {
          console.warn('Could not update in Supabase (using local fallback):', error.message);
          markSupabaseOffline(error);
          const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
          const index = local.findIndex(p => p.id === id);
          if (index !== -1) {
            local[index] = { ...local[index], ...updates };
            localStorage.setItem('products', JSON.stringify(local));
            return local[index];
          }
          throw new Error('Product not found');
        }
        return data;
      } catch (err) {
        console.warn('Network or fetch error from Supabase in updateProduct (using local fallback):', err);
        markSupabaseOffline(err);
        const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
        const index = local.findIndex(p => p.id === id);
        if (index !== -1) {
          local[index] = { ...local[index], ...updates };
          localStorage.setItem('products', JSON.stringify(local));
          return local[index];
        }
        throw new Error('Product not found');
      }
    } else {
      const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
      const index = local.findIndex(p => p.id === id);
      if (index !== -1) {
        local[index] = { ...local[index], ...updates };
        localStorage.setItem('products', JSON.stringify(local));
        return local[index];
      }
      throw new Error('Product not found');
    }
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (shouldUseSupabase()) {
      try {
        const { error } = await supabase!
          .from('products')
          .delete()
          .eq('id', id);
        
        if (error) {
          console.warn('Could not delete in Supabase (falling back to local):', error.message);
          markSupabaseOffline(error);
          const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
          const filtered = local.filter(p => p.id !== id);
          localStorage.setItem('products', JSON.stringify(filtered));
          return true;
        }
        return true;
      } catch (err) {
        console.warn('Network or fetch error from Supabase in deleteProduct (using local fallback):', err);
        markSupabaseOffline(err);
        const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
        const filtered = local.filter(p => p.id !== id);
        localStorage.setItem('products', JSON.stringify(filtered));
        return true;
      }
    } else {
      const local = JSON.parse(localStorage.getItem('products') || '[]') as Product[];
      const filtered = local.filter(p => p.id !== id);
      localStorage.setItem('products', JSON.stringify(filtered));
      return true;
    }
  },

  // ------------------------------------------
  // CATEGORIES CRUD
  // ------------------------------------------

  async getCategories(): Promise<Category[]> {
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('categories')
          .select('*')
          .order('name', { ascending: true });
        
        if (error) {
          console.warn('Note: fetching categories from Supabase failed (using local fallback):', error.message);
          markSupabaseOffline(error);
          return JSON.parse(localStorage.getItem('categories') || '[]');
        }
        return data || [];
      } catch (err) {
        console.warn('Network or fetch error from Supabase in getCategories (using local fallback):', err);
        markSupabaseOffline(err);
        return JSON.parse(localStorage.getItem('categories') || '[]');
      }
    } else {
      return JSON.parse(localStorage.getItem('categories') || '[]');
    }
  },

  async createCategory(name: string): Promise<Category> {
    const slug = name.trim().replace(/\s+/g, '-').toLowerCase();
    const newCategory: Category = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
      name: name.trim(),
      slug,
      created_at: new Date().toISOString()
    };

    // Always keep local storage updated
    const local = JSON.parse(localStorage.getItem('categories') || '[]');
    local.push(newCategory);
    localStorage.setItem('categories', JSON.stringify(local));

    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('categories')
          .insert([{ name: name.trim(), slug }])
          .select()
          .single();
        
        if (error) {
          console.warn('Could not insert category in Supabase:', error.message);
          markSupabaseOffline(error);
          if (shouldUseSupabase()) {
            throw new Error(`فشل إضافة التصنيف في قاعدة البيانات: ${error.message}`);
          }
          return newCategory;
        }
        return data;
      } catch (err: any) {
        console.warn('Error in createCategory:', err);
        markSupabaseOffline(err);
        if (shouldUseSupabase()) {
          throw err;
        }
        return newCategory;
      }
    } else {
      return newCategory;
    }
  },

  async deleteCategory(id: string): Promise<boolean> {
    // Always remove from local storage to keep synced
    const local = JSON.parse(localStorage.getItem('categories') || '[]') as Category[];
    const filtered = local.filter(c => c.id !== id);
    localStorage.setItem('categories', JSON.stringify(filtered));

    if (shouldUseSupabase()) {
      try {
        // If id is numeric/integer (like default '1', '2'), wait, some schemas might have uuid ID.
        // Let's try to delete it. If the id is not a valid UUID format, let's also delete by name/slug fallback if needed,
        // or just execute deletion.
        const { error } = await supabase!
          .from('categories')
          .delete()
          .eq('id', id);
        
        if (error) {
          console.warn('Could not delete category in Supabase:', error.message);
          markSupabaseOffline(error);
          if (shouldUseSupabase()) {
            throw new Error(`فشل حذف التصنيف من قاعدة البيانات: ${error.message}`);
          }
        }
        return true;
      } catch (err: any) {
        console.warn('Network or database error in deleteCategory:', err);
        markSupabaseOffline(err);
        if (shouldUseSupabase()) {
          throw err;
        }
        return true;
      }
    }
    return true;
  },

  // ------------------------------------------
  // IMAGE UPLOADER
  // ------------------------------------------

  async uploadProductImage(file: File): Promise<string> {
    if (shouldUseSupabase()) {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `products/${fileName}`;

        const { data, error } = await supabase!.storage
          .from('product-images')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) {
          console.warn('Supabase storage upload error, falling back to base64 encoding:', error.message);
          markSupabaseOffline(error);
          return await fileToBase64(file);
        }

        const { data: { publicUrl } } = supabase!.storage
          .from('product-images')
          .getPublicUrl(filePath);

        return publicUrl;
      } catch (err) {
        console.warn('Supabase storage upload failed, using local base64 fallback:', err);
        markSupabaseOffline(err);
        return await fileToBase64(file);
      }
    } else {
      return await fileToBase64(file);
    }
  },

  // ------------------------------------------
  // STORE SETTINGS
  // ------------------------------------------

  async getStoreSettings(): Promise<StoreSettings> {
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!
          .from('store_settings')
          .select('*')
          .eq('id', 'main')
          .maybeSingle();
        
        if (error || !data) {
          console.warn('Could not fetch store settings from Supabase, using local:', error?.message);
          if (error) markSupabaseOffline(error);
          return JSON.parse(localStorage.getItem('store_settings') || JSON.stringify(DEFAULT_SETTINGS));
        }
        return {
          storeName: data.store_name,
          phone: data.phone,
          address: data.address,
          welcomeMessage: data.welcome_message
        };
      } catch (err) {
        console.warn('Network or fetch error from Supabase in getStoreSettings (using local fallback):', err);
        markSupabaseOffline(err);
        return JSON.parse(localStorage.getItem('store_settings') || JSON.stringify(DEFAULT_SETTINGS));
      }
    } else {
      return JSON.parse(localStorage.getItem('store_settings') || JSON.stringify(DEFAULT_SETTINGS));
    }
  },

  async updateStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
    if (shouldUseSupabase()) {
      const dbPayload = {
        id: 'main',
        store_name: settings.storeName,
        phone: settings.phone,
        address: settings.address,
        welcome_message: settings.welcomeMessage
      };

      try {
        const { error } = await supabase!
          .from('store_settings')
          .upsert(dbPayload);
        
        if (error) {
          console.warn('Could not upsert store settings in Supabase, using local:', error.message);
          markSupabaseOffline(error);
          localStorage.setItem('store_settings', JSON.stringify(settings));
          return settings;
        }
        return settings;
      } catch (err) {
        console.warn('Network or fetch error from Supabase in updateStoreSettings (using local fallback):', err);
        markSupabaseOffline(err);
        localStorage.setItem('store_settings', JSON.stringify(settings));
        return settings;
      }
    } else {
      localStorage.setItem('store_settings', JSON.stringify(settings));
      return settings;
    }
  },

  // ------------------------------------------
  // ADMIN AUTHENTICATION & MANAGEMENT
  // ------------------------------------------

  hasAdminAccount(): boolean {
    if (shouldUseSupabase()) {
      return true; 
    } else {
      return !!localStorage.getItem('admin_user');
    }
  },

  async createInitialAdmin(email: string, password: string): Promise<boolean> {
    const adminData = {
      email: email.trim(),
      password: password
    };
    
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!.auth.signUp({
          email,
          password,
        });
        if (error) {
          throw new Error(`خطأ في إنشاء الحساب عبر Supabase: ${error.message}`);
        }
        localStorage.setItem('admin_user', JSON.stringify(adminData));
        return !!data.user;
      } catch (err: any) {
        console.warn('Error in createInitialAdmin (falling back to local storage):', err);
        markSupabaseOffline(err);
        localStorage.setItem('admin_user', JSON.stringify(adminData));
        return true;
      }
    } else {
      localStorage.setItem('admin_user', JSON.stringify(adminData));
      return true;
    }
  },

  async loginAdmin(email: string, password: string): Promise<boolean> {
    if (shouldUseSupabase()) {
      try {
        const { data, error } = await supabase!.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          if (!error.message?.includes('fetch') && !error.message?.includes('Network') && error.status !== 0) {
            throw new Error(`فشل تسجيل الدخول: ${error.message}`);
          }
        }
        if (data && data.user) {
          const adminData = {
            email: email.trim(),
            password: password
          };
          localStorage.setItem('admin_user', JSON.stringify(adminData));
          localStorage.setItem('admin_session', JSON.stringify({ email, loginAt: new Date().toISOString() }));
          return true;
        }
        throw new Error('فشل تسجيل الدخول من الخادم.');
      } catch (err: any) {
        console.warn('Error in loginAdmin (attempting local fallback):', err);
        markSupabaseOffline(err);
        
        const storedStr = localStorage.getItem('admin_user');
        if (storedStr) {
          try {
            const stored = JSON.parse(storedStr);
            if (stored.email.toLowerCase() === email.trim().toLowerCase() && stored.password === password) {
              localStorage.setItem('admin_session', JSON.stringify({ email, loginAt: new Date().toISOString() }));
              return true;
            }
          } catch (parseErr) {
            console.error('Error parsing local admin backup:', parseErr);
          }
        } else {
          const adminData = {
            email: email.trim(),
            password: password
          };
          localStorage.setItem('admin_user', JSON.stringify(adminData));
          localStorage.setItem('admin_session', JSON.stringify({ email, loginAt: new Date().toISOString() }));
          return true;
        }
        
        throw new Error(err?.message || 'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو فشل الاتصال بقاعدة البيانات.');
      }
    } else {
      const storedStr = localStorage.getItem('admin_user');
      if (!storedStr) {
        throw new Error('لم يتم إنشاء حساب المشرف بعد في النظام.');
      }
      const stored = JSON.parse(storedStr);
      if (stored.email.toLowerCase() === email.trim().toLowerCase() && stored.password === password) {
        localStorage.setItem('admin_session', JSON.stringify({ email, loginAt: new Date().toISOString() }));
        return true;
      }
      throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    }
  },

  async getCurrentSessionUserEmail(): Promise<string | null> {
    if (shouldUseSupabase()) {
      try {
        const { data: { user } } = await supabase!.auth.getUser();
        if (user?.email) {
          return user.email;
        }
        const sessionStr = localStorage.getItem('admin_session');
        if (sessionStr) {
          const session = JSON.parse(sessionStr);
          return session.email || null;
        }
        return null;
      } catch (err) {
        console.warn('Error in getCurrentSessionUserEmail (using local fallback):', err);
        markSupabaseOffline(err);
        const sessionStr = localStorage.getItem('admin_session');
        if (sessionStr) {
          try {
            const session = JSON.parse(sessionStr);
            return session.email || null;
          } catch {
            return null;
          }
        }
        return null;
      }
    } else {
      const sessionStr = localStorage.getItem('admin_session');
      if (!sessionStr) return null;
      try {
        const session = JSON.parse(sessionStr);
        return session.email;
      } catch {
        return null;
      }
    }
  },

  async signOut(): Promise<void> {
    if (shouldUseSupabase()) {
      try {
        await supabase!.auth.signOut();
      } catch (err) {
        console.warn('Error in signOut:', err);
      }
      localStorage.removeItem('admin_session');
    } else {
      localStorage.removeItem('admin_session');
    }
  },

  async updateAdminAccount(email: string, password?: string): Promise<boolean> {
    if (shouldUseSupabase()) {
      const updates: { email?: string; password?: string } = {};
      if (email) updates.email = email;
      if (password) updates.password = password;

      try {
        const { error } = await supabase!.auth.updateUser(updates);
        if (error) {
          throw new Error(`خطأ أثناء تحديث بيانات المشرف في Supabase: ${error.message}`);
        }
        
        const storedStr = localStorage.getItem('admin_user');
        if (storedStr) {
          const stored = JSON.parse(storedStr);
          stored.email = email.trim();
          if (password) stored.password = password;
          localStorage.setItem('admin_user', JSON.stringify(stored));
        }
        
        return true;
      } catch (err: any) {
        console.warn('Error in updateAdminAccount (falling back to local):', err);
        markSupabaseOffline(err);
        
        const storedStr = localStorage.getItem('admin_user');
        if (storedStr) {
          const stored = JSON.parse(storedStr);
          stored.email = email.trim();
          if (password && password.trim()) {
            stored.password = password;
          }
          localStorage.setItem('admin_user', JSON.stringify(stored));
          
          const sessionStr = localStorage.getItem('admin_session');
          if (sessionStr) {
            const session = JSON.parse(sessionStr);
            session.email = email.trim();
            localStorage.setItem('admin_session', JSON.stringify(session));
          }
          return true;
        }
        throw new Error(err?.message || 'فشل الاتصال بـ Supabase لتحديث الحساب.');
      }
    } else {
      const storedStr = localStorage.getItem('admin_user');
      if (!storedStr) return false;
      const stored = JSON.parse(storedStr);
      
      stored.email = email.trim();
      if (password && password.trim()) {
        stored.password = password;
      }
      
      localStorage.setItem('admin_user', JSON.stringify(stored));
      const sessionStr = localStorage.getItem('admin_session');
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        session.email = email.trim();
        localStorage.setItem('admin_session', JSON.stringify(session));
      }
      return true;
    }
  }
};
