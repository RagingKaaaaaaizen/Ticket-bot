require('dotenv').config();
const { createServer } = require('node:http');
const https = require('node:https');
const {
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require('discord.js');
const { handleInteraction } = require('./src/handlers/interactionCreate');

// Test network connectivity to Discord API before attempting login
console.log('Testing network connectivity to Discord API...');
https.get('https://discord.com/api/v10/gateway', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log(`✅ Discord API is reachable! Status: ${res.statusCode}`);
    console.log(`Gateway response: ${data}`);
  });
}).on('error', (err) => {
  console.error('❌ Cannot reach Discord API:', err.message);
  console.error('Network connectivity issue detected!');
});

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Log ALL debug messages to see what's happening
client.on(Events.Debug, (message) => {
  console.log(`[DEBUG] ${message}`);
});

const server = createServer((request, response) => {
  if (request.url === '/' || request.url === '/health') {
    const ready = client.isReady();
    response.writeHead(ready ? 200 : 200, { 'Content-Type': 'application/json' });
    return response.end(JSON.stringify({ 
      status: 'running',
      discord: ready ? 'connected' : 'connecting',
      uptime: process.uptime()
    }));
  }

  response.writeHead(404);
  return response.end('Not found');
});

const PORT = Number(process.env.PORT) || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`HTTP server listening on port ${PORT}`);
  
  // Keep-alive: Ping ourselves every 5 minutes to prevent Fly.io from stopping
  if (process.env.FLY_APP_NAME) {
    setInterval(() => {
      const https = require('node:https');
      const hostname = `${process.env.FLY_APP_NAME}.fly.dev`;
      
      https.get(`https://${hostname}/health`, (res) => {
        console.log(`Keep-alive ping: ${res.statusCode}`);
      }).on('error', (err) => {
        console.error('Keep-alive ping failed:', err.message);
      });
    }, 5 * 60 * 1000); // Every 5 minutes
    
    console.log('Keep-alive system started (pings every 5 minutes)');
  }
});

client.once(Events.ClientReady, async () => {
  console.log(`Logged in as ${client.user.tag}`);
  try {
    const guild = await client.guilds.fetch(process.env.GUILD_ID);
    
    const setupCommand = new SlashCommandBuilder()
      .setName('setup')
      .setDescription('Post the ticket panel in a selected channel')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addChannelOption((option) => option
        .setName('channel')
        .setDescription('The channel where the ticket panel will be posted')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true));

    const setCategoryCommand = new SlashCommandBuilder()
      .setName('setcategory')
      .setDescription('Set the category where ticket channels will be created')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addChannelOption((option) => option
        .setName('category')
        .setDescription('The category for ticket channels')
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(true));

    const setStatusChannelCommand = new SlashCommandBuilder()
      .setName('setstatuschannel')
      .setDescription('Set the channel to display order status updates')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addChannelOption((option) => option
        .setName('channel')
        .setDescription('The channel for status updates')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true));

    await guild.commands.set([
      setupCommand.toJSON(), 
      setCategoryCommand.toJSON(),
      setStatusChannelCommand.toJSON(),
    ]);
    console.log('Slash commands registered: /setup, /setcategory, /setstatuschannel');
  } catch (err) {
    console.error('Could not register commands. Check GUILD_ID and that the bot is in the server.', err);
  }
});

client.on(Events.InteractionCreate, (interaction) => handleInteraction(interaction, client));

client.on(Events.ShardConnecting, (shardId) => {
  console.log(`Connecting to Discord gateway (shard ${shardId})...`);
});

client.on(Events.ShardReady, (shardId) => {
  console.log(`Discord gateway connected (shard ${shardId}).`);
});

client.on(Events.ShardDisconnect, (closeEvent, shardId) => {
  console.error(`Discord gateway disconnected (shard ${shardId}, code ${closeEvent.code}).`);
});

client.on(Events.ShardError, (error, shardId) => {
  console.error(`❌ Discord gateway error (shard ${shardId}):`, error);
});

client.on(Events.Error, (error) => {
  console.error(`❌ Client error:`, error);
});

client.on(Events.Warn, (warning) => {
  console.warn(`⚠️ Warning:`, warning);
});

if (!process.env.TOKEN) {
  console.error('TOKEN is missing. Set it in the Render service Environment settings.');
  process.exit(1);
} else {
  console.log('Connecting bot to Discord...');
  const tokenPrefix = process.env.TOKEN.substring(0, 30);
  console.log(`Token starts with: ${tokenPrefix}...`);
  console.log(`Token length: ${process.env.TOKEN.length} characters`);
  console.log(`Environment check: TOKEN=${process.env.TOKEN ? '✓' : '✗'}, GUILD_ID=${process.env.GUILD_ID ? '✓' : '✗'}`);
  
  // Validate token format
  const tokenParts = process.env.TOKEN.split('.');
  console.log(`Token structure: ${tokenParts.length} parts (should be 3)`);
  if (tokenParts.length !== 3) {
    console.error('❌ INVALID TOKEN FORMAT! Token must have 3 parts separated by dots.');
    console.error('Format should be: USERID.TIMESTAMP.SIGNATURE');
    process.exit(1);
  }
  
  console.log('Attempting login...');
  console.log('⏳ Calling client.login()...');
  
  const loginPromise = client.login(process.env.TOKEN);
  console.log('⏳ login() called, waiting for promise...');
  
  // Set a faster timeout to catch the issue
  const quickTimeout = setTimeout(() => {
    console.error('⚠️ No response from Discord API after 10 seconds');
    console.error('This usually means:');
    console.error('- The token was rejected by Discord (invalid/revoked)');
    console.error('- Network cannot reach Discord API (api.discord.com)');
    console.error('- Discord/Cloudflare is rate-limiting this server');
  }, 10000);
  
  loginPromise.then(() => {
    clearTimeout(quickTimeout);
    console.log('✅ login() promise resolved successfully');
  }).catch((error) => {
    clearTimeout(quickTimeout);
    console.error('❌ Discord login() promise rejected!');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code || 'N/A');
    console.error('HTTP status:', error.status || 'N/A');
    console.error('HTTP method:', error.method || 'N/A');
    console.error('HTTP path:', error.path || 'N/A');
    console.error('Request data:', error.requestData || 'N/A');
    
    if (error.code === 'TOKEN_INVALID') {
      console.error('');
      console.error('🔴 TOKEN IS INVALID OR REVOKED!');
      console.error('Go to https://discord.com/developers/applications');
      console.error('Select your bot → Bot → Reset Token');
      console.error('Copy the NEW token and update it in Render Environment settings');
    }
    
    console.error('Full error:', error);
    
    // If rate limited, wait before exiting to avoid rapid restarts
    if (error.status === 429 || error.code === 1015) {
      console.error('');
      console.error('🔴 RATE LIMITED BY DISCORD/CLOUDFLARE!');
      console.error('Waiting 60 seconds before exiting to avoid making it worse...');
      setTimeout(() => process.exit(1), 60000);
    } else {
      process.exit(1);
    }
  });
  
  // Add a timeout to detect if connection hangs
  setTimeout(() => {
    if (!client.isReady()) {
      console.error('⏱️ Bot failed to connect within 60 seconds.');
      console.error('');
      console.error('🔴 LIKELY CAUSE: Discord/Cloudflare Rate Limit (HTTP 429 / Error 1015)');
      console.error('Render\'s shared IPs may be temporarily blocked by Discord.');
      console.error('');
      console.error('Solutions:');
      console.error('1. Wait 30-60 minutes for rate limit to clear');
      console.error('2. Upgrade to Render paid plan (dedicated IP)');
      console.error('3. Use a different hosting provider');
      console.error('');
      console.error('Waiting 60 seconds before restart to reduce rate limit impact...');
      setTimeout(() => process.exit(1), 60000);
    }
  }, 60000);
}