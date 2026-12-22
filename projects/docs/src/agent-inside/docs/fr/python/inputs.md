---
title: "Entrées et sorties · Python"
sourceRevision: 340a9c73ac0c32d13ca92414026ca7e7295bf1835785426368f7e32d24d77b8e
---

Passez `files` ou `output` à `agent.run` ou `thread.run` pour un tour. Dans [l’exemple de chat](agent.md), remplacez le premier appel à `agent.run` et son bloc d’affichage dans `async with AsyncOpenAI() as client:`. Gardez le client ouvert en attendant la fin de chaque appel.

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Passez un ou plusieurs fichiers dans l’ordre. Associez chaque type MIME à ses octets. Pour indiquer le nom du fichier, ajoutez en troisième position une chaîne contenant au moins un caractère autre qu’une espace, par exemple `("application/pdf", menu_pdf, "menu.pdf")`. Les adaptateurs personnalisés reçoivent les mêmes deux ou trois éléments. Chat Completions utilise les noms de fichiers pour les PDF. Google les reçoit comme noms d’affichage.

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    ("image/jpeg", photo_bytes), ("application/pdf", menu_pdf)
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
if answer.output is not None:
    print(answer.output.count)
```

Vous pouvez combiner `files` et `output`. Vérifiez les interruptions avant d’utiliser la réponse. Une réponse invalide donne lieu à une seule nouvelle tentative portant uniquement sur la réponse, dans la limite du budget restant. Elle n’est jamais enregistrée. Une structure valide ne garantit pas l’exactitude des faits. Les reçus proviennent directement du service sans nouvelle génération.
