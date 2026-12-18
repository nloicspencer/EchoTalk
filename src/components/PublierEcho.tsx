import { useState } from 'react';
import { publierEcho } from '../hooks/useEchos';
import { UserProfile, EchoType, Tonalite, Echo, Mention } from '../types';
import { FEATURES } from '../config/appVersion';
import { mentionsPresentes } from '../hooks/useMentions';
import { ZoneSaisieMentions } from './Mentions';
import './PublierEcho.css';

interface Props {
  profile: UserProfile;
  // Insertion locale optimiste (21/08/2026) : appelé juste après une
  // publication réussie, avec l'Écho tel qu'il vient d'être créé — permet
  // à FilPage.tsx de l'afficher immédiatement sans attendre un
  // rafraîchissement de page. Optionnel pour ne pas casser un éventuel
  // autre appelant qui ne le fournirait pas.
  onEchoPublie?: (echo: Echo) => void;
}

export default function PublierEcho({ profile, onEchoPublie }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const [contenu, setContenu] = useState('');
  // Tags @pseudonyme (19/10/2026)
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [tonalite, setTonalite] = useState<Tonalite>('soleil');
  const [decouvrable, setDecouvrable] = useState(false);
  const [type, setType] = useState<EchoType>('libre');
  const [placesMax, setPlacesMax] = useState<3 | 6 | 8>(6);
  const [periodicite, setPeriodicite] = useState<2 | 6 | 10>(6);
  const [loading, setLoading] = useState(false);
  // Aide Libre / Ouvert (15/11/2026), dépliable sans quitter le formulaire.
  const [aideType, setAideType] = useState(false);

  const handlePublier = async () => {
    if (!contenu.trim()) return;
    setLoading(true);
    try {
      // Sécurité : même si le state `type` avait pu glisser vers 'ouvert' par un
      // ancien état résiduel, on retombe toujours sur 'libre' tant que le flag
      // ECHO_OUVERT est désactivé.
      const typeEffectif: EchoType = FEATURES.ECHO_OUVERT ? type : 'libre';
      // Seuls les tags encore présents dans le texte comptent.
      const mentionsFinales = mentionsPresentes(contenu, mentions);
      const echoRef = await publierEcho({
        mentions: mentionsFinales,
        contenu,
        auteurId: profile.uid,
        auteurPseudo: profile.pseudo,
        tonalite,
        type: typeEffectif,
        // Levier n°2 — Résonance stricte (défaut) ou élargie. Le principe
        // est expliqué une bonne fois sur la page Identité — pas la peine
        // de le réexpliquer ici, juste le choix.
        decouvrable,
        ...(typeEffectif === 'ouvert' && { placesMax, periodicitéJours: periodicite }),
      });

      // Insertion locale optimiste : on construit l'Écho tel qu'il vient
      // d'être écrit côté serveur (mêmes valeurs par défaut que dans
      // publierEcho(), voir useEchos.ts), avec l'ID réellement attribué
      // par Firestore. createdAt utilise l'heure locale en attendant le
      // vrai serverTimestamp — sans conséquence : au prochain vrai
      // chargement, l'Écho reprendra sa date exacte, à sa juste place.
      if (onEchoPublie) {
        const nouvelEcho: Echo = {
          id: echoRef.id,
          contenu,
          auteurId: profile.uid,
          auteurPseudo: profile.pseudo,
          tonalite,
          type: typeEffectif,
          categorie: 'general',
          createdAt: new Date(),
          jarresBleues: 0,
          coeurs: 0,
          coeursBrises: 0,
          estSolidaire: false,
          modifie: false,
          supprime: false,
          masque: false,
          decouvrable,
          mentions: mentionsFinales,
          ...(typeEffectif === 'ouvert' && {
            placesMax,
            placesOccupees: 0,
            periodicitéJours: periodicite,
            ouvertureCount: 1,
            reouverturesRestantes: 3,
            estOuvert: true,
            expiresAt: new Date(Date.now() + periodicite * 24 * 60 * 60 * 1000),
          }),
        };
        onEchoPublie(nouvelEcho);
      }

      setContenu('');
      setMentions([]);
      setDecouvrable(false);
      setOuvert(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="publier-echo">
      {!ouvert ? (
        <button className="publier-trigger" onClick={() => setOuvert(true)}>
          <span className="publier-plus">＋</span>
          <span>Partage un écho...</span>
        </button>
      ) : (
        <div className="publier-form">
          {/* Tags @pseudonyme (19/10/2026) : la zone de saisie propose des
              pseudos dès qu'on tape « @ » suivi de deux lettres. */}
          <ZoneSaisieMentions
            placeholder="Partage un écho... (@ pour mentionner quelqu'un)"
            value={contenu}
            onChange={setContenu}
            mentions={mentions}
            onMentionsChange={setMentions}
            exclureUid={profile.uid}
            rows={4}
            taille="grande"
            autoFocus
          />

          {/* Tonalité */}
          <div className="option-row">
            <label>Tonalité</label>
            <div className="toggle-group">
              <button className={tonalite === 'soleil' ? 'active' : ''} onClick={() => setTonalite('soleil')}>☀️ Soleil</button>
              <button className={tonalite === 'pluie' ? 'active' : ''} onClick={() => setTonalite('pluie')}>🌧️ Pluie</button>
            </div>
          </div>

          {/* Levier n°2 — Résonance stricte/élargie. Principe déjà expliqué
              sur la page Identité — ici, juste le libellé et le choix,
              sur le même modèle que Tonalité. */}
          <div className="option-row">
            <label>Résonance</label>
            <div className="toggle-group">
              <button className={!decouvrable ? 'active' : ''} onClick={() => setDecouvrable(false)}>🔒 Stricte</button>
              <button className={decouvrable ? 'active' : ''} onClick={() => setDecouvrable(true)}>🌐 Élargie</button>
            </div>
          </div>

          {/* Type — le choix Libre/Ouvert n'existe que si ECHO_OUVERT est activé */}
          {FEATURES.ECHO_OUVERT && (
            <div className="option-row">
              <label>Type</label>
              <div className="toggle-group">
                <button className={type === 'libre' ? 'active' : ''} onClick={() => setType('libre')}>🕊️ Libre</button>
                <button className={type === 'ouvert' ? 'active' : ''} onClick={() => setType('ouvert')}>🔓 Ouvert</button>
              </div>
              <button
                type="button"
                className={`btn-aide ${aideType ? 'actif' : ''}`}
                onClick={() => setAideType(!aideType)}
                aria-expanded={aideType}
                aria-label="Quelle différence entre Libre et Ouvert ?"
              >?</button>
            </div>
          )}
          {FEATURES.ECHO_OUVERT && aideType && (
            <div className="aide-type">
              <p><b>🕊️ Libre</b> — La communauté réagit (jarre, cœur, cœur brisé), sans répondre par écrit.</p>
              <p><b>🔓 Ouvert</b> — Un échange en petit comité : vous choisissez le nombre de participants et la durée. Chaque réponse vous est proposée avant d'être publiée. Une fois fermé, vous pouvez le rouvrir jusqu'à 3 fois.</p>
            </div>
          )}

          {/* Options écho ouvert */}
          {FEATURES.ECHO_OUVERT && type === 'ouvert' && (
            <>
              <div className="option-row">
                <label>Participants</label>
                <div className="toggle-group">
                  {([3, 6, 8] as const).map((n) => (
                    <button key={n} className={placesMax === n ? 'active' : ''} onClick={() => setPlacesMax(n)}>{n}</button>
                  ))}
                </div>
              </div>
              <div className="option-row">
                <label>Durée</label>
                <div className="toggle-group">
                  {([2, 6, 10] as const).map((j) => (
                    <button key={j} className={periodicite === j ? 'active' : ''} onClick={() => setPeriodicite(j)}>{j} jours</button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="publier-actions">
            <button className="btn-annuler" onClick={() => setOuvert(false)}>Annuler</button>
            <button className="btn-publier" onClick={handlePublier} disabled={!contenu.trim() || loading}>
              {loading ? '...' : "Publier l'écho"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
