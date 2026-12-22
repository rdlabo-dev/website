---
title: "Pourquoi Agent Inside ?"
sourceRevision: 582ec30568abed3370768bd3be801f7600f09cc287155538486d7df866098667
---

Un restaurant sait déjà quelles tables sont libres. Son service de réservation sait qui peut modifier une réservation et à quel prix. Pour ajouter un chat, quelle part de ce code faut-il réécrire ?

Agent Inside est issu d’un dépôt créé en 2018 avec [Serverless NestJS](../../examples/typescript/serverless-nestjs/README.md). Le point de départ reste une application qui possède ses propres règles.

Encapsulez une fonction dans un [outil](../README.md#api). Appelez-la depuis l’application, mettez-la à la disposition de l’assistant intégré ou exposez-la via MCP. Seul l’assistant a besoin d’un modèle.

Partager une fonction soulève une autre question. Si un client demande un prix, qu’est-ce qui empêche l’assistant de modifier sa réservation ? [Agent Harness](agent-loop.md) vérifie que l’appel proposé correspond à la demande. L’application affiche les conséquences et le client décide de poursuivre ou non.
