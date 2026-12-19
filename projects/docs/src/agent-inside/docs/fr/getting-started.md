---
title: Premiers pas
sourceRevision: 7c5639d879f7d270da6264ebd51ecd2f2bd5a757974698bc138a2f03b0628c17
---

## Playground

Ouvrez **Playground** ci-dessus pour essayer TypeScript ou Python dans le navigateur. Avec **Modèle simulé**, aucune installation ni clé API n’est nécessaire. Python télécharge son environnement au premier lancement. Changer de SDK ou de démo démarre une nouvelle conversation.

Vérifiez les disponibilités avec **Restaurant**, consultez le stock avec **Inventory** ou comparez des outils à droits identiques avec **Shared**. Choisissez **Walkthrough** → **Aperçu** pour voir le stock passer de 12 à 11 bouteilles dans la simulation. **Réserver** demande une confirmation sans enregistrer la modification. Sur ordinateur, faites glisser les séparateurs ou placez le focus sur un séparateur et utilisez les flèches. Appuyez sur Entrée pour le réinitialiser. **Inspector** affiche les appels d’outils et les décisions de vérification. Passez de **Chat** à **MCP** pour consulter les entrées et sorties publiques sans appeler de modèle ni d’outil. Sélectionnez **Configuration du serveur** pour voir comment le serveur reçoit les outils. Revenez à **Chat** pour retrouver la conversation et le brouillon.

Avec OpenRouter et Vercel AI Gateway, la conversation et les résultats sont transmis directement au fournisseur. Un message peut entraîner plusieurs appels payants. Utilisez des données fictives et une clé temporaire avec un plafond de dépenses.

## Tester le chat et MCP hors ligne

Demandez « Une table pour quatre ce soir ? » dans le chat et via MCP. Chaque canal appelle une fois la même fonction. Choisissez un SDK. Le modèle suit un scénario sans clé API.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 83aaf0adb0e242c769e5e1297bde68071578d708
```

Exécutez les commandes à la racine du dépôt.

### TypeScript

Node.js 22+ · npm

```sh
npm ci
node examples/typescript/tables.mjs
```

### Python

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# À la racine du dépôt avec Rust installé
python -m pip install './sdk/python[chat,mcp]'
python -I examples/python/shared.py
```

Les deux SDK affichent les mêmes horaires.

```text
Chat: 7 pm or 8 pm
MCP: 7 pm or 8 pm
```

## Connecter un modèle en ligne

[TypeScript](/docs/typescript) · [Python](/docs/python) · [Différences entre les SDK](/docs/sdk-differences)

## Du devis à la modification de réservation

Une réservation pour deux coûte 11 500 ¥. Annoncer 19 500 ¥ pour quatre ou préparer un formulaire pour trois ne la modifie pas. Pour confirmer trois personnes à 15 500 ¥, revérifiez l’aperçu et redemandez l’accord si les conditions ont changé. Vérifiez les droits et la version de la réservation. Enregistrez le reçu et la modification dans une même transaction avec un identifiant d’opération unique pour éviter les doublons en cas de nouvelle tentative.

[Guide de développement](/docs/developer-guide)

## Pour aller plus loin

| Sujet | TypeScript | Python |
| --- | --- | --- |
| Outils | [TypeScript · Outils](/docs/typescript-tools) | [Python · Outils](/docs/python-tools) |
| Fournisseurs de modèles | [TypeScript · Fournisseurs de modèles](/docs/typescript-providers) | [Python · Fournisseurs de modèles](/docs/python-providers) |
| Serveur MCP | [TypeScript · Serveur MCP](/docs/typescript-mcp) | [Python · Serveur MCP](/docs/python-mcp) |
| Conversations | [TypeScript · Conversations](/docs/typescript-conversations) | [Python · Conversations](/docs/python-conversations) |
| Approbation et reprise | [TypeScript · Approbation et reprise](/docs/typescript-confirmation) | [Python · Approbation et reprise](/docs/python-confirmation) |
| Exemples | [TypeScript · Exemples](/docs/typescript-examples) | [Python · Exemples](/docs/python-examples) |
| Référence API | [TypeScript · Référence API](/docs/typescript-api) | [Python · Référence API](/docs/python-api) |

Principes communs · [Architecture](/docs/architecture) · [Contrat des outils](/docs/tool-contract)

### TypeScript SDK

- **Fournisseurs de modèles** · [Chat Completions](/docs/typescript-providers-chat-completions) · [Workers AI](/docs/typescript-providers-cloudflare) · [OpenRouter](/docs/typescript-providers-openrouter) · [Vercel AI SDK](/docs/typescript-providers-vercel)
- **Entrées et contexte** · [Pièces jointes](/docs/typescript-client-input) · [Contexte](/docs/typescript-context) · [Sortie structurée](/docs/typescript-structured) · [HTTP](/docs/typescript-http)
- **Exécution** · [Exécution](/docs/typescript-execution) · [Appel](/docs/typescript-invocation) · [Stockage](/docs/typescript-store-recipes) · [Consommation](/docs/typescript-usage) · [Migration des outils](/docs/typescript-tool-migration)
- **UI** · [Intégration à l’écran](/docs/typescript-screen) · [Headless UI](/docs/typescript-headless-ui) · [Exemple de restaurant](/docs/typescript-restaurant)
