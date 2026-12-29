---
title: "Agents (Python)"
sourceRevision: 836e52e5d79d5900ea16b3a1cb0a86547c66d88b2c1945eed48d9a23cc36179a
---

Agent Inside intègre un [Agent Harness](../concepts/agent-loop.md).

Agent Harness coordonne le modèle et les outils pendant le traitement d’une demande. Voici ce qui se passe lorsqu’on demande « Avez-vous une table pour quatre ce soir ? »

1. L’agent envoie au modèle le message de l’utilisateur et les définitions des outils disponibles.
2. Le modèle choisit l’outil de disponibilité `tables` et propose les arguments `guests=4`.
3. L’agent vérifie les droits d’accès et valide les arguments à l’aide du schéma de l’outil. Il exécute `tables` et renvoie le résultat `['19:00', '20:00']` au modèle.
4. Le modèle utilise le résultat pour répondre « Nous avons des tables à 19 h et à 20 h. »

Si le modèle a besoin d’un autre outil, l’agent recommence. Ce cycle dans lequel l’agent demande au modèle quoi faire et exécute les outils choisis constitue la boucle de l’agent.

Agent Inside exécute cette boucle pour vous. Passez un modèle et [l’outil `tables`](README.md#define-a-tool) à `Agent`.

```python id=agent-create-agent
from openai import AsyncOpenAI
from agent_inside import Agent
from agent_inside.providers import create_openai

client = AsyncOpenAI()
model = create_openai(client)("gpt-4.1")
agent = Agent(model, tools=[tables])
```

Exécutez les exemples utilisant `await` dans le gestionnaire asynchrone de l’application. Fermez ensuite le client avec `await client.close()`. Ce guide explique comment configurer `Agent`, exécuter l’agent et poursuivre une conversation.

## Configurer un agent

| Argument | Rôle | Dans cet exemple |
| --- | --- | --- |
| `model` | Proposer des appels d’outils et transformer les résultats en réponses | Utiliser le modèle de `create_openai()` |
| `tools` | Enregistrer les outils accessibles à l’agent | Enregistrer `tables` pour vérifier les disponibilités |
| `limits` | [Limiter les étapes](#limit-steps-per-question) par question | Conserver la limite par défaut de cinq étapes |
| `router` | [Choisir un classificateur](#route-questions-by-difficulty) pour une configuration à trois niveaux | Omettre avec un seul modèle |
| `version` | Vérifier que le contrat de l’outil correspond toujours à la reprise d’une opération enregistrée | Omettre pour les consultations. Définir pour les [modifications de réservation](approval.md#request-approval-in-chat) |
| `logger` | Consigner les appels au modèle et aux outils | [Activer la journalisation](#log-calls-and-token-usage) au besoin |

## Exécuter l’agent

Appelez `agent.run()` à chaque message de l’utilisateur. Pour poursuivre la conversation, passez le `thread_id` du résultat précédent.

Supposons que deux amis se joignent au groupe après une recherche de table pour quatre.

> Utilisateur — Avez-vous une table pour quatre ce soir ?
>
> Agent — Nous avons des tables à 19 h et à 20 h.
>
> Utilisateur — Et pour six ?
>
> Agent — Nous pouvons accueillir six personnes à 20 h.

Voici comment représenter cet échange en code.

```python id=agent-conversation
messages = ["Can you seat four tonight?", "What about six?"]
thread_id: str | None = None

for message in messages:
    reply = await agent.run(message, storage=storage, thread_id=thread_id)
    thread_id = reply.thread_id
    if reply.status == "completed":
        print(reply.output)
```

Un fil correspond à une conversation. Au premier appel, `thread_id` vaut `None`, donc le SDK crée un fil. Le second appel reprend l’identifiant de la première réponse. Le modèle a ainsi assez de contexte pour comprendre que « Et pour six ? » concerne les disponibilités de ce soir.

La boucle `for` simule l’envoi de messages par l’utilisateur. Dans une application de chat, exécutez son corps à chaque message reçu.

Un tour commence à l’envoi d’un message par l’utilisateur et finit à la réponse de l’agent. Cette conversation comprend un fil et deux tours. Chaque tour exécute la boucle décrite ci-dessus.

| Argument de `agent.run()` | Valeur |
| --- | --- |
| `storage` | Même stockage de conversation pour les deux appels |
| `thread_id` | `None` au premier appel puis l’identifiant du fil de la première réponse |

### Suivre la boucle de l’agent

Appelez `agent.stream()` pour suivre le traitement d’une question dans la boucle. Le flux indique la progression et peut aussi afficher un brouillon à mesure que le modèle le rédige.

```diff id=agent-progress
-     reply = await agent.run(message, storage=storage, thread_id=thread_id)
+     streamed = agent.stream(message, storage=storage, thread_id=thread_id)
+     draft = ""
+     async for event in streamed.stream:
+         if event["type"] == "progress":
+             print(message, event["stage"], event.get("description", ""))
+             continue
+         draft = "" if event["type"] == "reset" else draft + event["text"]
+         print(draft)
+     reply = await streamed.result
```

Ajoutez chaque fragment `text` au brouillon. Si le modèle lance un appel d’outil après un préambule, `reset` efface ce brouillon. Remplacez-le par le résultat final à la fin du tour. En cas d’échec, jetez le brouillon.

Pour « Et pour six ? », un seul appel à `tables` produit la séquence suivante.

| Étape | Ce que fait l’agent |
| --- | --- |
| `generate` | Envoyer la question et les outils disponibles au modèle et demander la prochaine étape |
| `tool` | Transmettre en flux ou construire l’appel d’outil choisi |
| `read` | Appeler `tables` pour vérifier les disponibilités |
| `generate` | Envoyer le résultat au modèle et demander une réponse |

À la première étape `generate`, le modèle propose d’appeler `tables` avec `guests=6`. À la seconde, il transforme `['20:00']` en réponse.

Si vous quittez la boucle `async for` avant la fin, appelez `await streamed.close()`. Cet appel supprime les événements non lus, annule le tour s’il est encore en cours et attend la fin du nettoyage. Si le tour est déjà terminé, vous pouvez toujours attendre le résultat via `streamed.result`.

### Retrouver une conversation

Quand l’utilisateur rouvre le chat, appelez `agent.restore()` pour récupérer l’[historique du chat](../reference/python-storage.md#what-restore-returns).

```python id=agent-restore
if thread_id:
    saved = await agent.restore(thread_id, storage=storage)
    for message in saved.history:
        speaker = "User" if message["role"] == "user" else "Agent"
        print(speaker, message["content"])
```

Le champ `history` contient questions et réponses dans l’ordre chronologique. Choisissez la bulle de l’interlocuteur avec `role` et son texte avec `content`.

La méthode `agent.restore()` n’appelle ni le modèle ni les outils. Les horaires indiqués reflètent les disponibilités au moment de la question.

Pour continuer le chat, passez le même stockage et le même identifiant de fil à `agent.run()`. L’historique se charge automatiquement.

### Laisser le modèle choisir entre des outils

Permettez au même chat de répondre à « Pour combien de personnes est la réservation B42 ? ». Définissez `get_booking` pour consulter la réservation de l’utilisateur connecté. Ici, U1 a réservé une table pour deux sous le numéro B42.

Le modèle extrait l’identifiant de la réservation de la question. L’application transmet à l’outil l’identifiant et les droits de l’utilisateur authentifié via `context`.

```python id=agent-get-booking
from dataclasses import dataclass
from typing import Literal

@dataclass
class Context:
    user_id: str
    permission: Literal["none", "readonly", "readwrite"]

context: Context = Context("U1", "readonly")

from typing import TypedDict

class Booking(TypedDict):
    guests: int
    total: int

@tool(enabled=lambda context: context.permission in ("readonly", "readwrite"))
def get_booking(booking_id: str, *, context: Context) -> Booking:
    """Look up the guest count and total in dollars by booking ID"""
    if context.user_id != "U1" or booking_id != "B42":
        raise ValueError("Booking not found")
    return {"guests": 2, "total": 100}
```

Enregistrez `tables` et `get_booking` puis demandez le nombre de personnes de la réservation.

```python id=agent-booking-agent
booking_agent = Agent(model, tools=[tables, get_booking])
booking_reply = await booking_agent.run("How many guests are on booking B42?", context=context, storage=storage)
if booking_reply.status == "completed":
    print(booking_reply.output)
```

L’agent répond « La réservation B42 est pour deux personnes. » Posez les questions précédentes sur les disponibilités au même agent. Selon la question, le modèle propose un appel différent.

| Question de l’utilisateur | Outil proposé | Arguments |
| --- | --- | --- |
| Avez-vous une table pour quatre ce soir ? | `tables` | `guests=4` |
| Et pour six ? | `tables` | `guests=6` |
| Pour combien de personnes est la réservation B42 ? | `get_booking` | `booking_id="B42"` |

L’application n’a pas à analyser chaque question pour l’orienter vers une fonction.

## Enrichir l’agent

Supposons que l’utilisateur sélectionne quatre personnes sur l’écran de réservation. L’outil doit-il toujours utiliser quatre ou le modèle doit-il interpréter la question en tenant compte de ce choix ?

| Argument | Rôle | Exemple sur l’écran de réservation |
| --- | --- | --- |
| [`context`](tools.md#2-pass-app-data-through-context) | Fournir à l’outil des valeurs fixées par l’application | Vérifier les disponibilités pour exactement quatre personnes |
| `instructions` | Indiquer au modèle comment décider | Prendre le nombre de convives sélectionné comme point de départ des modifications |
| [`time_zone`](../reference/context.md#local-time) | Indiquer au modèle la date, l’heure et le jour de la semaine sur place | Interpréter « demain » dans le fuseau horaire de l’établissement |
| `ephemeral` | Fournir au modèle des informations pour cette question | Partir des quatre personnes sélectionnées pour interpréter « Et si deux autres viennent ? » |

### Donner des instructions au modèle

Donnez au modèle des règles avec `instructions`. Précisez par exemple la marche à suivre si le nombre de convives est incertain.

```python id=agent-instructions
instructions = (
    "Use the party size selected on the booking screen as the starting point for changes. "
    "If the party size is unclear, ask the user."
)
answer = await agent.run("What time can you seat us tonight?", storage=storage, instructions=instructions)
if answer.status == "completed":
    print(answer.output)
```

> Combien de personnes serez-vous ?

La question ne précise pas le nombre de personnes et le modèle n’a pas vu la sélection à l’écran. Il pose donc la question.

### Transmettre au modèle des informations de l’application

Un utilisateur sélectionne quatre personnes et demande « À quelle heure pouvez-vous nous accueillir ce soir si deux autres viennent ? » Passez la sélection actuelle dans `ephemeral` pour que le modèle calcule le nombre de personnes.

```python id=agent-ephemeral
selected = await agent.run(
    "What time can you seat us tonight if two more join us?",
    storage=storage, instructions=instructions, ephemeral={"guests": 4},
)
if selected.status == "completed":
    print(selected.output)
```

> Nous pouvons accueillir six personnes à 20 h.

Le modèle ajoute deux aux quatre personnes sélectionnées et propose d’appeler `tables` avec `guests=6`. L’écran de réservation affiche toujours quatre.

Si la recherche doit toujours utiliser le nombre exact confirmé à l’écran, incluez-le dans `context` et lisez-le dans l’outil.

Le SDK n’envoie pas `context` directement au modèle. Utilisez `context` pour les valeurs imposées par l’application et `ephemeral` pour les informations à interpréter pendant ce tour. Renvoyez la sélection si la question suivante en a besoin.

### Joindre des images et des PDF

Identifiez un plat en comparant une photo à la carte du restaurant. Passez la photo et le PDF de la carte ensemble dans `files` à l’appel de `agent.run()`.

Validez les types et les tailles de fichiers dans l’application. Vérifiez que tous les modèles qui répondent aux questions [prennent en charge les formats](../reference/python-inputs.md#check-file-support-before-sending).

`photo_bytes` et `menu_pdf` contiennent les données brutes des fichiers sous forme de `bytes` Python.

```python id=agent-attachments
from agent_inside import Attachment

files: list[Attachment] = [
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
]
match = await agent.run("Which menu item matches the photo?", storage=storage, files=files)
if match.status == "completed":
    print(match.output)
```

> Le plat photographié correspond à la pizza Margherita de la carte.

Le fil ne stocke pas les pièces jointes. Joignez à nouveau la photo à la question suivante si elle la concerne.

### Obtenir une réponse typée

Pour remplir un champ de sélection avec le nom du plat, indiquez un schéma dans `output`. Vous pouvez alors lire le nom directement dans le résultat. Modifiez l’appel précédent pour que `dish_name` puisse valoir `None` si rien ne correspond.

```python id=agent-structured-output
from pydantic import BaseModel, ConfigDict

class MenuMatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dish_name: str | None

dish = await agent.run(
    "Which menu item matches the photo? Return null for the name if none match.",
    files=files, output=MenuMatch, storage=storage,
)
if dish.status == "completed" and isinstance(dish.output, MenuMatch):
    print(dish.output.dish_name or "No match")
```

En cas de correspondance, vous pourriez voir `Margherita`. Vous pouvez aussi utiliser `output` pour une question textuelle sans pièce jointe.

## Choisir un modèle adapté à la tâche

Les réglages suivants sont facultatifs. Reprenez l’agent de consultation des disponibilités du début de ce guide. Utilisez `model` pour changer de fournisseur et, si vous configurez plusieurs niveaux, `router` pour choisir le modèle qui classe chaque question.

### Changer de fournisseur

Gardez `tables` enregistré et changez le modèle. Pour Google, installez `google-genai` et définissez la variable d’environnement `GEMINI_API_KEY`.

```python id=agent-provider
from google import genai
from agent_inside.providers import create_google

google_client = genai.Client().aio
gemini = create_google(google_client)("gemini-2.5-flash")
alternate = Agent(gemini, tools=[tables])
answer = await alternate.run("Can you seat four tonight?", storage=storage)
```

### Orienter les questions selon leur difficulté

Vérifier les disponibilités demande moins de planification qu’organiser un dîner selon les horaires et le budget. Configurez trois niveaux dans `model` pour que l’agent choisisse un modèle par question. C’est le routage. Enregistrez [les deux outils de l’exemple précédent](#let-the-model-choose-between-tools).

```python id=agent-routing
openai = create_openai(client)
routed = Agent({
    "routine": openai("gpt-4.1-nano"),
    "reasoning": openai("gpt-4.1-mini"),
    "advanced": openai("gpt-4.1"),
}, router=gemini, tools=[tables, get_booking])

await routed.run(
    "When can you seat us tonight if two more join booking B42?",
    context=context, storage=storage,
)
await google_client.aclose()
```

Le modèle `gemini` de l’exemple précédent classe chaque question selon sa difficulté. Pendant la classification, il ne voit que la question en cours. L’historique de la conversation, les pièces jointes et les définitions d’outils sont exclus de cette étape.

| Niveau | Tâche courante | Exemple de question |
| --- | --- | --- |
| `routine` | Rechercher un renseignement | Avez-vous une table pour quatre ce soir ? |
| `reasoning` | Comparer des résultats ou en réutiliser un pour une seconde recherche | À quelle heure avez-vous de la place ce soir si deux personnes s’ajoutent à la réservation B42 ? |
| `advanced` | Planifier sous plusieurs contraintes | Planifiez trois soirs de dîners en respectant notre budget et les préférences de chacun. |

Supposons que le classificateur attribue la seconde question à `reasoning`.

1. `gpt-4.1-mini` propose `get_booking` et l’agent consulte le nombre de personnes de la réservation B42.
2. Sachant que B42 est pour deux, le même modèle propose d’appeler `tables` avec `guests=4`.
3. Le modèle utilise le résultat pour répondre « Nous pouvons accueillir quatre personnes à 19 h ou à 20 h. »

Si une proposition doit être révisée, l’agent peut passer au niveau supérieur au cours du même tour. Consultez les règles de [sélection du modèle](../reference/python-models.md#how-the-sdk-selects-a-model).

L’agent classe chaque nouvelle question, même dans un même fil. L’appel supplémentaire au modèle compte dans le [budget de jetons](#set-a-token-budget).

Avec un seul modèle, toutes les questions sont traitées directement. Si vous configurez trois niveaux, vous pouvez fournir un modèle léger distinct dans `router`. Il sert uniquement à la classification. Si vous l’omettez, `routine` se charge de la classification. Le modèle `routine` assure aussi la compression de l’historique.

[Fournisseurs et routage](../reference/python-models.md)

## Gérer l’exécution de l’agent

Même une simple consultation des disponibilités peut nécessiter des appels distincts au modèle pour choisir un outil et générer la réponse. Commencez par mesurer la consommation de jetons pour une question.

### Consigner les appels et les jetons consommés

Consultez `result.usage` après `agent.run()` ou une fois le résultat du flux obtenu. `requests` compte les appels au modèle pendant ce tour, y compris le routage, la compression et les nouvelles tentatives. Avec un seul modèle, une consultation suivie d’une réponse nécessite deux requêtes. L’exécution de l’outil elle-même n’en ajoute aucune.

Vérifiez séparément `usage.input_tokens`, `usage.output_tokens` et `usage.total_tokens`. Si un décompte manque ou est invalide, le champ correspondant vaut `None` pour ce tour. Certains fournisseurs n’indiquent que le total. Les appels sans requête au modèle, dont `restore`, renvoient des compteurs à zéro. Le SDK exclut les données de consommation des fils enregistrés, des réponses HTTP, des événements envoyés par le serveur et des réponses MCP.

Passez un enregistreur à `Agent` via `logger`. Réglez son niveau sur `DEBUG` pour consigner un événement `generate` par génération ainsi que le résumé du tour entier.

```python id=agent-logger
import logging

logging.basicConfig()
logger = logging.getLogger("agent")
logger.setLevel(logging.DEBUG)
traced = Agent(model, tools=[tables], logger=logger)
await traced.run("Can you seat four tonight?", storage=storage)
```

Supposons que la première génération consomme 320 jetons et la seconde 270, soit 590 en tout. Consultez ces valeurs dans l’attribut `agent_inside` de chaque entrée du journal.

```json
[{"event":"generate","tokens":320},{"event":"turn","operation":"run","totalTokens":590}]
```

Le champ `tokens` compte les jetons d’un appel au modèle. Le champ `totalTokens` couvre le tour entier.

### Limiter le nombre d’étapes par question

Par défaut, l’agent dispose de cinq étapes au maximum par question. Le modèle peut demander plusieurs consultations indépendantes à la fois. Le SDK les exécute dans l’ordre et renvoie tous les résultats ensemble. Chaque consultation consomme une étape. Le SDK n’exécute pas les consultations qui dépasseraient la limite. Si l’agent doit souvent [lire plusieurs pages](../reference/context.md#pagination), attribuez à `limits["max_steps"]` un entier de 1 à 255 lors de sa création.

```python id=agent-step-limit
search = Agent(model, tools=[tables], limits={"max_steps": 10})
```

Le compteur repart de zéro à chaque question posée via `run()`, `stream()` ou `handle()`. Chaque correction consomme une étape supplémentaire. Le routage du modèle, la compression de l’historique et les décisions d’approbation n’en consomment aucune.

Si la dernière étape achève une consultation ou répète une consultation qui a déjà donné un résultat pendant ce tour, le modèle reçoit une requête supplémentaire pour répondre sans outils. Il peut expliquer ce qui manque ou demander des précisions. Avec une limite de 1 et un seul modèle, la consultation des disponibilités et la réponse nécessitent deux requêtes. Une réponse directe ou une proposition de modification ne nécessite aucune génération supplémentaire.

Si l’agent a besoin d’une étape de plus, le SDK lève `AgentError` avec `reason` égal à `max_steps`. Le budget de jetons continue de s’appliquer à chaque requête, y compris celle qui produit la réponse finale.

### Définir un budget de jetons

Pour allouer 4 000 jetons à une question, définissez `token_budget` à l’appel de `agent.run()`.

```python id=agent-token-budget
limited = await agent.run("Can you seat four tonight?", storage=storage, token_budget=4000)
```

Le SDK vérifie la consommation avant chaque appel au modèle. Après 3 900 jetons, un appel de 200 porte le total à 4 100. Si l’agent a besoin d’un appel supplémentaire, le SDK arrête le tour et lève `AgentError` avec `reason` à `limit` et `limit_reason` à `token_budget`.

Si vous avez défini un budget, un décompte de jetons invalide, par exemple négatif, interrompt le tour avec la même erreur avant que le SDK n’utilise cette réponse pour appeler un outil ou enregistrer une réponse. À la réception de `reset`, supprimez tout brouillon reçu en continu. Si le fournisseur omet les données de consommation et que le total ne peut pas être déterminé, la réponse en cours reste utilisable, mais le SDK bloque tout nouvel appel au modèle. En l’absence de budget, un décompte invalide rend le total inconnu et le tour peut se poursuivre.

### Fixer un délai maximal

Arrêtez la consultation et prévenez l’utilisateur si l’agent ne répond pas dans les 15 secondes.

```python id=agent-timeout
import asyncio

try:
    async with asyncio.timeout(15):
        reply = await agent.run("Can you seat four tonight?", storage=storage)
        if reply.status == "completed":
            print(reply.output)
except TimeoutError:
    print("The request timed out.")
```

`asyncio.timeout()` attend des secondes. Interceptez `TimeoutError` en dehors du bloc `async with`.

### Annuler une requête

Permettez à l’utilisateur d’annuler une recherche de disponibilité pendant l’attente.

```python id=agent-cancel
import asyncio

pending = asyncio.create_task(agent.run("Can you seat four tonight?", storage=storage))

# When the user cancels
pending.cancel()
try:
    reply = await pending
    if reply.status == "completed":
        print(reply.output)
except asyncio.CancelledError:
    print("Availability check canceled.")
    raise
```

Appelez `pending.cancel()` pour demander l’annulation. Après nettoyage, relancez l’exception `asyncio.CancelledError` issue de `await pending`.

Une écriture déjà lancée, comme une modification de réservation, peut encore aboutir. [Vérifiez l’opération initiale](approval.md#recover-when-no-response-arrives-after-approval) avant de réessayer.

[Ajouter un bouton d’annulation dans le navigateur](../examples/http.md#add-a-cancel-button)

### Traiter un tour interrompu

Si la première consultation échoue, le modèle peut manquer de contexte pour comprendre « Et pour six ? ». Adaptez la boucle `for` de la section [Exécuter l’agent](#run-the-agent) pour vérifier la cause de l’arrêt avant d’envoyer une autre question.

```python id=agent-errors
from agent_inside import AgentError

for message in messages:
    try:
        reply = await agent.run(message, storage=storage, thread_id=thread_id)
        thread_id = reply.thread_id
        if reply.status == "completed":
            print(reply.output)
    except AgentError as error:
        if error.reason == "thread_conflict" and thread_id:
            saved = await agent.restore(thread_id, storage=storage)
            print(saved.history)
        elif error.reason == "limit":
            print(error.limit_reason)
        else:
            raise
        break
```

| `reason` sur `AgentError` | Comportement attendu de l’application |
| --- | --- |
| `thread_conflict` | Affichez le dernier historique. Si vous ne pouvez pas le récupérer, vérifiez les droits de l’utilisateur et l’identifiant du fil. |
| `limit` | Si `limit_reason` vaut `request_size`, raccourcissez l’entrée. Pour `token_budget`, examinez la consommation avant de modifier le budget. |

Dans les deux cas, évitez de renvoyer automatiquement la même question.

## Résumé

L’agent peut désormais répondre à « Et pour six ? » grâce à l’historique. Si quatre personnes sont sélectionnées à l’écran, « Et si deux autres viennent ? » déclenche la même recherche pour six. Aucun de ces cas ne nécessite de modifier `tables`.

Vous pouvez aussi orienter les questions selon leur difficulté et gérer le temps d’exécution et la consommation de jetons avec les mêmes outils.

Pour poursuivre les conversations après un redémarrage du serveur, voir [Stockage](storage.md).
