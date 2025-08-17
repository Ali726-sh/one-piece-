import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  cards: defineTable({
    name: v.string(),
    attack: v.number(),
    defense: v.number(),
    image: v.optional(v.string()),
    description: v.optional(v.string()),
  }),
  
  games: defineTable({
    playerId: v.id("users"),
    playerHp: v.number(),
    botHp: v.number(),
    playerCards: v.array(v.id("cards")),
    botCards: v.array(v.id("cards")),
    playerSelectedCards: v.array(v.number()), // indices of selected cards
    botSelectedCards: v.array(v.number()),
    currentRound: v.number(),
    maxRounds: v.number(),
    gameStatus: v.union(v.literal("setup"), v.literal("battle"), v.literal("finished")),
    winner: v.optional(v.string()),
    currentBattleIndex: v.optional(v.number()), // Track which battle we're currently viewing
    battleResults: v.array(v.object({
      round: v.number(),
      playerCard: v.object({
        name: v.string(),
        attack: v.number(),
        defense: v.number(),
        image: v.optional(v.string()),
      }),
      botCard: v.object({
        name: v.string(),
        attack: v.number(),
        defense: v.number(),
        image: v.optional(v.string()),
      }),
      playerDamage: v.number(),
      botDamage: v.number(),
    })),
  }).index("by_player", ["playerId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
