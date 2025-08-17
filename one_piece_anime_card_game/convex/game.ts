import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createGame = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in to create a game");
    }

    // Get all cards
    const allCards = await ctx.db.query("cards").collect();
    if (allCards.length < 10) {
      throw new Error("Not enough cards available");
    }

    // Shuffle and distribute cards
    const shuffledCards = [...allCards].sort(() => Math.random() - 0.5);
    const playerCards = shuffledCards.slice(0, 5).map(card => card._id);
    const botCards = shuffledCards.slice(5, 10).map(card => card._id);

    const gameId = await ctx.db.insert("games", {
      playerId: userId,
      playerHp: 5,
      botHp: 5,
      playerCards,
      botCards,
      playerSelectedCards: [],
      botSelectedCards: [],
      currentRound: 0,
      maxRounds: 5,
      gameStatus: "setup",
      battleResults: [],
      currentBattleIndex: 0,
    });

    return gameId;
  },
});

export const getCurrentGame = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const game = await ctx.db
      .query("games")
      .withIndex("by_player", (q) => q.eq("playerId", userId))
      .filter((q) => q.neq(q.field("gameStatus"), "finished"))
      .first();

    if (!game) {
      return null;
    }

    // Get card details
    const playerCardDetails = await Promise.all(
      game.playerCards.map(cardId => ctx.db.get(cardId))
    );
    const botCardDetails = await Promise.all(
      game.botCards.map(cardId => ctx.db.get(cardId))
    );

    return {
      ...game,
      playerCardDetails: playerCardDetails.filter(Boolean),
      botCardDetails: botCardDetails.filter(Boolean),
    };
  },
});

export const selectCards = mutation({
  args: {
    gameId: v.id("games"),
    selectedIndices: v.array(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const game = await ctx.db.get(args.gameId);
    if (!game || game.playerId !== userId) {
      throw new Error("Game not found or unauthorized");
    }

    if (args.selectedIndices.length !== 2) {
      throw new Error("Must select exactly 2 cards");
    }

    // Bot selects random cards
    const botSelectedIndices: number[] = [];
    while (botSelectedIndices.length < 2) {
      const randomIndex = Math.floor(Math.random() * 5);
      if (!botSelectedIndices.includes(randomIndex)) {
        botSelectedIndices.push(randomIndex);
      }
    }

    await ctx.db.patch(args.gameId, {
      playerSelectedCards: args.selectedIndices,
      botSelectedCards: botSelectedIndices,
      gameStatus: "battle",
      currentBattleIndex: 0,
    });

    return { botSelectedIndices };
  },
});

export const battleSingleRound = mutation({
  args: {
    gameId: v.id("games"),
    roundIndex: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const game = await ctx.db.get(args.gameId);
    if (!game || game.playerId !== userId) {
      throw new Error("Game not found or unauthorized");
    }

    if (args.roundIndex >= game.playerSelectedCards.length) {
      throw new Error("Invalid round index");
    }

    const playerCardId = game.playerCards[game.playerSelectedCards[args.roundIndex]];
    const botCardId = game.botCards[game.botSelectedCards[args.roundIndex]];

    const playerCard = await ctx.db.get(playerCardId);
    const botCard = await ctx.db.get(botCardId);

    if (!playerCard || !botCard) {
      throw new Error("Card not found");
    }

    let playerDamage = 0;
    let botDamage = 0;

    // Calculate damage
    if (playerCard.attack > botCard.defense) {
      botDamage = 1;
    }
    if (botCard.attack > playerCard.defense) {
      playerDamage = 1;
    }

    const newPlayerHp = Math.max(0, game.playerHp - playerDamage);
    const newBotHp = Math.max(0, game.botHp - botDamage);

    const battleResult = {
      round: args.roundIndex + 1,
      playerCard: {
        name: playerCard.name,
        attack: playerCard.attack,
        defense: playerCard.defense,
        image: playerCard.image,
      },
      botCard: {
        name: botCard.name,
        attack: botCard.attack,
        defense: botCard.defense,
        image: botCard.image,
      },
      playerDamage,
      botDamage,
    };

    // Determine if game is over
    let winner;
    let gameStatus: "battle" | "finished" = "battle";
    
    if (newPlayerHp <= 0 && newBotHp <= 0) {
      winner = "draw";
      gameStatus = "finished";
    } else if (newPlayerHp <= 0) {
      winner = "bot";
      gameStatus = "finished";
    } else if (newBotHp <= 0) {
      winner = "player";
      gameStatus = "finished";
    } else if (args.roundIndex >= game.playerSelectedCards.length - 1) {
      // All rounds completed, determine winner by HP
      if (newPlayerHp > newBotHp) {
        winner = "player";
      } else if (newBotHp > newPlayerHp) {
        winner = "bot";
      } else {
        winner = "draw";
      }
      gameStatus = "finished";
    }

    await ctx.db.patch(args.gameId, {
      playerHp: newPlayerHp,
      botHp: newBotHp,
      battleResults: [...game.battleResults, battleResult],
      currentBattleIndex: args.roundIndex + 1,
      gameStatus,
      winner,
    });

    return {
      battleResult,
      playerHp: newPlayerHp,
      botHp: newBotHp,
      winner,
      gameStatus,
      isLastRound: args.roundIndex >= game.playerSelectedCards.length - 1,
    };
  },
});

export const resetGame = mutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const game = await ctx.db.get(args.gameId);
    if (!game || game.playerId !== userId) {
      throw new Error("Game not found or unauthorized");
    }

    await ctx.db.patch(args.gameId, {
      gameStatus: "finished",
    });

    return true;
  },
});
