import { createSession } from './run.js';
import { demos } from './demos.js';
const session = createSession('restaurant');
const turns = [];
for (const question of demos.restaurant.suggestions) {
  const trace = await session.ask(question);
  if (!trace?.answer || trace.finishReason !== 'completed')
    throw Error('Missing mock answer for ' + question);
  turns.push({ question, answer: trace.answer });
}
console.log(JSON.stringify(turns));
