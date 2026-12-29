import React from 'react';
import {
  Apple,
  Beef,
  Fish,
  Milk,
  Croissant,
  Wheat,
  Coffee,
  CupSoda,
  Snowflake,
  Package,
  Sparkles,
  Cookie,
  Popcorn,
  Sparkle,
  Smile,
  Baby,
  Dog,
  Utensils,
  MoreHorizontal,
  Flame,
  ShoppingBag,
  LucideProps
} from 'lucide-react';

interface CategoryIconProps extends LucideProps {
  name: string;
}

const iconMap: Record<string, React.FC<LucideProps>> = {
  Apple,
  Beef,
  Ham: Beef,
  Drumstick: Flame,
  Fish,
  Milk,
  Croissant,
  Wheat,
  Coffee,
  CupSoda,
  Snowflake,
  Package,
  Sparkles,
  Cookie,
  Popcorn,
  Sparkle,
  Smile,
  Baby,
  Dog,
  Utensils,
  MoreHorizontal,
  ShoppingBag
};

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, ...props }) => {
  const IconComponent = iconMap[name] || ShoppingBag;
  return <IconComponent {...props} />;
};
