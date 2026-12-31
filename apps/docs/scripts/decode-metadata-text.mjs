import { JSDOM } from 'jsdom'

/** Decode HTML entities in page metadata exactly once. */
export const decodeMetadataText = value => JSDOM.fragment(value).textContent ?? ''
