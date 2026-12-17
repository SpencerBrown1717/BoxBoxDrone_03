export {};

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const form = find<HTMLFormElement>('#contact-form');
const topic = find<HTMLSelectElement>('#f-topic');
const email = find<HTMLInputElement>('#f-email');
const message = find<HTMLTextAreaElement>('#f-msg');
const panel = find('#message');
const organization = find<HTMLInputElement>('#f-org');
const drones = find<HTMLInputElement>('#f-qty');
const orderNumber = find<HTMLInputElement>('#f-order');
const picks = [...document.querySelectorAll<HTMLButtonElement>('.pick[data-topic]')];
const send = find<HTMLButtonElement>('#f-send');
const sendLabel = send.textContent;
const error = find('#f-error');
const sent = find('#f-sent');

function showField(input: HTMLInputElement, visible: boolean) {
  input.closest('label')!.hidden = !visible;
  input.disabled = !visible;
}

function syncTopic() {
  const active = picks.some(pick => pick.dataset.topic === topic.value) ? topic.value : 'general';
  for (const pick of picks) pick.setAttribute('aria-pressed', String(pick.dataset.topic === active));
  showField(organization, topic.value !== 'order');
  showField(drones, topic.value === 'fleet');
  showField(orderNumber, topic.value === 'order');
}

function changeTopic() {
  syncTopic();
  const url = new URL(location.href);
  url.searchParams.set('topic', topic.value);
  history.replaceState(history.state, '', url);
}

function showForm() {
  sent.hidden = true;
  form.hidden = false;
  email.focus({ preventScroll: true });
  panel.scrollIntoView({ block: 'nearest' });
}

const requested = new URLSearchParams(location.search).get('topic');
const knownTopic = requested && [...topic.options].some(option => option.value === requested);
if (knownTopic) topic.value = requested;
syncTopic();
// On narrow screens the form follows the cards. Open a direct inquiry link at the form.
if (knownTopic && matchMedia('(max-width: 1023px)').matches && !location.hash) {
  panel.scrollIntoView({ block: 'start', behavior: 'instant' });
}
topic.addEventListener('change', changeTopic);
for (const pick of picks) {
  pick.addEventListener('click', () => {
    topic.value = pick.dataset.topic!;
    changeTopic();
    showForm();
  });
}
find('#f-another').addEventListener('click', showForm);
message.addEventListener('input', () => message.setCustomValidity(''));

// FormData skips disabled fields, so a previous topic's details stay out of the message.
function answers() {
  const data = new FormData(form);
  const value = (name: string) => String(data.get(name) ?? '').trim();
  const title = topic.selectedOptions[0].text.trim();
  return {
    topic: title,
    email: value('email'),
    message: value('message'),
    organization: value('organization') || undefined,
    drones: value('drones') || undefined,
    orderNumber: value('orderNumber') || undefined,
    page: 'boxboxdrone.com/contact',
    _email: { subject: 'BoxBox Drone | ' + title, from: 'BoxBox Drone website' },
  };
}

function composeEmail() {
  const data = answers();
  const lines = ['Email: ' + data.email];
  if (data.organization) lines.push('Organization: ' + data.organization);
  if (data.drones) lines.push('Number of drones: ' + data.drones);
  if (data.orderNumber) lines.push('Order number: ' + data.orderNumber);
  lines.push('', data.message);
  location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(data._email.subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

find('#f-mailapp').addEventListener('click', composeEmail);
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (send.disabled) return;
  if (!message.value.trim()) {
    message.setCustomValidity('Please enter a message.');
    message.reportValidity();
    return;
  }
  const trap = find<HTMLInputElement>('[name="_honeypot"]');
  if (trap.checked) {
    trap.checked = false;
    error.hidden = false;
    return;
  }
  const endpoint = form.dataset.endpoint;
  if (!endpoint) return composeEmail();

  const body = JSON.stringify(answers());
  const controls = [...picks, topic, email, message, organization, drones, orderNumber, send];
  for (const control of controls) control.disabled = true;
  send.textContent = send.dataset.busy ?? sendLabel;
  error.hidden = true;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body,
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('Formspark returned ' + response.status);
    const selected = topic.value;
    form.reset();
    topic.value = selected;
    form.hidden = true;
    sent.hidden = false;
    sent.focus();
  } catch {
    error.hidden = false;
  } finally {
    for (const control of controls) control.disabled = false;
    syncTopic();
    send.textContent = sendLabel;
  }
});
send.disabled = false;
