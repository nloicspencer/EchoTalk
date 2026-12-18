import { ReactNode, useState } from 'react';
import { BandeauTexte } from './BandeauHaut';
import './AnnonceBandeau.css';

// Cadre des annonces (18/12/2026) — zone basse du bandeau de l'EchoProfil.
//
// Pendant DUREE_JOURS jours à partir de sa date de début :
//   - d'abord l'annonce complète (étiquette « Nouveau », titre,
//     explication) avec une croix pour la fermer ;
//   - une fois fermée (croix, mémorisée sur l'appareil), le cadre garde
//     l'annonce (étiquette « Nouveau », titre, explication), seule la croix
//     disparaît, jusqu'à la fin des 10 jours.
// Passé les 10 jours : « Cadre dédié aux prochaines annonces ».
//
// Pour publier une nouvelle annonce : remplacer ANNONCE ci-dessous (nouvel
// id, nouveaux textes, nouvelle date de début), ou mettre ANNONCE = null
// pour n'en afficher aucune.

const DUREE_JOURS = 10;

interface Annonce {
  id: string;
  titre: string;
  texte: ReactNode;
  debut: string; // AAAA-MM-JJ — premier jour d'affichage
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
  texte: <>Tu fais lire EchoTalk à un proche ? Touche l'œil <Oeil /> à côté de ton pseudo, en haut : il disparaît sur toutes les pages.</>,
  // Du 18 au 27 décembre 2026 inclus (10 jours).
  debut: '2026-12-18',
};

function annonceEnCours(annonce: Annonce): boolean {
  const debut = new Date(`${annonce.debut}T00:00:00`);
  const fin = new Date(debut);
  fin.setDate(fin.getDate() + DUREE_JOURS);
  const maintenant = new Date();
  return maintenant >= debut && maintenant < fin;
}

const cleFermee = (id: string) => `echotalk.annonceFermee.${id}`;

function estFermee(id: string): boolean {
  try { return localStorage.getItem(cleFermee(id)) === '1'; } catch { return false; }
}

export default function AnnonceBandeau() {
  const [fermee, setFermee] = useState(() => (ANNONCE ? estFermee(ANNONCE.id) : true));

  if (!ANNONCE || !annonceEnCours(ANNONCE)) {
    return <BandeauTexte texte="Cadre dédié aux prochaines annonces" />;
  }

  // Annonce fermée : le cadre garde l'annonce, sans la croix.
  if (fermee) {
    return (
      <div className="annonce">
        <span className="annonce-etiquette">✨ Nouveau</span>
        <div className="annonce-titre">{ANNONCE.titre}</div>
        <div className="annonce-texte">{ANNONCE.texte}</div>
      </div>
    );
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
