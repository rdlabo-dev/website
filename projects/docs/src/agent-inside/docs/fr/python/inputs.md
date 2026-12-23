---
title: "Entrées et sorties · Python"
sourceRevision: bf65465766a762f6453ab516a7113f93a7ace759b4717b325974ff1b7091bc92
---

Passez `files` ou `output` à `agent.run` pour un tour. Dans l’[exemple de chat](agent.md), remplacez le premier appel à `agent.run` et son bloc d’affichage dans `async with AsyncOpenAI() as client:`. Gardez le client ouvert pendant l’attente de chaque appel.

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Fournissez une liste ordonnée de dictionnaires [Attachment](../reference/python.md#attachment). Les fournisseurs personnalisés reçoivent les mêmes champs. Chat Completions utilise les noms de fichiers des PDF. Google les reçoit comme noms d’affichage.

| Propriété | Type | Obligatoire | Valeur par défaut | Description |
| --- | --- | --- | --- | --- |
| `media_type` | string | Oui | — | Type MIME. |
| `data` | bytes | Oui | — | Contenu du fichier. |
| `filename` | string | Non | Aucune | Si présent, ne doit pas être vide ni composé uniquement d’espaces. |

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
])
```

Avant d’appeler le SDK, contrôlez dans l’application le nombre de fichiers, leur taille et le contenu autorisé. Vérifiez que le modèle et l’évaluateur acceptent tous les formats fournis. L’adaptateur Chat Completions envoie les images, WAV, MP3 et PDF. L’adaptateur Google intègre les octets à la requête. Les limites du fournisseur s’appliquent toujours.

La génération et l’évaluation reçoivent les fichiers à chaque inférence du tour. Le fil conserve le dialogue, qui peut contenir des détails déduits des fichiers. Il ne conserve jamais les pièces jointes elles-mêmes. Fournissez-les à nouveau si nécessaire. Le point de terminaison de chat JSON n’accepte que du texte.

<a id="request-a-typed-reply"></a>

## output

Utilisez `output` pour définir la structure de la réponse finale. Le schéma de sortie d’un outil s’applique aux données renvoyées par le service. Pour prendre en charge un large éventail de modèles, rendez tous les champs obligatoires et interdisez les propriétés supplémentaires.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if isinstance(answer.output, Seats):
    print(answer.output.count)
```

Vous pouvez combiner `files` et `output`. Vérifiez si une approbation est en attente avant d’utiliser la réponse. Une réponse invalide donne lieu à un seul nouvel essai limité à la réponse dans le budget restant et n’est jamais enregistrée. Une structure valide ne garantit pas l’exactitude des faits. Les reçus proviennent directement du service sans nouvelle génération.
