import React from 'react';
import { cn } from '../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger';
    size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({ className, variant = 'primary', size = 'md', ...props }) => {
    const variants = {
        primary: 'bg-neo-blue hover:bg-neo-yellow text-neo-black',
        secondary: 'bg-neo-white hover:bg-gray-100 text-neo-black',
        danger: 'bg-neo-pink hover:bg-red-500 text-neo-white',
    };

    const sizes = {
        sm: 'px-3 py-1 text-sm',
        md: 'px-6 py-3 font-bold',
        lg: 'px-8 py-4 text-xl font-black',
    };

    return (
        <button
            className={cn(
                'neo-btn',
                variants[variant],
                sizes[size],
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-[4px] disabled:translate-y-[4px]',
                className
            )}
            {...props}
        />
    );
};
