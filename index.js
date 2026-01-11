require("dotenv").config();
const { Client, GatewayIntentBits, ChannelType } = require("discord.js");
const cron = require("node-cron");
const axios = require("axios");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// 🔧 CORRECT CHANNEL ID
const MEME_CHANNEL_ID = "1456692849402712256";

// 🔥 AI-Chad approved subreddits
const SUBREDDITS = [
  "cryptomemes",
  "ProgrammerHumor",
  "ProgrammerMemes",
  "AI_memes"
];

async function postMeme() {
  try {
    console.log("🔄 Starting postMeme function...");
    
    // Check if bot is in any servers first
    if (client.guilds.cache.size === 0) {
      console.error("❌ Bot is not in any servers!");
      console.error("   Please invite the bot to your server first:");
      console.error("   1. Go to Discord Developer Portal");
      console.error("   2. OAuth2 > URL Generator");
      console.error("   3. Select scopes: bot, applications.commands");
      console.error("   4. Select permissions: Send Messages, Attach Files");
      console.error("   5. Use the generated link to invite bot");
      return;
    }
    
    const subreddit = SUBREDDITS[Math.floor(Math.random() * SUBREDDITS.length)];
    console.log(`🌐 Fetching memes from r/${subreddit}...`);

    const res = await axios.get(
      `https://www.reddit.com/r/${subreddit}/hot.json?limit=50`,
      { headers: { 'User-Agent': 'AI-Chad-Meme-Bot/1.0' } }
    );

    const posts = res.data.data.children.filter(
      post => post.data.post_hint === "image" && !post.data.over_18
    );

    console.log(`📊 Found ${posts.length} eligible posts from Reddit`);
    if (!posts.length) {
      console.log("❌ No valid posts found");
      return;
    }

    const meme = posts[Math.floor(Math.random() * posts.length)].data;
    console.log(`📷 Selected meme: "${meme.title.substring(0, 50)}..."`);
    console.log(`🔗 Meme URL: ${meme.url}`);

    // Try to fetch the channel
    const channel = await client.channels.fetch(MEME_CHANNEL_ID).catch(err => {
      console.error("❌ Failed to fetch channel:", err.message);
      console.error("   Make sure:");
      console.error("   1. Bot is invited to the server");
      console.error("   2. Bot has permission to view this private channel");
      console.error("   3. Channel ID is correct");
      return null;
    });
    
    if (!channel) {
      console.log("\n📡 Listing servers the bot IS in:");
      client.guilds.cache.forEach(guild => {
        console.log(`   - ${guild.name} (${guild.id})`);
        console.log(`     Channels in this server:`);
        guild.channels.cache.forEach(ch => {
          if (ch.type === ChannelType.GuildText) {
            console.log(`       • ${ch.name} (${ch.id})`);
          }
        });
      });
      return;
    }
    
    console.log(`✅ Found channel: "${channel.name}" (${channel.id})`);
    console.log(`📤 Attempting to send message to channel...`);

    // Check bot permissions
    const permissions = channel.permissionsFor(client.user);
    if (!permissions) {
      console.error("❌ Cannot check permissions - bot may not have access to channel");
      return;
    }
    
    if (!permissions.has('SendMessages')) {
      console.error("❌ Bot doesn't have SendMessages permission!");
      return;
    }
    if (!permissions.has('AttachFiles')) {
      console.error("❌ Bot doesn't have AttachFiles permission!");
      return;
    }
    if (!permissions.has('ViewChannel')) {
      console.error("❌ Bot doesn't have ViewChannel permission!");
      return;
    }

    await channel.send({
      content: `🧠 **AI-Chad Daily Meme**\n*${meme.title}*`,
      files: [meme.url]
    });

    console.log("✅ Meme posted successfully");
  } catch (err) {
    console.error("❌ Meme post failed:", err.message);
  }
}

// 🕛 DAILY SCHEDULE (UTC)
cron.schedule("0 12 * * *", () => {
  console.log("⏰ Running scheduled meme post...");
  postMeme();
});

// Message command handler
client.on("messageCreate", async message => {
  console.log(`📨 Message from ${message.author.tag}: "${message.content}"`);
  console.log(`   In channel: "${message.channel.name}" (${message.channel.id})`);
  
  if (message.author.bot) return;

  if (message.content.toLowerCase() === "!meme") {
    console.log(`🎯 !meme command detected!`);
    await postMeme();
  }
});

client.once("ready", () => {
  console.log(`🤖 Logged in as ${client.user.tag}`);
  console.log(`📊 Connected to ${client.guilds.cache.size} servers:`);
  
  if (client.guilds.cache.size === 0) {
    console.error("\n🚨 CRITICAL: Bot is not in any servers!");
    console.error("==========================================");
    console.error("To fix this:");
    console.error("1. Go to: https://discord.com/developers/applications");
    console.error("2. Select your 'AI-Chad Meme Bot' application");
    console.error("3. Go to 'OAuth2' > 'URL Generator'");
    console.error("4. Select scopes: 'bot' and 'applications.commands'");
    console.error("5. Select permissions: 'Send Messages', 'Attach Files', 'View Channels'");
    console.error("6. Copy the generated URL and open it in browser");
    console.error("7. Select your server and authorize the bot");
    console.error("==========================================");
    console.error("After inviting, restart the bot with: Ctrl+C then 'node index.js'");
  } else {
    client.guilds.cache.forEach(guild => {
      console.log(`   - ${guild.name} (${guild.id})`);
    });
    
    // Test only if bot is in servers
    console.log("\n🧪 Testing channel access in 3 seconds...");
    setTimeout(() => {
      postMeme();
    }, 3000);
  }
});

client.login(process.env.DISCORD_TOKEN);