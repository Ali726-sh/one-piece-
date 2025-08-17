import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const initializeCards = mutation({
  args: {},
  handler: async (ctx) => {
    // Check if cards already exist
    const existingCards = await ctx.db.query("cards").collect();
    if (existingCards.length > 0) {
      return existingCards;
    }

    // Create Straw Hat Pirates cards with One Piece Wiki images
    const strawHatCards = [
      { 
        name: "Monkey D. Luffy", 
        attack: 10, 
        defense: 8, 
        description: "Captain of the Straw Hat Pirates",
        image: "https://static.wikia.nocookie.net/onepiece/images/6/6d/Monkey_D._Luffy_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Roronoa Zoro", 
        attack: 9, 
        defense: 7, 
        description: "Swordsman of the crew",
        image: "https://static.wikia.nocookie.net/onepiece/images/7/77/Roronoa_Zoro_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Nami", 
        attack: 4, 
        defense: 3, 
        description: "Navigator and weather expert",
        image: "https://static.wikia.nocookie.net/onepiece/images/f/f4/Nami_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Usopp", 
        attack: 5, 
        defense: 4, 
        description: "Sniper and inventor",
        image: "https://static.wikia.nocookie.net/onepiece/images/3/36/Usopp_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Sanji", 
        attack: 8, 
        defense: 6, 
        description: "Cook with powerful kicks",
        image: "https://static.wikia.nocookie.net/onepiece/images/0/06/Sanji_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Tony Tony Chopper", 
        attack: 6, 
        defense: 5, 
        description: "Doctor and reindeer",
        image: "https://static.wikia.nocookie.net/onepiece/images/0/0a/Tony_Tony_Chopper_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Nico Robin", 
        attack: 7, 
        defense: 5, 
        description: "Archaeologist with devil fruit powers",
        image: "https://static.wikia.nocookie.net/onepiece/images/b/b3/Nico_Robin_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Franky", 
        attack: 8, 
        defense: 9, 
        description: "Shipwright cyborg",
        image: "https://static.wikia.nocookie.net/onepiece/images/3/35/Franky_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Brook", 
        attack: 6, 
        defense: 4, 
        description: "Musician skeleton",
        image: "https://static.wikia.nocookie.net/onepiece/images/9/9f/Brook_Anime_Post_Timeskip_Infobox.png"
      },
      { 
        name: "Jinbe", 
        attack: 9, 
        defense: 8, 
        description: "Helmsman and fish-man",
        image: "https://static.wikia.nocookie.net/onepiece/images/8/8b/Jinbe_Anime_Infobox.png"
      },
    ];

    const cardIds = [];
    for (const card of strawHatCards) {
      const cardId = await ctx.db.insert("cards", card);
      cardIds.push(cardId);
    }

    return cardIds;
  },
});

export const getAllCards = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("cards").collect();
  },
});
