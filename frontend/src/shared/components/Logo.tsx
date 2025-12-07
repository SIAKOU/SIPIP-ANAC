import React from 'react';
import logoImage from '@/assets/logo.png';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  className = '',
  showText = true 
}) => {
  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  };

  return (
    <div className={`flex items-center ${className}`}>
      <img 
        src={logoImage} 
        alt="SIPIP Logo" 
        className={`${sizeClasses[size]} object-contain`}
      />
      {showText && (
        <span className={`ml-2 font-bold ${textSizeClasses[size]} bg-gradient-to-r from-primary-600 to-info-600 bg-clip-text text-transparent`}>
          SIPIP
        </span>
      )}
    </div>
  );
};

export default Logo;