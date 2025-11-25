import React from 'react';
import { Button } from './Button';
import { Card } from './Card';

interface ModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    variant?: 'default' | 'danger';
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = 'OK',
    cancelText,
    variant = 'default'
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <Card className="w-full max-w-md mx-4 shadow-2xl border-4 border-neo-black animate-in zoom-in-95 duration-200">
                <h2 className="text-2xl font-black mb-4 uppercase border-b-2 border-neo-black pb-2">
                    {title}
                </h2>
                <p className="text-lg font-bold mb-8">
                    {message}
                </p>
                <div className="flex justify-end gap-4">
                    {onCancel && (
                        <Button variant="secondary" onClick={onCancel}>
                            {cancelText || 'CANCEL'}
                        </Button>
                    )}
                    {onConfirm && (
                        <Button
                            variant={variant === 'danger' ? 'danger' : 'primary'}
                            onClick={onConfirm}
                        >
                            {confirmText}
                        </Button>
                    )}
                    {!onConfirm && !onCancel && (
                        <Button onClick={onCancel}>
                            CLOSE
                        </Button>
                    )}
                </div>
            </Card>
        </div>
    );
};
