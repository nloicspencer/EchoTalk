import { ReactNode, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BandeauTexte } from './BandeauHaut';
import './AnnonceBandeau.css';

// Cadre des annonces (18/12/2026) — zone basse du bandeau de l'EchoProfil.
//
// Pendant DUREE_JOURS jours à partir de sa date de début :
//   - d'abord l'annonce complète (étiquette, titre,
//     explication) avec une croix pour la fermer ;
//   - une fois fermée (croix, mémorisée sur l'appareil), le cadre garde
//     l'annonce (étiquette, titre, explication), seule la croix
//     disparaît, jusqu'à la fin des 10 jours.
// Passé les 10 jours : « Cadre dédié aux prochaines annonces ».
//
// Pour publier une nouvelle annonce : remplacer ANNONCE ci-dessous (nouvel
// id, étiquette, textes, date de début), ou mettre ANNONCE = null
// pour n'en afficher aucune.

const DUREE_JOURS = 10;

interface Annonce {
  id: string;
  etiquette: string; // pastille au-dessus du titre, ex. « ✨ Nouveau »
  titre: string;
  texte: ReactNode;
  debut: string; // AAAA-MM-JJ — premier jour d'affichage
}

// Annonce en cours : les vœux 2027. Elle apparaît d'elle-même à minuit le
// 1er janvier (heure de l'appareil) et reste 10 jours, jusqu'au 10 janvier
// inclus. La notification à tous part elle aussi à minuit, toute seule
// (Cloud Function envoyerAnnonceProgrammee, même id).
const ANNONCE: Annonce | null = {
  id: '2027-01-voeux',
  etiquette: '🎆 Meilleurs vœux',
  titre: 'Belle et heureuse année 2027 ✨',
  texte: "Que cette année t'apporte des mots qui comptent, des émotions qui résonnent et une voix toujours entendue. Merci d'être là.",
  debut: '2027-01-01',
};

// Aperçu admin (31/12/2026) : le compte admin voit l'annonce dès sa mise en
// ligne, AVANT sa date de début, pour relire le texte à l'avance. Les
// membres, eux, ne la voient qu'à partir de la date de début.
function annonceEnCours(annonce: Annonce, apercuAdmin: boolean): boolean {
  const debut = new Date(`${annonce.debut}T00:00:00`);
  const fin = new Date(debut);
  fin.setDate(fin.getDate() + DUREE_JOURS);
  const maintenant = new Date();
  return (maintenant >= debut || apercuAdmin) && maintenant < fin;
}

const cleFermee = (id: string) => `echotalk.annonceFermee.${id}`;

function estFermee(id: string): boolean {
  try { return localStorage.getItem(cleFermee(id)) === '1'; } catch { return false; }
}

export default function AnnonceBandeau() {
  const { profile } = useAuth();
  const [fermee, setFermee] = useState(() => (ANNONCE ? estFermee(ANNONCE.id) : true));

  if (!ANNONCE || !annonceEnCours(ANNONCE, profile?.role === 'admin')) {
    return <BandeauTexte texte="Cadre dédié aux prochaines annonces" />;
  }

  // Annonce fermée : le cadre garde l'annonce, sans la croix.
  if (fermee) {
    return (
      <div className="annonce">
        <span className="annonce-etiquette">{ANNONCE.etiquette}</span>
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
      <span className="annonce-etiquette">{ANNONCE.etiquette}</span>
      <div className="annonce-titre">{ANNONCE.titre}</div>
      <div className="annonce-texte">{ANNONCE.texte}</div>
    </div>
  );
}
