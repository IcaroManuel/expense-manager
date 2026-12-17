import {
  lucideApple, lucideBedDouble, lucideBike, lucideBuilding2, lucideBus, lucideCar, lucideCreditCard,
  lucideDollarSign, lucideDumbbell, lucideFuel, lucideGamepad2, lucideGift, lucideGraduationCap,
  lucideHeart, lucideHeartPulse, lucideHouse, lucideLandmark, lucidePawPrint, lucidePlane, lucideShirt,
  lucideShoppingCart, lucideSmartphone, lucideTag, lucideTv, lucideUtensils, lucideWifi, lucideZap,
} from '@ng-icons/lucide';

export const incomeCategoryIcon = 'DollarSign';

export const categoryColors = {
  blue: { label: 'Azul', value: '#3B82F6' },
  violet: { label: 'Roxo', value: '#8B5CF6' },
  cyan: { label: 'Ciano', value: '#06B6D4' },
  red: { label: 'Vermelho', value: '#EF4444' },
  orange: { label: 'Laranja', value: '#F59E0B' },
  yellow: { label: 'Amarelo', value: '#EAB308' },
  pink: { label: 'Rosa', value: '#EC4899' },
  indigo: { label: 'Índigo', value: '#6366F1' },
  teal: { label: 'Turquesa', value: '#14B8A6' },
} as const;

export const categoryIcons = {
  Tag: { label: 'Geral', icon: 'lucideTag', accent: 'blue' },
  Home: { label: 'Casa', icon: 'lucideHouse', accent: 'blue' },
  Building: { label: 'Apartamento', icon: 'lucideBuilding2', accent: 'indigo' },
  Bed: { label: 'Cama', icon: 'lucideBedDouble', accent: 'pink' },
  Zap: { label: 'Energia', icon: 'lucideZap', accent: 'orange' },
  Wifi: { label: 'Internet', icon: 'lucideWifi', accent: 'cyan' },
  Smartphone: { label: 'Celular', icon: 'lucideSmartphone', accent: 'blue' },
  Tv: { label: 'TV', icon: 'lucideTv', accent: 'teal' },
  ShoppingCart: { label: 'Compras', icon: 'lucideShoppingCart', accent: 'cyan' },
  Apple: { label: 'Alimentação', icon: 'lucideApple', accent: 'violet' },
  Utensils: { label: 'Restaurante', icon: 'lucideUtensils', accent: 'orange' },
  Shirt: { label: 'Roupas', icon: 'lucideShirt', accent: 'pink' },
  CreditCard: { label: 'Cartão', icon: 'lucideCreditCard', accent: 'indigo' },
  Landmark: { label: 'Banco ou financiamento', icon: 'lucideLandmark', accent: 'indigo' },
  DollarSign: { label: 'Dinheiro', icon: 'lucideDollarSign', accent: 'teal' },
  Heart: { label: 'Saúde', icon: 'lucideHeart', accent: 'pink' },
  HeartPulse: { label: 'Plano de saúde', icon: 'lucideHeartPulse', accent: 'pink' },
  Dumbbell: { label: 'Academia', icon: 'lucideDumbbell', accent: 'violet' },
  GraduationCap: { label: 'Educação', icon: 'lucideGraduationCap', accent: 'orange' },
  Car: { label: 'Carro', icon: 'lucideCar', accent: 'indigo' },
  Bike: { label: 'Moto', icon: 'lucideBike', accent: 'orange' },
  Bus: { label: 'Transporte público', icon: 'lucideBus', accent: 'blue' },
  Fuel: { label: 'Combustível', icon: 'lucideFuel', accent: 'orange' },
  Plane: { label: 'Viagem', icon: 'lucidePlane', accent: 'cyan' },
  Gamepad: { label: 'Jogos', icon: 'lucideGamepad2', accent: 'violet' },
  Paw: { label: 'Pets', icon: 'lucidePawPrint', accent: 'teal' },
  Gift: { label: 'Presentes', icon: 'lucideGift', accent: 'pink' },
} as const;

export function categoryColor(icon?: string) {
  const accent = categoryIcons[icon as keyof typeof categoryIcons]?.accent;
  return categoryColors[accent ?? 'blue'].value;
}

export const categoryIconAssets = {
  lucideApple, lucideBedDouble, lucideBike, lucideBuilding2, lucideBus, lucideCar, lucideCreditCard,
  lucideDollarSign, lucideDumbbell, lucideFuel, lucideGamepad2, lucideGift, lucideGraduationCap,
  lucideHeart, lucideHeartPulse, lucideHouse, lucideLandmark, lucidePawPrint, lucidePlane, lucideShirt,
  lucideShoppingCart, lucideSmartphone, lucideTag, lucideTv, lucideUtensils, lucideWifi, lucideZap,
};
