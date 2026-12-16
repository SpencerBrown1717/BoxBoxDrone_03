/**
 * Copy for the company and contact pages. Edit words here, not in the layouts.
 * Mission and technology pages live in src/content/topics.
 *
 * Lines marked "sign-off" describe the company or intended product behaviour and need a team check.
 */
import type { CatalogItem } from '../lib/types';
import type { IconName } from '../components/icon-paths';

// sign-off
export const company = {
  meta: {
    title: 'About BoxBox Drone',
    description:
      'BoxBox Drone (BBD) builds AI models for drones and the low-cost aircraft they fly on. Based in Palo Alto, California.',
  },
  hero: {
    eyebrow: 'Company',
    title: 'AI models for drones, built in Palo Alto.',
    lead: 'BoxBox Drone builds the world action model that flies any drone, and the low-cost aircraft it flies on. We call it BBD for short.',
  },
  pillars: [
    {
      id: 'pillar-model',
      kicker: 'The software',
      title: 'World action model',
      text: 'One model, trained for every environment and weather, that flies any airframe. Specialized for each mission.',
      link: { label: 'About the model', href: '/models' },
    },
    {
      id: 'pillar-missions',
      kicker: 'Where it flies',
      title: 'Missions',
      text: 'Last-mile delivery, Drako targets for counter-drone training, and drone shows.',
      link: { label: 'See the missions', href: '/missions' },
    },
    {
      id: 'pillar-hardware',
      kicker: 'What it flies on',
      title: 'Hardware near zero',
      text: 'Simple, low-cost aircraft, so more drones fly and every flight teaches the model.',
      link: { label: 'About the hardware', href: '/hardware' },
    },
  ] satisfies CatalogItem[],
  why: {
    title: 'Why we exist.',
    text: 'America fell behind in drones. We think software is how it wins: drive the cost of the hardware toward zero, then fly every drone better than anyone else.',
    facts: ['Based in Palo Alto, California'],
  },
  cta: {
    title: 'Talk to us.',
    text: 'Partnerships, investors, press and careers. Tell us what you have in mind.',
  },
};

export interface ContactTopic {
  id: string;
  icon: IconName;
  title: string;
  text: string;
  subject: string;
}

export const contact = {
  meta: {
    title: 'Contact BoxBox Drone',
    description: 'Talk to BoxBox Drone about Drako targets, drone delivery, drone shows, our model, hardware, investment, press or careers.',
  },
  hero: {
    eyebrow: 'Contact',
    title: 'Talk to us.',
    lead: 'Pick what you want to talk about and send us a note. A person reads every message.',
  },
  topics: [
    {
      id: 'drako',
      icon: 'target',
      title: 'Drako targets',
      text: 'Training units, ranges and counter-drone test teams.',
      subject: 'Drako targets',
    },
    {
      id: 'delivery',
      icon: 'package',
      title: 'Drone delivery',
      text: 'Restaurants, stores and cities that want delivery by air.',
      subject: 'Drone delivery',
    },
    { id: 'shows', icon: 'sparkle', title: 'Drone shows', text: 'Cities, teams, brands and events.', subject: 'A drone show' },
    {
      id: 'models',
      icon: 'brain',
      title: 'Fly our model',
      text: 'Airframe makers, operators and research labs.',
      subject: 'The BBD model',
    },
    {
      id: 'hardware',
      icon: 'chip',
      title: 'Hardware and supply',
      text: 'Airframe makers, suppliers and fleet operators.',
      subject: 'Hardware',
    },
    {
      id: 'america',
      icon: 'flag',
      title: 'Investors and agencies',
      text: 'Investors, partners and public agencies.',
      subject: 'Investing and partnering',
    },
    { id: 'press', icon: 'press', title: 'Press', text: 'Stories, interviews and images.', subject: 'Press' },
    {
      id: 'careers',
      icon: 'partners',
      title: 'Careers',
      text: 'Engineers and operators who want to build America’s drone software.',
      subject: 'Careers',
    },
  ] satisfies ContactTopic[],
  action: 'Email us',
  /** Write-to line under the hero; the address comes from src/config/site.ts. */
  direct: 'Or write to',
  /** The message form. Sending composes an email in the visitor's mail app: nothing is stored. */
  form: {
    label: 'Send us a message',
    title: 'Send us a message.',
    topic: 'What can we help with?',
    // sign-off: a Boombox pre-order exists
    preorder: { id: 'preorder', title: 'Boombox pre-order', subject: 'Boombox pre-order' },
    qty: 'Number of drones',
    type: 'Request type',
    types: ['Pre-order question', 'Fleet or range quote', 'Support', 'Partnership', 'Other'],
    email: 'Email',
    org: 'Company or organization',
    order: 'Order number',
    orderHint: 'If you have one, it is on your order confirmation. Without it, the email you used at checkout above is enough.',
    message: 'Message',
    messageHint: 'Describe your goal and timeline. Leave out sensitive or confidential information.',
    optional: '(optional)',
    // sign-off: how BBD uses contact details
    privacy: 'BoxBox will use these details to respond by email. This inquiry creates no order, subscription or right to use data.',
    submit: 'Send message',
    sendHint: 'Sending opens your email app, addressed to',
  },
  // sign-off: Boombox price, ship date and refund terms
  preorder: {
    eyebrow: 'Boombox · VTOL drone',
    title: 'Your first drone, flown by a world model.',
    facts: [
      { label: 'Price', value: '$599, paid in full' },
      { label: 'Aim to ship', value: 'By Christmas 2027 for the first 100' },
      { label: 'If not delivered by Dec 25, 2027', value: "Refund minus Stripe's card fee (about $18)" },
    ],
    action: { label: 'Pre-order Boombox', href: '/buy' },
  },
  // sign-off: the team reads and answers every message
  next: {
    title: 'What happens next',
    steps: ['You send the form.', 'The team reads every message.', 'We reply by email.'],
    based: 'Based in',
    inbox: 'Every topic below also reaches the same inbox:',
  },
  topicsLabel: 'What to talk about',
};
