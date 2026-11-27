import type { ReactNode } from 'react';

const wash = 'var(--icon-wash, #fff0e5)';
const drawings: Record<string, ReactNode> = {
  sandwich: <><path d="M6 23C6 3 42 3 42 23Z" fill={wash}/><path d="M7 33h34v7c-9 6-25 6-34 0Z" fill={wash}/><path d="m5 28 9 4 10-4 10 4 9-4M15 16h1M24 12h1M32 17h1M6 23h36"/></>,
  burger: <><path d="M6 21C6 3 42 3 42 21ZM7 35h34v5c-9 6-25 6-34 0Z" fill={wash}/><path d="M5 26h38M5 31h38M14 21l7 7 8-7M16 13h1M27 12h1M34 16h1"/></>,
  cake: <><path d="m8 21 29-8 5 10v19H8Z" fill={wash}/><path d="M8 23h34M8 31h34M24 15V7M20 8c0-4 4-7 4-7s4 3 4 7M14 23v5M23 23v4M33 23v5"/></>,
  carrot: <><path d="m31 15-3 16L9 43l7-23Z" fill={wash}/><path d="m29 17 9-12M31 15l12-4M26 14l1-11M17 25l6 4M14 32l4 3"/></>,
  corn: <><path d="M24 6c-11 0-13 23-7 31h14C37 29 35 6 24 6Z" fill={wash}/><path d="M24 10v25M18 16h12M17 23h14M18 30h12M24 42C8 38 6 30 7 20c10 3 16 10 17 22ZM24 42c16-4 18-12 17-22-10 3-16 10-17 22Z" fill={wash}/></>,
  pepper: <><path d="M24 15C5 3 2 26 12 39c5 7 10 2 12 2s7 5 12-2c10-13 7-36-12-24Z" fill={wash}/><path d="M24 15c-3-6-1-10 5-12M23 20c-4 8-4 13-1 19M30 20c3 5 3 10 1 15"/></>,
  chicken: <><path d="M15 38V26c-5-3-4-10 1-13 0-4 4-6 6-3 2-5 7-3 7 1 6 1 10 7 8 13l-5 3v11" fill={wash}/><path d="m36 18 7 4-7 3M17 30c4 4 10 4 14 0M18 38h14"/><circle cx="29.5" cy="17" r="1" fill="currentColor" stroke="none"/><path d="M16 14c3-1 4-3 5-4"/></>,
  veal: <><path d="M14 16c-6 0-9-3-9-7 4 0 7 2 10 4M34 16c6 0 9-3 9-7-4 0-7 2-10 4M18 10l-3-5M30 10l3-5"/><path d="M15 14c3-7 15-7 18 0l-2 14H17z" fill={wash}/><path d="M17 28c-9 9 4 15 7 15s16-6 7-15z" fill={wash}/><circle cx="19" cy="19" r="1" fill="currentColor" stroke="none"/><circle cx="29" cy="19" r="1" fill="currentColor" stroke="none"/><path d="M20 34v2M28 34v2"/></>,
  mixed: <><path d="M12 36c-7-6-8-16-1-21 8-7 18-6 24 1 7 8 1 22-8 25-5 1-9-2-15-5Z" fill={wash}/><path d="M20 19c-6 0-8 7-4 10s10 0 10-5c0-3-3-5-6-5ZM29 12c-1 5 4 6 6 7M29 32l5 3M10 32l4-3"/></>,
  lettuce: <><path d="M24 41c-9-2-20-12-17-20 1-3 4-4 7-3-4-8 1-13 6-8 2-9 10-8 11 0 8-3 13 4 8 10 8 3 4 12-2 13-3 7-7 9-13 8Z" fill={wash}/><path d="M24 40V17M24 31l-9-7M24 26l10-8M24 36l9-8"/></>,
  tomato: <><path d="M24 14C9 6 1 25 12 36c6 6 17 6 24-1 11-11 1-28-12-21Z" fill={wash}/><path d="m24 16-8-6 8 2 3-8 1 8 7-1-7 6M16 23c-3 3-2 8 1 10"/></>,
  onion: <><path d="M22 13c-2 7-14 10-14 20 0 13 32 13 32 0 0-10-12-13-14-20" fill={wash}/><path d="M22 14 20 5M25 13l2-9M23 18c-4 8-9 13-5 21M26 18c4 8 9 13 5 21M21 43l-2 3M27 43l2 3"/></>,
  cucumber: <><path d="M13 12c5-8 13-9 20-2 7 7 6 15-2 20L18 42C6 48 0 34 7 26Z" fill={wash}/><path d="M10 32 30 13M17 35l-3 3M24 28l-3 3M31 21l-3 3M17 20l-3 3M24 13l-3 3"/></>,
  yogurt: <><path d="M12 18h24l-3 24H15Z" fill={wash}/><path d="M10 18h28M14 13h20M19 7c0 3 3 3 3 6M28 5c0 4 3 4 3 8M17 27c4-4 10-4 14 0M18 34h12"/></>,
  hot: <><path d="M36 13C29 43 12 44 5 35c14 0 15-15 20-22Z" fill={wash}/><path d="M25 13c3 3 7 4 11 0M30 13c-1-6 3-8 7-8"/></>,
  eggs: <><path d="M38 30c0 18-28 18-28 0 0-9 9-24 14-24s14 15 14 24Z" fill={wash}/><path d="M16 32c0 5 3 8 6 8"/></>,
  cheese: <><path d="m7 23 27-15 8 15v19H7Z" fill={wash}/><path d="M7 23h35M14 29v3M24 35v3M34 28v3M15 18l20-2"/></>,
  fries: <><path d="m10 22 4 22h20l4-22Z" fill={wash}/><path d="M12 22V8h6v14M21 22V4h6v18M30 22V10h6v12M18 29l2 9M30 29l-2 9M8 22h32"/></>,
  cola: <><path d="m12 16 4 28h16l4-28Z" fill={wash}/><path d="M10 16h28M24 16l5-12h8M17 27c5-4 9 5 15 0M18 34c5-4 8 4 13 0"/></>,
  beer: <><path d="M14 14h16l2 28H12Z" fill={wash}/><path d="M12 14h20M16 10c0-4 4-6 8-6s8 2 8 6M18 22h8M18 30h8M18 38h8"/></>,
  water: <><path d="M24 5C18 15 9 22 9 31a15 15 0 0 0 30 0c0-9-9-16-15-26Z" fill={wash}/><path d="M16 30c0 6 3 9 7 9"/></>,
  kebab: <><path d="m9 20 12 22c5 5 12 3 14-2l9-24Z" fill={wash}/><path d="m9 20 19 9 16-13M16 25l19 15M10 18c-5-8 7-14 14-9 5-8 18-4 18 6M15 15l5-1M27 12l3 4M34 11l3 2"/></>,
  pizza: <><path d="m8 39 16-31 16 31c-10 6-22 6-32 0Z" fill={wash}/><path d="M9 36c10 5 20 5 30 0M19 22h1M28 29h1M18 32h1M25 17h1"/><circle cx="24" cy="27" r="2.5"/></>,
  olives: <><ellipse cx="16" cy="29" rx="8" ry="11" transform="rotate(-20 16 29)" fill={wash}/><ellipse cx="32" cy="25" rx="8" ry="11" transform="rotate(20 32 25)" fill={wash}/><path d="M22 13 29 6M25 10c-8-8-13-3-13-3 5 7 11 5 13 3Z"/></>,
  hummus: <><path d="M5 26h38c-2 13-9 17-19 17S7 39 5 26Z" fill={wash}/><path d="M10 26c0-13 28-13 28 0M16 24c1-5 14-5 16 0M18 15l-3-5M26 14l2-7M33 18l5-3"/></>,
  bbq: <><path d="M26 4c3 10-1 11 3 16 4-1 6-4 7-6 10 19 4 29-12 30C7 44 1 28 15 16c-1 8 3 9 6 8-4-10 3-14 5-20Z" fill={wash}/><path d="M24 29c-9 9-5 14 1 14s9-7-1-14Z"/></>,
  plate: <><circle cx="24" cy="25" r="15" fill={wash}/><circle cx="24" cy="25" r="9"/><path d="M3 8v12M7 8v12M3 16h4M5 20v22M45 8v34M45 8c-6 3-5 15 0 15"/></>,
};

export default function FoodIcon({ id, size = 40, category }: { id: string; size?: number; category?: string }) {
  const aliases: Record<string, string> = { cabbage: 'lettuce', mayo: 'eggs', white: 'yogurt', milk: 'yogurt', ayran: 'yogurt', mozzarella: 'cheese', feta: 'cheese', 'double-meat': 'mixed', 'fries-inside': 'fries', 'fries-small': 'fries', 'fries-small-box': 'fries', 'fries-small-plastic': 'fries', 'fries-medium': 'fries', 'fries-medium-box': 'fries', 'fries-medium-plastic': 'fries', 'fries-large': 'fries', 'fries-large-box': 'fries', 'fries-large-plastic': 'fries', small: category === 'pizza' ? 'pizza' : 'kebab', medium: category === 'pizza' ? 'pizza' : 'kebab', large: category === 'pizza' ? 'pizza' : 'kebab', normal: 'pizza', maxi: 'pizza', wrap: 'kebab', sandwich: 'sandwich', vegetarian: 'lettuce', leaf: 'lettuce', salad: 'lettuce', burger: 'burger', salads: 'lettuce', drinks: 'cola', bakery: 'pizza', calzone: 'pizza', tacos: 'kebab', menus: 'fries', specialties: 'plate', plates: 'plate', moretti: 'beer', heineken: 'beer', peroni: 'beer', becks: 'beer', corona: 'beer', ceres: 'beer', tuborg: 'beer', ichnusa: 'beer', drink: 'cola' };
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawings[aliases[id] ?? id] ?? drawings.plate}</svg>;
}
