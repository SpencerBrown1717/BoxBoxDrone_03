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

const contactCards = [
  { id: 'general', icon: 'message', title: 'General inquiry', text: 'Projects, partnerships, press or careers.' },
  { id: 'fleet', icon: 'swarm', title: 'Fleet quote', text: 'Pricing for a team, range or drone show.' },
  { id: 'preorder', icon: 'drone', title: 'Boombox pre-order', text: 'Questions about the drone, parts or delivery.' },
  { id: 'order', icon: 'package', title: 'Existing order', text: 'Help with an order you’ve already placed.' },
] satisfies { id: string; icon: IconName; title: string; text: string }[];

// sign-off
export const contact = {
  meta: {
    title: 'Contact BoxBox Drone',
    description: 'Ask BoxBox Drone about Boombox, request a fleet quote, get help with an order or discuss a project with our team.',
  },
  hero: {
    eyebrow: 'Contact',
    title: 'Talk to us.',
    lead: 'Choose a topic and tell us how we can help. We’ll reply by email.',
    buy: 'Ready to pre-order?',
    link: 'Configure Boombox',
  },
  cards: contactCards,
  topics: [
    ...contactCards,
    { id: 'drako', title: 'Drako targets' },
    { id: 'delivery', title: 'Drone delivery' },
    { id: 'shows', title: 'Drone shows' },
    { id: 'models', title: 'Fly our model' },
    { id: 'hardware', title: 'Hardware and supply' },
    { id: 'america', title: 'Investors and agencies' },
    { id: 'partners', title: 'Partnerships' },
    { id: 'press', title: 'Press' },
    { id: 'careers', title: 'Careers' },
  ],
  form: {
    title: 'Send us a message.',
    topic: 'What can we help with?',
    quantity: 'Number of drones',
    email: 'Email',
    organization: 'Organization',
    order: 'Order number',
    orderHint: 'If you don’t have your order number, use the email you ordered with.',
    message: 'Message',
    hint: 'Please leave out payment details and confidential information.',
    privacy: 'Formspark delivers your message to BoxBox Drone. We use your details to answer your inquiry.',
    send: 'Send message',
    sending: 'Sending…',
    sent: { title: 'Message sent.', text: 'Thanks for reaching out. We’ll reply to the email you provided.' },
    another: 'Send another message',
    failed: 'We couldn’t confirm your message was sent. Try again or',
    mailApp: 'open it in your email app',
    noScript: 'Enable JavaScript to send a message here, or email',
  },
  next: {
    title: 'What happens next',
    steps: ['You send your message.', 'Our team reviews it.', 'We reply by email.'],
  },
};
