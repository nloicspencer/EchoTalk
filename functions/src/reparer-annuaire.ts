// Script ponctuel (30/11/2026) — à lancer avec les droits admin.
//
// Répare l'annuaire : chaque membre doit y avoir une entrée
// annuaire/{uid} avec { uid, banni, alea, pseudo, cle }. Sans elle, le
// membre ne peut pas être tagué (@pseudonyme) ni recevoir d'Écho-Bouteille.
// Le script :
//   - crée l'entrée manquante d'un membre qui n'en a pas ;
//   - complète une entrée existante à qui il manque pseudo, cle ou alea
//     (comptes créés avant les tags du 19/10/2026).
// Les comptes supprimés (sans compte de connexion) sont ignorés.
//
// Sans risque à relancer : une entrée complète n'est pas modifiée.
//
// Lancement (depuis C:\Users\User\echotalk-v1\functions) :
//   $env:GOOGLE_APPLICATION_CREDENTIALS = "serviceAccountKey.json"
//   npx ts-node src/reparer-annuaire.ts

import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

initializeApp();
const db = getFirestore();

// Même calcul que cleRecherche() dans src/hooks/useMentions.ts.
function cleRecherche(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

async function main() {
  const fiches = await db.collection("users").get();
  let crees = 0;
  let completes = 0;
  let ignores = 0;

  for (const fiche of fiches.docs) {
    const uid = fiche.id;
    const data = fiche.data();
    const pseudo: string | undefined = data.pseudo;
    if (!pseudo) { ignores++; continue; }

    // Compte de connexion encore existant ?
    try {
      await getAuth().getUser(uid);
    } catch {
      ignores++;
      continue;
    }

    const banni = data.suspension?.banni === true;
    const ref = db.collection("annuaire").doc(uid);
    const entree = await ref.get();

    if (!entree.exists) {
      await ref.set({ uid, banni, alea: Math.random(), pseudo, cle: cleRecherche(pseudo) });
      console.log("Créée :", pseudo);
      crees++;
      continue;
    }

    const e = entree.data() || {};
    const manque: Record<string, unknown> = {};
    if (!e.uid) manque.uid = uid;
    if (typeof e.banni !== "boolean") manque.banni = banni;
    if (typeof e.alea !== "number") manque.alea = Math.random();
    if (!e.pseudo) manque.pseudo = pseudo;
    if (!e.cle) manque.cle = cleRecherche(pseudo);
    if (Object.keys(manque).length > 0) {
      await ref.update(manque);
      console.log("Complétée :", pseudo, "→", Object.keys(manque).join(", "));
      completes++;
    }
  }

  console.log(`Terminé : ${crees} entrée(s) créée(s), ${completes} complétée(s), ${ignores} fiche(s) ignorée(s) (compte supprimé ou sans pseudo), sur ${fiches.size} fiche(s).`);
}

main().catch((err) => {
  console.error("Erreur :", err);
});
