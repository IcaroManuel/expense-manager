import { lucideApple, lucideBike, lucideCar, lucideCreditCard, lucideDollarSign, lucideHeart, lucideHouse, lucideShoppingCart, lucideTag, lucideZap } from '@ng-icons/lucide';

export const categoryIcons = {
  CreditCard: { label: 'Cartão', icon: 'lucideCreditCard' },
  Heart: { label: 'Saúde', icon: 'lucideHeart' },
  DollarSign: { label: 'Dinheiro', icon: 'lucideDollarSign' },
  Apple: { label: 'Alimentação', icon: 'lucideApple' },
  Home: { label: 'Casa', icon: 'lucideHouse' },
  ShoppingCart: { label: 'Compras', icon: 'lucideShoppingCart' },
  Zap: { label: 'Energia', icon: 'lucideZap' },
  Bike: { label: 'Moto', icon: 'lucideBike' },
  Car: { label: 'Carro', icon: 'lucideCar' },
  Tag: { label: 'Geral', icon: 'lucideTag' },
} as const;

export const categoryIconAssets = {
  lucideApple, lucideBike, lucideCar, lucideCreditCard, lucideDollarSign,
  lucideHeart, lucideHouse, lucideShoppingCart, lucideTag, lucideZap,
};
