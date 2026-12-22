---
title: "Motivation"
sourceRevision: 582ec30568abed3370768bd3be801f7600f09cc287155538486d7df866098667
---

Ein Restaurant weiß bereits, welche Tische frei sind. Sein Buchungsdienst weiß, wer eine Reservierung ändern darf und wie viel die Änderung kostet. Wer nun einen Chat hinzufügt, steht vor der Frage, wie viel von diesem Code erneut geschrieben werden muss.

Agent Inside entstand aus einem Repository, das 2018 mit [Serverless NestJS](../../examples/typescript/serverless-nestjs/README.md) begann. Ausgangspunkt ist bis heute eine Anwendung mit eigenen Regeln.

Binden Sie eine Funktion als [Tool](../README.md#api) ein. Rufen Sie sie aus der App auf, stellen Sie sie einem integrierten Assistenten zur Verfügung oder bieten Sie sie über MCP an. Nur der Assistent benötigt ein Modell.

Eine gemeinsam genutzte Funktion wirft eine weitere Frage auf. Was hindert den Assistenten daran, bei einer Preisanfrage die Buchung zu ändern? Der [Agent Harness](agent-loop.md) gleicht den vorgeschlagenen Aufruf mit der Anfrage ab. Die App zeigt die Folgen und der Gast entscheidet, ob es weitergeht.
