import React from 'react';
import { Card } from './Card';

export const HowToPlay: React.FC = () => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl mt-8">
            <Card className="bg-neo-white transform hover:-translate-y-1 transition-transform">
                <div className="text-4xl mb-2">🎲</div>
                <h3 className="text-xl font-bold mb-2">1. GET A WORD</h3>
                <p className="font-medium">Receive a random target word. Think of a sentence that includes this word!</p>
            </Card>

            <Card className="bg-neo-white transform hover:-translate-y-1 transition-transform delay-75">
                <div className="text-4xl mb-2">✍️</div>
                <h3 className="text-xl font-bold mb-2">2. WRITE PROMPT</h3>
                <p className="font-medium">Enter your sentence to generate an AI image.</p>
            </Card>

            <Card className="bg-neo-white transform hover:-translate-y-1 transition-transform delay-150">
                <div className="text-4xl mb-2">🕵️</div>
                <h3 className="text-xl font-bold mb-2">3. GUESS IT</h3>
                <p className="font-medium">Others try to guess the hidden word from the generated picture. Be quick!</p>
            </Card>
        </div>
    );
};
