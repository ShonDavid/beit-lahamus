/**
 * @typedef {'native' | 'sidebar'} AdPlacement
 *
 * @typedef {Object} Advertiser
 * @property {string} id
 * @property {string} name
 * @property {string} slogan
 * @property {string} [tagline]
 * @property {string} description
 * @property {string} color
 * @property {string} accent
 *
 * @typedef {Object} Campaign
 * @property {string} id
 * @property {string} advertiserId
 * @property {string} brandName
 * @property {string} campaignName
 * @property {string} headline
 * @property {string} description
 * @property {string} cta
 * @property {string} landscapeImage
 * @property {string} portraitImage
 * @property {string} landscapeAlt
 * @property {string} portraitAlt
 * @property {AdPlacement[]} placements
 * @property {boolean} active
 * @property {{type: 'paragraph' | 'quote', text: string, attribution?: string}[]} story
 * @property {string} extendedDescription
 * @property {string[]} features
 * @property {string} slug
 */

export {};
