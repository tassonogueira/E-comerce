import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, onAuthStateChanged, User, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateFirebaseProfile, doc, setDoc, db, GoogleAuthProvider, signInWithPopup, getDoc, getDocs, query, where, collection, deleteDoc } from '../firebase';

interface UserProfile {
  uid?: string;
  email: string;
  name: string;
  role?: 'admin' | 'client';
  status?: 'active' | 'inactive' | 'pending';
  permissions?: any;
  cep: string;
  city: string;
  phone?: string;
  whatsapp?: string;
  cpf?: string;
  birthDate?: string;
  address?: {
    cep: string;
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  loyaltyPoints?: number;
  loyaltyTier?: string;
  preferences?: {
    newsletter: boolean;
    fragrancePreferences: string[];
  };
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; isAdmin: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; isAdmin: boolean; error?: string }>;
  signup: (email: string, password: string, name: string, cep: string, additionalData?: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('userProfile');
    return saved ? JSON.parse(saved) : null;
  });
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('isAdmin') === 'true';
  });  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user && user.email) {
        const lowerEmail = user.email.toLowerCase().trim();
        let isAdminUser = false;
        
        // Try to fetch profile from Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const profileData = userDoc.data() as UserProfile;
            setProfile(profileData);
            isAdminUser = profileData.role === 'admin' || isAdminUser;
            localStorage.setItem('userProfile', JSON.stringify(profileData));
          } else {
            // Check for collaborator eligibility
            const inviteDoc = await getDoc(doc(db, 'collaborator_invites', lowerEmail));
            
            if (inviteDoc.exists()) {
              const inviteData = inviteDoc.data();
              
              if (inviteData.status === 'pausado') {
                console.log('AuthContext: Collaborator is paused, not granting admin role');
                isAdminUser = false;
              } else {
                const adminProfile = { 
                  email: lowerEmail,
                  name: user.displayName || lowerEmail.split('@')[0],
                  uid: user.uid,
                  role: 'admin',
                  status: 'ativo',
                  permissions: inviteData.permissions,
                  cep: '01001-000',
                  city: 'São Paulo',
                  createdAt: new Date(),
                  updatedAt: new Date()
                } as any as UserProfile;
                
                setProfile(adminProfile);
                localStorage.setItem('userProfile', JSON.stringify(adminProfile));
                
                // Create the real user document
                await setDoc(doc(db, 'users', user.uid), adminProfile);
                
                // Update invite status to active
                await setDoc(doc(db, 'collaborator_invites', lowerEmail), { status: 'ativo' }, { merge: true });
                
                isAdminUser = true;
              }
            } else if (isAdminUser) {
              const adminProfile: UserProfile = { 
                email: user.email, 
                name: user.displayName || 'Administrador', 
                role: 'admin',
                status: 'active',
                cep: '01001-000', 
                city: 'São Paulo',
                loyaltyPoints: 9999,
                loyaltyTier: 'platinum'
              } as any;
              setProfile(adminProfile);
              localStorage.setItem('userProfile', JSON.stringify(adminProfile));
            }
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
        }

        setIsAdmin(isAdminUser); localStorage.setItem('isAdmin', isAdminUser ? 'true' : 'false'); } else { setProfile(null); setIsAdmin(false); localStorage.removeItem('userProfile'); localStorage.removeItem('isAdmin'); } setLoading(false);
    });
    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    const lowerEmail = email.toLowerCase().trim();
    try {
      const result = await signInWithEmailAndPassword(auth, lowerEmail, password);
      const user = result.user;
      
      let isAdminUser = false;
      
      // Fetch profile from Firestore
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        
        // Check for collaborator eligibility
        const inviteDoc = await getDoc(doc(db, 'collaborator_invites', lowerEmail));
        
        if (inviteDoc.exists()) {
          console.log('AuthContext: Found collaborator eligibility during login');
          const inviteData = inviteDoc.data();
          
          if (inviteData.status === 'pausado') {
            return { success: false, isAdmin: false, error: 'Suas permissões de colaborador estão temporariamente pausadas. Entre em contato com o administrador principal.' };
          }

          let existingData = {};
          if (userDoc.exists()) {
            existingData = userDoc.data();
          }

          const adminProfile = { 
            ...existingData,
            uid: user.uid,
            email: lowerEmail,
            name: user.displayName || (existingData as any).name || lowerEmail.split('@')[0],
            status: 'ativo',
            role: 'admin',
            permissions: inviteData.permissions,
            updatedAt: new Date()
          } as any as UserProfile;
          
          setProfile(adminProfile);
          localStorage.setItem('userProfile', JSON.stringify(adminProfile));
          
          // Update/Create the real user document
          await setDoc(doc(db, 'users', user.uid), adminProfile);
          
          // Update invite status to active
          await setDoc(doc(db, 'collaborator_invites', lowerEmail), { status: 'ativo' }, { merge: true });
          
          isAdminUser = true;
        } else if (userDoc.exists()) {
          const profileData = userDoc.data() as UserProfile;
          setProfile(profileData);
          isAdminUser = profileData.role === 'admin' || isAdminUser;
          localStorage.setItem('userProfile', JSON.stringify(profileData));
        } else if (isAdminUser) {
          // Hardcoded admin but no doc yet
          const adminProfile: UserProfile = { 
            email: lowerEmail, 
            name: user.displayName || 'Administrador', 
            role: 'admin',
            status: 'active',
            cep: '01001-000', 
            city: 'São Paulo',
            loyaltyPoints: 9999,
            loyaltyTier: 'platinum'
          } as any;
          setProfile(adminProfile);
          localStorage.setItem('userProfile', JSON.stringify(adminProfile));
          await setDoc(doc(db, 'users', user.uid), {
            ...adminProfile,
            uid: user.uid,
            createdAt: new Date(),
            updatedAt: new Date()
          });
        }
      } catch (error) {
        console.error("Error fetching profile on login:", error);
      }

      if (isAdminUser) {
        setIsAdmin(true);        localStorage.setItem('isAdmin', 'true');      } else {
        setIsAdmin(false);
        localStorage.setItem('isAdmin', 'false');
      }
      
      return { success: true, isAdmin: isAdminUser };
    } catch (error: any) {
      console.error('Login error:', error);
      
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential' || error.code === 'auth/invalid-login-credentials') {
        return { 
          success: false, 
          isAdmin: false, 
          error: 'E-mail ou senha incorretos. Se você recebeu um convite para ser administrador, certifique-se de criar sua conta na aba "Cadastro" primeiro.' 
        };
      }

      if (error.code === 'auth/invalid-email') {
        return { 
          success: false, 
          isAdmin: false, 
          error: 'O formato do e-mail é inválido.' 
        };
      }

      if (error.code === 'auth/user-disabled') {
        return { 
          success: false, 
          isAdmin: false, 
          error: 'Esta conta foi desativada. Entre em contato com o suporte.' 
        };
      }
      
      return { success: false, isAdmin: false, error: error.message }; } };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const lowerEmail = (user.email || '').toLowerCase().trim();
      
      let isAdminUser = false;
      
      // Fetch profile from Firestore
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        
        // Check for collaborator eligibility
        const inviteDoc = await getDoc(doc(db, 'collaborator_invites', lowerEmail));
        
        if (inviteDoc.exists()) {
          console.log('AuthContext: Found collaborator eligibility during Google login');
          const inviteData = inviteDoc.data();
          
          if (inviteData.status === 'pausado') {
            // We can't easily return an error from here without changing the return type or throwing
            // For now, let's just not set them as admin and they will be treated as client
            console.log('AuthContext: Collaborator is paused during Google login');
            isAdminUser = false;
          } else {
            let existingData = {};
            if (userDoc.exists()) {
              existingData = userDoc.data();
            }

            const adminProfile = { 
              ...existingData,
              uid: user.uid,
              email: lowerEmail,
              name: user.displayName || (existingData as any).name || lowerEmail.split('@')[0],
              status: 'ativo',
              role: 'admin',
              permissions: inviteData.permissions,
              updatedAt: new Date()
            } as any as UserProfile;
            
            setProfile(adminProfile);
            localStorage.setItem('userProfile', JSON.stringify(adminProfile));
            
            // Update/Create the real user document
            await setDoc(doc(db, 'users', user.uid), adminProfile);
            
            // Update invite status to active
            await setDoc(doc(db, 'collaborator_invites', lowerEmail), { status: 'ativo' }, { merge: true });
            
            isAdminUser = true;
          }
        } else if (userDoc.exists()) {
          const profileData = userDoc.data() as UserProfile;
          setProfile(profileData);
          isAdminUser = profileData.role === 'admin' || isAdminUser;
          localStorage.setItem('userProfile', JSON.stringify(profileData));
        } else if (isAdminUser) {
          const adminProfile = { 
            email: lowerEmail, 
            name: user.displayName || 'Administrador', 
            role: 'admin',
            status: 'active',
            cep: '01001-000', 
            city: 'São Paulo' 
          } as any as UserProfile;
          setProfile(adminProfile);
          localStorage.setItem('userProfile', JSON.stringify(adminProfile));
          await setDoc(doc(db, 'users', user.uid), {
            ...adminProfile,
            uid: user.uid,
            updatedAt: new Date()
          });
        } else {
          const customerProfile = { 
            email: lowerEmail, 
            name: user.displayName || lowerEmail.split('@')[0], 
            role: 'client',
            status: 'active',
            cep: '40010-000', 
            city: 'Salvador' 
          } as any as UserProfile;
          setProfile(customerProfile);
          localStorage.setItem('userProfile', JSON.stringify(customerProfile));
          await setDoc(doc(db, 'users', user.uid), {
            ...customerProfile,
            uid: user.uid,
            updatedAt: new Date()
          }, { merge: true });
        }
      } catch (error) {
        console.error("Error fetching profile on Google login:", error);
      }

      if (isAdminUser) {
        setIsAdmin(true);        localStorage.setItem('isAdmin', 'true');      } else {
        setIsAdmin(false);
        localStorage.setItem('isAdmin', 'false');
      }
      
      return { success: true, isAdmin: isAdminUser };
    } catch (error: any) {
      console.error('Google Login error:', error);
      if (error.code === 'auth/operation-not-allowed') {
        return { 
          success: false, 
          isAdmin: false, 
          error: 'ERRO: O login com Google não está ativado no seu Firebase Console. Ative-o em Authentication > Sign-in method.' 
        };
      }
      return { success: false, isAdmin: false, error: error.message };
    }
  };

  const signup = async (email: string, password: string, name: string, cep: string, additionalData: Partial<UserProfile> = {}) => {
    const lowerEmail = email.toLowerCase().trim();
    try {
      const result = await createUserWithEmailAndPassword(auth, lowerEmail, password);
      const user = result.user;
      
      await updateFirebaseProfile(user, { displayName: name });
      
      // Check for collaborator eligibility
      const inviteDoc = await getDoc(doc(db, 'collaborator_invites', lowerEmail));
      
      let finalProfile: UserProfile;
      let isNowAdmin = false;

      if (inviteDoc.exists()) {
        const inviteData = inviteDoc.data();
        
        if (inviteData.status === 'pausado') {
          return { success: false, error: 'Suas permissões de colaborador estão temporariamente pausadas. Entre em contato com o administrador principal.' };
        }

        finalProfile = { 
          email: lowerEmail,
          name: name,
          uid: user.uid,
          role: 'admin',
          status: 'ativo',
          permissions: inviteData.permissions,
          cep: cep,
          city: (cep.startsWith('0') || cep.startsWith('1')) ? 'São Paulo' : 'Salvador',
          ...additionalData,
          updatedAt: new Date()
        } as any;
        
        // Update invite status to active
        await setDoc(doc(db, 'collaborator_invites', lowerEmail), { status: 'ativo' }, { merge: true });
        
        isNowAdmin = true;
      } else {
        finalProfile = { 
          email, 
          name, 
          cep, 
          city: (cep.startsWith('0') || cep.startsWith('1')) ? 'São Paulo' : 'Salvador',
          role: 'client',
          status: 'active',
          ...additionalData,
          loyaltyPoints: 0,
          loyaltyTier: 'bronze'
        } as any;
        isNowAdmin = finalProfile.role === 'admin';
      }
      
      setProfile(finalProfile);
      localStorage.setItem('userProfile', JSON.stringify(finalProfile));
      setIsAdmin(isNowAdmin);
      localStorage.setItem('isAdmin', isNowAdmin ? 'true' : 'false');
      
      // Save profile to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        ...finalProfile,
        uid: user.uid,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      return { success: true };
    } catch (error: any) {
      console.error('Signup error:', error);
      
      if (error.code === 'auth/email-already-in-use') {
        return { 
          success: false, 
          error: 'Este e-mail já está em uso. Tente fazer login ou use outro e-mail.' 
        };
      }

      if (error.code === 'auth/weak-password') {
        return { 
          success: false, 
          error: 'A senha é muito fraca. Use pelo menos 6 caracteres.' 
        };
      }

      if (error.code === 'auth/invalid-email') {
        return { 
          success: false, 
          error: 'O formato do e-mail é inválido.' 
        };
      }

      if (error.code === 'auth/operation-not-allowed') {
        return { 
          success: false, 
          error: 'ERRO: O cadastro por E-mail/Senha está desativado no Firebase Console. Ative-o para permitir novos usuários.' 
        };
      }
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await auth.signOut();
      setIsAdmin(false);      setProfile(null);
      localStorage.removeItem('isAdmin');      localStorage.removeItem('userProfile');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Inactivity timeout (5 minutes)
  useEffect(() => {
    if (!user) return;

    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        console.log('Inactivity timeout reached. Logging out...');
        logout();
      }, 5 * 60 * 1000); // 5 minutes
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => document.addEventListener(event, resetTimer));

    resetTimer(); // Initial call

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach(event => document.removeEventListener(event, resetTimer));
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, profile, isAdmin, isAuthenticated: !!user, loading, login, loginWithGoogle, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
