// ============================================================
// SCRIPT ADMIN — ANNONCER UNE NOUVEAUTÉ À TOUS LES MEMBRES (18/12/2026)
//
// Crée une notification « annonce » pour chaque membre (page Notifs) ;
// la Cloud Function envoyerPushNotification envoie alors le push sur les
// téléphones où les notifications sont activées, et l'annonce figure dans
// le prochain résumé par e-mail (toutes les 5 h) de ceux qui ne l'ont pas
// encore lue — sauf désinscrits du résumé.
//
// Trois façons de le lancer (depuis le dossier functions) :
//   npx ts-node src/annoncer-nouveaute.ts            → simulation : compte
//                                                      les membres, n'envoie rien
//   npx ts-node src/annoncer-nouveaute.ts --test     → envoie UNIQUEMENT au
//                                                      compte admin, pour vérifier
//   npx ts-node src/annoncer-nouveaute.ts --envoyer  → envoie à tous les membres
//
// Sans risque de doublon : chaque notification a un identifiant fixe
// (annonce_<id>_<uid>). Relancer le script — ou le lancer pour tous après
// le --test — saute ceux qui l'ont déjà reçue.
//
// Pour une prochaine annonce : changer ANNONCE_ID et ANNONCE_TITRE
// (garder le même titre que dans src/components/AnnonceBandeau.tsx).
// ============================================================
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const ANNONCE_ID = "2026-12-pseudo-masque";
const ANNONCE_TITRE = "Ton pseudo, à l'abri des regards";

const UID_ADMIN = "qec3jjW1YQUFNcLtL4dyTAgMUGq2";

initializeApp({ credential: applicationDefault(), projectId: "echotalk-36db1" });
const db = getFirestore();

async function creerNotification(uid: string): Promise<"creee" | "deja"> {
  const ref = db.collection("notifications").doc(`annonce_${ANNONCE_ID}_${uid}`);
  try {
    // create() échoue si le document existe déjà : pas de doublon, et pas
    // de second push.
    await ref.create({
      destinataireId: uid,
      type: "annonce",
      expediteurId: null,
      expediteurPseudo: null,
      echoId: null,
      contenuApercu: ANNONCE_TITRE,
      createdAt: Timestamp.now(),
      lu: false,
    });
    return "creee";
  } catch (err: unknown) {
    const code = (err as { code?: number | string }).code;
    if (code === 6 || code === "already-exists") return "deja";
    throw err;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const modeTest = args.includes("--test");
  const modeEnvoi = args.includes("--envoyer");

  let uids: string[];
  if (modeTest) {
    uids = [UID_ADMIN];
  } else {
    const snap = await db.collection("users").select().get();
    uids = snap.docs.map((d) => d.id);
  }

  console.log(`Annonce « ${ANNONCE_TITRE} » (${ANNONCE_ID})`);
  console.log(`${uids.length} destinataire(s) ${modeTest ? "(compte admin uniquement)" : "(tous les membres)"}`);

  if (!modeTest && !modeEnvoi) {
    console.log("Simulation : rien n'a été envoyé. Relancer avec --test (admin seul) ou --envoyer (tous).");
    return;
  }

  let creees = 0;
  let deja = 0;
  let echecs = 0;
  // Par paquets de 50, pour ne pas déclencher des centaines de push
  // exactement au même instant.
  for (let i = 0; i < uids.length; i += 50) {
    const paquet = uids.slice(i, i + 50);
    const resultats = await Promise.allSettled(paquet.map(creerNotification));
    resultats.forEach((r, j) => {
      if (r.status === "fulfilled") {
        if (r.value === "creee") creees++; else deja++;
      } else {
        echecs++;
        console.error("Échec pour", paquet[j], r.reason);
      }
    });
  }

  console.log(`Terminé : ${creees} notification(s) créée(s), ${deja} déjà reçue(s), ${echecs} échec(s).`);
}

main().catch((err) => {
  console.error("Erreur :", err);
  process.exitCode = 1;
});
