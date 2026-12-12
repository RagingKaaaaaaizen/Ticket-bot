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

createServer((request, response) => {
  if (request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/plain' });
    return response.end('Discord ticket bot is running.');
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

client.login(process.env.TOKEN);