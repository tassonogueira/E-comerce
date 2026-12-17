import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Plus, 
  Edit2, 
  Trash2, 
  ShoppingBag, 
  Tag, 
  Users, 
  LayoutDashboard, 
  Package, 
  LogOut,
  Search,
  CheckCircle2,
  CheckCircle,
  XCircle,
  Info,
  Clock,
  ChevronRight,
  ArrowLeft,
  Image as ImageIcon,
  Save,
  AlertCircle,
  Settings,
  FileText,
  FileDown,
  Eye,
  Copy,
  Download,
  Filter,
  Trash,
  PlusCircle,
  History,
  AlertTriangle,
  Layers,
  Briefcase,
  ShoppingCart,
  Mail,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  DollarSign,
  BarChart3,
  PieChart as PieChartIcon,
  UserPlus,
  Upload,
  ShieldCheck,
  Activity
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { Product, Coupon, Category, Brand, AbandonedCart, StoreSettings, UserProfile, FragranceNote, Campaign, ActivityLog } from '../types';
import { productService } from '../services/productService';
import { couponService } from '../services/couponService';
import { orderService, Order } from '../services/orderService';
import { products as initialProducts } from '../data/products';
import { collection, getDocs, doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, FirestoreErrorInfo } from '../firebase';

interface AdminPanelProps {
  onClose: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose }) => {
  const { logout, isFallback, isAdmin, profile, user } = useAuth();
  
  const isMainAdmin = profile?.email?.toLowerCase() === 'admin@example.com' || profile?.email?.toLowerCase() === 'admin@example.com';
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'coupons' | 'orders' | 'categories' | 'brands' | 'abandoned' | 'settings' | 'customers' | 'reports' | 'inventory' | 'marketing' | 'notes' | 'admins' | 'activity'>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [abandonedCarts, setAbandonedCarts] = useState<AbandonedCart[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [collaboratorInvites, setCollaboratorInvites] = useState<any[]>([]);
  const [notes, setNotes] = useState<FragranceNote[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingCoupon, setIsAddingCoupon] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [isViewingUser, setIsViewingUser] = useState(false);
  const [isViewingHistory, setIsViewingHistory] = useState(false);
  const [selectedCollaboratorLogs, setSelectedCollaboratorLogs] = useState<ActivityLog[] | null>(null);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [isAddingCollaborator, setIsAddingCollaborator] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDepartment, setInviteDepartment] = useState('');
  const [inviteJobTitle, setInviteJobTitle] = useState('');
  const [invitePermissions, setInvitePermissions] = useState<UserProfile['permissions']>({
    dashboard: true,
    products: true,
    inventory: true,
    categories: true,
    brands: true,
    notes: true,
    customers: true,
    admins: false,
    coupons: true,
    orders: true,
    abandoned: true,
    marketing: true,
    reports: true,
    settings: false,
  });
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingNote, setEditingNote] = useState<FragranceNote | null>(null);
  const [isAddingCampaign, setIsAddingCampaign] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>({
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'info'
  });

  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
    visible: boolean;
  }>({
    message: '',
    type: 'info',
    visible: false
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const logActivity = async (action: string, details: string) => {
    if (!profile) return;
    try {
      const logId = Math.random().toString(36).substr(2, 9);
      await setDoc(doc(db, 'activity_logs', logId), {
        id: logId,
        userId: profile.uid,
        userName: profile.name || profile.displayName || 'Admin',
        userEmail: profile.email,
        action,
        details,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  };

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type, visible: true });
    setTimeout(() => setNotification(prev => ({ ...prev, visible: false })), 3000);
  };

  const confirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'danger') => {
    setConfirmConfig({ title, message, onConfirm, type });
    setIsConfirming(true);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  // Form State for Product
  const [formData, setFormData] = useState<Omit<Product, 'id'>>({
    name: '',
    brand: '',
    category: 'Perfume',
    shortDescription: '',
    fullDescription: '',
    price: 0,
    promotionalPrice: 0,
    stock: 0,
    sku: '',
    image: '',
    secondaryImages: [],
    status: 'active',
    featured: false,
    isNew: false,
    isBestSeller: false
  });

  // Form State for Coupon
  const [couponFormData, setCouponFormData] = useState<Coupon>({
    name: '',
    code: '',
    discountType: 'percentage',
    value: 0,
    status: 'active',
    startDate: '',
    endDate: '',
    maxUses: 0,
    minPurchase: 0
  });

  // Form State for User
  const [userFormData, setUserFormData] = useState<Omit<UserProfile, 'uid'>>({
    name: '',
    email: '',
    whatsapp: '',
    phone: '',
    cpf: '',
    birthDate: '',
    cep: '',
    city: '',
    role: 'client',
    department: '',
    jobTitle: '',
    permissions: {
      dashboard: true,
      products: true,
      inventory: true,
      categories: true,
      brands: true,
      notes: true,
      customers: true,
      admins: false,
      coupons: true,
      orders: true,
      abandoned: true,
      marketing: true,
      reports: true,
      settings: false,
    },
    loyaltyPoints: 0,
    loyaltyTier: 'bronze'
  });

  // Form State for Note
  const [noteFormData, setNoteFormData] = useState<Omit<FragranceNote, 'id'>>({
    name: '',
    type: 'top',
    status: 'active'
  });

  // Form State for Campaign
  const [campaignFormData, setCampaignFormData] = useState<Omit<Campaign, 'id'>>({
    name: '',
    type: 'email',
    status: 'scheduled',
    startDate: '',
    endDate: '',
    description: '',
    targetAudience: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      console.log('AdminPanel: Loading data...');
      setIsLoading(true);
      
      const fetchPromises = [
        productService.getAllProducts().catch(e => handleFirestoreError(e, OperationType.LIST, 'products')),
        couponService.getAllCoupons().catch(e => handleFirestoreError(e, OperationType.LIST, 'coupons')),
        orderService.getAllOrders().catch(e => handleFirestoreError(e, OperationType.LIST, 'orders')),
        getDocs(collection(db, 'categories')).catch(e => handleFirestoreError(e, OperationType.LIST, 'categories')),
        getDocs(collection(db, 'brands')).catch(e => handleFirestoreError(e, OperationType.LIST, 'brands')),
        getDocs(collection(db, 'abandoned_carts')).catch(e => handleFirestoreError(e, OperationType.LIST, 'abandoned_carts')),
        getDoc(doc(db, 'settings', 'store')).catch(e => handleFirestoreError(e, OperationType.GET, 'settings/store')),
        getDocs(collection(db, 'users')).catch(e => handleFirestoreError(e, OperationType.LIST, 'users')),
        getDocs(collection(db, 'notes')).catch(e => handleFirestoreError(e, OperationType.LIST, 'notes')),
        getDocs(collection(db, 'campaigns')).catch(e => handleFirestoreError(e, OperationType.LIST, 'campaigns')),
        getDocs(collection(db, 'collaborator_invites')).catch(e => handleFirestoreError(e, OperationType.LIST, 'collaborator_invites')),
        getDocs(collection(db, 'activity_logs')).catch(e => handleFirestoreError(e, OperationType.LIST, 'activity_logs'))
      ];

      const [
        productsData, 
        couponsData, 
        ordersData, 
        categoriesData, 
        brandsData, 
        abandonedData, 
        settingsData, 
        usersData,
        notesData,
        campaignsData,
        invitesData,
        activityData
      ] = await Promise.all(fetchPromises) as any[];

      console.log('AdminPanel: Data loaded successfully');
      setProducts(productsData || []);
      setCoupons(couponsData || []);
      setOrders(ordersData || []);
      setCustomers(usersData.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
      setNotes(notesData.docs.map(d => ({ id: d.id, ...d.data() } as FragranceNote)));
      setCampaigns(campaignsData.docs.map(d => ({ id: d.id, ...d.data() } as Campaign)));
      setCollaboratorInvites(invitesData.docs.map(d => ({ id: d.id, ...d.data() })));
      setActivityLogs(activityData.docs.map(d => ({ id: d.id, ...d.data() } as ActivityLog)).sort((a, b) => b.timestamp?.seconds - a.timestamp?.seconds));
      
      const loadedCategories = categoriesData.docs.map(d => ({ id: d.id, ...d.data() } as Category));
      const loadedBrands = brandsData.docs.map(d => ({ id: d.id, ...d.data() } as Brand));
      
      setCategories(loadedCategories);
      setBrands(loadedBrands);
      setAbandonedCarts(abandonedData.docs.map(d => ({ id: d.id, ...d.data() } as AbandonedCart)));
      
      if (settingsData.exists()) {
        setStoreSettings(settingsData.data() as StoreSettings);
      } else {
        // Seed default settings if not exists
        const defaultSettings: StoreSettings = {
          name: 'Black Tie Perfumaria',
          email: 'contato@blacktie.com.br',
          phone: '(11) 99999-9999',
          address: 'Av. Paulista, 1000 - São Paulo, SP',
          returnPolicy: 'Você tem até 7 dias após o recebimento para solicitar a devolução.',
          paymentMethods: {
            pix: true,
            card: true,
            boleto: true
          },
          orderConfirmationText: 'Obrigado por escolher a Black Tie. Seu pedido está sendo processado.'
        };
        await setDoc(doc(db, 'settings', 'store'), defaultSettings);
        setStoreSettings(defaultSettings);
      }

      if (productsData.length === 0) {
        console.log('AdminPanel: Seeding products...');
        await productService.seedProducts(initialProducts);
        const seededProducts = await productService.getAllProducts();
        setProducts(seededProducts);
      }

      if (couponsData.length === 0) {
        console.log('AdminPanel: Seeding coupons...');
        const initialCoupons: Coupon[] = [
          { name: 'Black Tie 10%', code: 'BLACKTIE10', discountType: 'percentage', value: 10, status: 'active' },
          { name: 'Bem-vindo R$20', code: 'WELCOME20', discountType: 'fixed', value: 20, status: 'active' },
          { name: 'Luxo 15%', code: 'LUXURY15', discountType: 'percentage', value: 15, status: 'active' },
        ];
        await couponService.seedCoupons(initialCoupons);
        const seededCoupons = await couponService.getAllCoupons();
        setCoupons(seededCoupons);
      }

      if (loadedCategories.length === 0) {
        console.log('AdminPanel: Seeding categories...');
        const initialCategories = [
          { name: 'Perfume', slug: 'perfume', status: 'active' },
          { name: 'Body Splash', slug: 'body-splash', status: 'active' },
          { name: 'Hidratante', slug: 'hidratante', status: 'active' },
          { name: 'Kits', slug: 'kits', status: 'active' }
        ];
        for (const cat of initialCategories) {
          const id = Math.random().toString(36).substr(2, 9);
          await setDoc(doc(db, 'categories', id), { ...cat, id, createdAt: new Date() });
        }
        const cats = await getDocs(collection(db, 'categories'));
        setCategories(cats.docs.map(d => ({ id: d.id, ...d.data() } as Category)));
      }

      if (loadedBrands.length === 0) {
        console.log('AdminPanel: Seeding brands...');
        const initialBrands = [
          { name: 'Dior', status: 'active' },
          { name: 'Chanel', status: 'active' },
          { name: 'Paco Rabanne', status: 'active' },
          { name: 'Carolina Herrera', status: 'active' }
        ];
        for (const brand of initialBrands) {
          const id = Math.random().toString(36).substr(2, 9);
          await setDoc(doc(db, 'brands', id), { ...brand, id, createdAt: new Date() });
        }
        const brs = await getDocs(collection(db, 'brands'));
        setBrands(brs.docs.map(d => ({ id: d.id, ...d.data() } as Brand)));
      }

      if (notesData.empty) {
        console.log('AdminPanel: Seeding notes...');
        const initialNotes = [
          { name: 'Bergamota', type: 'top', status: 'active' },
          { name: 'Lavanda', type: 'middle', status: 'active' },
          { name: 'Sândalo', type: 'base', status: 'active' },
          { name: 'Limão Siciliano', type: 'top', status: 'active' },
          { name: 'Rosa', type: 'middle', status: 'active' },
          { name: 'Baunilha', type: 'base', status: 'active' }
        ];
        for (const note of initialNotes) {
          const id = Math.random().toString(36).substr(2, 9);
          await setDoc(doc(db, 'notes', id), { ...note, id, createdAt: new Date() });
        }
        const nts = await getDocs(collection(db, 'notes'));
        setNotes(nts.docs.map(d => ({ id: d.id, ...d.data() } as FragranceNote)));
      }

      if (campaignsData.empty) {
        console.log('AdminPanel: Seeding campaigns...');
        const initialCampaigns = [
          { 
            name: 'Lançamento Verão 2026', 
            type: 'email', 
            status: 'active', 
            startDate: '2026-01-01', 
            endDate: '2026-03-31', 
            description: 'Campanha de lançamento da coleção de verão.' 
          },
          { 
            name: 'Dia das Mães', 
            type: 'social', 
            status: 'scheduled', 
            startDate: '2026-05-01', 
            endDate: '2026-05-15', 
            description: 'Promoções especiais para o Dia das Mães.' 
          }
        ];
        for (const campaign of initialCampaigns) {
          const id = Math.random().toString(36).substr(2, 9);
          await setDoc(doc(db, 'campaigns', id), { ...campaign, id, createdAt: new Date() });
        }
        const camps = await getDocs(collection(db, 'campaigns'));
        setCampaigns(camps.docs.map(d => ({ id: d.id, ...d.data() } as Campaign)));
      }

    } catch (error: any) {
      console.error('AdminPanel: Error loading data:', error);
      let message = 'Erro ao carregar dados do painel.';
      
      if (error.message?.includes('permission') || error.message?.includes('insufficient')) {
        message = 'Erro de permissão: Você não tem autorização para acessar estas coleções no Firestore.';
        if (isFallback) {
          message += ' (Modo Fallback ativo: O login de emergência não concede permissões reais no banco de dados. Use o Google Login para acesso total.)';
        }
      }
      
      setLoadError(message);
      showNotification(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadProducts = async () => {
    const data = await productService.getAllProducts();
    setProducts(data);
  };

  const loadCoupons = async () => {
    const data = await couponService.getAllCoupons();
    setCoupons(data);
  };

  const loadOrders = async () => {
    const data = await orderService.getAllOrders();
    setOrders(data);
  };

  const handleLogout = () => {
    logout();
    onClose();
  };

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [categoryFormData, setCategoryFormData] = useState({ name: '', description: '', slug: '', image: '', status: 'active' as const });
  const [brandFormData, setBrandFormData] = useState({ name: '', description: '', logo: '', status: 'active' as const });
  const [editingItem, setEditingItem] = useState<any>(null);

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (editingItem) {
        await setDoc(doc(db, 'categories', editingItem.id), { ...categoryFormData, updatedAt: new Date() }, { merge: true });
      } else {
        const id = Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, 'categories', id), { ...categoryFormData, id, createdAt: new Date(), updatedAt: new Date() });
      }
      setIsCategoryModalOpen(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'categories');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    confirm(
      'Excluir Categoria',
      'Tem certeza que deseja excluir esta categoria? Esta ação não pode ser desfeita.',
      async () => {
        try {
          await setDoc(doc(db, 'categories', id), { status: 'inactive' }, { merge: true });
          await loadData();
          showNotification('Categoria excluída com sucesso');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `categories/${id}`);
        }
      }
    );
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (editingItem) {
        await setDoc(doc(db, 'brands', editingItem.id), { ...brandFormData, updatedAt: new Date() }, { merge: true });
      } else {
        const id = Math.random().toString(36).substr(2, 9);
        const slug = brandFormData.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
        await setDoc(doc(db, 'brands', id), { ...brandFormData, id, slug, createdAt: new Date(), updatedAt: new Date() });
      }
      setIsBrandModalOpen(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'brands');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBrand = async (id: string) => {
    confirm(
      'Excluir Marca',
      'Tem certeza que deseja excluir esta marca? Esta ação não pode ser desfeita.',
      async () => {
        try {
          await setDoc(doc(db, 'brands', id), { status: 'inactive' }, { merge: true });
          await loadData();
          showNotification('Marca excluída com sucesso');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `brands/${id}`);
        }
      }
    );
  };

  const handleSaveSettings = async () => {
    try {
      setIsSaving(true);
      await setDoc(doc(db, 'settings', 'store'), { ...storeSettings, updatedAt: new Date() }, { merge: true });
      logActivity('Atualizou Configurações', 'Configurações da loja alteradas');
      showNotification('Configurações salvas com sucesso!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/store');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    confirm(
      'Excluir Produto',
      'Tem certeza que deseja excluir este produto? Esta ação não pode ser desfeita.',
      async () => {
        try {
          await productService.deleteProduct(id);
          logActivity('Excluiu Produto', `ID do Produto: ${id}`);
          await loadProducts();
          showNotification('Produto excluído com sucesso');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
        }
      }
    );
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price,
      promotionalPrice: product.promotionalPrice || 0,
      stock: product.stock || 0,
      sku: product.sku || '',
      image: product.image,
      secondaryImages: product.secondaryImages || [],
      shortDescription: product.shortDescription || '',
      fullDescription: product.fullDescription || '',
      status: product.status || 'active',
      featured: product.featured || false,
      isNew: product.isNew || false
    });
    setIsAddingProduct(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
      const downloadURL = await productService.uploadImage(file);
      setFormData({ ...formData, image: downloadURL });
      showNotification('Imagem principal carregada!');
    } catch (error) {
      console.error('Error uploading image:', error);
      showNotification('Erro ao carregar imagem', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSecondaryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsUploadingImage(true);
      const uploadPromises = Array.from(files).map(file => productService.uploadImage(file as File));
      const downloadURLs = await Promise.all(uploadPromises);
      
      setFormData(prev => ({
        ...prev,
        secondaryImages: [...(prev.secondaryImages || []), ...downloadURLs]
      }));
      
      showNotification(`${downloadURLs.length} imagem(ns) secundária(s) carregada(s)!`);
    } catch (error) {
      console.error('Error uploading secondary images:', error);
      showNotification('Erro ao carregar imagens secundárias', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const removeSecondaryImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      secondaryImages: prev.secondaryImages?.filter((_, i) => i !== index) || []
    }));
  };

  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
      const downloadURL = await productService.uploadImage(file);
      setCategoryFormData({ ...categoryFormData, image: downloadURL });
      showNotification('Imagem da categoria carregada!');
    } catch (error) {
      console.error('Error uploading category image:', error);
      showNotification('Erro ao carregar imagem', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleBrandLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
      const downloadURL = await productService.uploadImage(file);
      setBrandFormData({ ...brandFormData, logo: downloadURL });
      showNotification('Logo da marca carregada!');
    } catch (error) {
      console.error('Error uploading brand logo:', error);
      showNotification('Erro ao carregar logo', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, formData);
        logActivity('Editou Produto', `Produto: ${formData.name} (SKU: ${formData.sku})`);
        showNotification('Produto atualizado com sucesso!');
      } else {
        await productService.createProduct(formData);
        logActivity('Criou Produto', `Produto: ${formData.name} (SKU: ${formData.sku})`);
        showNotification('Produto criado com sucesso!');
      }
      await loadProducts();
      setIsAddingProduct(false);
      setEditingProduct(null);
      setFormData({
        name: '',
        brand: '',
        category: 'Perfume',
        price: 0,
        promotionalPrice: 0,
        stock: 0,
        sku: '',
        image: '',
        secondaryImages: [],
        shortDescription: '',
        fullDescription: '',
        status: 'active',
        featured: false,
        isNew: false,
        isBestSeller: false
      });
    } catch (error) {
      console.error('Error saving product:', error);
      showNotification('Erro ao salvar produto', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    confirm(
      'Excluir Cupom',
      'Tem certeza que deseja excluir este cupom?',
      async () => {
        try {
          await couponService.deleteCoupon(code);
          await loadCoupons();
          showNotification('Cupom excluído com sucesso');
        } catch (error) {
          console.error('Error deleting coupon:', error);
          showNotification('Erro ao excluir cupom', 'error');
        }
      }
    );
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      await orderService.updateOrderStatus(orderId, status);
      logActivity('Atualizou Pedido', `Pedido: ${orderId} para ${status}`);
      await loadOrders();
      showNotification('Status do pedido atualizado');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (editingCoupon) {
        await couponService.updateCoupon(editingCoupon.code, couponFormData);
        showNotification('Cupom atualizado com sucesso');
      } else {
        await couponService.createCoupon(couponFormData);
        showNotification('Cupom criado com sucesso');
      }
      await loadCoupons();
      setIsAddingCoupon(false);
      setEditingCoupon(null);
      setCouponFormData({
        code: '',
        discountType: 'percentage',
        value: 0
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'coupons');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    confirm(
      'Excluir Pedido',
      'Tem certeza que deseja excluir este pedido? Esta ação não pode ser desfeita.',
      async () => {
        try {
          await orderService.deleteOrder(orderId);
          await loadOrders();
          showNotification('Pedido excluído com sucesso');
        } catch (error) {
          console.error('Error deleting order:', error);
          showNotification('Erro ao excluir pedido', 'error');
        }
      }
    );
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const isPromoting = editingUser && editingUser.role === 'client' && userFormData.role === 'admin';
    
    if (isPromoting) {
      confirm(
        'Confirmar Promoção',
        `Tem certeza que deseja promover ${userFormData.name} a Administrador? Ele terá acesso às áreas selecionadas do painel administrativo.`,
        () => executeSaveUser(),
        'warning'
      );
    } else {
      executeSaveUser();
    }
  };

  const executeSaveUser = async () => {
    try {
      setIsSaving(true);
      const lowerEmail = userFormData.email.toLowerCase().trim();
      
      if (editingUser) {
        await setDoc(doc(db, 'users', editingUser.uid), { ...userFormData, updatedAt: new Date() }, { merge: true });
        
        // Sync with collaborator_invites if it's an admin
        if (userFormData.role === 'admin') {
          await setDoc(doc(db, 'collaborator_invites', lowerEmail), {
            email: lowerEmail,
            department: userFormData.department,
            jobTitle: userFormData.jobTitle,
            permissions: userFormData.permissions,
            status: userFormData.status || 'ativo',
            updatedAt: new Date()
          }, { merge: true });
        }
        
        logActivity('Editou Usuário', `Usuário: ${userFormData.email} (${userFormData.role})`);
        showNotification('Usuário atualizado com sucesso');
      } else {
        const id = Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, 'users', id), { 
          ...userFormData, 
          uid: id, 
          status: 'ativo',
          createdAt: new Date(), 
          updatedAt: new Date() 
        });
        
        // Sync with collaborator_invites if it's an admin
        if (userFormData.role === 'admin') {
          await setDoc(doc(db, 'collaborator_invites', lowerEmail), {
            email: lowerEmail,
            department: userFormData.department,
            jobTitle: userFormData.jobTitle,
            permissions: userFormData.permissions,
            status: 'adicionado',
            createdAt: new Date()
          });
        }
        
        logActivity('Criou Usuário', `Usuário: ${userFormData.email} (${userFormData.role})`);
        showNotification('Usuário criado com sucesso');
      }
      setIsAddingUser(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    confirm(
      'Excluir Usuário',
      'Tem certeza que deseja excluir este usuário permanentemente?',
      async () => {
        try {
          await deleteDoc(doc(db, 'users', uid));
          await loadData();
          showNotification('Usuário excluído com sucesso');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
        }
      }
    );
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (editingNote) {
        await setDoc(doc(db, 'notes', editingNote.id), { ...noteFormData, updatedAt: new Date() }, { merge: true });
        showNotification('Nota atualizada com sucesso');
      } else {
        const id = Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, 'notes', id), { ...noteFormData, id, createdAt: new Date() });
        showNotification('Nota criada com sucesso');
      }
      setIsAddingNote(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'notes');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    confirm(
      'Excluir Nota',
      'Tem certeza que deseja excluir esta nota olfativa?',
      async () => {
        try {
          await setDoc(doc(db, 'notes', id), { status: 'inactive' }, { merge: true });
          await loadData();
          showNotification('Nota excluída com sucesso');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `notes/${id}`);
        }
      }
    );
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      if (editingCampaign) {
        await setDoc(doc(db, 'campaigns', editingCampaign.id), { ...campaignFormData, updatedAt: new Date() }, { merge: true });
        showNotification('Campanha atualizada com sucesso');
      } else {
        const id = Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, 'campaigns', id), { ...campaignFormData, id, createdAt: new Date() });
        showNotification('Campanha criada com sucesso');
      }
      setIsAddingCampaign(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'campaigns');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    confirm(
      'Excluir Campanha',
      'Tem certeza que deseja excluir esta campanha de marketing?',
      async () => {
        try {
          await setDoc(doc(db, 'campaigns', id), { status: 'inactive' }, { merge: true });
          await loadData();
          showNotification('Campanha excluída com sucesso');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `campaigns/${id}`);
        }
      }
    );
  };

  const applyPriceMarkupToAll = async () => {
    confirm(
      'Aplicar Markup de 95%',
      'Isso aumentará o preço de TODOS os produtos em 95% (multiplicará por 1.95). Esta ação é irreversível em massa.',
      async () => {
        try {
          setIsSaving(true);
          const allProducts = await productService.getAllProducts();
          for (const product of allProducts) {
            const newPrice = Number((product.price * 1.95).toFixed(2));
            const newPromoPrice = product.promotionalPrice ? Number((product.promotionalPrice * 1.95).toFixed(2)) : undefined;
            await productService.updateProduct(product.id, { 
              price: newPrice,
              promotionalPrice: newPromoPrice
            });
          }
          await loadProducts();
          showNotification('Markup de 95% aplicado a todos os produtos!');
        } catch (error) {
          console.error('Error applying markup:', error);
          showNotification('Erro ao aplicar markup', 'error');
        } finally {
          setIsSaving(false);
        }
      },
      'warning'
    );
  };

  const renderDashboard = () => {
    const totalSales = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((acc, curr) => acc + curr.total, 0);
    
    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const activeProducts = products.filter(p => p.status === 'active').length;
    const activeCoupons = coupons.filter(c => c.status === 'active').length;

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Vendas Totais', value: `R$ ${totalSales.toFixed(2)}`, icon: ShoppingBag, color: 'text-accent' },
            { label: 'Pedidos Pendentes', value: pendingOrders.toString(), icon: Clock, color: 'text-yellow-400' },
            { label: 'Produtos Ativos', value: activeProducts.toString(), icon: Package, color: 'text-blue-400' },
            { label: 'Cupons Ativos', value: activeCoupons.toString(), icon: Tag, color: 'text-green-400' },
          ].map((stat, i) => (
            <div key={i} className="bg-white/5 border border-white/10 p-6 rounded-3xl">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 bg-white/5 rounded-2xl ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
              <div className="text-[10px] uppercase tracking-widest text-white/40 font-bold">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-4">
          <button 
            onClick={applyPriceMarkupToAll}
            disabled={isLoading || isSaving}
            className="text-[10px] uppercase tracking-widest text-yellow-400 hover:text-white transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <TrendingUp className="h-3 w-3" />
            Aplicar Markup 95% (Todos)
          </button>
          <button 
            onClick={loadData}
            disabled={isLoading}
            className="text-[10px] uppercase tracking-widest text-accent hover:text-white transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
            Sincronizar Dados & Semear Iniciais
          </button>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-sm uppercase tracking-widest font-medium">Pedidos Recentes</h3>
            <button onClick={() => setActiveTab('orders')} className="text-xs text-accent hover:underline">Ver todos</button>
          </div>
          <div className="divide-y divide-white/5">
            {orders.slice(0, 5).map((order) => (
              <div key={order.id} className="p-6 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 bg-white/5 rounded-full flex items-center justify-center">
                    <Package className="h-5 w-5 text-white/40" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">#{order.id.slice(0, 8)}</p>
                    <p className="text-xs text-white/40">{order.customerName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-white">R$ {order.total.toFixed(2)}</p>
                  <p className="text-[10px] uppercase tracking-widest text-accent">{order.status}</p>
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <p className="text-center text-white/40 py-8 font-light italic">Nenhum pedido recente.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const handleDuplicateProduct = async (id: string) => {
    try {
      setIsSaving(true);
      await productService.duplicateProduct(id);
      await loadProducts();
      showNotification('Produto duplicado com sucesso');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'products');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportProductsCSV = () => {
    const headers = ['ID', 'Nome', 'Marca', 'Categoria', 'Preço', 'Estoque', 'SKU', 'Status'];
    const csvRows = [
      headers.join(','),
      ...products.map(p => [
        p.id,
        `"${p.name}"`,
        `"${p.brand}"`,
        `"${p.category}"`,
        p.price,
        p.stock,
        p.sku,
        p.status
      ].join(','))
    ];
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `produtos_blacktie_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleGeneratePDFCatalog = async () => {
    // @ts-ignore
    const html2pdf = (await import('html2pdf.js')).default;
    
    const element = document.createElement('div');
    element.className = 'p-12 bg-white text-black font-sans';
    element.innerHTML = `
      <div style="text-align: center; margin-bottom: 40px; border-bottom: 2px solid #D4AF37; padding-bottom: 20px;">
        <h1 style="font-size: 32px; margin-bottom: 5px; letter-spacing: 5px;">BLACK TIE</h1>
        <p style="font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 2px;">Catálogo de Produtos - ${new Date().toLocaleDateString()}</p>
      </div>
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 30px;">
        ${products.filter(p => p.status === 'active').map(p => `
          <div style="border: 1px solid #eee; padding: 20px; border-radius: 15px; display: flex; flex-direction: column; align-items: center; text-align: center;">
            <img src="${p.image}" style="width: 150px; height: 150px; object-fit: contain; margin-bottom: 15px;" />
            <h3 style="font-size: 16px; margin: 0 0 5px 0;">${p.name}</h3>
            <p style="font-size: 12px; color: #999; margin: 0 0 10px 0;">${p.brand} | ${p.category}</p>
            <div style="font-size: 18px; font-weight: bold; color: #D4AF37;">
              ${p.promotionalPrice ? 
                `<span style="text-decoration: line-through; color: #ccc; font-size: 12px; margin-right: 10px;">R$ ${p.price.toFixed(2)}</span>R$ ${p.promotionalPrice.toFixed(2)}` : 
                `R$ ${p.price.toFixed(2)}`
              }
            </div>
          </div>
        `).join('')}
      </div>
      <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #eee; padding-top: 20px;">
        Gerado automaticamente por Black Tie Admin Panel
      </div>
    `;

    const opt = {
      margin: 10,
      filename: `catalogo_blacktie_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };

    html2pdf().from(element).set(opt).save();
  };

  const renderProducts = () => {
    const filteredProducts = (products || []).filter(p => {
      const name = p.name || '';
      const brand = p.brand || '';
      const sku = p.sku || '';
      const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = filterCategory === 'all' || p.category === filterCategory;
      return matchesSearch && matchesCategory;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="text-xl font-light tracking-wider">GERENCIAR PRODUTOS</h3>
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none md:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
              <input
                type="text"
                placeholder="Buscar por nome, marca ou SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-2 pl-12 pr-4 text-sm text-white focus:outline-none focus:border-accent transition-all"
              />
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-2xl py-2 px-4 text-sm text-white focus:outline-none focus:border-accent transition-all appearance-none"
            >
              <option value="all">Todas Categorias</option>
              {categories.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <button 
              onClick={handleGeneratePDFCatalog}
              className="bg-white/5 border border-white/10 text-white px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-white/10 transition-all"
            >
              <FileDown className="h-4 w-4" />
              Catálogo PDF
            </button>
            <button 
              onClick={handleExportProductsCSV}
              className="bg-white/5 border border-white/10 text-white px-4 py-2 rounded-2xl text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-white/10 transition-all"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </button>
            <button 
              onClick={() => {
                setEditingProduct(null);
                setFormData({
                  name: '',
                  brand: '',
                  category: 'Perfume',
                  shortDescription: '',
                  fullDescription: '',
                  price: 0,
                  promotionalPrice: 0,
                  stock: 0,
                  sku: '',
                  image: '',
                  secondaryImages: [],
                  status: 'active',
                  featured: false,
                  isNew: false,
                  isBestSeller: false
                });
                setIsAddingProduct(true);
              }}
              className="bg-accent text-black px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-accent/90 transition-all"
            >
              <Plus className="h-4 w-4" />
              Novo Produto
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-24">
            <div className="h-12 w-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-widest text-white/40">
                    <th className="px-6 py-4 font-medium">Produto</th>
                    <th className="px-6 py-4 font-medium">Categoria</th>
                    <th className="px-6 py-4 font-medium">Preço</th>
                    <th className="px-6 py-4 font-medium">Estoque</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 font-medium text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <img src={product.image || undefined} alt={product.name} className="h-10 w-10 rounded-lg object-cover bg-black" />
                          <div>
                            <p className="text-sm font-medium text-white">{product.name}</p>
                            <p className="text-[10px] uppercase tracking-widest text-white/40">SKU: {product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-white/60">{product.category}</td>
                      <td className="px-6 py-4 text-sm text-white">
                        {product.promotionalPrice && product.promotionalPrice > 0 ? (
                          <div className="flex flex-col">
                            <span className="text-accent">R$ {product.promotionalPrice.toFixed(2)}</span>
                            <span className="text-[10px] line-through text-white/20">R$ {product.price.toFixed(2)}</span>
                          </div>
                        ) : (
                          <span>R$ {product.price.toFixed(2)}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm ${product.stock <= 5 ? 'text-red-400 font-bold' : 'text-white/60'}`}>
                          {product.stock} un
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={async () => {
                              try {
                                const newStatus = product.status === 'active' ? 'inactive' : 'active';
                                await productService.updateProduct(product.id, { status: newStatus });
                                await loadProducts();
                                showNotification(`Produto ${newStatus === 'active' ? 'ativado' : 'desativado'}`);
                              } catch (error) {
                                showNotification('Erro ao alterar status', 'error');
                              }
                            }}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${
                              product.status === 'active' ? 'bg-green-500' : 'bg-zinc-700'
                            }`}
                          >
                            <motion.span
                              animate={{ x: product.status === 'active' ? 18 : 3 }}
                              initial={false}
                              className="inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform shadow-sm"
                            />
                          </button>
                          <span className={`text-[10px] font-bold uppercase tracking-widest ${product.status === 'active' ? 'text-green-400' : 'text-zinc-500'}`}>
                            {product.status === 'active' ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleDuplicateProduct(product.id)}
                            title="Duplicar"
                            className="p-2 text-white/40 hover:text-accent transition-colors"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => handleEditProduct(product)}
                            title="Editar"
                            className="p-2 text-white/40 hover:text-white transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteProduct(product.id)}
                            title="Excluir"
                            className="p-2 text-white/40 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* Product Form Modal */}
      <AnimatePresence>
        {isAddingProduct && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingProduct(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-white/10 flex justify-between items-center bg-zinc-950">
                <h3 className="text-xl font-light tracking-wider">
                  {editingProduct ? 'EDITAR PRODUTO' : 'NOVO PRODUTO'}
                </h3>
                <button 
                  onClick={() => setIsAddingProduct(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="h-6 w-6 text-white/40" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome do Produto</label>
                    <input
                      required
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      placeholder="Ex: Body Splash La Belle"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Marca</label>
                    <select
                      required
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all appearance-none"
                    >
                      <option value="">Selecionar Marca</option>
                      {brands.map(b => (
                        <option key={b.id} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Categoria</label>
                    <select
                      required
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all appearance-none"
                    >
                      <option value="">Selecionar Categoria</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">SKU (Código Único)</label>
                    <input
                      required
                      type="text"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      placeholder="Ex: PERF-001"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Preço Original (R$)</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Preço Promo (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.promotionalPrice}
                      onChange={(e) => setFormData({ ...formData, promotionalPrice: parseFloat(e.target.value) })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Estoque</label>
                    <input
                      required
                      type="number"
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Imagem do Produto</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative">
                      <input
                        required
                        type="url"
                        value={formData.image}
                        onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 pl-12 text-sm text-white focus:outline-none focus:border-accent transition-all"
                        placeholder="URL da imagem..."
                      />
                      <ImageIcon className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                    </div>
                    <div className="relative">
                      <label className="flex items-center justify-center gap-2 w-full bg-white/5 border border-white/10 border-dashed rounded-2xl py-3 px-6 text-sm text-white/60 hover:text-white hover:border-accent transition-all cursor-pointer">
                        {isUploadingImage ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        <span>{isUploadingImage ? 'Carregando...' : 'Fazer Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          disabled={isUploadingImage}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Imagens Secundárias</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {formData.secondaryImages?.map((img, idx) => (
                      <div key={idx} className="relative group aspect-square rounded-2xl overflow-hidden border border-white/10">
                        <img src={img} alt={`Secundária ${idx}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeSecondaryImage(idx)}
                          className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <label className="flex flex-col items-center justify-center gap-2 aspect-square bg-white/5 border border-white/10 border-dashed rounded-2xl text-white/40 hover:text-white hover:border-accent transition-all cursor-pointer">
                      <Plus className="h-6 w-6" />
                      <span className="text-[10px] uppercase tracking-widest">Adicionar</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleSecondaryImageUpload}
                        className="hidden"
                        disabled={isUploadingImage}
                      />
                    </label>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Descrição Curta</label>
                  <input
                    type="text"
                    value={formData.shortDescription}
                    onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    placeholder="Breve resumo do produto..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Descrição Completa</label>
                  <textarea
                    value={formData.fullDescription}
                    onChange={(e) => setFormData({ ...formData, fullDescription: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all h-32 resize-none"
                    placeholder="Descreva as notas e características detalhadas..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Status</label>
                    <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl py-3 px-6 h-[50px]">
                      <span className={`text-sm font-medium transition-colors ${formData.status === 'active' ? 'text-green-400' : 'text-white/40'}`}>
                        {formData.status === 'active' ? 'Ativo' : 'Inativo'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, status: formData.status === 'active' ? 'inactive' : 'active' })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          formData.status === 'active' ? 'bg-green-500' : 'bg-zinc-700'
                        }`}
                      >
                        <motion.span
                          animate={{ x: formData.status === 'active' ? 22 : 4 }}
                          initial={false}
                          className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm"
                        />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 pt-8">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={formData.featured}
                        onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                        className="hidden"
                      />
                      <div className={`h-5 w-5 rounded border transition-all flex items-center justify-center ${formData.featured ? 'bg-accent border-accent' : 'border-white/20 group-hover:border-white/40'}`}>
                        {formData.featured && <CheckCircle2 className="h-3 w-3 text-black" />}
                      </div>
                      <span className="text-xs uppercase tracking-widest text-white/60">Destaque</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={formData.isNew}
                        onChange={(e) => setFormData({ ...formData, isNew: e.target.checked })}
                        className="hidden"
                      />
                      <div className={`h-5 w-5 rounded border transition-all flex items-center justify-center ${formData.isNew ? 'bg-accent border-accent' : 'border-white/20 group-hover:border-white/40'}`}>
                        {formData.isNew && <CheckCircle2 className="h-3 w-3 text-black" />}
                      </div>
                      <span className="text-xs uppercase tracking-widest text-white/60">Lançamento</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddingProduct(false)}
                    className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>
                  <button
                    disabled={isSaving}
                    type="submit"
                    className="w-full bg-accent text-black py-4 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs hover:bg-accent/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSaving ? (
                      <div className="h-4 w-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        {editingProduct ? 'Salvar Alterações' : 'Criar Produto'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

  const renderCoupons = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-light tracking-wider">GERENCIAR CUPONS</h3>
        <button 
          onClick={() => {
            setEditingCoupon(null);
            setCouponFormData({
              code: '',
              discountType: 'percentage',
              value: 0
            });
            setIsAddingCoupon(true);
          }}
          className="bg-accent text-black px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-accent/90 transition-all"
        >
          <Plus className="h-4 w-4" />
          Novo Cupom
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="h-12 w-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-white/40 text-sm animate-pulse uppercase tracking-widest">Carregando Promoções...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(coupons || []).map((coupon) => (
            <div key={coupon.code} className="bg-white/5 border border-white/10 p-6 rounded-3xl relative group">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-accent/10 rounded-2xl">
                  <Tag className="h-6 w-6 text-accent" />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => {
                      setEditingCoupon(coupon);
                      setCouponFormData(coupon);
                      setIsAddingCoupon(true);
                    }}
                    className="p-2 text-white/40 hover:text-white transition-colors"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={() => handleDeleteCoupon(coupon.code)}
                    className="p-2 text-white/40 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-lg font-bold text-white">{coupon.code}</h4>
                <button
                  onClick={async () => {
                    try {
                      const newStatus = (coupon.status || 'active') === 'active' ? 'inactive' : 'active';
                      await couponService.updateCoupon(coupon.code, { ...coupon, status: newStatus });
                      await loadData();
                      showNotification(`Cupom ${newStatus === 'active' ? 'ativado' : 'desativado'}`);
                    } catch (error) {
                      showNotification('Erro ao alterar status', 'error');
                    }
                  }}
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${
                    (coupon.status || 'active') === 'active' ? 'bg-green-500' : 'bg-zinc-700'
                  }`}
                >
                  <motion.span
                    animate={{ x: (coupon.status || 'active') === 'active' ? 14 : 2 }}
                    initial={false}
                    className="inline-block h-3 w-3 transform rounded-full bg-white transition-transform shadow-sm"
                  />
                </button>
              </div>
              <p className="text-xs text-white/40 uppercase tracking-widest">
                {coupon.discountType === 'percentage' ? `${coupon.value}% de desconto` : `R$ ${(coupon.value || 0).toFixed(2)} de desconto`}
              </p>
            </div>
          ))}
          {(!coupons || coupons.length === 0) && (
            <div className="col-span-full py-12 text-center text-white/20 italic border border-dashed border-white/10 rounded-3xl">
              Nenhum cupom encontrado.
            </div>
          )}
        </div>
      )}

      {/* Coupon Form Modal */}
      <AnimatePresence>
        {isAddingCoupon && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingCoupon(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-white/10 flex justify-between items-center bg-zinc-950">
                <h3 className="text-xl font-light tracking-wider">
                  {editingCoupon ? 'EDITAR CUPOM' : 'NOVO CUPOM'}
                </h3>
                <button 
                  onClick={() => setIsAddingCoupon(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="h-6 w-6 text-white/40" />
                </button>
              </div>

              <form onSubmit={handleSaveCoupon} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Código do Cupom</label>
                  <input
                    required
                    disabled={!!editingCoupon}
                    type="text"
                    value={couponFormData.code}
                    onChange={(e) => setCouponFormData({ ...couponFormData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                    placeholder="Ex: PROMO10"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Tipo de Desconto</label>
                  <select
                    value={couponFormData.discountType}
                    onChange={(e) => setCouponFormData({ ...couponFormData, discountType: e.target.value as any })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all appearance-none"
                  >
                    <option value="percentage">Porcentagem (%)</option>
                    <option value="fixed">Valor Fixo (R$)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">
                    {couponFormData.discountType === 'percentage' ? 'Porcentagem (%)' : 'Valor (R$)'}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={couponFormData.value}
                    onChange={(e) => setCouponFormData({ ...couponFormData, value: parseFloat(e.target.value) })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Status</label>
                  <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl py-3 px-6 h-[50px]">
                    <span className={`text-sm font-medium transition-colors ${couponFormData.status === 'active' ? 'text-accent' : 'text-white/40'}`}>
                      {couponFormData.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCouponFormData({ ...couponFormData, status: couponFormData.status === 'active' ? 'inactive' : 'active' })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        couponFormData.status === 'active' ? 'bg-accent' : 'bg-zinc-700'
                      }`}
                    >
                      <motion.span
                        animate={{ x: couponFormData.status === 'active' ? 22 : 4 }}
                        initial={false}
                        className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm"
                      />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsAddingCoupon(false)} 
                    className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>
                  <button
                    disabled={isSaving}
                    type="submit"
                    className="w-full bg-accent text-black py-4 rounded-2xl font-bold uppercase tracking-[0.2em] text-xs hover:bg-accent/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <div className="h-4 w-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        {editingCoupon ? 'Salvar Alterações' : 'Criar Cupom'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderOrders = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-light tracking-wider">GERENCIAR PEDIDOS</h3>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-24">
          <div className="h-12 w-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">ID Pedido</th>
                  <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Cliente</th>
                  <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Total</th>
                  <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Status</th>
                  <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(orders || []).map((order) => (
                  <tr key={order.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-xs font-mono text-white/60">#{order.id.slice(0, 8)}</td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-white">{order.customerName}</div>
                      <div className="text-xs text-white/40">{order.customerEmail}</div>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-accent">R$ {order.total.toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <select
                        value={order.status}
                        onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as any)}
                        className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/5 border border-white/10 focus:outline-none focus:border-accent transition-all
                          ${order.status === 'delivered' ? 'text-green-400' : 
                            order.status === 'cancelled' ? 'text-red-400' : 
                            order.status === 'shipped' ? 'text-blue-400' : 
                            order.status === 'generating_label' ? 'text-purple-400' : 'text-yellow-400'}`}
                      >
                        <option value="pending">Pendente</option>
                        <option value="processing">Processando</option>
                        <option value="generating_label">Gerar Etiqueta</option>
                        <option value="shipped">Enviado</option>
                        <option value="delivered">Entregue</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setSelectedOrder(order)}
                          className="p-2 text-white/40 hover:text-white transition-colors"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteOrder(order.id)}
                          className="p-2 text-white/40 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-white/10 flex justify-between items-center bg-zinc-950">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setSelectedOrder(null)}
                    className="flex items-center gap-2 text-white/40 hover:text-white transition-all group"
                  >
                    <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Voltar</span>
                  </button>
                  <h3 className="text-xl font-light tracking-wider">DETALHES DO PEDIDO #{selectedOrder.id.slice(0, 8)}</h3>
                </div>
                <button 
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="h-6 w-6 text-white/40" />
                </button>
              </div>

              <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-accent">Informações do Cliente</h4>
                    <div className="space-y-2">
                      <p className="text-sm text-white">{selectedOrder.customerName}</p>
                      <p className="text-sm text-white/60">{selectedOrder.customerEmail}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-accent">Endereço de Entrega</h4>
                    <div className="space-y-2 text-sm text-white/60">
                      <p>{selectedOrder.address.street}</p>
                      <p>{selectedOrder.address.city}, {selectedOrder.address.state}</p>
                      <p>CEP: {selectedOrder.address.zip}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-accent">Itens do Pedido</h4>
                  <div className="space-y-4">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl">
                        <img 
                          src={item.image || undefined} 
                          alt={item.name} 
                          className="h-16 w-16 object-cover rounded-xl"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1">
                          <h5 className="text-sm font-bold text-white">{item.name}</h5>
                          <p className="text-xs text-white/40">{item.quantity}x R$ {item.price.toFixed(2)}</p>
                        </div>
                        <div className="text-sm font-bold text-white">
                          R$ {(item.price * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                  <div className="text-xs font-bold uppercase tracking-widest text-white/40">Total do Pedido</div>
                  <div className="text-2xl font-bold text-accent">R$ {selectedOrder.total.toFixed(2)}</div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderCategories = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-light tracking-wider uppercase">Categorias</h3>
        <button 
          onClick={() => {
            setEditingItem(null);
            setCategoryFormData({ name: '', description: '', slug: '', image: '', status: 'active' });
            setIsCategoryModalOpen(true);
          }}
          className="bg-accent text-black px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-accent/90 transition-all"
        >
          <Plus className="h-4 w-4" />
          Nova Categoria
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(categories || []).map((category) => (
          <div key={category.id} className="bg-white/5 border border-white/10 p-6 rounded-3xl relative group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-accent/10 rounded-2xl">
                <Layers className="h-6 w-6 text-accent" />
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => {
                    setEditingItem(category);
                    setCategoryFormData({
                      name: category.name,
                      description: category.description || '',
                      slug: category.slug,
                      image: category.image || '',
                      status: category.status
                    });
                    setIsCategoryModalOpen(true);
                  }}
                  className="p-2 text-white/40 hover:text-white transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => handleDeleteCategory(category.id)}
                  className="p-2 text-white/40 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <h4 className="text-lg font-bold text-white mb-1">{category.name}</h4>
            <p className="text-xs text-white/40 uppercase tracking-widest mb-4">{category.slug}</p>
            <div className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
              category.status === 'active' ? 'bg-green-500/10 text-green-500' : 'bg-white/10 text-white/40'
            }`}>
              {category.status === 'active' ? 'Ativo' : 'Inativo'}
            </div>
          </div>
        ))}
      </div>

      {/* Category Modal */}
      <AnimatePresence>
        {isCategoryModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCategoryModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-white/10 flex justify-between items-center bg-zinc-950">
                <h3 className="text-xl font-light tracking-wider uppercase">
                  {editingItem ? 'Editar Categoria' : 'Nova Categoria'}
                </h3>
                <button onClick={() => setIsCategoryModalOpen(false)} className="text-white/40 hover:text-white">
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSaveCategory} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome</label>
                  <input
                    required
                    type="text"
                    value={categoryFormData.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
                      setCategoryFormData({ ...categoryFormData, name, slug });
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Slug (URL)</label>
                  <input
                    required
                    type="text"
                    value={categoryFormData.slug}
                    onChange={(e) => setCategoryFormData({ ...categoryFormData, slug: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Imagem da Categoria</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative">
                      <input
                        type="url"
                        value={categoryFormData.image}
                        onChange={(e) => setCategoryFormData({ ...categoryFormData, image: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 pl-12 text-sm text-white focus:outline-none focus:border-accent transition-all"
                        placeholder="URL da imagem..."
                      />
                      <ImageIcon className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                    </div>
                    <div className="relative">
                      <label className="flex items-center justify-center gap-2 w-full bg-white/5 border border-white/10 border-dashed rounded-2xl py-3 px-6 text-sm text-white/60 hover:text-white hover:border-accent transition-all cursor-pointer">
                        {isUploadingImage ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        <span>{isUploadingImage ? 'Carregando...' : 'Fazer Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCategoryImageUpload}
                          className="hidden"
                          disabled={isUploadingImage}
                        />
                      </label>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Descrição</label>
                  <textarea
                    value={categoryFormData.description}
                    onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all h-24 resize-none"
                    placeholder="Descrição da categoria..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Status</label>
                  <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl py-3 px-6 h-[50px]">
                    <span className={`text-sm font-medium transition-colors ${categoryFormData.status === 'active' ? 'text-accent' : 'text-white/40'}`}>
                      {categoryFormData.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCategoryFormData({ ...categoryFormData, status: categoryFormData.status === 'active' ? 'inactive' : 'active' })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        categoryFormData.status === 'active' ? 'bg-accent' : 'bg-zinc-700'
                      }`}
                    >
                      <motion.span
                        animate={{ x: categoryFormData.status === 'active' ? 22 : 4 }}
                        initial={false}
                        className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm"
                      />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsCategoryModalOpen(false)} 
                    className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>
                  <button type="submit" className="w-full bg-accent text-black py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-accent/90 transition-all">
                    {editingItem ? 'Salvar' : 'Criar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  const renderBrands = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-light tracking-wider uppercase">Marcas</h3>
        <button 
          onClick={() => {
            setEditingItem(null);
            setBrandFormData({ name: '', description: '', logo: '', status: 'active' });
            setIsBrandModalOpen(true);
          }}
          className="bg-accent text-black px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-accent/90 transition-all"
        >
          <Plus className="h-4 w-4" />
          Nova Marca
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {(brands || []).map((brand) => (
          <div key={brand.id} className="bg-white/5 border border-white/10 p-6 rounded-3xl relative group text-center">
            <div className="flex justify-end absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => {
                  setEditingItem(brand);
                  setBrandFormData(brand);
                  setIsBrandModalOpen(true);
                }}
                className="p-2 text-white/40 hover:text-white transition-colors"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button 
                onClick={() => handleDeleteBrand(brand.id)}
                className="p-2 text-white/40 hover:text-red-400 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="h-20 w-20 mx-auto bg-white/5 rounded-2xl flex items-center justify-center mb-4 overflow-hidden">
              {brand.logo ? (
                <img src={brand.logo || undefined} alt={brand.name} className="h-full w-full object-contain" referrerPolicy="no-referrer" />
              ) : (
                <Briefcase className="h-8 w-8 text-white/20" />
              )}
            </div>
            <h4 className="text-lg font-bold text-white mb-1">{brand.name}</h4>
            <div className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
              brand.status === 'active' ? 'bg-green-500/10 text-green-500' : 'bg-white/10 text-white/40'
            }`}>
              {brand.status === 'active' ? 'Ativo' : 'Inativo'}
            </div>
          </div>
        ))}
      </div>

      {/* Brand Modal */}
      <AnimatePresence>
        {isBrandModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBrandModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-white/10 flex justify-between items-center bg-zinc-950">
                <h3 className="text-xl font-light tracking-wider uppercase">
                  {editingItem ? 'Editar Marca' : 'Nova Marca'}
                </h3>
                <button onClick={() => setIsBrandModalOpen(false)} className="text-white/40 hover:text-white">
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSaveBrand} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome da Marca</label>
                  <input
                    required
                    type="text"
                    value={brandFormData.name}
                    onChange={(e) => setBrandFormData({ ...brandFormData, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Logo da Marca</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative">
                      <input
                        type="url"
                        value={brandFormData.logo}
                        onChange={(e) => setBrandFormData({ ...brandFormData, logo: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 pl-12 text-sm text-white focus:outline-none focus:border-accent transition-all"
                        placeholder="URL do logo..."
                      />
                      <ImageIcon className="absolute left-4 top-3.5 h-4 w-4 text-white/20" />
                    </div>
                    <div className="relative">
                      <label className="flex items-center justify-center gap-2 w-full bg-white/5 border border-white/10 border-dashed rounded-2xl py-3 px-6 text-sm text-white/60 hover:text-white hover:border-accent transition-all cursor-pointer">
                        {isUploadingImage ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        <span>{isUploadingImage ? 'Carregando...' : 'Fazer Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleBrandLogoUpload}
                          className="hidden"
                          disabled={isUploadingImage}
                        />
                      </label>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Descrição</label>
                  <textarea
                    value={brandFormData.description}
                    onChange={(e) => setBrandFormData({ ...brandFormData, description: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all h-24 resize-none"
                    placeholder="Descrição da marca..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Status</label>
                  <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl py-3 px-6 h-[50px]">
                    <span className={`text-sm font-medium transition-colors ${brandFormData.status === 'active' ? 'text-accent' : 'text-white/40'}`}>
                      {brandFormData.status === 'active' ? 'Ativo' : 'Inativo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBrandFormData({ ...brandFormData, status: brandFormData.status === 'active' ? 'inactive' : 'active' })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        brandFormData.status === 'active' ? 'bg-accent' : 'bg-zinc-700'
                      }`}
                    >
                      <motion.span
                        animate={{ x: brandFormData.status === 'active' ? 22 : 4 }}
                        initial={false}
                        className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm"
                      />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsBrandModalOpen(false)} 
                    className="w-full bg-white/5 text-white py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>
                  <button type="submit" className="w-full bg-accent text-black py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-accent/90 transition-all">
                    {editingItem ? 'Salvar' : 'Criar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  const handleSendReminder = async (email: string) => {
    try {
      setIsSaving(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      showNotification(`Lembrete enviado com sucesso para ${email}`);
    } catch (error) {
      console.error('Error sending reminder:', error);
      showNotification('Erro ao enviar lembrete', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const renderAbandonedCarts = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-light tracking-wider uppercase">Carrinhos Abandonados</h3>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Data</th>
              <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Cliente</th>
              <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Itens</th>
              <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Total</th>
              <th className="px-6 py-4 text-[10px] uppercase tracking-widest text-white/40">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {(abandonedCarts || []).map((cart) => (
              <tr key={cart.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 text-xs text-white/60">
                  {new Date(cart.createdAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-sm text-white font-medium">{cart.email}</td>
                <td className="px-6 py-4 text-sm text-white/60">{cart.items.length} itens</td>
                <td className="px-6 py-4 text-sm font-bold text-accent">R$ {cart.total.toFixed(2)}</td>
                <td className="px-6 py-4">
                  <button 
                    onClick={() => handleSendReminder(cart.email)}
                    className="text-accent hover:underline text-xs font-bold uppercase tracking-widest"
                  >
                    Enviar Lembrete
                  </button>
                </td>
              </tr>
            ))}
            {abandonedCarts.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-white/20 italic">
                  Nenhum carrinho abandonado encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAdmins = () => {
    const activeAdmins = customers.filter(c => c.role === 'admin');
    
    // Merge active admins with invites
    const mergedCollaborators = [...activeAdmins.map(admin => ({
      ...admin,
      id: admin.uid,
      type: 'active'
    }))];

    collaboratorInvites.forEach(invite => {
      const alreadyActive = activeAdmins.find(a => a.email?.toLowerCase() === invite.email?.toLowerCase());
      if (!alreadyActive) {
        mergedCollaborators.push({
          ...invite,
          uid: invite.email, // Use email as temporary UID for the list
          name: invite.email.split('@')[0],
          displayName: invite.email.split('@')[0],
          type: 'invite',
          status: invite.status || 'adicionado'
        } as any);
      }
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <h3 className="text-xl font-light tracking-wider uppercase">Colaboradores</h3>
            <button 
              onClick={() => loadData()}
              className="p-2 text-white/40 hover:text-white transition-all rounded-full hover:bg-white/5"
              title="Atualizar Lista"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <button 
            onClick={() => setIsAddingCollaborator(true)}
            className="w-full sm:w-auto bg-accent text-black px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-accent/90 transition-all flex items-center justify-center gap-2"
          >
            <UserPlus className="h-4 w-4" />
            Novo Colaborador
          </button>
        </div>

        {/* Desktop View */}
        <div className="hidden lg:block bg-zinc-900/50 border border-white/10 rounded-3xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Colaborador</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">E-mail</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Status</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Permissões</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {mergedCollaborators.map(admin => (
                <tr key={admin.uid} className="hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold">
                        {(admin.name || admin.displayName)?.charAt(0).toUpperCase() || 'A'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{admin.name || admin.displayName || 'Sem Nome'}</p>
                        {(admin.department || admin.jobTitle) && (
                          <p className="text-[10px] text-white/40 uppercase tracking-widest">
                            {admin.department}{admin.department && admin.jobTitle ? ' • ' : ''}{admin.jobTitle}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-sm text-white/60">{admin.email}</td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={async () => {
                          const newStatus = admin.status === 'pausado' ? 'ativo' : 'pausado';
                          try {
                            setIsSaving(true);
                            if (admin.type === 'active') {
                              await setDoc(doc(db, 'users', admin.uid), { status: newStatus }, { merge: true });
                            }
                            await setDoc(doc(db, 'collaborator_invites', admin.email.toLowerCase()), { status: newStatus }, { merge: true });
                            await loadData();
                            logActivity('Alterou Status', `Colaborador: ${admin.email} para ${newStatus}`);
                            showNotification(`Colaborador ${newStatus === 'pausado' ? 'pausado' : 'reativado'} com sucesso!`);
                          } catch (error) {
                            showNotification('Erro ao alterar status', 'error');
                          } finally {
                            setIsSaving(false);
                          }
                        }}
                        className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none ${
                          admin.status === 'pausado' ? 'bg-white/10' : 'bg-accent'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                            admin.status === 'pausado' ? 'translate-x-1' : 'translate-x-6'
                          }`}
                        />
                      </button>
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${
                        admin.status === 'adicionado' 
                          ? 'text-blue-500' 
                          : admin.status === 'pausado'
                          ? 'text-red-500'
                          : 'text-green-500'
                      }`}>
                        {admin.status === 'adicionado' ? 'Adicionado' : 
                         admin.status === 'pausado' ? 'Pausado' : 'Ativo'}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-wrap gap-1 max-w-[300px]">
                      {!admin.permissions ? (
                        <span className="px-2 py-0.5 bg-accent/10 text-accent text-[8px] font-bold uppercase tracking-widest rounded-full border border-accent/20">Acesso Total</span>
                      ) : (
                        Object.entries(admin.permissions).filter(([_, v]) => v).map(([k]) => (
                          <span key={k} className="px-2 py-0.5 bg-white/5 text-white/40 text-[8px] font-bold uppercase tracking-widest rounded-full border border-white/10">
                            {k === 'dashboard' ? 'Painel' : 
                             k === 'products' ? 'Produtos' : 
                             k === 'inventory' ? 'Estoque' : 
                             k === 'categories' ? 'Categorias' : 
                             k === 'brands' ? 'Marcas' : 
                             k === 'notes' ? 'Notas' : 
                             k === 'customers' ? 'Clientes' : 
                             k === 'admins' ? 'Admins' : 
                             k === 'coupons' ? 'Cupons' : 
                             k === 'orders' ? 'Pedidos' : 
                             k === 'abandoned' ? 'Carrinhos' : 
                             k === 'marketing' ? 'Marketing' : 
                             k === 'reports' ? 'Relatórios' : 
                             k === 'settings' ? 'Configurações' : k}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2">
                      {isMainAdmin && (
                        <>
                          <button 
                            onClick={() => {
                              const logs = activityLogs.filter(log => log.userEmail === admin.email);
                              setSelectedCollaboratorLogs(logs);
                              setIsViewingHistory(true);
                            }}
                            title="Histórico"
                            className="p-2 text-white/40 hover:text-accent transition-all rounded-lg hover:bg-white/5"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setEditingUser(admin);
                              setUserFormData({
                                name: admin.name || admin.displayName || '',
                                email: admin.email || '',
                                whatsapp: admin.whatsapp || admin.phone || '',
                                role: admin.role || 'admin',
                                department: admin.department || '',
                                jobTitle: admin.jobTitle || '',
                                permissions: admin.permissions || {
                                  dashboard: true,
                                  products: true,
                                  inventory: true,
                                  categories: true,
                                  brands: true,
                                  notes: true,
                                  customers: true,
                                  admins: false,
                                  coupons: true,
                                  orders: true,
                                  abandoned: true,
                                  marketing: true,
                                  reports: true,
                                  settings: false,
                                },
                                loyaltyPoints: admin.loyaltyPoints || 0,
                                loyaltyTier: admin.loyaltyTier || 'bronze'
                              });
                              setIsViewingUser(true);
                            }}
                            title="Visualizar"
                            className="p-2 text-white/40 hover:text-white transition-all rounded-lg hover:bg-white/5"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => {
                              setEditingUser(admin);
                              setUserFormData({
                                name: admin.name || admin.displayName || '',
                                email: admin.email || '',
                                whatsapp: admin.whatsapp || admin.phone || '',
                                role: admin.role || 'admin',
                                department: admin.department || '',
                                jobTitle: admin.jobTitle || '',
                                permissions: admin.permissions || {
                                  dashboard: true,
                                  products: true,
                                  inventory: true,
                                  categories: true,
                                  brands: true,
                                  notes: true,
                                  customers: true,
                                  admins: false,
                                  coupons: true,
                                  orders: true,
                                  abandoned: true,
                                  marketing: true,
                                  reports: true,
                                  settings: false,
                                },
                                loyaltyPoints: admin.loyaltyPoints || 0,
                                loyaltyTier: admin.loyaltyTier || 'bronze'
                              });
                              setIsViewingUser(false);
                              setIsAddingUser(true);
                            }}
                            title="Editar"
                            className="p-2 text-white/40 hover:text-white transition-all rounded-lg hover:bg-white/5"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={async () => {
                              if (window.confirm(`Deseja remover permanentemente o colaborador ${admin.email}?`)) {
                                try {
                                  setIsSaving(true);
                                  if (admin.type === 'active') {
                                    await deleteDoc(doc(db, 'users', admin.uid));
                                  }
                                  await deleteDoc(doc(db, 'collaborator_invites', admin.email.toLowerCase()));
                                  await loadData();
                                  showNotification('Colaborador removido com sucesso!');
                                } catch (error) {
                                  showNotification('Erro ao remover colaborador', 'error');
                                } finally {
                                  setIsSaving(false);
                                }
                              }
                            }}
                            title="Excluir"
                            className="p-2 text-white/40 hover:text-red-400 transition-all rounded-lg hover:bg-white/5"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile View (Cards) */}
        <div className="lg:hidden space-y-4">
          {mergedCollaborators.map(admin => (
            <div key={admin.uid} className="bg-zinc-900/50 border border-white/10 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center text-accent font-bold text-lg">
                    {(admin.name || admin.displayName)?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <div>
                    <p className="text-base font-medium text-white">{admin.name || admin.displayName || 'Sem Nome'}</p>
                    <p className="text-xs text-white/40">{admin.email}</p>
                    {(admin.department || admin.jobTitle) && (
                      <p className="text-[10px] text-accent uppercase tracking-widest mt-1">
                        {admin.department}{admin.department && admin.jobTitle ? ' • ' : ''}{admin.jobTitle}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={async () => {
                      const newStatus = admin.status === 'pausado' ? 'ativo' : 'pausado';
                      try {
                        setIsSaving(true);
                        if (admin.type === 'active') {
                          await setDoc(doc(db, 'users', admin.uid), { status: newStatus }, { merge: true });
                        }
                        await setDoc(doc(db, 'collaborator_invites', admin.email.toLowerCase()), { status: newStatus }, { merge: true });
                        await loadData();
                        logActivity('Alterou Status', `Colaborador: ${admin.email} para ${newStatus}`);
                        showNotification(`Colaborador ${newStatus === 'pausado' ? 'pausado' : 'reativado'} com sucesso!`);
                      } catch (error) {
                        showNotification('Erro ao alterar status', 'error');
                      } finally {
                        setIsSaving(false);
                      }
                    }}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none ${
                      admin.status === 'pausado' ? 'bg-white/10' : 'bg-accent'
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                        admin.status === 'pausado' ? 'translate-x-1' : 'translate-x-6'
                      }`}
                    />
                  </button>
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${
                    admin.status === 'adicionado' 
                      ? 'text-blue-500' 
                      : admin.status === 'pausado'
                      ? 'text-red-500'
                      : 'text-green-500'
                  }`}>
                    {admin.status === 'adicionado' ? 'Adicionado' : 
                     admin.status === 'pausado' ? 'Pausado' : 'Ativo'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-widest text-white/20">Permissões</p>
                <div className="flex flex-wrap gap-1">
                  {!admin.permissions ? (
                    <span className="px-2 py-0.5 bg-accent/10 text-accent text-[8px] font-bold uppercase tracking-widest rounded-full border border-accent/20">Acesso Total</span>
                  ) : (
                    Object.entries(admin.permissions).filter(([_, v]) => v).map(([k]) => (
                      <span key={k} className="px-2 py-0.5 bg-white/5 text-white/40 text-[8px] font-bold uppercase tracking-widest rounded-full border border-white/10">
                        {k === 'dashboard' ? 'Painel' : 
                         k === 'products' ? 'Produtos' : 
                         k === 'inventory' ? 'Estoque' : 
                         k === 'categories' ? 'Categorias' : 
                         k === 'brands' ? 'Marcas' : 
                         k === 'notes' ? 'Notas' : 
                         k === 'customers' ? 'Clientes' : 
                         k === 'admins' ? 'Admins' : 
                         k === 'coupons' ? 'Cupons' : 
                         k === 'orders' ? 'Pedidos' : 
                         k === 'abandoned' ? 'Carrinhos' : 
                         k === 'marketing' ? 'Marketing' : 
                         k === 'reports' ? 'Relatórios' : 
                         k === 'settings' ? 'Configurações' : k}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {isMainAdmin && (
                <div className="flex gap-2 pt-4 border-t border-white/5">
                  <button 
                    onClick={() => {
                      const logs = activityLogs.filter(log => log.userEmail === admin.email);
                      setSelectedCollaboratorLogs(logs);
                      setIsViewingHistory(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest bg-white/5 text-white/40 border border-white/10 hover:text-accent transition-all"
                  >
                    <History className="h-4 w-4" />
                    Histórico
                  </button>
                  <button 
                    onClick={() => {
                      setEditingUser(admin);
                      setUserFormData({
                        name: admin.name || admin.displayName || '',
                        email: admin.email || '',
                        whatsapp: admin.whatsapp || admin.phone || '',
                        role: admin.role || 'admin',
                        department: admin.department || '',
                        jobTitle: admin.jobTitle || '',
                        permissions: admin.permissions || {
                          dashboard: true,
                          products: true,
                          inventory: true,
                          categories: true,
                          brands: true,
                          notes: true,
                          customers: true,
                          admins: false,
                          coupons: true,
                          orders: true,
                          abandoned: true,
                          marketing: true,
                          reports: true,
                          settings: false,
                        },
                        loyaltyPoints: admin.loyaltyPoints || 0,
                        loyaltyTier: admin.loyaltyTier || 'bronze'
                      });
                      setIsViewingUser(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest bg-white/5 text-white border border-white/10"
                  >
                    <Eye className="h-4 w-4" />
                    Ver
                  </button>
                  <button 
                    onClick={() => {
                      setEditingUser(admin);
                      setUserFormData({
                        name: admin.name || admin.displayName || '',
                        email: admin.email || '',
                        whatsapp: admin.whatsapp || admin.phone || '',
                        role: admin.role || 'admin',
                        department: admin.department || '',
                        jobTitle: admin.jobTitle || '',
                        permissions: admin.permissions || {
                          dashboard: true,
                          products: true,
                          inventory: true,
                          categories: true,
                          brands: true,
                          notes: true,
                          customers: true,
                          admins: false,
                          coupons: true,
                          orders: true,
                          abandoned: true,
                          marketing: true,
                          reports: true,
                          settings: false,
                        },
                        loyaltyPoints: admin.loyaltyPoints || 0,
                        loyaltyTier: admin.loyaltyTier || 'bronze'
                      });
                      setIsViewingUser(false);
                      setIsAddingUser(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest bg-white/5 text-white border border-white/10"
                  >
                    <Edit2 className="h-4 w-4" />
                    Editar
                  </button>
                  <button 
                    onClick={async () => {
                      if (window.confirm(`Deseja remover permanentemente o colaborador ${admin.email}?`)) {
                        try {
                          setIsSaving(true);
                          if (admin.type === 'active') {
                            await deleteDoc(doc(db, 'users', admin.uid));
                          }
                          await deleteDoc(doc(db, 'collaborator_invites', admin.email.toLowerCase()));
                          await loadData();
                          showNotification('Colaborador removido com sucesso!');
                        } catch (error) {
                          showNotification('Erro ao remover colaborador', 'error');
                        } finally {
                          setIsSaving(false);
                        }
                      }
                    }}
                    className="p-3 rounded-2xl text-red-400 bg-red-500/10 border border-red-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {mergedCollaborators.length === 0 && (
          <div className="p-12 text-center text-white/20 italic bg-zinc-900/50 border border-white/10 rounded-3xl">
            Nenhum colaborador cadastrado.
          </div>
        )}
      </div>
    );
  };

  const renderInventory = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-light tracking-wider uppercase">Gerenciar Estoque</h3>
          <div className="flex gap-4">
            <button 
              onClick={loadData}
              className="bg-white/5 border border-white/10 text-white px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Sincronizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Total de Itens</p>
            <p className="text-3xl font-light">{products.reduce((acc, p) => acc + (p.stock || 0), 0)}</p>
          </div>
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Baixo Estoque</p>
            <p className="text-3xl font-light text-red-400">{products.filter(p => (p.stock || 0) < 5).length}</p>
          </div>
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2">Valor em Estoque</p>
            <p className="text-3xl font-light text-accent">
              R$ {products.reduce((acc, p) => acc + ((p.stock || 0) * (p.price || 0)), 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-zinc-900/50 border border-white/10 rounded-3xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Produto</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">SKU</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40 text-center">Estoque Atual</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {products.map(product => (
                <tr key={product.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-white/5 overflow-hidden border border-white/10">
                        <img src={product.image || undefined} alt={product.name} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{product.name}</p>
                        <p className="text-[10px] text-white/40 uppercase tracking-widest">{product.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-sm text-white/60 font-mono">{product.id.slice(0, 8).toUpperCase()}</td>
                  <td className="px-8 py-6 text-center">
                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                      (product.stock || 0) < 5 ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'
                    }`}>
                      {product.stock || 0} unidades
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button 
                      onClick={() => {
                        setEditingProduct(product);
                        setFormData({
                          name: product.name,
                          brand: product.brand,
                          category: product.category,
                          price: product.price,
                          promotionalPrice: product.promotionalPrice || 0,
                          stock: product.stock || 0,
                          sku: product.sku || '',
                          image: product.image,
                          shortDescription: product.shortDescription || '',
                          fullDescription: product.fullDescription || '',
                          status: product.status || 'active',
                          featured: product.featured || false,
                          isNew: product.isNew || false
                        });
                        setIsAddingProduct(true);
                      }}
                      className="text-accent hover:text-accent/80 text-[10px] font-bold uppercase tracking-widest transition-all"
                    >
                      Ajustar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderNotes = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-light tracking-wider uppercase">Notas Olfativas</h3>
          <button 
            onClick={() => {
              setEditingNote(null);
              setNoteFormData({ name: '', type: 'top', status: 'active' });
              setIsAddingNote(true);
            }}
            className="bg-accent text-black px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-accent/90 transition-all flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Nova Nota
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(['top', 'middle', 'base'] as const).map(type => (
            <div key={type} className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
              <h4 className="text-sm font-bold uppercase tracking-widest text-accent mb-6">
                Notas de {type === 'top' ? 'Topo' : type === 'middle' ? 'Coração' : 'Fundo'}
              </h4>
              <div className="space-y-3">
                {notes.filter(n => n.type === type && n.status !== 'inactive').map(note => (
                  <div key={note.id} className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/10 group hover:border-accent/30 transition-all">
                    <span className="text-sm text-white/80">{note.name}</span>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={() => {
                          setEditingNote(note);
                          setNoteFormData({ name: note.name, type: note.type, status: note.status });
                          setIsAddingNote(true);
                        }}
                        className="p-2 text-white/40 hover:text-white transition-all"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteNote(note.id)}
                        className="p-2 text-white/40 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCustomers = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-light tracking-wider uppercase">Gerenciar Clientes</h3>
          <div className="flex gap-4">
            <button 
              onClick={() => {
                setEditingUser(null);
                setUserFormData({
                  name: '',
                  email: '',
                  whatsapp: '',
                  role: 'client',
                  loyaltyPoints: 0,
                  loyaltyTier: 'bronze'
                });
                setIsAddingUser(true);
              }}
              className="bg-accent text-black px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-accent/90 transition-all flex items-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              Novo Cliente
            </button>
            <button className="bg-white/5 border border-white/10 text-white px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2">
              <Download className="h-4 w-4" />
              Exportar
            </button>
          </div>
        </div>

        <div className="bg-zinc-900/50 border border-white/10 rounded-3xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Cliente</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Contato</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Fidelidade</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {customers.filter(c => c.status !== 'inactive' && c.role !== 'admin').map(customer => (
                <tr key={customer.uid} className="hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-black font-bold">
                        {(customer.name || customer.displayName)?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{customer.name || customer.displayName}</p>
                        <p className="text-[10px] text-white/40 uppercase tracking-widest">{customer.role || 'Cliente'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-sm text-white/60">{customer.email}</p>
                    <p className="text-[10px] text-white/40">{customer.whatsapp || customer.phone || 'Sem telefone'}</p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-accent font-bold">{customer.loyaltyPoints || 0} pts</span>
                      <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] uppercase tracking-widest text-white/60">
                        {customer.loyaltyTier || 'Bronze'}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end items-center gap-3">
                      <button 
                        onClick={() => {
                          setEditingUser(customer);
                          setUserFormData({
                            name: customer.name || customer.displayName || '',
                            email: customer.email || '',
                            whatsapp: customer.whatsapp || customer.phone || '',
                            phone: customer.phone || '',
                            cpf: customer.cpf || '',
                            birthDate: customer.birthDate || '',
                            cep: customer.cep || '',
                            city: customer.city || '',
                            role: customer.role || 'client',
                            permissions: customer.permissions || {
                              dashboard: true,
                              products: true,
                              inventory: true,
                              categories: true,
                              brands: true,
                              notes: true,
                              customers: true,
                              admins: false,
                              coupons: true,
                              orders: true,
                              abandoned: true,
                              marketing: true,
                              reports: true,
                              settings: false,
                            },
                            loyaltyPoints: customer.loyaltyPoints || 0,
                            loyaltyTier: customer.loyaltyTier || 'bronze'
                          });
                          setIsAddingUser(true);
                        }}
                        className="p-2 text-white/40 hover:text-accent transition-all bg-white/5 rounded-lg border border-white/10"
                        title="Editar Cliente"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteUser(customer.uid)}
                        className="p-2 text-white/40 hover:text-red-400 transition-all bg-white/5 rounded-lg border border-white/10"
                        title="Excluir Cliente"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderMarketing = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-light tracking-wider uppercase">Marketing & Campanhas</h3>
          <button 
            onClick={() => {
              setEditingCampaign(null);
              setCampaignFormData({
                name: '',
                type: 'email',
                status: 'scheduled',
                startDate: '',
                endDate: '',
                description: ''
              });
              setIsAddingCampaign(true);
            }}
            className="bg-accent text-black px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-accent/90 transition-all flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Nova Campanha
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8 space-y-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-accent/10 rounded-2xl">
                <Mail className="h-6 w-6 text-accent" />
              </div>
              <h4 className="text-lg font-light tracking-wider">Newsletter</h4>
            </div>
            <p className="text-sm text-white/60 leading-relaxed">
              Gerencie seus inscritos e envie campanhas de e-mail marketing diretamente para sua base de clientes.
            </p>
            <div className="pt-4 border-t border-white/10 flex justify-between items-center">
              <span className="text-sm text-white/40">{customers.filter(c => c.preferences?.newsletter).length} inscritos</span>
              <button className="text-accent hover:text-accent/80 text-[10px] font-bold uppercase tracking-widest transition-all">
                Ver Lista
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8 space-y-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-accent/10 rounded-2xl">
                <Tag className="h-6 w-6 text-accent" />
              </div>
              <h4 className="text-lg font-light tracking-wider">Cupons Ativos</h4>
            </div>
            <p className="text-sm text-white/60 leading-relaxed">
              Crie e gerencie promoções sazonais, cupons exclusivos e ofertas relâmpago para aumentar suas vendas.
            </p>
            <div className="pt-4 border-t border-white/10 flex justify-between items-center">
              <span className="text-sm text-white/40">{coupons.filter(c => c.status === 'active').length} cupons ativos</span>
              <button 
                onClick={() => setActiveTab('coupons')}
                className="text-accent hover:text-accent/80 text-[10px] font-bold uppercase tracking-widest transition-all"
              >
                Ver Cupons
              </button>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900/50 border border-white/10 rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/10">
            <h4 className="text-sm font-bold uppercase tracking-widest text-white/40">Histórico de Campanhas</h4>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Campanha</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Tipo</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Período</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40">Status</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-white/40 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {campaigns.filter(c => c.status !== 'inactive').map(campaign => (
                <tr key={campaign.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-8 py-6">
                    <p className="text-sm font-medium text-white">{campaign.name}</p>
                  </td>
                  <td className="px-8 py-6 text-xs text-white/60 uppercase tracking-widest">{campaign.type}</td>
                  <td className="px-8 py-6 text-xs text-white/40">
                    {campaign.startDate} - {campaign.endDate}
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                      campaign.status === 'active' ? 'bg-green-500/10 text-green-500' :
                      campaign.status === 'scheduled' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-white/10 text-white/40'
                    }`}>
                      {campaign.status}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => {
                          setEditingCampaign(campaign);
                          setCampaignFormData({
                            name: campaign.name,
                            type: campaign.type,
                            status: campaign.status,
                            startDate: campaign.startDate,
                            endDate: campaign.endDate,
                            description: campaign.description
                          });
                          setIsAddingCampaign(true);
                        }}
                        className="p-2 text-white/40 hover:text-accent transition-all"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteCampaign(campaign.id)}
                        className="p-2 text-white/40 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderReports = () => {
    // Prepare data for charts
    const salesByDate = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((acc: any[], order) => {
        const date = new Date(order.createdAt?.seconds * 1000 || order.createdAt).toLocaleDateString();
        const existing = acc.find(item => item.date === date);
        if (existing) {
          existing.total += order.total;
          existing.count += 1;
        } else {
          acc.push({ date, total: order.total, count: 1 });
        }
        return acc;
      }, [])
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const salesByCategory = products.reduce((acc: any[], product) => {
      const category = product.category;
      const existing = acc.find(item => item.name === category);
      if (existing) {
        existing.value += 1;
      } else {
        acc.push({ name: category, value: 1 });
      }
      return acc;
    }, []);

    const COLORS = ['#D4AF37', '#8E9299', '#FFFFFF', '#4A4A4A', '#1A1A1A'];

    const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((acc, o) => acc + o.total, 0);
    const avgTicket = orders.length > 0 ? totalRevenue / orders.length : 0;

    const handleExportReportsCSV = () => {
      const headers = ['Data', 'Receita', 'Pedidos'];
      const csvRows = [
        headers.join(','),
        ...salesByDate.map(s => [s.date, s.total, s.count].join(','))
      ];
      
      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `relatorio_vendas_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-light tracking-wider uppercase">Relatórios & Insights</h3>
          <div className="flex gap-4">
            <button 
              onClick={handleExportReportsCSV}
              className="bg-white/5 border border-white/10 text-white px-6 py-2 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </button>
            <button 
              onClick={() => window.print()}
              className="bg-white/5 border border-white/10 text-white px-6 py-2 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Exportar PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Receita Total', value: `R$ ${totalRevenue.toLocaleString()}`, trend: '+12%', color: 'text-accent', icon: DollarSign },
            { label: 'Total de Pedidos', value: orders.length.toString(), trend: '+5%', color: 'text-white', icon: ShoppingBag },
            { label: 'Ticket Médio', value: `R$ ${avgTicket.toFixed(2)}`, trend: '+8%', color: 'text-white', icon: BarChart3 },
            { label: 'Novos Clientes', value: customers.length.toString(), trend: '+15%', color: 'text-white', icon: UserPlus }
          ].map(stat => (
            <div key={stat.label} className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-white/5 rounded-xl">
                  <stat.icon className="h-4 w-4 text-accent" />
                </div>
                <span className={`text-[10px] font-bold ${stat.trend.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                  {stat.trend}
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">{stat.label}</p>
              <p className={`text-2xl font-light ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sales Trend Chart */}
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <h4 className="text-sm font-bold uppercase tracking-widest text-white/40 mb-8 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-accent" />
              Tendência de Vendas
            </h4>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesByDate}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    stroke="#ffffff40" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="#ffffff40" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    tickFormatter={(value) => `R$ ${value}`}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #ffffff10', borderRadius: '12px' }}
                    itemStyle={{ color: '#D4AF37' }}
                  />
                  <Area type="monotone" dataKey="total" stroke="#D4AF37" fillOpacity={1} fill="url(#colorTotal)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Distribution */}
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <h4 className="text-sm font-bold uppercase tracking-widest text-white/40 mb-8 flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-accent" />
              Distribuição por Categoria
            </h4>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={salesByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {salesByCategory.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #ffffff10', borderRadius: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              {salesByCategory.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-[10px] uppercase tracking-widest text-white/60">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Top Products */}
          <div className="lg:col-span-2 bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <h4 className="text-sm font-bold uppercase tracking-widest text-white/40 mb-8">Produtos Mais Vendidos</h4>
            <div className="space-y-4">
              {products.slice(0, 5).map((product, i) => (
                <div key={product.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:border-accent/30 transition-all">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold text-white/20">0{i + 1}</span>
                    <img src={product.image || undefined} alt={product.name} className="h-10 w-10 rounded-lg object-cover" />
                    <div>
                      <p className="text-sm font-medium text-white">{product.name}</p>
                      <p className="text-[10px] text-white/40 uppercase tracking-widest">{product.brand}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-accent">R$ {product.price.toFixed(2)}</p>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">24 Vendas</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8">
            <h4 className="text-sm font-bold uppercase tracking-widest text-white/40 mb-8">Atividade Recente</h4>
            <div className="space-y-6">
              {orders.slice(0, 6).map((order) => (
                <div key={order.id} className="flex gap-4">
                  <div className="relative">
                    <div className="h-2 w-2 rounded-full bg-accent mt-1.5" />
                    <div className="absolute top-4 left-1 bottom-0 w-[1px] bg-white/10" />
                  </div>
                  <div>
                    <p className="text-xs text-white/80">Novo pedido <span className="text-accent">#{order.id.slice(0, 8)}</span></p>
                    <p className="text-[10px] text-white/40 mt-1">há 2 horas</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderActivityLogs = () => (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <h3 className="text-xl font-light tracking-wider uppercase">Histórico Geral de Ações</h3>
          <p className="text-white/40 text-sm">Registro completo de todas as atividades realizadas no painel administrativo.</p>
        </div>
        <button 
          onClick={loadData}
          className="p-3 bg-white/5 border border-white/10 rounded-2xl text-white/40 hover:text-white transition-all"
          title="Atualizar Logs"
        >
          <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="bg-zinc-900/50 border border-white/10 rounded-[2.5rem] overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Data/Hora</th>
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Colaborador</th>
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Ação</th>
                <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {activityLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-8 py-12 text-center text-white/40 italic">
                    Nenhuma atividade registrada.
                  </td>
                </tr>
              ) : (
                activityLogs.map((log) => (
                  <tr key={log.id} className="group hover:bg-white/[0.02] transition-all">
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-xs text-white font-medium">
                          {log.timestamp?.toDate().toLocaleDateString('pt-BR')}
                        </span>
                        <span className="text-[10px] text-white/40 font-mono mt-1">
                          {log.timestamp?.toDate().toLocaleTimeString('pt-BR')}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-sm text-white font-light">{log.userName}</span>
                        <span className="text-[10px] text-white/40 font-mono mt-1">{log.userEmail}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 bg-accent/10 border border-accent/20 rounded-full text-[10px] font-bold uppercase tracking-widest text-accent">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm text-white/60 font-light max-w-md truncate group-hover:whitespace-normal group-hover:overflow-visible transition-all">
                        {log.details}
                      </p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-8 max-w-2xl">
      <div className="space-y-2">
        <h3 className="text-xl font-light tracking-wider uppercase">Configurações da Loja</h3>
        <p className="text-white/40 text-sm">Informações gerais e políticas da sua loja.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); handleSaveSettings(); }} className="space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar pr-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome da Loja</label>
            <input
              type="text"
              value={storeSettings.name}
              onChange={(e) => setStoreSettings({ ...storeSettings, name: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">E-mail de Contato</label>
            <input
              type="email"
              value={storeSettings.email}
              onChange={(e) => setStoreSettings({ ...storeSettings, email: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Telefone/WhatsApp</label>
            <input
              type="text"
              value={storeSettings.phone}
              onChange={(e) => setStoreSettings({ ...storeSettings, phone: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Endereço Físico</label>
            <input
              type="text"
              value={storeSettings.address}
              onChange={(e) => setStoreSettings({ ...storeSettings, address: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Política de Devolução</label>
          <textarea
            value={storeSettings.returnPolicy}
            onChange={(e) => setStoreSettings({ ...storeSettings, returnPolicy: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all h-32 resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Texto de Confirmação de Pedido</label>
          <textarea
            value={storeSettings.orderConfirmationText}
            onChange={(e) => setStoreSettings({ ...storeSettings, orderConfirmationText: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all h-24 resize-none"
          />
        </div>

        <button type="submit" className="bg-accent text-black px-12 py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-accent/90 transition-all">
          Salvar Configurações
        </button>
      </form>
    </div>
  );

  const renderHistoryModal = () => {
    if (!selectedCollaboratorLogs) return null;

    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-zinc-900 border border-white/10 rounded-[2.5rem] w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]"
        >
          <div className="p-8 border-b border-white/10 flex justify-between items-center bg-white/5">
            <div>
              <h3 className="text-xl font-light tracking-wider uppercase">Histórico de Navegação</h3>
              <p className="text-xs text-white/40 mt-1">{selectedCollaboratorLogs[0]?.userName || 'Colaborador'}</p>
            </div>
            <button onClick={() => setIsViewingHistory(false)} className="text-white/40 hover:text-white transition-all">
              <X className="h-6 w-6" />
            </button>
          </div>
          
          <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
            {selectedCollaboratorLogs.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="h-12 w-12 text-white/10 mx-auto mb-4" />
                <p className="text-white/40 text-sm italic">Nenhuma atividade registrada para este colaborador.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {selectedCollaboratorLogs.map((log, index) => (
                  <div key={log.id || index} className="relative pl-8 border-l border-white/10 pb-6 last:pb-0">
                    <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-accent shadow-[0_0_8px_rgba(212,175,55,0.5)]" />
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-sm font-bold text-white uppercase tracking-widest">{log.action}</h4>
                      <span className="text-[10px] text-white/40 font-mono">
                        {log.timestamp?.toDate().toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-sm text-white/60 font-light leading-relaxed">{log.details}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="p-6 border-t border-white/10 bg-white/5 flex justify-end">
            <button
              onClick={() => setIsViewingHistory(false)}
              className="px-8 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white hover:bg-white/5 transition-all border border-white/10"
            >
              Fechar
            </button>
          </div>
        </motion.div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black flex flex-col md:flex-row overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden bg-zinc-950 border-b border-white/10 p-4 flex justify-between items-center sticky top-0 z-[113]">
        <h2 className="text-lg font-light tracking-[0.2em] text-white">
          BLACK TIE <span className="font-semibold text-[8px] inline-block tracking-[0.4em] text-accent ml-2">ADMIN</span>
        </h2>
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-2 text-white/40 hover:text-white transition-all"
        >
          {isSidebarOpen ? <X className="h-6 w-6" /> : <LayoutDashboard className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar Overlay (Mobile) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden fixed inset-0 bg-black/80 backdrop-blur-sm z-[111]"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-[112] w-72 bg-zinc-950 border-r border-white/10 flex flex-col transition-transform duration-300 transform
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-8 border-b border-white/10 flex justify-between items-center">
          <h2 className="text-xl font-light tracking-[0.2em] text-white">
            BLACK TIE <span className="font-semibold text-[10px] block tracking-[0.4em] text-accent">ADMIN</span>
          </h2>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden p-2 text-white/40 hover:text-white transition-all"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {isFallback && (
          <div className="mx-6 mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
            <div className="flex items-center gap-2 text-red-400 mb-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Modo Fallback</span>
            </div>
            <p className="text-[10px] text-red-200/60 leading-relaxed">
              O provedor de E-mail/Senha está desativado no Firebase. Você não tem permissões no banco de dados.
            </p>
          </div>
        )}

        <nav className="flex-1 p-6 space-y-1 overflow-y-auto custom-scrollbar">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'products', label: 'Produtos', icon: Package },
            { id: 'inventory', label: 'Estoque', icon: RefreshCw },
            { id: 'categories', label: 'Categorias', icon: Layers },
            { id: 'brands', label: 'Marcas', icon: Briefcase },
            { id: 'notes', label: 'Notas Olfativas', icon: Tag },
            { id: 'customers', label: 'Clientes', icon: Users },
            { id: 'admins', label: 'Colaboradores', icon: Users },
            { id: 'coupons', label: 'Cupons', icon: Tag },
            { id: 'orders', label: 'Pedidos', icon: ShoppingBag },
            { id: 'abandoned', label: 'Carrinhos', icon: History },
            { id: 'marketing', label: 'Marketing', icon: Mail },
            { id: 'reports', label: 'Relatórios', icon: FileText },
            { id: 'activity', label: 'Histórico Geral', icon: Activity },
            { id: 'settings', label: 'Configurações', icon: Settings },
          ].filter(item => {
            if (item.id === 'admins' && !isMainAdmin) return false;
            if (item.id === 'activity' && !isMainAdmin) return false;
            if (!profile?.permissions) return true;
            return (profile.permissions as any)[item.id] !== false;
          }).map((item) => (
            <button
              key={item.id}
              onClick={() => {
                console.log(`Navigating to: ${item.id}`);
                setActiveTab(item.id as any);
                setIsSidebarOpen(false);
                // Scroll main content to top
                const main = document.querySelector('main');
                if (main) main.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`w-full flex items-center gap-4 px-6 py-3 rounded-2xl text-sm transition-all ${
                activeTab === item.id 
                  ? 'bg-accent text-black font-bold shadow-[0_0_20px_rgba(212,175,55,0.2)]' 
                  : 'text-white/40 hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/10 space-y-4">
          <button 
            onClick={onClose}
            className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-sm text-white/40 hover:text-white hover:bg-white/5 transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
            Voltar ao Site
          </button>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-sm text-red-400 hover:bg-red-400/10 transition-all"
          >
            <LogOut className="h-5 w-5" />
            Sair do Painel
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-black p-4 md:p-12 relative">
        <div className="max-w-6xl mx-auto">
          {isFallback && (
            <div className="mb-8 p-4 bg-accent/10 border border-accent/20 rounded-3xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-accent/20 rounded-xl">
                  <AlertCircle className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-widest">Acesso de Demonstração</h4>
                  <p className="text-xs text-white/40">O banco de dados está bloqueado. Ative o E-mail/Senha no Firebase para gerenciar dados reais.</p>
                </div>
              </div>
              <button 
                onClick={() => window.open('https://console.firebase.google.com/', '_blank')}
                className="px-4 py-2 bg-accent text-black text-[10px] font-bold uppercase tracking-widest rounded-xl hover:bg-accent/80 transition-all"
              >
                Abrir Console
              </button>
            </div>
          )}

          {loadError && (
            <div className="mb-8 p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex flex-col gap-4">
              <div className="flex items-center gap-3 text-red-400">
                <AlertCircle className="h-6 w-6" />
                <h3 className="text-sm uppercase tracking-widest font-bold">Erro de Carregamento</h3>
              </div>
              <p className="text-white/60 text-sm font-light leading-relaxed">{loadError}</p>
              <button 
                onClick={loadData}
                className="w-fit px-6 py-2 bg-red-500/20 text-red-400 rounded-full text-xs uppercase tracking-widest hover:bg-red-500/30 transition-all border border-red-500/20"
              >
                Tentar Novamente
              </button>
            </div>
          )}

          <header className="mb-12 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-light text-white mb-2">
                {activeTab === 'dashboard' && 'Bem-vindo, Administrador'}
                {activeTab === 'products' && 'Catálogo de Produtos'}
                {activeTab === 'inventory' && 'Controle de Estoque'}
                {activeTab === 'categories' && 'Categorias de Produtos'}
                {activeTab === 'brands' && 'Marcas Parceiras'}
                {activeTab === 'notes' && 'Notas Olfativas'}
                {activeTab === 'customers' && 'Base de Clientes'}
                {activeTab === 'admins' && 'Administradores do Sistema'}
                {activeTab === 'coupons' && 'Gestão de Promoções'}
                {activeTab === 'orders' && 'Gerenciamento de Pedidos'}
                {activeTab === 'abandoned' && 'Carrinhos Abandonados'}
                {activeTab === 'marketing' && 'Marketing & Newsletter'}
                {activeTab === 'reports' && 'Relatórios & Insights'}
                {activeTab === 'activity' && 'Histórico Geral de Ações'}
                {activeTab === 'settings' && 'Configurações da Loja'}
              </h1>
              <p className="text-white/40 text-sm font-light">
                {new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="relative hidden md:block">
                <input 
                  type="text" 
                  placeholder="Buscar..."
                  className="bg-white/5 border border-white/10 rounded-full py-2 px-4 pl-10 text-sm text-white focus:outline-none focus:border-accent w-64 transition-all"
                />
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-white/40" />
              </div>
              <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-black font-bold">
                AT
              </div>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'dashboard' && renderDashboard()}
              {activeTab === 'products' && renderProducts()}
              {activeTab === 'inventory' && renderInventory()}
              {activeTab === 'categories' && renderCategories()}
              {activeTab === 'brands' && renderBrands()}
              {activeTab === 'notes' && renderNotes()}
              {activeTab === 'customers' && renderCustomers()}
              {activeTab === 'admins' && renderAdmins()}
              {activeTab === 'coupons' && renderCoupons()}
              {activeTab === 'orders' && renderOrders()}
              {activeTab === 'abandoned' && renderAbandonedCarts()}
              {activeTab === 'marketing' && renderMarketing()}
              {activeTab === 'reports' && renderReports()}
              {activeTab === 'settings' && renderSettings()}
              {activeTab === 'activity' && isMainAdmin && renderActivityLogs()}
            </motion.div>
          </AnimatePresence>

          {/* Collaborator Registration Modal */}
          {isAddingCollaborator && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-zinc-900 border border-white/10 rounded-[2.5rem] w-full max-w-md overflow-hidden"
              >
                <div className="p-8 border-b border-white/10 flex justify-between items-center">
                  <h3 className="text-xl font-light tracking-wider uppercase">Cadastro de Colaborador</h3>
                  <button onClick={() => setIsAddingCollaborator(false)} className="text-white/40 hover:text-white transition-all">
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <p className="text-sm text-white/60 font-light leading-relaxed">
                    Insira o e-mail do novo colaborador e selecione as permissões de acesso.
                  </p>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">E-mail do Colaborador</label>
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="exemplo@email.com"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Área / Departamento</label>
                      <input
                        type="text"
                        value={inviteDepartment}
                        onChange={(e) => setInviteDepartment(e.target.value)}
                        placeholder="Ex: Vendas"
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Cargo</label>
                      <input
                        type="text"
                        value={inviteJobTitle}
                        onChange={(e) => setInviteJobTitle(e.target.value)}
                        placeholder="Ex: Gerente"
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Permissões de Acesso</label>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(invitePermissions || {})
                        .filter(([key]) => key !== 'admins' && key !== 'settings')
                        .map(([key, value]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setInvitePermissions(prev => ({ ...prev, [key]: !value }))}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                            value ? 'bg-accent/10 border-accent/30 text-accent' : 'bg-white/5 border-white/10 text-white/40'
                          }`}
                        >
                          <span className="text-[10px] uppercase tracking-widest font-bold">
                            {key === 'dashboard' && 'Painel'}
                            {key === 'products' && 'Produtos'}
                            {key === 'inventory' && 'Estoque'}
                            {key === 'categories' && 'Categorias'}
                            {key === 'brands' && 'Marcas'}
                            {key === 'notes' && 'Notas'}
                            {key === 'customers' && 'Clientes'}
                            {key === 'coupons' && 'Cupons'}
                            {key === 'orders' && 'Pedidos'}
                            {key === 'abandoned' && 'Carrinhos'}
                            {key === 'marketing' && 'Marketing'}
                            {key === 'reports' && 'Relatórios'}
                          </span>
                          <div className={`w-2 h-2 rounded-full ${value ? 'bg-accent shadow-[0_0_8px_rgba(212,175,55,0.5)]' : 'bg-white/10'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      onClick={() => setIsAddingCollaborator(false)}
                      className="flex-1 px-8 py-4 rounded-2xl text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white hover:bg-white/5 transition-all border border-white/10"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={async () => {
                        if (!inviteEmail) return;
                        setIsSaving(true);
                        try {
                          const lowerEmail = inviteEmail.toLowerCase().trim();
                          await setDoc(doc(db, 'collaborator_invites', lowerEmail), {
                            email: lowerEmail,
                            department: inviteDepartment,
                            jobTitle: inviteJobTitle,
                            permissions: invitePermissions,
                            status: 'adicionado',
                            createdAt: new Date()
                          });
                          await loadData();
                          showNotification('Colaborador autorizado com sucesso!');
                          setIsAddingCollaborator(false);
                          setInviteEmail('');
                          setInviteDepartment('');
                          setInviteJobTitle('');
                        } catch (error) {
                          showNotification('Erro ao autorizar colaborador', 'error');
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      disabled={isSaving}
                      className="flex-1 bg-accent text-black px-8 py-4 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-accent/90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? 'Salvando...' : 'Autorizar'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
          {(isAddingUser || isViewingUser) && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-zinc-900 border border-white/10 rounded-[2.5rem] w-full max-w-lg overflow-hidden"
              >
                <div className="p-8 border-b border-white/10 flex justify-between items-center">
                  <h3 className="text-xl font-light tracking-wider uppercase">
                    {isViewingUser ? (editingUser?.role === 'admin' ? 'Visualizar Administrador' : 'Visualizar Cliente') : 
                     editingUser ? (editingUser.role === 'admin' ? 'Editar Administrador' : 'Editar Cliente') : 
                     (userFormData.role === 'admin' ? 'Novo Administrador' : 'Novo Cliente')}
                  </h3>
                  <button onClick={() => { setIsAddingUser(false); setIsViewingUser(false); }} className="text-white/40 hover:text-white transition-all">
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <form onSubmit={handleSaveUser} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome Completo</label>
                      <input
                        type="text"
                        required
                        disabled={isViewingUser}
                        value={userFormData.name}
                        onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">E-mail</label>
                      <input
                        type="email"
                        required
                        disabled={isViewingUser}
                        value={userFormData.email}
                        onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">WhatsApp</label>
                        <input
                          type="text"
                          disabled={isViewingUser}
                          value={userFormData.whatsapp}
                          onChange={(e) => setUserFormData({ ...userFormData, whatsapp: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Telefone Fixo</label>
                        <input
                          type="text"
                          disabled={isViewingUser}
                          value={userFormData.phone}
                          onChange={(e) => setUserFormData({ ...userFormData, phone: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">CPF</label>
                        <input
                          type="text"
                          disabled={isViewingUser}
                          value={userFormData.cpf}
                          onChange={(e) => setUserFormData({ ...userFormData, cpf: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Data de Nascimento</label>
                        <input
                          type="date"
                          disabled={isViewingUser}
                          value={userFormData.birthDate}
                          onChange={(e) => setUserFormData({ ...userFormData, birthDate: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">CEP</label>
                        <input
                          type="text"
                          disabled={isViewingUser}
                          value={userFormData.cep}
                          onChange={(e) => setUserFormData({ ...userFormData, cep: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Cidade</label>
                        <input
                          type="text"
                          disabled={isViewingUser}
                          value={userFormData.city}
                          onChange={(e) => setUserFormData({ ...userFormData, city: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {userFormData.role === 'admin' && (
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Área / Departamento</label>
                          <input
                            type="text"
                            disabled={isViewingUser}
                            value={userFormData.department}
                            onChange={(e) => setUserFormData({ ...userFormData, department: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Cargo</label>
                          <input
                            type="text"
                            disabled={isViewingUser}
                            value={userFormData.jobTitle}
                            onChange={(e) => setUserFormData({ ...userFormData, jobTitle: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                          />
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Pontos</label>
                        <input
                          type="number"
                          disabled={isViewingUser}
                          value={userFormData.loyaltyPoints}
                          onChange={(e) => setUserFormData({ ...userFormData, loyaltyPoints: parseInt(e.target.value) })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nível</label>
                        <select
                          disabled={isViewingUser}
                          value={userFormData.loyaltyTier}
                          onChange={(e) => setUserFormData({ ...userFormData, loyaltyTier: e.target.value as any })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all disabled:opacity-50"
                        >
                          <option value="bronze">Bronze</option>
                          <option value="silver">Prata</option>
                          <option value="gold">Ouro</option>
                          <option value="platinum">Platina</option>
                        </select>
                      </div>
                    </div>
                    {isMainAdmin && (
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Tipo de Conta</label>
                        <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl py-3 px-6 h-[50px]">
                          <span className={`text-sm font-medium transition-colors ${userFormData.role === 'admin' ? 'text-accent' : 'text-white/40'}`}>
                            {userFormData.role === 'admin' ? 'Administrador' : 'Cliente'}
                          </span>
                          <button
                            type="button"
                            disabled={isViewingUser}
                            onClick={() => setUserFormData({ ...userFormData, role: userFormData.role === 'admin' ? 'client' : 'admin' })}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${
                              userFormData.role === 'admin' ? 'bg-accent' : 'bg-zinc-700'
                            }`}
                          >
                            <motion.span
                              animate={{ x: userFormData.role === 'admin' ? 22 : 4 }}
                              initial={false}
                              className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm"
                            />
                          </button>
                        </div>
                      </div>
                    )}

                    {userFormData.role === 'admin' && (
                      <div className="space-y-4 pt-4 border-t border-white/10">
                        <div className="flex flex-col gap-1 ml-4">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Permissões de Acesso</label>
                          {!isViewingUser && <p className="text-[9px] text-accent/60 uppercase tracking-wider italic">Nota: Permissões de 'Admins' e 'Configurações' são restritas ao Administrador Principal.</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {Object.entries(userFormData.permissions || {})
                            .filter(([key]) => key !== 'admins' && key !== 'settings')
                            .map(([key, value]) => (
                            <button
                              key={key}
                              type="button"
                              disabled={isViewingUser}
                              onClick={() => setUserFormData(prev => ({
                                ...prev,
                                permissions: { ...prev.permissions, [key]: !value }
                              }))}
                              className={`flex items-center justify-between p-3 rounded-xl border transition-all disabled:opacity-50 ${
                                value ? 'bg-accent/10 border-accent/30 text-accent' : 'bg-white/5 border-white/10 text-white/40'
                              }`}
                            >
                              <span className="text-[10px] uppercase tracking-widest font-bold">
                                {key === 'dashboard' && 'Painel'}
                                {key === 'products' && 'Produtos'}
                                {key === 'inventory' && 'Estoque'}
                                {key === 'categories' && 'Categorias'}
                                {key === 'brands' && 'Marcas'}
                                {key === 'notes' && 'Notas'}
                                {key === 'customers' && 'Clientes'}
                                {key === 'admins' && 'Admins'}
                                {key === 'coupons' && 'Cupons'}
                                {key === 'orders' && 'Pedidos'}
                                {key === 'abandoned' && 'Carrinhos'}
                                {key === 'marketing' && 'Marketing'}
                                {key === 'reports' && 'Relatórios'}
                                {key === 'settings' && 'Configurações'}
                              </span>
                              <div className={`w-2 h-2 rounded-full ${value ? 'bg-accent shadow-[0_0_8px_rgba(212,175,55,0.5)]' : 'bg-white/10'}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button
                      type="button"
                      onClick={() => { setIsAddingUser(false); setIsViewingUser(false); }}
                      className="flex-1 px-8 py-4 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-white hover:bg-white/5 transition-all flex items-center justify-center gap-2 group"
                    >
                      <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                      {isViewingUser ? 'Fechar' : 'Voltar'}
                    </button>
                    {!isViewingUser && (
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="flex-1 px-8 py-4 bg-accent text-black rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-accent/90 transition-all disabled:opacity-50"
                      >
                        {isSaving ? 'Salvando...' : 'Salvar Cadastro'}
                      </button>
                    )}
                  </div>
                </form>
              </motion.div>
            </div>
          )}

          {/* Note Modal */}
          {isAddingNote && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-zinc-900 border border-white/10 rounded-[2.5rem] w-full max-w-lg overflow-hidden"
              >
                <div className="p-8 border-b border-white/10 flex justify-between items-center">
                  <h3 className="text-xl font-light tracking-wider uppercase">
                    {editingNote ? 'Editar Nota' : 'Nova Nota Olfativa'}
                  </h3>
                  <button onClick={() => setIsAddingNote(false)} className="text-white/40 hover:text-white transition-all">
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <form onSubmit={handleSaveNote} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome da Nota</label>
                    <input
                      type="text"
                      required
                      value={noteFormData.name}
                      onChange={(e) => setNoteFormData({ ...noteFormData, name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Tipo de Nota</label>
                    <select
                      value={noteFormData.type}
                      onChange={(e) => setNoteFormData({ ...noteFormData, type: e.target.value as any })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    >
                      <option value="top">Topo (Saída)</option>
                      <option value="middle">Coração (Corpo)</option>
                      <option value="base">Fundo (Base)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Status</label>
                    <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl py-3 px-6 h-[50px]">
                      <span className={`text-sm font-medium transition-colors ${noteFormData.status === 'active' ? 'text-accent' : 'text-white/40'}`}>
                        {noteFormData.status === 'active' ? 'Ativo' : 'Inativo'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setNoteFormData({ ...noteFormData, status: noteFormData.status === 'active' ? 'inactive' : 'active' })}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                          noteFormData.status === 'active' ? 'bg-accent' : 'bg-zinc-700'
                        }`}
                      >
                        <motion.span
                          animate={{ x: noteFormData.status === 'active' ? 22 : 4 }}
                          initial={false}
                          className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm"
                        />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsAddingNote(false)}
                      className="flex-1 px-8 py-4 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-white hover:bg-white/5 transition-all flex items-center justify-center gap-2 group"
                    >
                      <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 px-8 py-4 bg-accent text-black rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-accent/90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? 'Salvando...' : 'Salvar Nota'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}

          {/* Campaign Modal */}
          {isAddingCampaign && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-zinc-900 border border-white/10 rounded-[2.5rem] w-full max-w-lg overflow-hidden"
              >
                <div className="p-8 border-b border-white/10 flex justify-between items-center">
                  <h3 className="text-xl font-light tracking-wider uppercase">
                    {editingCampaign ? 'Editar Campanha' : 'Nova Campanha'}
                  </h3>
                  <button onClick={() => setIsAddingCampaign(false)} className="text-white/40 hover:text-white transition-all">
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <form onSubmit={handleSaveCampaign} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Nome da Campanha</label>
                    <input
                      type="text"
                      required
                      value={campaignFormData.name}
                      onChange={(e) => setCampaignFormData({ ...campaignFormData, name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Tipo</label>
                      <select
                        value={campaignFormData.type}
                        onChange={(e) => setCampaignFormData({ ...campaignFormData, type: e.target.value as any })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      >
                        <option value="email">E-mail Marketing</option>
                        <option value="sms">SMS</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="social">Redes Sociais</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Status</label>
                      <select
                        value={campaignFormData.status}
                        onChange={(e) => setCampaignFormData({ ...campaignFormData, status: e.target.value as any })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      >
                        <option value="scheduled">Agendada</option>
                        <option value="active">Ativa</option>
                        <option value="completed">Concluída</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Início</label>
                      <input
                        type="date"
                        value={campaignFormData.startDate}
                        onChange={(e) => setCampaignFormData({ ...campaignFormData, startDate: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Fim</label>
                      <input
                        type="date"
                        value={campaignFormData.endDate}
                        onChange={(e) => setCampaignFormData({ ...campaignFormData, endDate: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40 ml-4">Descrição</label>
                    <textarea
                      value={campaignFormData.description}
                      onChange={(e) => setCampaignFormData({ ...campaignFormData, description: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-sm text-white focus:outline-none focus:border-accent transition-all h-24 resize-none"
                    />
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsAddingCampaign(false)}
                      className="flex-1 px-8 py-4 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-white hover:bg-white/5 transition-all flex items-center justify-center gap-2 group"
                    >
                      <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 px-8 py-4 bg-accent text-black rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-accent/90 transition-all disabled:opacity-50"
                    >
                      {isSaving ? 'Salvando...' : 'Salvar Campanha'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
          {/* Confirmation Modal */}
          {isConfirming && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-zinc-900 border border-white/10 rounded-[2.5rem] w-full max-w-md overflow-hidden"
              >
                <div className="p-8 text-center">
                  <div className={`w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center ${
                    confirmConfig.type === 'danger' ? 'bg-red-500/20 text-red-500' :
                    confirmConfig.type === 'warning' ? 'bg-amber-500/20 text-amber-500' :
                    'bg-accent/20 text-accent'
                  }`}>
                    <AlertTriangle className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-light tracking-wider uppercase mb-2">{confirmConfig.title}</h3>
                  <p className="text-white/60 text-sm mb-8">{confirmConfig.message}</p>
                  <div className="flex gap-4">
                    <button
                      onClick={() => setIsConfirming(false)}
                      className="flex-1 px-6 py-4 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-widest text-white hover:bg-white/5 transition-all flex items-center justify-center gap-2 group"
                    >
                      <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                      Voltar
                    </button>
                    <button
                      onClick={() => {
                        confirmConfig.onConfirm();
                        setIsConfirming(false);
                      }}
                      className={`flex-1 px-6 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                        confirmConfig.type === 'danger' ? 'bg-red-500 text-white hover:bg-red-600' :
                        confirmConfig.type === 'warning' ? 'bg-amber-500 text-black hover:bg-amber-600' :
                        'bg-accent text-black hover:bg-accent/90'
                      }`}
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Toast Notification */}
          {notification.visible && (
            <div className="fixed bottom-8 right-8 z-[100]">
              <motion.div
                initial={{ opacity: 0, y: 20, x: 20 }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                exit={{ opacity: 0, y: 20, x: 20 }}
                className={`px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border ${
                  notification.type === 'success' ? 'bg-zinc-900 border-green-500/50 text-green-500' :
                  notification.type === 'error' ? 'bg-zinc-900 border-red-500/50 text-red-500' :
                  'bg-zinc-900 border-accent/50 text-accent'
                }`}
              >
                {notification.type === 'success' ? <CheckCircle className="h-5 w-5" /> :
                 notification.type === 'error' ? <XCircle className="h-5 w-5" /> :
                 <Info className="h-5 w-5" />}
                <span className="text-sm font-medium tracking-wide">{notification.message}</span>
              </motion.div>
            </div>
          )}

          {isViewingHistory && renderHistoryModal()}
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;
