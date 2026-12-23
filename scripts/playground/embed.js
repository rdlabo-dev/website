// The builder prepends only the recorded Mock questions and replies.
const result = document.querySelector('output');
const choices = document.querySelector('fieldset');
for (const { question, answer } of turns) {
  const button = document.createElement('button');
  button.textContent = question;
  button.type = 'button';
  button.onclick = () => {
    result.textContent = answer;
  };
  choices.append(button);
}
