import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Card as CardComp } from './components/Card';
import { SuitSelector } from './components/SuitSelector';
import { 
  createDeck, 
  shuffleDeck, 
  isValidMove, 
  getSuitSymbol, 
  getSuitColor 
} from './services/gameLogic';
import { Card, Suit, Rank, GameState, GameStatus } from './types';
import { Trophy, RotateCcw, Info, Brain, User } from 'lucide-react';

const INITIAL_HAND_SIZE = 8;

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    discardPile: [],
    playerHand: [],
    aiHand: [],
    currentTurn: 'player',
    status: 'playing',
    currentSuit: null,
  });

  const [message, setMessage] = useState<string>("Welcome to Tina's Crazy Eights!");
  const [lastAction, setLastAction] = useState<string>("");

  // Initialize Game
  const initGame = useCallback(() => {
    const fullDeck = shuffleDeck(createDeck());
    const playerHand = fullDeck.splice(0, INITIAL_HAND_SIZE);
    const aiHand = fullDeck.splice(0, INITIAL_HAND_SIZE);
    
    // Ensure the first card in discard pile is NOT an 8 for simplicity
    let firstCardIndex = 0;
    while (fullDeck[firstCardIndex].rank === Rank.EIGHT) {
      firstCardIndex++;
    }
    const discardPile = [fullDeck.splice(firstCardIndex, 1)[0]];
    
    setGameState({
      deck: fullDeck,
      discardPile,
      playerHand,
      aiHand,
      currentTurn: 'player',
      status: 'playing',
      currentSuit: null,
    });
    setMessage("Your turn! Match the card or play an 8.");
    setLastAction("");
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Check for Win
  useEffect(() => {
    if (gameState.status !== 'playing') return;

    if (gameState.playerHand.length === 0) {
      setGameState(prev => ({ ...prev, status: 'player_won' }));
    } else if (gameState.aiHand.length === 0) {
      setGameState(prev => ({ ...prev, status: 'ai_won' }));
    }
  }, [gameState.playerHand.length, gameState.aiHand.length, gameState.status]);

  // AI Turn Logic
  const executeAiTurn = useCallback(async () => {
    if (gameState.currentTurn !== 'ai' || gameState.status !== 'playing') return;

    // Small delay for realism
    await new Promise(resolve => setTimeout(resolve, 1500));

    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    const playableCards = gameState.aiHand.filter(card => 
      isValidMove(card, topCard, gameState.currentSuit)
    );

    if (playableCards.length > 0) {
      // AI strategy: play non-8 cards first, then 8s
      const nonEightCards = playableCards.filter(c => c.rank !== Rank.EIGHT);
      const cardToPlay = nonEightCards.length > 0 
        ? nonEightCards[Math.floor(Math.random() * nonEightCards.length)]
        : playableCards[0];

      const newAiHand = gameState.aiHand.filter(c => c.id !== cardToPlay.id);
      
      if (cardToPlay.rank === Rank.EIGHT) {
        // AI chooses suit based on what it has most of
        const suitCounts = {
          [Suit.HEARTS]: newAiHand.filter(c => c.suit === Suit.HEARTS).length,
          [Suit.DIAMONDS]: newAiHand.filter(c => c.suit === Suit.DIAMONDS).length,
          [Suit.CLUBS]: newAiHand.filter(c => c.suit === Suit.CLUBS).length,
          [Suit.SPADES]: newAiHand.filter(c => c.suit === Suit.SPADES).length,
        };
        const bestSuit = (Object.keys(suitCounts) as Suit[]).reduce((a, b) => 
          suitCounts[a] > suitCounts[b] ? a : b
        );

        setGameState(prev => ({
          ...prev,
          aiHand: newAiHand,
          discardPile: [...prev.discardPile, cardToPlay],
          currentTurn: 'player',
          currentSuit: bestSuit,
        }));
        setLastAction(`AI played 8 and chose ${bestSuit}`);
        setMessage(`AI played 8 and chose ${bestSuit}. Your turn!`);
      } else {
        setGameState(prev => ({
          ...prev,
          aiHand: newAiHand,
          discardPile: [...prev.discardPile, cardToPlay],
          currentTurn: 'player',
          currentSuit: null,
        }));
        setLastAction(`AI played ${cardToPlay.rank} of ${cardToPlay.suit}`);
        setMessage(`AI played ${cardToPlay.rank} of ${cardToPlay.suit}. Your turn!`);
      }
    } else {
      // Draw a card
      if (gameState.deck.length > 0) {
        const newDeck = [...gameState.deck];
        const drawnCard = newDeck.pop()!;
        setGameState(prev => ({
          ...prev,
          deck: newDeck,
          aiHand: [...prev.aiHand, drawnCard],
          currentTurn: 'player',
        }));
        setLastAction("AI drew a card");
        setMessage("AI drew a card. Your turn!");
      } else {
        // Skip turn
        setGameState(prev => ({ ...prev, currentTurn: 'player' }));
        setLastAction("AI skipped (no cards to draw)");
        setMessage("AI skipped. Your turn!");
      }
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState.currentTurn === 'ai') {
      executeAiTurn();
    }
  }, [gameState.currentTurn, executeAiTurn]);

  // Player Actions
  const handlePlayerPlay = (card: Card) => {
    if (gameState.currentTurn !== 'player' || gameState.status !== 'playing') return;

    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    if (!isValidMove(card, topCard, gameState.currentSuit)) return;

    const newHand = gameState.playerHand.filter(c => c.id !== card.id);

    if (card.rank === Rank.EIGHT) {
      setGameState(prev => ({
        ...prev,
        playerHand: newHand,
        discardPile: [...prev.discardPile, card],
        status: 'choosing_suit',
      }));
    } else {
      setGameState(prev => ({
        ...prev,
        playerHand: newHand,
        discardPile: [...prev.discardPile, card],
        currentTurn: 'ai',
        currentSuit: null,
      }));
      setLastAction(`You played ${card.rank} of ${card.suit}`);
      setMessage("AI is thinking...");
    }
  };

  const handlePlayerDraw = () => {
    if (gameState.currentTurn !== 'player' || gameState.status !== 'playing' || gameState.status === 'choosing_suit') return;

    if (gameState.deck.length > 0) {
      const newDeck = [...gameState.deck];
      const drawnCard = newDeck.pop()!;
      setGameState(prev => ({
        ...prev,
        deck: newDeck,
        playerHand: [...prev.playerHand, drawnCard],
        currentTurn: 'ai',
      }));
      setLastAction("You drew a card");
      setMessage("You drew a card. AI's turn.");
    } else {
      // Skip turn if deck is empty and no playable cards
      const topCard = gameState.discardPile[gameState.discardPile.length - 1];
      const hasPlayable = gameState.playerHand.some(c => isValidMove(c, topCard, gameState.currentSuit));
      
      if (!hasPlayable) {
        setGameState(prev => ({ ...prev, currentTurn: 'ai' }));
        setLastAction("You skipped (no cards to draw)");
        setMessage("No cards to draw. AI's turn.");
      }
    }
  };

  const handleSuitSelect = (suit: Suit) => {
    setGameState(prev => ({
      ...prev,
      currentSuit: suit,
      currentTurn: 'ai',
      status: 'playing',
    }));
    setLastAction(`You chose ${suit}`);
    setMessage(`You chose ${suit}. AI is thinking...`);
  };

  const topCard = gameState.discardPile[gameState.discardPile.length - 1];

  return (
    <div className="h-screen w-screen poker-table flex flex-col overflow-hidden font-sans relative">
      {/* Header */}
      <header className="p-4 flex justify-between items-center bg-black/20 backdrop-blur-md border-b border-white/10 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center shadow-lg">
            <span className="text-black font-serif font-bold text-xl">8</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif italic font-bold tracking-tight">Crazy Eights</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full border border-white/20">
            <Info size={16} className="text-yellow-400" />
            <span className="text-xs font-medium uppercase tracking-wider opacity-80">Wild: 8s</span>
          </div>
          <button 
            onClick={initGame}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="Reset Game"
          >
            <RotateCcw size={20} />
          </button>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative flex flex-col items-center justify-between p-4 sm:p-8">
        
        {/* AI Hand */}
        <div className="w-full flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 mb-2">
            <Brain size={18} className="text-blue-300" />
            <span className="text-sm font-medium opacity-80">AI Opponent ({gameState.aiHand.length})</span>
          </div>
          <div className="flex justify-center -space-x-12 sm:-space-x-16 h-32 sm:h-40">
            {gameState.aiHand.map((card, idx) => (
              <CardComp 
                key={card.id} 
                card={card} 
                isFaceUp={false} 
                className="transform scale-90"
              />
            ))}
          </div>
        </div>

        {/* Center Area: Deck and Discard Pile */}
        <div className="flex items-center gap-8 sm:gap-16 my-4">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
             <div className="relative group" onClick={handlePlayerDraw}>
                {gameState.deck.length > 0 ? (
                  <>
                    {/* Visual stack effect */}
                    <div className="absolute top-1 left-1 w-20 h-28 sm:w-24 sm:h-36 bg-blue-900 rounded-lg border border-white/20 translate-x-1 translate-y-1" />
                    <CardComp 
                      card={gameState.deck[0]} 
                      isFaceUp={false} 
                      className={`
                        relative z-10 transition-transform 
                        ${gameState.currentTurn === 'player' && gameState.status === 'playing' ? 'cursor-pointer hover:scale-105 active:scale-95' : 'opacity-80'}
                      `}
                    />
                  </>
                ) : (
                  <div className="w-20 h-28 sm:w-24 sm:h-36 border-2 border-dashed border-white/20 rounded-lg flex items-center justify-center">
                    <span className="text-xs opacity-40 uppercase tracking-widest">Empty</span>
                  </div>
                )}
             </div>
             <span className="text-xs font-mono opacity-60">DECK ({gameState.deck.length})</span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
             <div className="relative">
                <AnimatePresence mode="popLayout">
                  {topCard && (
                    <CardComp 
                      key={topCard.id}
                      card={topCard} 
                      isFaceUp={true}
                      className="z-10"
                    />
                  )}
                </AnimatePresence>
                {gameState.currentSuit && (
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-4 -right-4 w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center border-2 border-yellow-400 z-20"
                  >
                    <span className={`text-2xl ${getSuitColor(gameState.currentSuit)}`}>
                      {getSuitSymbol(gameState.currentSuit)}
                    </span>
                  </motion.div>
                )}
             </div>
             <span className="text-xs font-mono opacity-60">DISCARD</span>
          </div>
        </div>

        {/* Player Hand */}
        <div className="w-full flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <User size={18} className="text-green-300" />
            <span className="text-sm font-medium opacity-80">Your Hand ({gameState.playerHand.length})</span>
          </div>
          <div className="flex justify-center flex-wrap gap-2 sm:gap-4 max-w-4xl">
            {gameState.playerHand.map((card) => (
              <CardComp 
                key={card.id} 
                card={card} 
                isFaceUp={true}
                isPlayable={gameState.currentTurn === 'player' && gameState.status === 'playing' && isValidMove(card, topCard, gameState.currentSuit)}
                onClick={() => handlePlayerPlay(card)}
              />
            ))}
          </div>
        </div>

      </main>

      {/* Footer Status Bar */}
      <footer className="p-4 bg-black/40 backdrop-blur-md border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-2">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full animate-pulse ${gameState.currentTurn === 'player' ? 'bg-green-400' : 'bg-blue-400'}`} />
          <p className="text-sm font-medium tracking-wide">
            {message}
          </p>
        </div>
        {lastAction && (
          <div className="text-xs font-mono opacity-50 italic">
            Last: {lastAction}
          </div>
        )}
      </footer>

      {/* Overlays */}
      <AnimatePresence>
        {gameState.status === 'choosing_suit' && (
          <SuitSelector onSelect={handleSuitSelect} />
        )}

        {(gameState.status === 'player_won' || gameState.status === 'ai_won') && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.8, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white p-10 rounded-[2.5rem] shadow-2xl text-center max-w-sm w-full mx-4"
            >
              <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${gameState.status === 'player_won' ? 'bg-yellow-100 text-yellow-600' : 'bg-zinc-100 text-zinc-600'}`}>
                <Trophy size={48} />
              </div>
              <h2 className="text-4xl font-serif font-bold text-zinc-900 mb-2">
                {gameState.status === 'player_won' ? 'Victory!' : 'Defeat'}
              </h2>
              <p className="text-zinc-500 mb-8">
                {gameState.status === 'player_won' 
                  ? "You've cleared all your cards! Amazing play." 
                  : "The AI was faster this time. Better luck next game!"}
              </p>
              <button 
                onClick={initGame}
                className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-bold text-lg hover:bg-zinc-800 transition-colors shadow-lg active:scale-95"
              >
                Play Again
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
