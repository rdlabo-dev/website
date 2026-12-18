---
title: "Ein strukturiertes Gespräch beginnen"
sourceRevision: feeddd15425e84639d1f58b162eafcab48db6fbb6afa09ae1bbe48330aa14092
---

Bei `createAgent({ model, replies: {}, tools })` steuert der Host den Zugriff. Wenn Sie `context` ändern, schränken Sie die verfügbaren Tools ein, frühere Beobachtungen bleiben jedoch erhalten. Starten Sie bei geänderten Zugriffsrechten mit `agent.thread({ scope: [tenant, user, accessVersion] })` einen neuen Thread. Verwenden Sie niemals denselben fest zugewiesenen Speicher über diese Geltungsbereiche hinweg. Verwenden Sie für die Dependency Injection `typeof agent` oder `ReturnType<typeof buildAgent>` mit Ihrer eigenen Factory. `AgentOptions` und `AgentOf` beschreiben gewöhnliche Gespräche.


Für eine typisierte Liste der Buchungszeiten übergeben Sie [`output` an `run`](invocation.md#get-a-typed-result). Verwenden Sie `replies` mit einem direkten Modell, wenn die App auch steuert, wie der Agent nach fehlenden Details fragt, einen Lesevorgang weiterleitet oder die Gesprächsrunde beendet. Setzen Sie diese Optionen in `replies`. Halten Sie `model`, `models`, `instructions` und `tools` auf der obersten Ebene. Übergeben Sie private Dienste in `{ context }` bei jedem Aufruf, einschließlich Thread-Turns.

Autorisieren Sie Tools in Ihrem Host, bevor Sie den Plan erstellen. Strukturierte Pläne und benutzerdefinierte Anforderungsschemata lehnen `auth`-Einstellungen auf Agentenebene ab. Mit einer benutzerdefinierten Anfrage geben Sie die aktuellen Berechtigungen von `prepare` für autorisierte Lesevorgänge zurück.

Verwenden Sie `agent.thread({ scope })`, um eine umfangskonversation zu starten, und `agent.thread({ scope, id })`, um eine fortzusetzen. Ableiten des Umfangs auf dem Server. Reservieren Sie `startThread()` und `resumeThread(id)` für einen Speicher, der bereits vom Host isoliert wurde. Diese Abkürzungen weisen zusätzliche Argumente zurück.

Der zurückgegebene Handle ist ein `StructuredThread`. Sein `run()` gibt einen `StructuredTurn` mit einem typisierten `reply` zurück und zeigt `text` an. `runStreamed()` gibt `StructuredTurnEvent`-Werte aus. Handle abgelehnt läuft mit `StructuredThreadError`. Der `usage` auf `run()`, Thread-Ergebnisse und gemessene Fehler verwendet den gleichen `Usage`-Typ wie `agent.run()`. Importieren Sie es aus `@agent-inside/core`. Eine unvollständige Summe ist `null`. Input- und Output-Zählung sind unabhängig. Detaillierte Aufrufe und Einträge bleiben auf dem Server.

Für Anfragen mit einer festen Erklärung, Übergeben Sie `constraints: { waitlist: { description: 'Live waitlist position', reply: { message: 'Please contact the host.' } } }`. Jev antwortet neben der Schwierigkeitsfrage. Eine bekannte Wahl mit einem Vertrauen von mindestens 0,9 kann den Turn beenden. Mehrdeutige Entscheidungen gehen bis zur Generation weiter. Behalten Sie die Autorisierung und Datenvalidierung im Tool.

Verwenden Sie eine benannte Karte von tragbaren Tools für überprüfte Textantworten. Nur für diesen Anfrage genehmigte Vorgänge einschließen. Der strukturierte Plan lehnt Tools ab, die einen Berechtigungskatalog oder einen übergeordneten Agenten erfordern. Eine Lektüre trägt modellsichtbare Beweise bei. Ein Vorschlag oder eine Maßnahme endet mit einer öffentlichen Quittung. Die Laufzeit prüft die Genehmigung vor dem Aufruf und hält rohe Aktionsergebnisse aus dem Antwort- und Konversationsverlauf heraus.

Für die kundeneigene Geschichte trennt `conversationContext({ history, context, source, isolated })` den letzten Dialog vom Sammelkontrollpunkt. Setzen Sie `isolated`, um den Checkpoint auszuschließen, wenn der Aufrufer einen engeren Bereich auswählt. Der Host muss weiterhin jede Nachricht und Beobachtung autorisieren, die an das Modell geliefert wird.

Bei einem strukturierten Anbieter lassen Sie `tools` aus, um überprüfte Antworten zu erhalten, Fragen zu klären und Erklärungen zu blockierten Anfragen zu erhalten. Die Laufzeit klassifiziert die Anforderung, wählt ein Modell aus, validiert die Antwort und fordert Jev auf, sie vor der Rückgabe zu überprüfen.

```ts
import { createAgent } from '@agent-inside/core';

const assistant = createAgent({ model: provider, models, instructions, replies: {} });
return assistant.handle(request);
```

### Antwortsprache und Auswahlmöglichkeiten

Verwaltete Konversationen, integrierte Text- und Bildschirmantworten sowie Entwürfe aus Beweisen fordern das Modell auf, die gewünschte Sprache zu verwenden oder standardmäßig der Sprache des Benutzers zu folgen. Behalten Sie alle produktspezifischen Sprachregeln in Ihren Anweisungen. Ihre App liefert lokalisierten festen Text, einschließlich der Werkzeugergebnisse, die den Benutzern direkt angezeigt werden, und übersetzt Fehler per Code.

Für eine Bestätigung ruft das Modell `ask_user` mit einer expliziten Absicht auf und schreibt die Auswahlmöglichkeiten in der gleichen Sprache wie die Frage. Zum Beispiel erhält die App diese Antwort, ohne ein französisches Vokabular zu registrieren.

```json
{
  "message": "Continuer ? Oui ou Non ?",
  "clarification": "yes_no",
  "replyOptions": ["Oui", "Non"]
}
```

Rendern `replyOptions` in der gelieferten Bestellung. Core überprüft, ob zwei bis vier verschiedene Etiketten in der Nachricht vorkommen, indem sie kanonische Unicode-Formen vergleicht. Fehlende, wiederholte oder ungültige Entscheidungen lassen die Frage für freien Text offen. Nur ein explizites `yes_no` mit zwei gültigen Labels hält diesen Hinweis aufrecht. Andere Fragen geben `none` zurück, auch wenn das Modell den Hinweis auslässt. Der hinweis spiegelt die erklärte absicht des modells wider - rendern sie immer die mitgelieferten etiketten und nicht den festen ja-nein-text, da das modell ihn auf jeder zwei-options-frage deklarieren kann. Der Hinweis beschreibt die Präsentation. Sie kann eine Maßnahme nicht genehmigen.

### Lesezugriffe und eigene Antworten kombinieren

Passen Sie eine nicht leere Karte der tragbaren Tools, um alle drei eingebauten Antworten zu behalten. Für eine SDK-freie Bestandssuche deklarieren Sie das Lesen in diesem Einstiegspunkt. Die Laufzeit verwandelt das Nachschlageergebnis in eine überprüfte Nachricht. Es serialisiert niemals das Rohergebnis als HTTP-Antwort.

```ts
import { ToolKind, tool } from '@agent-inside/core';
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const stock = tool({
  kind: ToolKind.Read, description: 'Read stock',
  inputSchema: z.strictObject({ sku: z.string() }),
  outputSchema: z.number().int(),
  execute: ({ sku }) => inventory.count(sku),
});

const assistant = createAgent({ model: provider, models, tools: { stock }, replies: { memory: conversation } });
return assistant.handle(request);
```

Der optionale Konversationsspeicher verfügt über die gleiche `load`- und `save`-Schnittstelle wie der Managed Assistant. Die Laufzeit hält sechs aktuelle Nachrichten, verdichtet ältere Gesprächsrunden und speichert den Checkpoint privat. Es lädt die Geschichte, bevor es die strukturierte Reservierung schätzt, und überspringt das Speichern von verweigerten Runden. Verwenden Sie einen separaten Shop pro autorisierter Konversation. Für ein verschlüsseltes Transkript, das Ihrem Client gehört, geben Sie stattdessen den projizierten Dialog und Speicher an.

Um die eingebauten Antworten anzupassen, geben Sie eine explizite Liste der Antwort-Tools an. Diese Liste bleibt geschlossen, einschließlich einer expliziten leeren Liste.

```ts
import { createAgent } from '@agent-inside/core';
import { replyTools, ReplyTool } from '@agent-inside/core/structured';

const replies = replyTools({
  descriptions: { [ReplyTool.Answer]: 'Answer using verified inventory data.' },
});
const assistant = createAgent({
  model: provider,
  models,
  replies: {},
  tools: replies.tools,
});
```

Verwenden Sie `replies.ask` allein für eine Route, die nach fehlenden Details fragen muss, bevor Sie einen Lookup anbieten. Verwenden Sie `format` in `replyTools`, um ein validiertes `TextReply` in das Antwortformular Ihrer Anwendung abzubilden. Der exportierte `ReplyTool`-Wert und Typ umfassen `Answer` (`answer_question`), `Ask` (`ask_user`) und `Blocker` (`explain_blocker`). Benutzerdefinierte Tool-Namen bleiben offen.
