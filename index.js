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

client.on(Events.Debug, (message) => {
  if (
    message.includes('Preparing to connect to the gateway') ||
    message.includes('Fetched Gateway Information')
  ) {
    console.log(`Discord.js: ${message}`);
  }
});

createServer((request, response) => {
  if (request.url === '/' || request.url === '/health') {
    const ready = client.isReady();
    response.writeHead(ready ? 200 : 503, { 'Content-Type': 'application/json' });
    return response.end(JSON.stringify({ discord: ready ? 'connected' : 'disconnected' }));
  }

  response.writeHead(404);
  return response.end('Not found');
}).listen(Number(process.env.PORT) || 3000, '0.0.0.0');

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
  console.error(`Discord gateway error (shard ${shardId}):`, error);
});

if (!process.env.TOKEN) {
  console.error('TOKEN is missing. Set it in the Render service Environment settings.');
} else {
  console.log('Connecting bot to Discord...');
  client.login(process.env.TOKEN).catch((error) => {
    console.error('Discord login failed. Check the TOKEN value in Render Environment.', error);
  });
}