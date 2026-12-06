/**
 * Single source of truth for product branding.
 *
 * The product name is pending trademark clearance. Every user-facing mention of
 * the name (UI copy, page metadata, README badges generated from code) reads from
 * this object, so a rename is a one-line change here.
 *
 * Note: npm package scopes (`@fulcrum/*`) cannot be driven by a runtime constant;
 * if the name changes, rename the scopes with a find-and-replace on `@fulcrum/`.
 */
export const BRAND = {
  name: 'Fulcrum',
  tagline: 'See what you actually net.',
  description:
    'A free, private, in-browser calculator: at a given exit value, after debt, the preference stack and taxes, what do you actually take home?',
} as const;

export type Brand = typeof BRAND;
