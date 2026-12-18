// The builder prepends only the local example labels and recorded Mock replies.
const lang = new URLSearchParams(location.search).get('lang');
const locale = languages.find((item) => item.code === lang) ?? languages[0];
document.documentElement.lang = locale.code;
document.title = locale.title;
const result = document.querySelector('output');
const choices = document.querySelector('fieldset');
document.querySelector('legend').textContent = locale.guests;
document.querySelector('small').textContent = locale.note;
result.textContent = locale.prompt;
for (const [index, answer] of answers.entries()) {
  const button = document.createElement('button');
  button.textContent = locale.labels[index];
  button.type = 'button';
  button.onclick = () => {
    result.textContent = answer;
  };
  choices.append(button);
}
