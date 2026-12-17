import { site } from '../config/site';

// sign-off: Boombox includes the toroidal design. A separate propeller set is for spares.
export const views = {
  drone: ['boombox-toroidal.webp', 'Boombox with four BoxWing modules and paired loops on each propeller', 'Boombox V3 with four BoxWings'],
  plan: ['boombox-plan.webp', 'Top view of Boombox showing two modules per long side', 'Overhead view of the four toroidal propellers'],
  module: ['boxwing-hook.webp', 'BoxWing module with locking tabs, a camera and a two-loop propeller', 'BoxWing module and hook anchor'],
  prop: ['boxwing-toroidal-prop.webp', 'Two black blades loop back to a central hub with a 5 mm bore', '127 mm toroidal propeller'],
  props: ['boxwing-toroidal-set.webp', 'Four toroidal propellers in two mirrored pairs', 'Spare set of four toroidal propellers'],
  wire: ['boombox-boxwire.webp', 'One horizontal canister under Boombox with fiber trailing from the rear opening', 'Boombox with the optional BoxWire canister'],
  spool: ['boxwire-canister.webp', '5 km BoxWire canister with fiber leaving its tapered neck', 'BoxWire canister sold separately'],
} as const;
export const imageUrl = (name: keyof typeof views) => '/buy/images/' + views[name][0];

export const products = [
  { id: 'drone', name: 'Boombox V3', price: 599, description: 'Drone and spare prop set', link: site.checkoutUrl },
  { id: 'props', name: 'Spare propellers', price: 79, description: 'Four extra toroidal props', link: 'https://buy.stripe.com/eVqcN54FAeFEgrcbcb3oA0n' },
  { id: 'module', name: 'Spare BoxWing', price: 149, description: 'One replacement module', link: '' },
  { id: 'spool', name: 'BoxWire canister', price: 249, description: '5 km of fiber only', link: 'https://buy.stripe.com/dRmbJ11to7dc3Eqgwv3oA0m' },
] as const;
export type Item = typeof products[number]['id'];
export type Cart = Record<Item, number>;
export const bundles: {id: string; name: string; items: Item[]; description: string}[] = [
  { id: 'spares', name: 'Drone + spares', items: ['drone', 'props', 'module'], description: 'One extra BoxWing and four spare props' },
  { id: 'fiber', name: 'Drone + fiber', items: ['drone', 'spool'], description: 'One 5 km BoxWire canister' },
  { id: 'full', name: 'Full bundle', items: ['drone', 'props', 'module', 'spool'], description: 'Both spares and the BoxWire canister' },
];
export const price = (amount: number) => '$' + amount.toLocaleString('en-US');
export const subtotal = (cart: Cart) => products.reduce((sum, p) => sum + p.price * cart[p.id], 0);
export function kit(items: Item[]): Cart {
  return {drone: +items.includes('drone'), props: +items.includes('props'), module: +items.includes('module'), spool: +items.includes('spool')};
}
