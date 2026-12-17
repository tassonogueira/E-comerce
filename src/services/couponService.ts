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
  getDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Coupon } from '../types';

const COLLECTION_NAME = 'coupons';

export const couponService = {
  async getAllCoupons(): Promise<Coupon[]> {
    try {
      const q = query(collection(db, COLLECTION_NAME), orderBy('code', 'asc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => doc.data() as Coupon);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      return [];
    }
  },

  async createCoupon(coupon: Coupon): Promise<void> {
    try {
      const docRef = doc(db, COLLECTION_NAME, coupon.code);
      await setDoc(docRef, {
        ...coupon,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
    }
  },

  async updateCoupon(code: string, coupon: Partial<Coupon>): Promise<void> {
    try {
      const docRef = doc(db, COLLECTION_NAME, code);
      await updateDoc(docRef, {
        ...coupon,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_NAME}/${code}`);
    }
  },

  async deleteCoupon(code: string): Promise<void> {
    try {
      const docRef = doc(db, COLLECTION_NAME, code);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${code}`);
    }
  },

  async seedCoupons(initialCoupons: Coupon[]): Promise<void> {
    try {
      const existing = await this.getAllCoupons();
      if (existing.length > 0) return;

      for (const coupon of initialCoupons) {
        await this.createCoupon(coupon);
      }
    } catch (error) {
      console.error('Error seeding coupons:', error);
    }
  }
};
