import { ReactNode, useState } from 'react';
import { BandeauTexte } from './BandeauHaut';
import './AnnonceBandeau.css';

// Cadre des annonces (18/12/2026) — zone basse du bandeau de l'EchoProfil.
// Affiche l'annonce en cours (étiquette « Nouveau », titre, explication,
// croix pour la fermer). Une fois fermée — ou passée sa date de fin —
// le cadre revient à « Cadre dédié aux prochaines annonces ».
// La fermeture est mémorisée sur l'appareil (localStorage), par annonce :
// une nouvelle annonce (nouvel id) réapparaît donc même si la précédente
// avait été fermée.
//
// Pour publier une nouvelle annonce : remplacer ANNONCE ci-dessous
// (nouvel id, nouveaux textes, nouvelle date de fin), ou mettre
// ANNONCE = null pour n'en afficher aucune.

interface Annonce {
  id: string;
  titre: string;
  texte: ReactNode;
  fin: Date; // l'annonce disparaît d'elle-même après cette date
}

// Petit œil identique à celui du bandeau, pour l'insérer dans le texte.
const Oeil = () => (
  <svg className="annonce-oeil" width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="œil">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const ANNONCE: Annonce | null = {
  id: '2026-12-pseudo-masque',
  titre: "Ton pseudo, à l'abri des regards",
  texte: <>Tu fais lire EchoTalk à quelqu'un ? Touche l'œil <Oeil /> à côté de ton pseudo, en haut : il disparaît sur toutes les pages.</>,
  // Jusqu'au 14 janvier 2027 inclus — l'invitation Cerclo arrive le 15.
  fin: new Date('2027-01-15T00:00:00+01:00'),
};

const cleFermee = (id: string) => `echotalk.annonceFermee.${id}`;

function estFermee(id: string): boolean {
  try { return localStorage.getItem(cleFermee(id)) === '1'; } catch { return false; }
}

export default function AnnonceBandeau() {
  const [fermee, setFermee] = useState(() => (ANNONCE ? estFermee(ANNONCE.id) : true));

  if (!ANNONCE || fermee || Date.now() >= ANNONCE.fin.getTime()) {
    return <BandeauTexte texte="Cadre dédié aux prochaines annonces" />;
  }

  const fermer = () => {
    setFermee(true);
    try { localStorage.setItem(cleFermee(ANNONCE.id), '1'); } catch { /* fermée pour cette visite seulement */ }
  };

  return (
    <div className="annonce">
      <button type="button" className="annonce-fermer" onClick={fermer} aria-label="Fermer l'annonce" title="Fermer l'annonce">
        ×
      </button>
      <span className="annonce-etiquette">✨ Nouveau</span>
      <div className="annonce-titre">{ANNONCE.titre}</div>
      <div className="annonce-texte">{ANNONCE.texte}</div>
    </div>
  );
}
