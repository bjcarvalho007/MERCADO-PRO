import React from 'react';
import { getPresetAvatar } from '../data/avatars';

interface UserAvatarProps {
  avatar: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  animated?: boolean;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatar,
  name,
  size = 'md',
  className = '',
  animated = true,
}) => {
  const isImage = avatar && (avatar.startsWith('http') || avatar.startsWith('data:image'));

  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-14 h-14 text-2xl',
    xl: 'w-20 h-20 text-4xl',
  };

  if (isImage) {
    return (
      <img
        src={avatar}
        alt={name || 'Avatar'}
        className={`rounded-2xl object-cover shrink-0 border border-gray-200 dark:border-gray-800 shadow-xs ${sizeClasses[size]} ${className}`}
      />
    );
  }

  const preset = getPresetAvatar(avatar);

  return (
    <div
      className={`rounded-2xl shrink-0 flex items-center justify-center bg-gradient-to-tr ${preset.bgGradient} shadow-xs select-none transition-transform ${
        animated ? preset.animationClass : ''
      } ${sizeClasses[size]} ${className}`}
      style={{
        boxShadow: `0 4px 12px ${preset.borderColor}25`
      }}
      title={name || preset.name}
    >
      <span className="drop-shadow-xs transform transition-transform duration-300">
        {preset.emoji}
      </span>
    </div>
  );
};
