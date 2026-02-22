import React from 'react';
import { motion } from 'motion/react';
import { Card as CardType, Suit } from '../types';
import { getSuitSymbol, getSuitColor } from '../services/gameLogic';

interface CardProps {
  card: CardType;
  isFaceUp?: boolean;
  onClick?: () => void;
  isPlayable?: boolean;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ 
  card, 
  isFaceUp = true, 
  onClick, 
  isPlayable = false,
  className = ""
}) => {
  const symbol = getSuitSymbol(card.suit);
  const colorClass = getSuitColor(card.suit);

  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={isPlayable ? { y: -20, scale: 1.05 } : {}}
      onClick={isPlayable ? onClick : undefined}
      className={`
        relative w-20 h-28 sm:w-24 sm:h-36 bg-white rounded-lg border border-zinc-300 
        flex flex-col justify-between p-2 cursor-pointer select-none card-shadow
        ${!isFaceUp ? 'bg-blue-800' : ''}
        ${isPlayable ? 'ring-2 ring-yellow-400' : ''}
        ${className}
      `}
    >
      {isFaceUp ? (
        <>
          <div className={`flex flex-col items-start leading-none ${colorClass}`}>
            <span className="text-lg sm:text-xl font-bold">{card.rank}</span>
            <span className="text-sm sm:text-base">{symbol}</span>
          </div>
          
          <div className={`flex justify-center items-center text-3xl sm:text-4xl ${colorClass}`}>
            {symbol}
          </div>
          
          <div className={`flex flex-col items-end leading-none rotate-180 ${colorClass}`}>
            <span className="text-lg sm:text-xl font-bold">{card.rank}</span>
            <span className="text-sm sm:text-base">{symbol}</span>
          </div>
        </>
      ) : (
        <div className="w-full h-full rounded-md border-2 border-white/20 flex items-center justify-center overflow-hidden bg-blue-900">
           <div className="w-full h-full opacity-20" style={{ 
             backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
             backgroundSize: '8px 8px'
           }} />
           <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-12 h-16 border-2 border-white/30 rounded-full flex items-center justify-center">
                <span className="text-white/40 font-serif italic text-2xl">T</span>
             </div>
           </div>
        </div>
      )}
    </motion.div>
  );
};
