---
title: "Tester une modification de réservation hors ligne"
sourceRevision: 61546999d4e43a8483da0efef16c57e20970f3ac1d5dd1bc815b9b97ce8d38bd
---

Un deuxième clic sur **Approuver** crée-t-il une deuxième réservation ? Vérifiez-le avec l’agent réel, une liste locale de réservations et un modèle qui propose toujours quatre places. Le modèle chargé de la vérification accepte toutes les propositions. Seule l’application peut approuver une écriture.

## Exécuter l’exemple

Copiez le fichier correspondant à votre langage dans un projet où le SDK est installé. Les exemples s’exécutent sans clé d’API ni accès au réseau.

| Exemple | Prérequis | Commande |
| --- | --- | --- |
| [TypeScript](../examples/typescript/testing.mts) | Node.js 24, `@agent-inside/core`, `ai` 7 et `zod` 4 | `node testing.mts` |
| [Python](../examples/python/testing.py) | Python 3.12 ou version ultérieure et `agent-inside` | `python testing.py` |

Les deux exemples affichent `One booking for four` une fois toutes les assertions vérifiées. Chaque exécution démarre avec un nouveau stockage en mémoire. Pour la récupération en production, utilisez un stockage en [TypeScript](reference/typescript-storage.md) ou en [Python](reference/python-storage.md) limité à l’utilisateur connecté et à la ressource concernée.

## Points à vérifier

1. Un budget d’un jeton arrête le modèle avant la vérification. Sans cette limite, la génération et la vérification consomment ensemble les 14 jetons prévus par le scénario. Récupérer l’offre en attente avec l’identifiant attribué au fil à l’avance ne fait aucun appel au modèle. La révocation de l’accès bloque l’approbation. Aucune réservation n’a encore été créée.
2. Le prix par convive passe de 20 à 25. L’approbation de l’offre initiale produit un nouvel identifiant d’action et un total de 100. Il n’y a toujours aucune réservation.
3. Après le refus de l’offre révisée, la liste reste vide.
4. Une nouvelle demande est approuvée deux fois avec le même identifiant d’action. Les deux appels renvoient le même résultat et la liste contient exactement une réservation pour quatre personnes.

Remplacez `reserve` par votre propre outil. Reliez son service à une base de données de test et vérifiez les lignes enregistrées ou les reçus du service après chaque décision. Conservez le contrôle d’accès, la validation des entrées, l’aperçu et le stockage dans le parcours testé. Dans l’exemple, l’application rétablit l’accès avant de vérifier le nouveau prix.

## Adapter le modèle

L’exemple TypeScript utilise `MockLanguageModelV4` de `ai/test`. Sa méthode `doGenerate` renvoie un appel d’outil pour la génération et `accept` pour la vérification. L’exemple Python implémente directement [la génération et la vérification](reference/python-model-providers.md). Une vérification simulée permet de tester le comportement de l’application et du SDK. Elle ne permet pas de savoir si un modèle réel choisirait le bon outil.

| Scénario | Modification à apporter | Résultat à vérifier |
| --- | --- | --- |
| Consultation des disponibilités | Proposez une lecture, puis répondez à partir des horaires obtenus. | Vérifiez le nombre de convives. Excluez les champs privés de la requête au modèle. |
| Sortie du modèle invalide | Omettez le nombre de convives, pourtant obligatoire. | Aucune écriture ne parvient au service. |
| Arrêt pour dépassement du budget | Chaque réponse simulée déclare sept jetons. Fixez `tokenBudget` ou `token_budget` à un. | L’étape suivante du modèle s’arrête avec `token_budget` et aucune réservation n’est créée. |
| Flux interrompu | Fermez le flux pendant que le modèle attend, avant l’approbation. | Aucune réservation. Si une écriture a déjà été réservée, récupérez son résultat avant de réessayer. |

Le dépôt contient des tests hors ligne exécutés avec les deux SDK installés. Après la [configuration](../CONTRIBUTING.md), lancez `npm run test:packages` pour tester les exemples et les scénarios suivants. L’installation des paquets nécessite un accès au réseau.

| Scénario | TypeScript | Python |
| --- | --- | --- |
| Consultation via l’application, le chat et MCP | [lookup.mjs](../test/lookup.mjs) | [lookup.py](../test/lookup.py) |
| Poursuite d’une conversation | [thread.mjs](../test/thread.mjs) | [thread.py](../test/thread.py) |
| [Sortie du modèle mal formée](../test/cases.json) | [agent.mjs](../test/agent.mjs) | [agent.py](../test/agent.py) |
| Génération interrompue | [stream.mjs](../test/stream.mjs) | [stream.py](../test/stream.py) |

Pour une seule fonction, commencez par les tests plus simples en [TypeScript](typescript/tools.md#test-a-tool) ou en [Python](python/tools.md#test-a-tool).
