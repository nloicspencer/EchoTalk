import {
  createContext, useContext, useEffect, useRef, useState, ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged, signInWithEmailAndPassword,
  sendPasswordResetEmail, sendEmailVerification,
  signOut, User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { getApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth, db } from '../services/firebase';
import { OISEAUX, UserProfile } from '../types';
import { verifierSuspension } from '../hooks/useModeration';
import { cleRecherche } from '../hooks/useMentions';
import { VERSION_DOCUMENTS_LEGAUX } from '../constants/documentsLegaux';

// La liste des communes (32 625 entrées, ~517 Ko) n'est chargée qu'au
// moment où quelqu'un s'inscrit réellement — pas à chaque ouverture de
// l'application. L'import dynamique la place dans un fichier séparé
// (découpé automatiquement par Vite), téléchargé uniquement ici.
// Vérification de l'adresse e-mail (31/10/2026) — e-mails Firebase en
// français, et lien « Continuer » qui ramène sur EchoTalk après la
// confirmation.
auth.languageCode = 'fr';
const PARAMETRES_LIEN_VERIFICATION = { url: 'https://echotalk.fr/' };

// E-mail de vérification envoyé par NOTRE Cloud Function (31/10/2026),
// depuis notifications@echotalk.fr, avec la mention des 3 jours. Si elle
// échoue (panne, boîte Gandi indisponible), on se rabat sur l'e-mail
// standard de Firebase pour ne jamais bloquer une inscription.
// « Trop de demandes » est la seule erreur qu'on remonte telle quelle.
async function envoyerVerification(u: User) {
  try {
    const appel = httpsCallable(getFunctions(getApp(), 'europe-west9'), 'envoyerEmailVerification');
    const reponse = await appel();
    // Envoi trop rapproché du précédent (30/11/2026) : le serveur indique
    // combien de secondes attendre ; on le remonte à l'écran.
    const attente = (reponse.data as { attente?: number } | null)?.attente;
    if (attente) {
      throw Object.assign(new Error('Patientez avant de renvoyer.'), { code: 'echotalk/attente', attente });
    }
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'echotalk/attente') throw err;
    if (code.includes('resource-exhausted')) {
      throw Object.assign(new Error('Trop de demandes.'), { code: 'auth/too-many-requests' });
    }
    console.warn('E-mail EchoTalk indisponible, e-mail Firebase envoyé à la place :', err);
    await sendEmailVerification(u, PARAMETRES_LIEN_VERIFICATION);
  }
}

let villesCache: string[] | null = null;
async function chargerVilles(): Promise<string[]> {
  if (villesCache) return villesCache;
  const module = await import('../data/communes.json');
  villesCache = module.default as string[];
  return villesCache;
}

async function genererPseudo(): Promise<string> {
  const villes = await chargerVilles();
  const oiseau = OISEAUX[Math.floor(Math.random() * OISEAUX.length)];
  const ville = villes[Math.floor(Math.random() * villes.length)];
  return `${oiseau} ${ville}`;
}

async function genererPseudoUnique(): Promise<string> {
  let pseudo = await genererPseudo();
  let tentatives = 0;
  while (tentatives < 10) {
    const snap = await getDoc(doc(db, 'pseudos', pseudo));
    if (!snap.exists()) return pseudo;
    pseudo = await genererPseudo();
    tentatives++;
  }
  return pseudo + Math.floor(Math.random() * 999);
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  inscription: (
    email: string, password: string, prenom: string, nom: string,
    dateNaissance: string, civilite?: string
  ) => Promise<UserProfile>;
  connexion: (email: string, password: string) => Promise<import('firebase/auth').UserCredential>;
  reinitialiserMotDePasse: (email: string) => Promise<void>;
  deconnexion: () => Promise<void>;
  // Vérification de l'adresse e-mail (31/10/2026) : tant qu'elle est à
  // false, App.tsx n'affiche que l'écran « Vérifiez votre boîte mail ».
  emailVerifie: boolean;
  // Relit l'état réel du compte. appliquer = false : ne débloque pas encore
  // l'appli (l'écran affiche d'abord « Adresse confirmée »), voir validerEmail.
  verifierEmail: (appliquer?: boolean) => Promise<boolean>;
  validerEmail: () => void;
  renvoyerEmailVerification: () => Promise<void>;
  suspension: { suspendu: boolean; banni: boolean; message: string };
  messageDeconnexion: string;
  effacerMessageDeconnexion: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Toute la logique d'authentification vit ici, dans UNE SEULE instance
// (montée une fois par <AuthProvider> dans App.tsx). Avant ce fix, chaque
// composant qui appelait useAuth() créait son propre listener Firebase et
// son propre état — d'où les messages de suspension perdus et le flash
// du Fil avant redirection (deux instances concurrentes, désynchronisées).
function useAuthState(): AuthContextValue {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [suspension, setSuspension] = useState<{ suspendu: boolean; banni: boolean; message: string }>
    ({ suspendu: false, banni: false, message: '' });
  const [messageDeconnexion, setMessageDeconnexion] = useState('');
  const [emailVerifie, setEmailVerifie] = useState(false);
  const unsubUserRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (unsubUserRef.current) { unsubUserRef.current(); unsubUserRef.current = null; }
      setUser(u);
      setEmailVerifie(!!u?.emailVerified);
      // (07/11/2026) Si l'adresse a été confirmée entre-temps (lien cliqué
      // ailleurs), c'est l'écran de vérification qui s'en aperçoit dès son
      // affichage : il montre « Adresse confirmée », puis laisse passer.
      if (u) {
        const userRef = doc(db, 'users', u.uid);

        const demarrerSnapshot = (tentative = 0) => {
          const unsub = onSnapshot(userRef, async (snap) => {
            if (!snap.exists()) return;
            const data = snap.data() as UserProfile & {
              suspension?: { type: string; jusqu: Date | { seconds: number } | null; banni: boolean; raison?: string }
            };
            const etat = verifierSuspension(data.suspension);
            if (etat.banni || etat.suspendu) {
              setMessageDeconnexion(etat.message);
              setSuspension(etat);
              setProfile(null);
              await signOut(auth);
              return;
            }
            setProfile(data);
            setSuspension({ suspendu: false, banni: false, message: '' });
          }, async (error) => {
            if (error.code === 'permission-denied' && tentative < 3) {
              try { await u.getIdToken(true); } catch {}
              setTimeout(() => demarrerSnapshot(tentative + 1), 500 * (tentative + 1));
            }
          });
          unsubUserRef.current = unsub;
        };

        demarrerSnapshot();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => { unsubAuth(); if (unsubUserRef.current) unsubUserRef.current(); };
  }, []);

  const inscription = async (
    email: string, password: string, prenom: string, nom: string,
    dateNaissance: string, civilite: string = 'nr'
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await cred.user.getIdToken(true);
    const pseudo = await genererPseudoUnique();
    const newProfile: UserProfile = {
      uid: cred.user.uid, pseudo, createdAt: new Date(),
      echosPublies: 0, jarresBleuesRecues: 0, jarresBleuesPartagees: 0,
      coeursRecus: 0, stockJarresBleues: 15, stockJarresRoses: 0,
    };
    // Preuve de consentement CGU/Politique de confidentialité (12/08/2026).
    // Ce champ n'est écrit qu'ici, à l'unique point d'entrée de création
    // de compte, et couplé à la case à cocher obligatoire dans
    // AuthPage.tsx (le formulaire bloque la soumission tant qu'elle n'est
    // pas cochée) — inscription() ne prend pas de paramètre séparé pour
    // ça, "accepte: true" reflète directement cette contrainte du
    // formulaire, pas une valeur arbitraire.
    const consentementLegal = {
      accepte: true,
      horodatage: serverTimestamp(),
      versionDocuments: VERSION_DOCUMENTS_LEGAUX,
    };
    const docData = {
      ...newProfile, prenom, nom, dateNaissance, civilite, email, suspension: null,
      consentementLegal,
      // Accueil (07/11/2026) : l'écran de bienvenue (pseudo, philosophie,
      // règles) s'affiche à la première entrée dans l'appli, après la
      // confirmation de l'adresse, puis ce champ passe à false.
      accueilAVoir: true,
    };

    try {
      await setDoc(doc(db, 'users', cred.user.uid), docData);
      console.log('setDoc users réussi !');
    } catch (e) {
      console.error('setDoc users échoué :', e);
      throw e;
    }

    try {
      await setDoc(doc(db, 'pseudos', pseudo), { uid: cred.user.uid });
      console.log('setDoc pseudos réussi !');
    } catch (e) {
      console.error('setDoc pseudos échoué :', e);
    }

    try {
      // "alea" : nombre aléatoire fixé une fois pour toutes à la création
      // du compte, utilisé par tirerDestinataireAleatoire() (Écho-Bouteille)
      // pour piocher un destinataire au hasard sans jamais avoir à lire
      // toute la collection annuaire, même à grande échelle.
      // pseudo + cle (19/10/2026) : servent à l'autocomplétion des tags
      // @pseudonyme (voir useMentions.ts). cle = pseudo en minuscules,
      // sans accents ni espaces, pour la recherche par préfixe.
      await setDoc(doc(db, 'annuaire', cred.user.uid), {
        uid: cred.user.uid, banni: false, alea: Math.random(),
        pseudo, cle: cleRecherche(pseudo),
      });
      console.log('setDoc annuaire réussi !');
    } catch (e) {
      console.error('setDoc annuaire échoué :', e);
    }

    // E-mail de vérification (31/10/2026). Un échec d'envoi ne bloque pas
    // l'inscription : l'écran de vérification propose « Renvoyer l'e-mail ».
    try {
      await envoyerVerification(cred.user);
    } catch (e) {
      console.error('Envoi de l\'e-mail de vérification échoué :', e);
    }

    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (snap.exists()) {
      setProfile(snap.data() as UserProfile);
    } else {
      setProfile(newProfile);
    }
    return newProfile;
  };

  const connexion = async (email: string, password: string) => {
    setMessageDeconnexion('');
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const ref = doc(db, 'users', cred.user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as { suspension?: { type: string; jusqu: Date | { seconds: number } | null; banni: boolean; raison?: string } };
      const etat = verifierSuspension(data.suspension);
      if (etat.banni || etat.suspendu) {
        await signOut(auth);
        throw new Error(etat.message);
      }
    }
    return cred;
  };

  // Firebase gère l'intégralité du parcours après l'envoi : l'email
  // contenant le lien, ET la page de saisie du nouveau mot de passe
  // elle-même (hébergée par Firebase, pas besoin de la construire ici).
  //
  // On ne distingue jamais "email inconnu" de "email envoyé avec succès"
  // dans le message renvoyé à l'utilisateur — bonne pratique de sécurité
  // qui évite de révéler à quelqu'un de malveillant quels emails sont
  // déjà inscrits sur EchoTalk.
  const reinitialiserMotDePasse = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err: unknown) {
      // auth/user-not-found est volontairement avalé ici : on ne le
      // révèle jamais à l'appelant, le message affiché reste identique
      // que le compte existe ou non.
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/user-not-found') throw err;
    }
  };

  // Relit l'état du compte chez Firebase (la confirmation se fait dans un
  // autre onglet, ou dans Safari sur iPhone). Si l'adresse est confirmée,
  // on force un nouveau jeton de connexion : c'est lui que les règles
  // Firestore lisent (email_verified), l'ancien dirait encore « non ».
  const verifierEmail = async (appliquer = true) => {
    const u = auth.currentUser;
    if (!u) return false;
    await u.reload();
    if (u.emailVerified) {
      await u.getIdToken(true);
      if (appliquer) setEmailVerifie(true);
      return true;
    }
    return false;
  };

  const renvoyerEmailVerification = async () => {
    const u = auth.currentUser;
    if (!u) return;
    await envoyerVerification(u);
  };

  const deconnexion = async () => {
    await signOut(auth);
    setProfile(null);
    setMessageDeconnexion('');
    setSuspension({ suspendu: false, banni: false, message: '' });
  };

  const effacerMessageDeconnexion = () => setMessageDeconnexion('');

  return {
    user, profile, loading, inscription, connexion, reinitialiserMotDePasse,
    deconnexion, suspension, messageDeconnexion, effacerMessageDeconnexion,
    emailVerifie, verifierEmail, renvoyerEmailVerification,
    validerEmail: () => setEmailVerifie(true),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const value = useAuthState();
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth() doit être appelé à l\'intérieur de <AuthProvider>. Vérifie que App.tsx enveloppe bien l\'application.');
  }
  return ctx;
}
