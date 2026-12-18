import { ReactNode } from 'react';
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

interface BandeauHautProps {
  // Contenu de la zone basse. Rien = zone vide (réservée).
  children?: ReactNode;
}

export default function BandeauHaut({ children }: BandeauHautProps) {
  const { profile } = useAuth();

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
                <span className="bandeau-pseudo">{profile.pseudo}</span>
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
