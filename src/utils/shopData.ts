import { Fabric } from '../types/index.ts';

// Deterministic realistic wholesale prices ($50.00 - $75.00) matching reference screenshot
const PRICE_MAP: Record<number, number> = {
  16: 75,
  17: 50,
  18: 50,
  19: 55,
  20: 75,
  21: 55,
  22: 60,
  23: 65,
  24: 60,
  25: 70,
  26: 55,
  27: 80,
  28: 50,
  29: 65,
  30: 75,
  31: 55,
  32: 60,
  33: 50,
  34: 75,
  35: 65,
  36: 85,
  37: 60,
  38: 55,
  39: 70,
  40: 65,
  41: 75,
  42: 80,
};

export interface ProductPrice {
  usd: number;
  inr: number;
  formattedUsd: string;
  formattedInr: string;
}

export const getProductPrice = (fabric: Fabric): ProductPrice => {
  const usd = PRICE_MAP[fabric.id] || 50 + ((fabric.id * 7) % 35);
  const inr = usd * 22;
  return {
    usd,
    inr,
    formattedUsd: `$${usd}.00`,
    formattedInr: `₹${inr.toLocaleString('en-IN')}`,
  };
};

export type ProductSegment = 'saree' | 'fabric' | 'top-dupatta';

export function getFabricSegment(fabric: Fabric): ProductSegment {
  const ft = (fabric.fabricType || '').toLowerCase();
  const kw = (fabric.keywords || '').toLowerCase();
  const name = (fabric.name || '').toLowerCase();

  if (ft.includes('saree') || kw.includes('sri-sar')) return 'saree';
  if (
    ft.includes('top') ||
    ft.includes('dupatta') ||
    name.includes('kurta set') ||
    kw.includes('sri-td')
  ) {
    return 'top-dupatta';
  }
  if (ft.includes('fabric') || ft.includes('printed') || kw.includes('sri-fab')) {
    return 'fabric';
  }
  return 'saree';
}

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
  border?: boolean;
}

export const SHOP_COLORS: ColorSwatch[] = [
  { id: 'red', name: 'Maroon & Red', hex: '#9b1c2c' },
  { id: 'blue', name: 'Blue, Teal & Indigo', hex: '#1f4e79' },
  { id: 'yellow', name: 'Gold & Mustard', hex: '#d49b27' },
  { id: 'pink', name: 'Pink, Rose & Magenta', hex: '#d15a85' },
  { id: 'green', name: 'Green & Olive', hex: '#2e6f40' },
  { id: 'orange', name: 'Rust, Orange & Brown', hex: '#c76428' },
  { id: 'white', name: 'Beige, Cream & Ivory', hex: '#f2eadc', border: true },
  { id: 'black', name: 'Black & Charcoal', hex: '#1e1e1e' },
  { id: 'purple', name: 'Purple & Plum', hex: '#6c2c6b' },
];

export const fabricMatchesColor = (fabric: Fabric, colorId: string): boolean => {
  // Match primarily against product name (plus keywords) so color filters reflect actual garment colors
  const text = `${fabric.name || ''} ${fabric.keywords || ''}`.toLowerCase();
  switch (colorId) {
    case 'orange':
      return /\b(orange|rust|terracotta|apricot|copper|brown|mocha|earthy)\b/i.test(text);
    case 'blue':
    case 'navy':
      return /\b(navy|blue|teal|indigo|azure|peacock|sky)\b/i.test(text);
    case 'green':
      return /\b(green|emerald|olive|mint|sage|lime)\b/i.test(text);
    case 'red':
      return /\b(red|maroon|crimson|burgundy|ruby|wine)\b/i.test(text);
    case 'yellow':
      return /\b(gold|golden|yellow|mustard|ochre|amber)\b/i.test(text);
    case 'purple':
      return /\b(purple|violet|lavender|plum|wine)\b/i.test(text);
    case 'pink':
      return /\b(pink|rose|blush|peach|coral|magenta|rani)\b/i.test(text);
    case 'white':
      return /\b(white|cream|ivory|beige|off-white|pearl|taupe)\b/i.test(text);
    case 'black':
    case 'slate':
      return /\b(black|charcoal|grey|gray|slate)\b/i.test(text);
    default:
      return true;
  }
};

export interface ShopCategoryItem {
  id: string;
  name: string;
  keywords: string[];
}

// Accurately discriminating pattern & style categories matched against actual SRI FABRIC products
export const SHOP_CHECKBOX_CATEGORIES: ShopCategoryItem[] = [
  {
    id: 'floral',
    name: 'Floral & Botanical Prints',
    keywords: ['floral', 'botanical', 'tropical', 'leaves', 'flower', 'bloom', 'rose'],
  },
  {
    id: 'geometric',
    name: 'Geometric, Chevron & Stripes',
    keywords: ['geometric', 'chevron', 'striped', 'stripes', 'zigzag', 'ikat'],
  },
  {
    id: 'ajrakh-folk',
    name: 'Ajrakh, Kalamkari & Craft',
    keywords: ['kalamkari', 'ajrakh', 'block print', 'kantha', 'dabu', 'shibori', 'persian', 'handcrafted', 'tribal', 'folk'],
  },
  {
    id: 'ornamental',
    name: 'Ornamental, Paisley & Borders',
    keywords: ['ornamental', 'ornate', 'paisley', 'neckline', 'embroidered', 'contrast panel'],
  },
  {
    id: 'woven-border',
    name: 'Antique Gold & Classic Pallu',
    keywords: ['antique gold', 'woven-style', 'woven', 'mustard gold', 'golden beige', 'pallu'],
  },
  {
    id: 'polka-abstract',
    name: 'Polka Dots & Contemporary',
    keywords: ['polka', 'abstract', 'contemporary', 'multicolor border', 'statement'],
  },
];

// Map legacy / footer URL ?category=... slugs to valid SHOP_CHECKBOX_CATEGORIES ids
export const CATEGORY_URL_ALIAS_MAP: Record<string, string> = {
  floral: 'floral',
  geometric: 'geometric',
  chevron: 'geometric',
  'ajrakh-folk': 'ajrakh-folk',
  kalamkari: 'ajrakh-folk',
  ajrakh: 'ajrakh-folk',
  ornamental: 'ornamental',
  embroidered: 'ornamental',
  'woven-border': 'woven-border',
  'dola-silk': 'woven-border',
  'pure-silk': 'woven-border',
  banarasi: 'woven-border',
  jacquard: 'woven-border',
  organza: 'floral',
  'tissue-organza': 'floral',
  chinon: 'ornamental',
  georgette: 'floral',
  cotton: 'ajrakh-folk',
  muslin: 'ornamental',
  bridal: 'woven-border',
  'polka-abstract': 'polka-abstract',
  casual: 'polka-abstract',
};

export function resolveCategorySlug(slug?: string): string | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  if (SHOP_CHECKBOX_CATEGORIES.some((c) => c.id === clean)) return clean;
  return CATEGORY_URL_ALIAS_MAP[clean] || null;
}

export const fabricMatchesCategory = (fabric: Fabric, categoryId: string): boolean => {
  const cat = SHOP_CHECKBOX_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return true;
  // Match primarily on name + keywords + weaveType for precise filtering, with craft terms also checked in description
  const nameText = `${fabric.name || ''} ${fabric.keywords || ''} ${fabric.weaveType || ''}`.toLowerCase();
  if (cat.keywords.some((kw) => nameText.includes(kw))) return true;

  // For specialized craft terms (e.g. kantha, shibori, dabu, ajrakh, paisley, contemporary), also inspect description
  if (categoryId === 'ajrakh-folk' || categoryId === 'polka-abstract') {
    const descText = (fabric.description || '').toLowerCase();
    return cat.keywords.some((kw) => descText.includes(kw));
  }
  return false;
};

// Normalize text for reliable matching across hyphens, punctuation, and extra spaces
function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[-_/+&,.()'"!?:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// B2B Indian textile search synonyms (shared by Header autocomplete & CatalogueView)
export const TEXTILE_SEARCH_SYNONYMS: Record<string, string[]> = {
  sari: ['saree'],
  saris: ['saree'],
  sarees: ['saree'],
  kurti: ['kurta', 'top', 'dupatta'],
  kurtis: ['kurta', 'top', 'dupatta'],
  kurtas: ['kurta', 'top', 'dupatta'],
  suit: ['kurta', 'top', 'dupatta'],
  suits: ['kurta', 'top', 'dupatta'],
  dress: ['kurta', 'top', 'dupatta', 'saree'],
  dresses: ['kurta', 'top', 'dupatta', 'saree'],
  unstitched: ['kurta', 'top', 'dupatta', 'fabric'],
  dupattas: ['dupatta'],
  tops: ['top', 'kurta'],
  fabrics: ['fabric', 'printed'],
  yardage: ['fabric', 'printed'],
  yardages: ['fabric', 'printed'],
  cloth: ['fabric', 'printed'],
  textile: ['fabric', 'saree', 'kurta'],
  textiles: ['fabric', 'saree', 'kurta'],
  material: ['fabric', 'kurta', 'dupatta'],
  silk: ['antique gold', 'woven', 'festive', 'traditional', 'pallu', 'saree'],
  dola: ['antique gold', 'woven', 'traditional', 'saree'],
  banarasi: ['antique gold', 'woven', 'traditional', 'maroon', 'saree'],
  katan: ['antique gold', 'woven', 'traditional', 'saree'],
  zari: ['antique gold', 'gold', 'woven', 'border'],
  jacquard: ['woven', 'traditional', 'border', 'ornamental'],
  cotton: ['botanical', 'block', 'kantha', 'dabu', 'kurta', 'fabric'],
  mul: ['botanical', 'floral', 'kurta', 'fabric'],
  muslin: ['kurta', 'dupatta', 'floral', 'ornamental'],
  organza: ['floral', 'botanical', 'ornamental', 'pastel', 'pink', 'ivory'],
  chinon: ['floral', 'festive', 'ornamental', 'maroon', 'pink'],
  georgette: ['floral', 'printed', 'saree', 'fabric'],
  satin: ['antique gold', 'glossy', 'festive', 'floral'],
  bridal: ['maroon', 'red', 'gold', 'festive', 'wedding'],
  wedding: ['maroon', 'red', 'gold', 'festive', 'traditional'],
  flower: ['floral', 'botanical'],
  flowers: ['floral', 'botanical'],
  leaf: ['leaves', 'botanical', 'tropical'],
  stripe: ['striped', 'stripes', 'chevron'],
  stripes: ['striped', 'chevron'],
  dots: ['polka'],
  dot: ['polka'],
  gray: ['grey', 'charcoal'],
  grey: ['gray', 'charcoal'],
  multicolour: ['multicolor'],
  multicolor: ['multicolour'],
  maroon: ['burgundy', 'wine'],
  burgundy: ['maroon', 'wine'],
  wine: ['maroon', 'plum', 'purple'],
  gold: ['golden', 'mustard', 'antique'],
  golden: ['gold', 'mustard'],
  navy: ['indigo', 'royal blue', 'blue'],
  indigo: ['navy', 'blue'],
  teal: ['blue', 'green'],
  beige: ['cream', 'ivory', 'taupe'],
  ivory: ['cream', 'beige', 'white'],
  cream: ['ivory', 'beige', 'white'],
  white: ['ivory', 'cream'],
  pink: ['rose', 'blush', 'magenta', 'peach', 'rani'],
  rose: ['pink', 'blush'],
  orange: ['rust', 'peach'],
  rust: ['orange', 'brown', 'terracotta'],
  brown: ['mocha', 'earthy', 'rust', 'taupe'],
  purple: ['plum', 'wine', 'magenta'],
  block: ['ajrakh', 'handcrafted', 'dabu', 'kantha'],
  folk: ['kalamkari', 'ajrakh', 'tribal', 'traditional'],
  print: ['printed'],
  prints: ['printed'],
  border: ['borders'],
  borders: ['border'],
};

/**
 * Scores how well a fabric matches a user search query.
 * Returns 0 if the fabric does not match; higher numbers indicate stronger relevance.
 */
export function scoreFabricSearchMatch(fabric: Fabric, rawQuery: string): number {
  const cleanQuery = normalizeSearchText(rawQuery);
  if (!cleanQuery) return 1;

  const tokens = cleanQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;

  const seg = getFabricSegment(fabric);
  const nameNorm = normalizeSearchText(fabric.name || '');
  const skuNorm = normalizeSearchText(`${fabric.designId || ''} ${fabric.keywords || ''}`);
  const typeNorm = normalizeSearchText(
    [
      fabric.fabricType || '',
      fabric.categoryName || '',
      seg === 'saree' ? 'saree sari' : '',
      seg === 'top-dupatta' ? 'top dupatta kurta kurti suit set' : '',
      seg === 'fabric' ? 'fabric yardage printed cloth textile' : '',
    ].join(' ')
  );
  const descNorm = normalizeSearchText(
    [
      fabric.description || '',
      fabric.composition || '',
      fabric.applications || '',
      fabric.weaveType || '',
    ].join(' ')
  );
  const fullNorm = `${nameNorm} ${skuNorm} ${typeNorm} ${descNorm}`;

  let score = 0;

  // Exact full phrase boost
  if (nameNorm.includes(cleanQuery)) score += 120;
  else if (skuNorm.includes(cleanQuery)) score += 100;
  else if (fullNorm.includes(cleanQuery)) score += 40;

  for (const tok of tokens) {
    const singular = tok.length >= 4 && tok.endsWith('s') ? tok.slice(0, -1) : tok;

    // 1. Direct token match in name / SKU / type / description
    if (nameNorm.includes(tok) || (singular !== tok && nameNorm.includes(singular))) {
      score += 50;
      continue;
    }
    if (skuNorm.includes(tok) || (singular !== tok && skuNorm.includes(singular))) {
      score += 45;
      continue;
    }
    if (typeNorm.includes(tok) || (singular !== tok && typeNorm.includes(singular))) {
      score += 30;
      continue;
    }
    if (descNorm.includes(tok) || (singular !== tok && descNorm.includes(singular))) {
      score += 18;
      continue;
    }

    // 2. Synonym expansion match
    const synonyms = TEXTILE_SEARCH_SYNONYMS[tok] || TEXTILE_SEARCH_SYNONYMS[singular] || [];
    const matchedSynInName = synonyms.some((syn) => nameNorm.includes(syn));
    if (matchedSynInName) {
      score += 14;
      continue;
    }
    const matchedSynAnywhere = synonyms.some((syn) => fullNorm.includes(syn));
    if (matchedSynAnywhere) {
      score += 6;
      continue;
    }

    // Token didn't match directly or via synonyms -> exclude item
    return 0;
  }

  return Math.max(score, 1);
}

export const SHOP_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
