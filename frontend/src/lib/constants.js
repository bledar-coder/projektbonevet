import { BookOpen, Laptop, Armchair, Shirt, Package } from 'lucide-react';

export const CATEGORY_META = {
  Textbooks: {
    slug: 'textbooks',
    icon: BookOpen,
    blurb: 'Course books & study guides'
  },
  Electronics: {
    slug: 'electronics',
    icon: Laptop,
    blurb: 'Laptops, phones & gadgets'
  },
  Furniture: {
    slug: 'furniture',
    icon: Armchair,
    blurb: 'Dorm & apartment essentials'
  },
  Clothing: {
    slug: 'clothing',
    icon: Shirt,
    blurb: 'Jackets, shoes & accessories'
  },
  Other: {
    slug: 'other',
    icon: Package,
    blurb: 'Everything else you need'
  }
};

export const CATEGORIES = Object.keys(CATEGORY_META);

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

export const CONDITION_META = {
  New: { slug: 'new' },
  'Like new': { slug: 'like-new' },
  Good: { slug: 'good' },
  Fair: { slug: 'fair' }
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' }
];

export const PAGE_SIZE = 12;

export const LISTING_LIMITS = {
  titleMin: 3,
  titleMax: 80,
  descriptionMin: 10,
  descriptionMax: 2000,
  priceMax: 1000000,
  imageMaxBytes: 5 * 1024 * 1024,
  imageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
};

export function categoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

export function conditionSlug(condition) {
  return CONDITION_META[condition]?.slug || 'good';
}
