import React from 'react';
import { cn } from '../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger';
}

export const Button: React.FC<ButtonProps> = ({ className, variant = 'primary', ...props }) => {
    const variants = {
        primary: 'bg-neo-blue hover:bg-neo-yellow text-neo-black',
        secondary: 'bg-neo-white hover:bg-gray-100 text-neo-black',
        danger: 'bg-neo-pink hover:bg-red-500 text-neo-white',
    };

    return (
        <button
            className={cn(
                'neo-btn',
                variants[variant],
                'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-[4px] disabled:translate-y-[4px]',
                className
            )}
            {...props}
        />
    );
};
