import { ReactNode, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './BandeauHaut.css';

// Bandeau du haut commun à toutes les pages (18/12/2026).
// Même encart sur chaque page : logo EchoTalk à gauche, pseudo + devise à
// droite, puis une zone basse (dégradé violet) dont le contenu change selon
// la page :
//   - Fil         : compteur des jarres offertes par la communauté
//   - Découverte  : titre + sous-titre de la page
//   - EchoProfil  : zone vide, réservée (future annonce Cerclo)
//   - Identité    : la phrase d'accroche d'EchoTalk
//   - Notifs      : titre + sous-titre de la page
// L'encart reste collé en haut de l'écran pendant le défilement.
//
// Masquer le pseudo (18/12/2026) : un œil à côté du pseudo le cache
// (« Pseudo masqué ») pour faire lire l'appli à quelqu'un sans révéler qui
// on est. Le choix est mémorisé sur l'appareil (localStorage) et vaut pour
// toutes les pages, jusqu'à ce qu'on le démasque. Rien n'est enregistré
// dans Firestore : simple réglage d'affichage.

const CLE_PSEUDO_MASQUE = 'echotalk.pseudoMasque';

function lirePseudoMasque(): boolean {
  try { return localStorage.getItem(CLE_PSEUDO_MASQUE) === '1'; } catch { return false; }
}

function ecrirePseudoMasque(masque: boolean) {
  try {
    if (masque) localStorage.setItem(CLE_PSEUDO_MASQUE, '1');
    else localStorage.removeItem(CLE_PSEUDO_MASQUE);
  } catch { /* stockage indisponible : le choix vaut pour la page en cours */ }
}

interface BandeauHautProps {
  // Contenu de la zone basse. Rien = zone vide (réservée).
  children?: ReactNode;
}

export default function BandeauHaut({ children }: BandeauHautProps) {
  const { profile } = useAuth();
  const [pseudoMasque, setPseudoMasque] = useState(lirePseudoMasque);

  const basculerPseudo = () => {
    const suivant = !pseudoMasque;
    setPseudoMasque(suivant);
    ecrirePseudoMasque(suivant);
  };

  return (
    <div className="bandeau-sticky">
      <div className="bandeau-encart">

        <div className="bandeau-header">
          <div className="bandeau-logo-group">
            <svg width="26" height="32" viewBox="0 0 64 84" aria-hidden="true">
              <rect x="20" y="6" width="24" height="8" rx="3" fill="none" stroke="#7B5EA7" strokeWidth="2"/>
              <rect x="10" y="20" width="44" height="56" rx="8" fill="none" stroke="#7B5EA7" strokeWidth="2"/>
              <path d="M10 48 Q22 40 32 48 Q42 56 54 48" fill="none" stroke="#7B5EA7" strokeWidth="1.5" opacity="0.5"/>
              <path d="M10 62 Q22 54 32 62 Q42 70 54 62" fill="none" stroke="#7B5EA7" strokeWidth="1" opacity="0.3"/>
              <circle cx="32" cy="34" r="5" fill="none" stroke="#7B5EA7" strokeWidth="1" opacity="0.4"/>
              <line x1="16" y1="14" x2="10" y2="20" stroke="#7B5EA7" strokeWidth="2" strokeLinecap="round"/>
              <line x1="48" y1="14" x2="54" y2="20" stroke="#7B5EA7" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span className="bandeau-logo">Echo<span>Talk</span></span>
          </div>
          <div className="bandeau-pseudo-group">
            {profile && (
              <>
                <div className="bandeau-pseudo-ligne">
                  {pseudoMasque
                    ? <span className="bandeau-pseudo bandeau-pseudo-masque">Pseudo masqué</span>
                    : <span className="bandeau-pseudo">{profile.pseudo}</span>}
                  <button
                    type="button"
                    className="bandeau-oeil"
                    onClick={basculerPseudo}
                    aria-pressed={pseudoMasque}
                    aria-label={pseudoMasque ? 'Afficher mon pseudo' : 'Masquer mon pseudo'}
                    title={pseudoMasque ? 'Afficher mon pseudo' : 'Masquer mon pseudo'}
                  >
                    {pseudoMasque ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 3l18 18" />
                        <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2" />
                        <path d="M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
                        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                <span className="bandeau-tagline">Ton espace. Ta voix. Ton écho.</span>
              </>
            )}
          </div>
        </div>

        <div className="bandeau-divider" />

        <div className={`bandeau-zone ${children ? '' : 'bandeau-zone-vide'}`}>
          {children}
        </div>

      </div>
    </div>
  );
}

// Texte de page dans la zone basse : un titre (facultatif) et une ligne
// en italique en dessous.
export function BandeauTexte({ titre, texte }: { titre?: string; texte: ReactNode }) {
  return (
    <div className="bandeau-texte">
      {titre && <div className="bandeau-texte-titre">{titre}</div>}
      <div className="bandeau-texte-sous">{texte}</div>
    </div>
  );
}
