---
title: "Entrées et sorties · Python"
sourceRevision: 9993bfe9527e32f44ea4095dba4b1d85b1a77175bc9a85fcfb8c01a4b1d2fe98
---

Passez `files` ou `output` à `agent.run` ou à `thread.run` pour un tour. Ces exemples utilisent un [agent configuré](agent.md).

## Envoyer une image

Fournissez les octets JPEG depuis l’application. Choisissez un modèle qui accepte les images.

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## Envoyer plusieurs fichiers

Transmettez ensemble les images, les fichiers audio et les documents dans l’ordre voulu. Utilisez des paires composées du type MIME et des octets.

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

Avant d’appeler le SDK, contrôlez dans l’application le nombre de fichiers, leur taille et le contenu autorisé. Vérifiez que le modèle et l’évaluateur acceptent tous les formats fournis. L’adaptateur Chat Completions envoie les images, WAV, MP3 et PDF. L’adaptateur Google intègre les octets à la requête. Les limites du fournisseur s’appliquent toujours.

La génération et l’évaluation reçoivent les fichiers à chaque inférence du tour. Le fil conserve le dialogue, qui peut contenir des détails déduits des fichiers. Il ne conserve jamais les pièces jointes elles-mêmes. Fournissez-les à nouveau si nécessaire. Le point de terminaison de chat JSON n’accepte que du texte.

## Demander une réponse typée

Utilisez `output` pour définir la structure de la réponse finale. Le schéma de sortie d’un outil s’applique aux données renvoyées par le service. Pour prendre en charge un large éventail de modèles, rendez tous les champs obligatoires et interdisez les propriétés supplémentaires.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

Vous pouvez combiner `files` et `output`. Vérifiez les interruptions avant d’utiliser la réponse. Une réponse invalide donne lieu à une seule nouvelle tentative portant uniquement sur la réponse, dans la limite du budget restant. Elle n’est jamais enregistrée. Une structure valide ne garantit pas l’exactitude des faits. Les reçus proviennent directement du service sans nouvelle génération.
