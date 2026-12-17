import { lucideApple, lucideBike, lucideCar, lucideCreditCard, lucideDollarSign, lucideHeart, lucideHouse, lucideShoppingCart, lucideTag, lucideZap } from '@ng-icons/lucide';

export const categoryColors = {
  blue: { label: 'Azul', value: '#3B82F6' },
  violet: { label: 'Roxo', value: '#8B5CF6' },
  cyan: { label: 'Ciano', value: '#06B6D4' },
  orange: { label: 'Laranja', value: '#F59E0B' },
  pink: { label: 'Rosa', value: '#EC4899' },
  indigo: { label: 'Índigo', value: '#6366F1' },
  teal: { label: 'Turquesa', value: '#14B8A6' },
} as const;

export const categoryIcons = {
  CreditCard: { label: 'Cartão', icon: 'lucideCreditCard', accent: 'indigo' },
  Heart: { label: 'Saúde', icon: 'lucideHeart', accent: 'pink' },
  DollarSign: { label: 'Dinheiro', icon: 'lucideDollarSign', accent: 'teal' },
  Apple: { label: 'Alimentação', icon: 'lucideApple', accent: 'violet' },
  Home: { label: 'Casa', icon: 'lucideHouse', accent: 'blue' },
  ShoppingCart: { label: 'Compras', icon: 'lucideShoppingCart', accent: 'cyan' },
  Zap: { label: 'Energia', icon: 'lucideZap', accent: 'orange' },
  Bike: { label: 'Moto', icon: 'lucideBike', accent: 'orange' },
  Car: { label: 'Carro', icon: 'lucideCar', accent: 'indigo' },
  Tag: { label: 'Geral', icon: 'lucideTag', accent: 'blue' },
} as const;

export function categoryColor(icon?: string) {
  const accent = categoryIcons[icon as keyof typeof categoryIcons]?.accent;
  return categoryColors[accent ?? 'blue'].value;
}

export const categoryIconAssets = {
  lucideApple, lucideBike, lucideCar, lucideCreditCard, lucideDollarSign,
  lucideHeart, lucideHouse, lucideShoppingCart, lucideTag, lucideZap,
};
