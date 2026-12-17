import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  deleteDoc, 
  updateDoc, 
  query, 
  orderBy,
  serverTimestamp,
  getDoc,
  where,
  addDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, storage, ref, uploadBytes, getDownloadURL } from '../firebase';
import { Product, Review } from '../types';

const COLLECTION_NAME = 'products';
const REVIEWS_COLLECTION = 'reviews';

export const productService = {
  async uploadImage(file: File): Promise<string> {
    try {
      const storageRef = ref(storage, `products/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  },

  async getAllProducts(): Promise<Product[]> {
    try {
      const q = query(collection(db, COLLECTION_NAME), orderBy('name', 'asc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      } as Product));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      return [];
    }
  },

  async getProduct(id: string): Promise<Product | null> {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { ...docSnap.data(), id: docSnap.id } as Product;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${COLLECTION_NAME}/${id}`);
      return null;
    }
  },

  async createProduct(product: Omit<Product, 'id'> & { id?: string }): Promise<string> {
    try {
      const id = product.id || Math.random().toString(36).substr(2, 9);
      const docRef = doc(db, COLLECTION_NAME, id);
      const now = serverTimestamp();
      
      await setDoc(docRef, {
        ...product,
        id,
        createdAt: now,
        updatedAt: now
      });
      
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
      return '';
    }
  },

  async updateProduct(id: string, product: Partial<Product>): Promise<void> {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(docRef, {
        ...product,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_NAME}/${id}`);
    }
  },

  async deleteProduct(id: string): Promise<void> {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${id}`);
    }
  },

  async duplicateProduct(id: string): Promise<string> {
    try {
      const product = await this.getProduct(id);
      if (!product) throw new Error('Product not found');
      
      const { id: oldId, createdAt, updatedAt, ...rest } = product;
      const newId = `${oldId}-copy-${Math.random().toString(36).substr(2, 4)}`;
      const newProduct = {
        ...rest,
        id: newId,
        name: `${rest.name} (Cópia)`,
        sku: `${rest.sku}-COPY`
      };
      
      return await this.createProduct(newProduct);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
      return '';
    }
  },

  async seedProducts(initialProducts: Product[]): Promise<void> {
    try {
      const existing = await this.getAllProducts();
      if (existing.length > 0) return;

      const mockReviews = [
        { userName: "Maria Silva", rating: 5, comment: "Fragrância maravilhosa, superou minhas expectativas!" },
        { userName: "João Santos", rating: 5, comment: "Excelente fixação e projeção. Recomendo muito." },
        { userName: "Ana Oliveira", rating: 4, comment: "Muito bom, entrega rápida e produto original." },
        { userName: "Pedro Costa", rating: 5, comment: "O melhor perfume que já usei. Vale cada centavo." },
        { userName: "Carla Souza", rating: 5, comment: "Simplesmente encantada com a sofisticação deste aroma." }
      ];

      for (const product of initialProducts) {
        // Apply 95% markup to original prices if they are from the initial data
        const productWithMarkup = {
          ...product,
          price: Number((product.price * 1.95).toFixed(2)),
          promotionalPrice: product.promotionalPrice ? Number((product.promotionalPrice * 1.95).toFixed(2)) : undefined,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        const productId = await this.createProduct(productWithMarkup);
        
        // Add 2-3 mock reviews for each product
        const numReviews = Math.floor(Math.random() * 2) + 2; // 2 or 3 reviews
        const selectedReviews = [...mockReviews].sort(() => 0.5 - Math.random()).slice(0, numReviews);
        
        for (const review of selectedReviews) {
          await this.addReview(productId, {
            userId: "mock-user-id",
            userName: review.userName,
            rating: review.rating,
            comment: review.comment
          });
        }
      }
    } catch (error) {
      console.error('Error seeding products:', error);
    }
  },

  async getReviewsByProductId(productId: string): Promise<Review[]> {
    try {
      const q = query(
        collection(db, REVIEWS_COLLECTION),
        where('productId', '==', productId),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const reviews = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      } as Review));

      if (reviews.length === 0) {
        // Return mock reviews if no real ones exist
        return [
          { 
            id: 'mock-1', 
            productId, 
            userId: 'mock-user-1', 
            userName: "Ana Silva", 
            rating: 5, 
            comment: "Simplesmente maravilhoso! O aroma é sofisticado e dura o dia todo na pele. Recomendo muito!",
            createdAt: { toDate: () => new Date(Date.now() - 86400000 * 2) } 
          },
          { 
            id: 'mock-2', 
            productId, 
            userId: 'mock-user-2', 
            userName: "Mariana Costa", 
            rating: 5, 
            comment: "Melhor compra que já fiz. A fragrância é idêntica ao que eu esperava, muito luxuosa.",
            createdAt: { toDate: () => new Date(Date.now() - 86400000 * 5) } 
          },
          { 
            id: 'mock-3', 
            productId, 
            userId: 'mock-user-3', 
            userName: "Beatriz Oliveira", 
            rating: 4, 
            comment: "Muito bom, entrega rápida e o produto veio bem embalado. O cheiro é incrível.",
            createdAt: { toDate: () => new Date(Date.now() - 86400000 * 10) } 
          }
        ];
      }

      return reviews;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, REVIEWS_COLLECTION);
      return [];
    }
  },

  async addReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, REVIEWS_COLLECTION), {
        ...review,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, REVIEWS_COLLECTION);
      throw error;
    }
  }
};
