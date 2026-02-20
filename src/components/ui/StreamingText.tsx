'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface StreamingTextProps {
    text: string;
    speed?: number;
    className?: string;
    onComplete?: () => void;
}

export function StreamingText({ text, speed = 20, className = '', onComplete }: StreamingTextProps) {
    const [displayedText, setDisplayedText] = useState('');
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (currentIndex < text.length) {
            const timer = setTimeout(() => {
                setDisplayedText(text.slice(0, currentIndex + 1));
                setCurrentIndex(currentIndex + 1);
            }, speed);
            return () => clearTimeout(timer);
        } else {
            onComplete?.();
        }
    }, [currentIndex, text, speed, onComplete]);

    useEffect(() => {
        setCurrentIndex(0);
        setDisplayedText('');
    }, [text]);

    return (
        <div className={className}>
            {displayedText}
            {currentIndex < text.length && (
                <motion.span
                    className="inline-block w-0.5 h-4 bg-purple-400 ml-0.5"
                    animate={{ opacity: [1, 0] }}
                    transition={{ duration: 0.5, repeat: Infinity }}
                />
            )}
        </div>
    );
}
