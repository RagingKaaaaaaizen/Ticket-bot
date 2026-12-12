require('dotenv').config();
const { createServer } = require('node:http');
const {
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  PermissionFlagsBits,
  SlashCommandBuilder,
} = require('discord.js');
const { handleInteraction } = require('./src/handlers/interactionCreate');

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

    await guild.commands.set([setupCommand.toJSON()]);
    console.log('Slash command /setup registered.');
  } catch (err) {
    console.error('Could not register /setup. Check GUILD_ID and that the bot is in the server.', err);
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
  
  console.log('Attempting login...');
  
  const loginPromise = client.login(process.env.TOKEN);
  
  loginPromise.then(() => {
    console.log('✅ login() promise resolved successfully');
  }).catch((error) => {
    console.error('❌ Discord login() promise rejected!');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code || 'N/A');
    console.error('HTTP status:', error.status || 'N/A');
    console.error('Request data:', error.requestData || 'N/A');
    console.error('Full error:', error);
    process.exit(1);
  });
  
  // Add a timeout to detect if connection hangs
  setTimeout(() => {
    if (!client.isReady()) {
      console.error('⏱️ Bot failed to connect within 30 seconds. Possible issues:');
      console.error('1. Invalid or expired TOKEN - regenerate at https://discord.com/developers/applications');
      console.error('2. Network/firewall blocking Discord gateway (wss://gateway.discord.gg)');
      console.error('3. Discord API issues');
      console.error('4. Token was revoked because it was exposed publicly');
      process.exit(1);
    }
  }, 30000);
}