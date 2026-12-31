import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import BandeauHaut, { BandeauTexte } from '../components/BandeauHaut';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../hooks/useNotifications';
import { Notification, NotificationType } from '../types';
import './NotificationsPage.css';

// Jarre rose (18/12/2026) — même jarre que l'emoji 🫙 de la jarre bleue,
// mais remplie d'un liquide rose. Un emoji ne peut pas changer de couleur,
// d'où ce petit dessin à la même taille que les autres icônes.
function JarreRoseNotif() {
  return (
    <svg width="1.3em" height="1.3em" viewBox="0 0 32 32" role="img" aria-label="Jarre rose"
      style={{ display: 'block' }}>
      {/* Couvercle */}
      <rect x="8" y="2.5" width="16" height="5" rx="1.6" fill="#D9A93F" stroke="#A97E22" strokeWidth="1" />
      <line x1="10" y1="5" x2="22" y2="5" stroke="#A97E22" strokeWidth="0.7" opacity="0.6" />
      {/* Goulot */}
      <rect x="9.5" y="7.5" width="13" height="2.5" fill="#EAF2F8" stroke="#9FB4C4" strokeWidth="1" />
      {/* Liquide rose */}
      <path d="M6 15.5 Q11 14 16 15.5 T26 15.5 V25.5 Q26 29.5 22 29.5 H10 Q6 29.5 6 25.5 Z" fill="#E77FA8" />
      <path d="M6 15.5 Q11 14 16 15.5 T26 15.5" fill="none" stroke="#D4537E" strokeWidth="0.9" />
      {/* Verre */}
      <path d="M9.5 10 H22.5 Q26 10 26 14 V25.5 Q26 29.5 22 29.5 H10 Q6 29.5 6 25.5 V14 Q6 10 9.5 10 Z"
        fill="rgba(220,235,245,0.35)" stroke="#9FB4C4" strokeWidth="1.2" />
      {/* Reflet */}
      <path d="M9 13.5 V24" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

const ICONES: Record<NotificationType, ReactNode> = {
  jarreBleue: '🫙',
  jarreRose: <JarreRoseNotif />,
  coeur: '❤️',
  coeurBrise: '💔',
  echoRep: '🔓',
  echoRepValidee: '✅',
  echoRepRefusee: '🚫',
  echoBouteille: '🍾',
  moderation: '🛡️',
  echolegueSelectionnee: '📜',
  echoSolidaire: '🫶',
  mention: '📣',
  annonce: '✨',
};

function libelle(n: Notification): string {
  const pseudo = n.expediteurPseudo || 'Quelqu\'un';
  switch (n.type) {
    case 'jarreBleue': return `${pseudo} vous a offert une jarre bleue.`;
    case 'jarreRose': return `${pseudo} vous a offert une jarre rose.`;
    case 'coeur': return `${pseudo} a aimé votre écho.`;
    case 'coeurBrise': return `${pseudo} a été touché·e par votre écho.`;
    case 'echoRep': return `${pseudo} souhaite répondre à votre Écho Ouvert — en attente de votre validation.`;
    case 'echoRepValidee': return 'Votre réponse à un Écho Ouvert a été validée.';
    case 'echoRepRefusee': return 'Votre réponse à un Écho Ouvert n\'a pas été retenue.';
    case 'echoBouteille': return 'Vous avez reçu un Écho-Bouteille.';
    case 'moderation': return n.contenuApercu || 'Une action de modération concerne un de vos échos.';
    case 'echolegueSelectionnee': return 'Votre Écholègue figure dans le Journal des Lègues.';
    case 'echoSolidaire': return 'Votre écho a été choisi comme Écho Solidaire du mois.';
    case 'mention': return `${pseudo} vous a mentionné·e.`;
    // Annonce (31/12/2026) : le script enregistre la phrase complète à
    // afficher (ex. « Belle année 2027 ✨ … »), sans préfixe imposé.
    case 'annonce': return n.contenuApercu || 'Un message d\'EchoTalk vous attend.';
    default: return 'Nouvelle notification.';
  }
}

// Vers où chaque type de notification renvoie, une fois cliqué (30/09/2026,
// révisé le même jour) : d'abord vers la page publique /e/{id}, mais un
// service worker actif intercepte cette route et sert la coquille de l'app
// en cache — on reste donc DANS l'app, ce qui évite le problème et donne
// une navigation plus cohérente de toute façon.
// - Réactions et décisions sur une EchoRep déjà connue de son auteur·e ->
//   le Fil, en ciblant l'écho précis (voir FilPage.tsx, lecture de
//   ?echo={id} et défilement automatique).
// - EchoRep en attente de validation, et Écho-Bouteille reçue -> l'onglet
//   EchoProfil, seul endroit de l'app où ces deux actions se traitent
//   (ValidationEchoReps et EchoBouteille y sont tous les deux affichés).
// - Écholègue sélectionné (17/10/2026) -> le Fil, où le Journal des Lègues
//   est affiché.
// - Écho Solidaire du mois (17/10/2026) -> le Fil, sur l'écho choisi.
// - Tag @pseudonyme (19/10/2026) -> le Fil, sur l'écho où l'on est tagué·e
//   (ou l'écho qui contient l'EchoRep).
// - Annonce d'une nouveauté (18/12/2026) -> l'EchoProfil, où l'annonce est
//   détaillée dans le bandeau.
// - Modération -> pas de lien : l'écho concerné peut avoir été masqué ou
//   supprimé, un lien y mènerait souvent vers une page vide.
type CibleLien = { type: 'interne'; to: string } | null;

function cibleLien(n: Notification): CibleLien {
  switch (n.type) {
    case 'jarreBleue':
    case 'jarreRose':
    case 'coeur':
    case 'coeurBrise':
    case 'echoRepValidee':
    case 'echoRepRefusee':
    case 'echoSolidaire':
    case 'mention':
      return n.echoId ? { type: 'interne', to: `/?echo=${n.echoId}` } : null;
    case 'echoRep':
    case 'echoBouteille':
    case 'annonce':
      return { type: 'interne', to: '/profil' };
    case 'echolegueSelectionnee':
      return { type: 'interne', to: '/' };
    default:
      return null;
  }
}

export default function NotificationsPage() {
  const { profile } = useAuth();
  const { notifications, loading, erreur, nonLues, marquerCommeLue, marquerToutesCommeLues } = useNotifications(profile?.uid);

  return (
    <div className="notifications-page">
      {/* Bandeau du haut commun (18/12/2026) — le titre de la page prend
          la place du compteur de jarres. */}
      <BandeauHaut>
        <BandeauTexte texte="Ce qui résonne pour toi" />
      </BandeauHaut>

      {nonLues > 0 && (
        <button className="notifications-tout-lire" onClick={marquerToutesCommeLues}>
          Tout marquer comme lu {nonLues > 0 && `(${nonLues})`}
        </button>
      )}

      {loading ? (
        <div className="notifications-vide">Chargement...</div>
      ) : erreur ? (
        <div className="notifications-vide">
          <span>⚠️</span>
          <p>Impossible de charger les notifications pour le moment. Réessaie dans un instant.</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="notifications-vide">
          <span>🔔</span>
          <p>Rien de nouveau pour l'instant.</p>
        </div>
      ) : (
        <div className="notifications-liste">
          {notifications.map((n) => {
            const cible = cibleLien(n);
            const contenuItem = (
              <>
                <span className="notification-icone" aria-hidden="true">{ICONES[n.type]}</span>
                <span className="notification-corps">
                  <span className="notification-texte">{libelle(n)}</span>
                  {n.type !== 'moderation' && n.type !== 'annonce' && n.contenuApercu && (
                    <span className="notification-apercu">« {n.contenuApercu} »</span>
                  )}
                  <span className="notification-date">
                    {n.createdAt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </span>
                {!n.lu && <span className="notification-point" aria-hidden="true" />}
              </>
            );
            const className = `notification-item ${n.lu ? '' : 'non-lue'}`;
            const marquerLue = () => !n.lu && marquerCommeLue(n.id);

            if (cible) {
              return (
                <Link key={n.id} to={cible.to} className={className} onClick={marquerLue}>
                  {contenuItem}
                </Link>
              );
            }
            return (
              <button key={n.id} className={className} onClick={marquerLue}>
                {contenuItem}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
