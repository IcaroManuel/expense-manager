import { lucideApple, lucideBike, lucideCar, lucideCreditCard, lucideDollarSign, lucideHeart, lucideHouse, lucideShoppingCart, lucideTag, lucideZap } from '@ng-icons/lucide';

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

export const categoryIconAssets = {
  lucideApple, lucideBike, lucideCar, lucideCreditCard, lucideDollarSign,
  lucideHeart, lucideHouse, lucideShoppingCart, lucideTag, lucideZap,
};
