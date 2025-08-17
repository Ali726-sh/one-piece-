import { useState, useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";

export function GameBoard() {
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [showBattle, setShowBattle] = useState(false);
  const [currentBattleResult, setCurrentBattleResult] = useState<any>(null);
  const [showBattleResult, setShowBattleResult] = useState(false);

  const currentGame = useQuery(api.game.getCurrentGame);
  const createGame = useMutation(api.game.createGame);
  const initializeCards = useMutation(api.cards.initializeCards);
  const selectCards = useMutation(api.game.selectCards);
  const battleSingleRound = useMutation(api.game.battleSingleRound);
  const resetGame = useMutation(api.game.resetGame);

  useEffect(() => {
    // Initialize cards when component mounts
    initializeCards();
  }, [initializeCards]);

  const handleCreateGame = async () => {
    try {
      await createGame();
      setSelectedCards([]);
      setShowBattle(false);
      setCurrentBattleResult(null);
      setShowBattleResult(false);
      toast.success("New game created!");
    } catch (error) {
      toast.error("Failed to create game");
    }
  };

  const handleCardSelect = (index: number) => {
    if (selectedCards.includes(index)) {
      setSelectedCards(selectedCards.filter(i => i !== index));
    } else if (selectedCards.length < 2) {
      setSelectedCards([...selectedCards, index]);
    }
  };

  const handleSelectCards = async () => {
    if (!currentGame || selectedCards.length !== 2) {
      toast.error("Please select exactly 2 cards");
      return;
    }

    try {
      const result = await selectCards({
        gameId: currentGame._id,
        selectedIndices: selectedCards,
      });
      setShowBattle(true);
      toast.success("Cards selected! Bot has chosen their cards.");
    } catch (error) {
      toast.error("Failed to select cards");
    }
  };

  const handleStartBattle = async () => {
    if (!currentGame) return;

    try {
      const result = await battleSingleRound({
        gameId: currentGame._id,
        roundIndex: currentGame.currentBattleIndex ?? 0,
      });
      
      setCurrentBattleResult(result);
      setShowBattleResult(true);
      
      if (result.winner) {
        if (result.winner === "player") {
          toast.success("🎉 You won the game!");
        } else if (result.winner === "bot") {
          toast.error("💀 You lost the game!");
        } else {
          toast.info("🤝 It's a draw!");
        }
      }
    } catch (error) {
      toast.error("Battle failed");
    }
  };

  const handleNextRound = () => {
    setShowBattleResult(false);
    setCurrentBattleResult(null);
  };

  const handleResetGame = async () => {
    if (!currentGame) return;
    
    try {
      await resetGame({ gameId: currentGame._id });
      setSelectedCards([]);
      setShowBattle(false);
      setCurrentBattleResult(null);
      setShowBattleResult(false);
      toast.success("Game reset!");
    } catch (error) {
      toast.error("Failed to reset game");
    }
  };

  if (!currentGame) {
    return (
      <div className="text-center">
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 border border-white/20">
          <h2 className="text-2xl font-bold text-white mb-4">Ready to Battle?</h2>
          <p className="text-blue-200 mb-6">
            Create a new game to battle against the bot with your Straw Hat crew!
          </p>
          <button
            onClick={handleCreateGame}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
          >
            🏴‍☠️ Start New Game
          </button>
        </div>
      </div>
    );
  }

  // Show battle result page
  if (showBattleResult && currentBattleResult) {
    return (
      <div className="space-y-6">
        {/* Game Status */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
          <div className="flex justify-between items-center">
            <div className="text-center">
              <h3 className="text-lg font-bold text-white">Your HP</h3>
              <div className="text-2xl font-bold text-red-400">
                {"❤️".repeat(currentBattleResult.playerHp)}
                {"🖤".repeat(5 - currentBattleResult.playerHp)}
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-white">Round</h3>
              <div className="text-2xl font-bold text-yellow-400">
                {currentBattleResult.battleResult.round} / 2
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-white">Bot HP</h3>
              <div className="text-2xl font-bold text-red-400">
                {"❤️".repeat(currentBattleResult.botHp)}
                {"🖤".repeat(5 - currentBattleResult.botHp)}
              </div>
            </div>
          </div>
        </div>

        {/* Battle Result */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
          <h2 className="text-2xl font-bold text-white text-center mb-6">
            Round {currentBattleResult.battleResult.round} Battle!
          </h2>
          
          <div className="grid grid-cols-3 gap-6 items-center">
            {/* Player Card */}
            <div className="text-center">
              <div className="bg-blue-600 rounded-lg p-4 border-2 border-yellow-400">
                <img 
                  src={currentBattleResult.battleResult.playerCard.image} 
                  alt={currentBattleResult.battleResult.playerCard.name}
                  className="w-24 h-24 mx-auto mb-3 rounded-lg object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "https://via.placeholder.com/96x96/3B82F6/FFFFFF?text=?";
                  }}
                />
                <div className="text-white font-bold text-lg mb-2">
                  {currentBattleResult.battleResult.playerCard.name}
                </div>
                <div className="text-sm text-blue-200 space-y-1">
                  <div className="text-red-400 font-bold">
                    ⚔️ ATK: {currentBattleResult.battleResult.playerCard.attack}
                  </div>
                  <div className="text-blue-400 font-bold">
                    🛡️ DEF: {currentBattleResult.battleResult.playerCard.defense}
                  </div>
                </div>
              </div>
              {currentBattleResult.battleResult.playerDamage > 0 && (
                <div className="text-red-400 font-bold text-xl mt-3">
                  -{currentBattleResult.battleResult.playerDamage} HP
                </div>
              )}
              {currentBattleResult.battleResult.botDamage > 0 && (
                <div className="text-green-400 font-bold text-xl mt-3">
                  Victory! 🎉
                </div>
              )}
            </div>

            {/* VS */}
            <div className="text-center">
              <div className="text-6xl mb-4">⚔️</div>
              <div className="text-2xl font-bold text-white">VS</div>
            </div>

            {/* Bot Card */}
            <div className="text-center">
              <div className="bg-red-600 rounded-lg p-4 border-2 border-yellow-400">
                <img 
                  src={currentBattleResult.battleResult.botCard.image} 
                  alt={currentBattleResult.battleResult.botCard.name}
                  className="w-24 h-24 mx-auto mb-3 rounded-lg object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "https://via.placeholder.com/96x96/DC2626/FFFFFF?text=?";
                  }}
                />
                <div className="text-white font-bold text-lg mb-2">
                  {currentBattleResult.battleResult.botCard.name}
                </div>
                <div className="text-sm text-red-200 space-y-1">
                  <div className="text-red-400 font-bold">
                    ⚔️ ATK: {currentBattleResult.battleResult.botCard.attack}
                  </div>
                  <div className="text-blue-400 font-bold">
                    🛡️ DEF: {currentBattleResult.battleResult.botCard.defense}
                  </div>
                </div>
              </div>
              {currentBattleResult.battleResult.botDamage > 0 && (
                <div className="text-red-400 font-bold text-xl mt-3">
                  -{currentBattleResult.battleResult.botDamage} HP
                </div>
              )}
              {currentBattleResult.battleResult.playerDamage > 0 && (
                <div className="text-green-400 font-bold text-xl mt-3">
                  Victory! 🎉
                </div>
              )}
            </div>
          </div>

          {/* Battle Explanation */}
          <div className="mt-6 p-4 bg-black/20 rounded-lg">
            <h3 className="text-lg font-bold text-white mb-2">Battle Result:</h3>
            <div className="text-blue-200">
              {currentBattleResult.battleResult.playerDamage === 0 && currentBattleResult.battleResult.botDamage === 0 && (
                <p>Both cards defended successfully! No damage dealt.</p>
              )}
              {currentBattleResult.battleResult.playerDamage > 0 && currentBattleResult.battleResult.botDamage === 0 && (
                <p>Bot's {currentBattleResult.battleResult.botCard.name} broke through your defense!</p>
              )}
              {currentBattleResult.battleResult.botDamage > 0 && currentBattleResult.battleResult.playerDamage === 0 && (
                <p>Your {currentBattleResult.battleResult.playerCard.name} broke through bot's defense!</p>
              )}
              {currentBattleResult.battleResult.playerDamage > 0 && currentBattleResult.battleResult.botDamage > 0 && (
                <p>Both cards dealt damage to each other!</p>
              )}
            </div>
          </div>

          {/* Continue Button */}
          <div className="text-center mt-6">
            {currentBattleResult.gameStatus === "finished" ? (
              <div className="space-y-4">
                <h3 className="text-2xl font-bold text-white">
                  {currentBattleResult.winner === "player" && "🎉 You Won the Game!"}
                  {currentBattleResult.winner === "bot" && "💀 You Lost the Game!"}
                  {currentBattleResult.winner === "draw" && "🤝 Game Ended in a Draw!"}
                </h3>
                <div className="space-x-4">
                  <button
                    onClick={handleCreateGame}
                    className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
                  >
                    🔄 New Game
                  </button>
                  <button
                    onClick={handleResetGame}
                    className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
                  >
                    🏠 Main Menu
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handleNextRound}
                className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
              >
                {currentBattleResult.isLastRound ? "🏁 View Final Results" : "➡️ Next Round"}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Game Status */}
      <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
        <div className="flex justify-between items-center">
          <div className="text-center">
            <h3 className="text-lg font-bold text-white">Your HP</h3>
            <div className="text-2xl font-bold text-red-400">
              {"❤️".repeat(currentGame.playerHp)}
              {"🖤".repeat(5 - currentGame.playerHp)}
            </div>
          </div>
          <div className="text-center">
            <h3 className="text-lg font-bold text-white">Battle</h3>
            <div className="text-2xl font-bold text-yellow-400">
              {(currentGame.currentBattleIndex ?? 0) + 1} / 2
            </div>
          </div>
          <div className="text-center">
            <h3 className="text-lg font-bold text-white">Bot HP</h3>
            <div className="text-2xl font-bold text-red-400">
              {"❤️".repeat(currentGame.botHp)}
              {"🖤".repeat(5 - currentGame.botHp)}
            </div>
          </div>
        </div>
      </div>

      {/* Player Cards Selection */}
      {currentGame.gameStatus === "setup" && (
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-white text-center">
            Select 2 Cards for Battle
          </h3>
          <div className="grid grid-cols-5 gap-4">
            {currentGame.playerCardDetails.map((card, index) => {
              if (!card) return null;
              return (
                <div
                  key={card._id}
                  onClick={() => handleCardSelect(index)}
                  className={`cursor-pointer transform transition-all duration-200 hover:scale-105 ${
                    selectedCards.includes(index)
                      ? "ring-4 ring-yellow-400 scale-105"
                      : ""
                  }`}
                >
                  <div className="bg-gradient-to-b from-blue-600 to-blue-800 rounded-lg p-4 border-2 border-yellow-400 shadow-lg">
                    <img 
                      src={card.image} 
                      alt={card.name}
                      className="w-full h-24 object-cover rounded-lg mb-2"
                      onError={(e) => {
                        e.currentTarget.src = "https://via.placeholder.com/96x96/3B82F6/FFFFFF?text=?";
                      }}
                    />
                    <h4 className="font-bold text-white text-sm mb-2 text-center">
                      {card.name}
                    </h4>
                    <div className="text-center space-y-1">
                      <div className="text-red-400 font-bold text-xs">
                        ⚔️ ATK: {card.attack}
                      </div>
                      <div className="text-blue-400 font-bold text-xs">
                        🛡️ DEF: {card.defense}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-center">
            <button
              onClick={handleSelectCards}
              disabled={selectedCards.length !== 2}
              className="bg-green-500 hover:bg-green-600 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
            >
              Confirm Selection ({selectedCards.length}/2)
            </button>
          </div>
        </div>
      )}

      {/* Battle Phase */}
      {currentGame.gameStatus === "battle" && showBattle && !showBattleResult && (
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-white text-center">
            Round {(currentGame.currentBattleIndex ?? 0) + 1} - Ready to Battle!
          </h3>
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h4 className="text-lg font-bold text-white mb-4 text-center">Your Card</h4>
              <div className="space-y-2">
                {currentGame.playerSelectedCards.slice(currentGame.currentBattleIndex ?? 0, (currentGame.currentBattleIndex ?? 0) + 1).map((cardIndex, i) => {
                  const card = currentGame.playerCardDetails[cardIndex];
                  if (!card) return null;
                  return (
                    <div key={i} className="bg-blue-600 rounded-lg p-4 border-2 border-yellow-400">
                      <img 
                        src={card.image} 
                        alt={card.name}
                        className="w-20 h-20 mx-auto mb-3 rounded-lg object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "https://via.placeholder.com/80x80/3B82F6/FFFFFF?text=?";
                        }}
                      />
                      <div className="text-white font-bold text-center">{card.name}</div>
                      <div className="text-sm text-blue-200 text-center">
                        ATK: {card.attack} | DEF: {card.defense}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <h4 className="text-lg font-bold text-white mb-4 text-center">Bot's Card</h4>
              <div className="space-y-2">
                {currentGame.botSelectedCards.slice(currentGame.currentBattleIndex ?? 0, (currentGame.currentBattleIndex ?? 0) + 1).map((cardIndex, i) => {
                  const card = currentGame.botCardDetails[cardIndex];
                  if (!card) return null;
                  return (
                    <div key={i} className="bg-red-600 rounded-lg p-4 border-2 border-yellow-400">
                      <img 
                        src={card.image} 
                        alt={card.name}
                        className="w-20 h-20 mx-auto mb-3 rounded-lg object-cover"
                        onError={(e) => {
                          e.currentTarget.src = "https://via.placeholder.com/80x80/DC2626/FFFFFF?text=?";
                        }}
                      />
                      <div className="text-white font-bold text-center">{card.name}</div>
                      <div className="text-sm text-red-200 text-center">
                        ATK: {card.attack} | DEF: {card.defense}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="text-center">
            <button
              onClick={handleStartBattle}
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
            >
              ⚔️ Start Round {(currentGame.currentBattleIndex ?? 0) + 1} Battle!
            </button>
          </div>
        </div>
      )}

      {/* Game Over */}
      {currentGame.gameStatus === "finished" && !showBattleResult && (
        <div className="text-center">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 border border-white/20">
            <h2 className="text-3xl font-bold text-white mb-4">
              {currentGame.winner === "player" && "🎉 Victory!"}
              {currentGame.winner === "bot" && "💀 Defeat!"}
              {currentGame.winner === "draw" && "🤝 Draw!"}
            </h2>
            <div className="space-x-4">
              <button
                onClick={handleCreateGame}
                className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
              >
                🔄 New Game
              </button>
              <button
                onClick={handleResetGame}
                className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-lg"
              >
                🏠 Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
