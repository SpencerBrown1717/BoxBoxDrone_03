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

// sign-off: the checkout and terms reuse the claims already on /buy and on the Stripe checkout
export const contact = {
  meta: {
    title: 'Pre-order Boombox | BoxBox Drone',
    description:
      'Check out a Boombox pre-order for $599 with free delivery to U.S. addresses, or talk to BoxBox Drone about Drako targets, drone delivery, drone shows, our model, hardware, investment, press or careers.',
  },
  checkout: {
    eyebrow: 'Checkout',
    title: 'Pre-order Boombox.',
    image: {
      src: '/buy/images/boombox-boxwing.webp',
      width: 1320,
      height: 880,
      alt: 'Cardboard Boombox with four BoxWing modules fitted directly into its side slots',
      note: 'Concept render. Boombox has yet to fly.',
    },
    item: {
      name: 'Boombox V3',
      text: 'A cardboard VTOL drone with four BoxWing modules, designed for Argus flight control and the Sky Canvas desktop app.',
      badge: 'First batch: 100 drones',
      price: '$599',
      priceNote: 'per drone, paid in full',
    },
    lines: [
      { label: 'Delivery', value: 'Free to U.S. addresses' },
      { label: 'Aims to ship', value: 'By Christmas 2027' },
      { label: 'Quantity', value: 'Up to 3 per checkout' },
    ],
    terms: { before: 'I agree to the', link: 'pre-order terms' },
    termsHint: 'Tick the box to agree to the pre-order terms, then check out.',
    cta: 'Check out',
    note: 'Choose a quantity and add accessories in Stripe. Stripe shows any sales tax before you pay.',
    fine: "Secure checkout on Stripe. Refunds: everything back except Stripe's card fee (about $18) if not delivered by Dec 25, 2027.",
    help: 'Questions or a fleet quote? Send us a message',
  },
  terms: {
    title: 'Pre-order terms',
    steps: [
      { title: '1. Check out on Stripe', text: "Check out takes you to Stripe's secure checkout. You pay per item, plus sales tax where it applies." },
      { title: '2. Keep your order number', text: 'Your thank-you page shows your order number. Keep it for any questions about your order.' },
      {
        title: '3. We build batch 1',
        text: 'We build the first 100 drones and ship paid pre-orders in the order we receive them. We contact each customer with updates.',
      },
      {
        title: '4. The refund promise holds',
        text: "If we can't deliver by December 25, 2027, we refund everything you paid except Stripe's card fee, which Stripe keeps.",
      },
    ],
    note: 'Orders after the first 100 join the next batch and ship after the first batch. Every order keeps the December 25, 2027 refund promise.',
    more: { label: 'Accessory details and terms', href: '/buy#accessories' },
  },
  hero: {
    eyebrow: 'Contact',
    title: 'Talk to us.',
    lead: 'Pick what you want to talk about and send us a note. A person reads every message.',
  },
  form: {
    title: 'Send us a message.',
    send: 'Send message',
    sending: 'Sending',
    sendNote: 'Your message goes straight to the BoxBox team.',
    mailNote: 'Sending opens your email app, addressed to the BoxBox inbox, with the message filled in.',
    privacy: 'BoxBox will use these details to respond by email. This inquiry creates no order, subscription or right to use data.',
    processor: 'Messages are delivered by Formspark.',
    sent: { title: 'Message sent.', text: 'Thank you. A person reads every message, and we reply by email.' },
    failed: 'Your message did not send. Try again, or write to',
    mailApp: 'Open it in your email app',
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
};
