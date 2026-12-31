export type EchoType = 'libre' | 'ouvert';
export type Tonalite = 'soleil' | 'pluie';

// Tag @pseudonyme (19/10/2026) : personne taguée dans un Écho ou une
// EchoRep, choisie dans la liste de suggestions (voir useMentions.ts).
export interface Mention {
  uid: string;
  pseudo: string;
}

export interface Echo {
  id: string;
  contenu: string;
  auteurId: string;
  auteurPseudo: string;
  tonalite: Tonalite;
  type: EchoType;
  categorie: string;
  createdAt: Date;
  // Position dans le Fil (17/10/2026) : date de publication, puis date de
  // la dernière réouverture pour un Écho Ouvert. Absent sur les anciens
  // échos tant qu'ils n'ont pas été remplis : retomber alors sur createdAt.
  remonteeAt?: Date;
  // Personnes taguées (19/10/2026), 5 au maximum. Absent sur les échos
  // publiés avant les tags.
  mentions?: Mention[];
  // Réactions
  jarresBleues: number;
  coeurs: number;
  coeursBrises: number;
  // Levier n°2 — Référencement naturel (Google/IA). Choix actif de
  // l'auteur à la publication, décoché par défaut. Rend l'Écho consultable
  // via la page publique /e/{id} sans balise "noindex", donc indexable
  // par les moteurs de recherche et les IA. S'applique à Écho Libre et
  // Écho Ouvert ; absent = non découvrable (comportement par défaut,
  // équivalent à false).
  decouvrable?: boolean;
  // Écho Ouvert uniquement
  placesMax?: 3 | 6 | 8;
  placesOccupees?: number;
  periodicitéJours?: 2 | 6 | 10;
  ouvertureCount?: number;
  reouverturesRestantes?: number; // max 3
  estOuvert?: boolean;
  expiresAt?: Date;
  // Écho Solidaire
  estSolidaire?: boolean;
  modifie?: boolean;
  supprime?: boolean;
  updatedAt?: Date;
  clotureManuellement?: boolean;
  suppressionAt?: Date;
  solidaireDepuis?: Date;
  solidaireJusquau?: Date;
  solidaireTermineAt?: Date;
  jarresRoses?: number;
  // Modération
  masque?: boolean;
  raisonModeration?: string;
}

export interface UserProfile {
  uid: string;
  pseudo: string; // Oiseau + Ville
  createdAt: Date;
  echosPublies: number;
  jarresBleuesRecues: number;
  jarresBleuesPartagees: number;
  coeursRecus: number;
  role?: 'admin' | 'moderateur'; // absent = membre standard
  // Stock de jarres (packs, Écho Solidaire)
  stockJarresBleues: number;
  stockJarresRoses: number;
}

export interface EchoRep {
  id: string;
  echoId: string;
  auteurId: string;
  auteurPseudo: string;
  contenu: string;
  createdAt: Date;
}

export const CATEGORIES = [
  { id: 'tous', label: 'Tous', emoji: '✨' },
  { id: 'famille', label: 'Famille', emoji: '👨‍👩‍👧' },
  { id: 'couple', label: 'Couple', emoji: '💑' },
  { id: 'amour', label: 'Amour', emoji: '❤️' },
  { id: 'amitie', label: 'Amitié', emoji: '🤝' },
  { id: 'travail', label: 'Travail', emoji: '💼' },
  { id: 'entrepreneuriat', label: 'Entrepreneuriat', emoji: '🚀' },
  { id: 'sante', label: 'Santé', emoji: '🌿' },
  { id: 'sport', label: 'Sport', emoji: '⚽' },
  { id: 'voyages', label: 'Voyages', emoji: '✈️' },
  { id: 'creativite', label: 'Créativité', emoji: '🎨' },
  { id: 'solitude', label: 'Solitude', emoji: '🌙' },
  { id: 'joie', label: 'Joie', emoji: '🌟' },
] as const;

// Liste élargie à 31 (depuis 24) pour atteindre ~1 million de combinaisons
// possibles avec les communes de France (32 625 noms uniques après
// dédoublonnage). "Pigeon" et "Canard" retirés (connotations familières
// négatives : "se faire pigeonner", "sortir un canard") et remplacés par
// Chardonneret et Martin-pêcheur.
export const OISEAUX = [
  'Aigle', 'Albatros', 'Alouette', 'Buse', 'Chardonneret', 'Chouette',
  'Cigogne', 'Colibri', 'Corneille', 'Cygne', 'Épervier', 'Faucon',
  'Flamant', 'Geai', 'Grue', 'Héron', 'Hibou', 'Hirondelle',
  'Martin-pêcheur', 'Merle', 'Mésange', 'Milan', 'Moineau', 'Mouette',
  'Pélican', 'Perroquet', 'Pie', 'Pinson', 'Rouge-gorge', 'Sterne',
  'Tourterelle',
];

// Notifications (30/09/2026) — déclenchées quand quelqu'un d'autre
// interagit avec vous : réaction sur un de vos échos, réponse à votre
// Écho Ouvert, ou action de modération vous concernant. On ne se notifie
// jamais soi-même (voir creerNotification dans useNotifications.ts).
export type NotificationType =
  | 'jarreBleue' | 'jarreRose' | 'coeur' | 'coeurBrise'
  // 'echoRep' : nouvelle proposition d'EchoRep reçue par le·la
  // propriétaire de l'Écho Ouvert, en attente de sa validation.
  // 'echoRepValidee'/'echoRepRefusee' : réponse envoyée à l'auteur·e de
  // la proposition une fois la décision prise (voir validerEchoRep dans
  // useModeration.ts).
  | 'echoRep' | 'echoRepValidee' | 'echoRepRefusee'
  // 'echoBouteille' : une Écho-Bouteille vient d'être reçue (tirage au
  // sort effectué, que ce soit immédiatement à l'envoi ou après
  // validation de modération — voir useEchoBouteille.ts).
  | 'echoBouteille'
  | 'moderation'
  // 'echolegueSelectionnee' (17/10/2026) : l'Écholègue de l'auteur·e vient
  // d'entrer dans le Journal des Lègues (voir selectionnerEcholegue dans
  // useEcholegue.ts). Sans expéditeur : la sélection vient du Journal.
  | 'echolegueSelectionnee'
  // 'echoSolidaire' (17/10/2026) : l'écho de l'auteur·e vient d'être
  // choisi comme Écho Solidaire du mois (voir validerEchoSolidaire dans
  // AdminPage.tsx). Sans expéditeur : la sélection vient de l'équipe.
  | 'echoSolidaire'
  // 'mention' (19/10/2026) : quelqu'un vous a tagué·e dans un Écho ou une
  // EchoRep (voir notifierMentions dans useMentions.ts).
  | 'mention'
  // 'annonce' (18/12/2026) : nouveauté d'EchoTalk envoyée à tous les
  // membres par le script admin functions/src/annoncer-nouveaute.ts.
  // contenuApercu = phrase complète affichée (Notifs et push) ; renvoie
  // vers l'EchoProfil, où
  // l'annonce est détaillée dans le bandeau.
  | 'annonce';

export interface Notification {
  id: string;
  destinataireId: string;
  type: NotificationType;
  expediteurId?: string;
  expediteurPseudo?: string;
  echoId?: string;
  // Court aperçu du contenu concerné (extrait de l'écho, ou message de
  // modération) — tronqué à 140 caractères à l'écriture.
  contenuApercu?: string;
  createdAt: Date;
  lu: boolean;
}

// VILLES retiré : remplacé par un import dynamique de src/data/communes.json
// (32 625 communes françaises réelles, chargé uniquement au moment de
// l'inscription, pas à chaque chargement de l'application — voir
// AuthContext.tsx). 31 oiseaux × 32 625 villes ≈ 1 011 375 combinaisons.
