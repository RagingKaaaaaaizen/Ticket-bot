const { EmbedBuilder, ChannelType } = require('discord.js');

// Store status channel IDs per guild (in-memory)
const guildStatusChannels = new Map();

function setStatusChannelId(guildId, channelId) {
  guildStatusChannels.set(guildId, channelId);
}

function getStatusChannelId(guildId) {
  return guildStatusChannels.get(guildId);
}

async function updateStatusChannel(guild, ticketChannel, orderInfo) {
  const statusChannelId = getStatusChannelId(guild.id);
  if (!statusChannelId) return; // No status channel configured

  try {
    const statusChannel = await guild.channels.fetch(statusChannelId);
    if (!statusChannel || statusChannel.type !== ChannelType.GuildText) return;

    // Find existing message for this ticket
    const messages = await statusChannel.messages.fetch({ limit: 100 });
    const existingMessage = messages.find(msg => 
      msg.embeds[0]?.footer?.text === `Ticket: ${ticketChannel.id}`
    );

    const embed = createOrderEmbed(orderInfo, ticketChannel);

    if (existingMessage) {
      // Update existing message
      await existingMessage.edit({ embeds: [embed] });
    } else {
      // Create new message
      await statusChannel.send({ embeds: [embed] });
    }
  } catch (error) {
    console.error('Failed to update status channel:', error);
  }
}

function createOrderEmbed(orderInfo, ticketChannel) {
  const statusEmojis = {
    processing: '⏳',
    noted: '📝',
    completed: '✅',
    pending: '🔔',
  };

  const statusColors = {
    processing: 0xFFA500, // Orange
    noted: 0x3498DB,      // Blue
    completed: 0x2ECC71,  // Green
    pending: 0x95A5A6,    // Gray
  };

  const status = orderInfo.status || 'pending';
  const emoji = statusEmojis[status] || '📋';
  const color = statusColors[status] || 0x9b3f72;

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(`${emoji} Order for @${orderInfo.customerName}`)
    .setDescription(orderInfo.orderDetails || 'No details provided')
    .addFields([
      {
        name: '🏷️ Status',
        value: `\`${status.toUpperCase()}\``,
        inline: true,
      },
      {
        name: '👤 Customer',
        value: `<@${orderInfo.customerId}>`,
        inline: true,
      },
      {
        name: '📅 Created',
        value: `<t:${Math.floor(orderInfo.createdAt / 1000)}:R>`,
        inline: true,
      },
    ])
    .setFooter({ text: `Ticket: ${ticketChannel.id}` })
    .setTimestamp();

  if (orderInfo.updatedAt && !orderInfo.closedAt) {
    embed.addFields({
      name: '🔄 Last Updated',
      value: `<t:${Math.floor(orderInfo.updatedAt / 1000)}:R>`,
      inline: true,
    });
  }

  if (orderInfo.closedAt) {
    embed.addFields([
      {
        name: '🔒 Closed',
        value: `<t:${Math.floor(orderInfo.closedAt / 1000)}:R>`,
        inline: true,
      },
      {
        name: '👮 Closed By',
        value: `<@${orderInfo.closedBy}>`,
        inline: true,
      },
    ]);
    // Add a visual indicator that ticket is closed
    embed.setTitle(`${emoji} Order for @${orderInfo.customerName} (CLOSED)`);
  }

  return embed;
}

async function removeFromStatusChannel(guild, ticketChannelId) {
  const statusChannelId = getStatusChannelId(guild.id);
  if (!statusChannelId) return;

  try {
    const statusChannel = await guild.channels.fetch(statusChannelId);
    if (!statusChannel || statusChannel.type !== ChannelType.GuildText) return;

    const messages = await statusChannel.messages.fetch({ limit: 100 });
    const messageToDelete = messages.find(msg => 
      msg.embeds[0]?.footer?.text === `Ticket: ${ticketChannelId}`
    );

    if (messageToDelete) {
      await messageToDelete.delete();
    }
  } catch (error) {
    console.error('Failed to remove from status channel:', error);
  }
}

module.exports = { 
  setStatusChannelId, 
  getStatusChannelId, 
  updateStatusChannel,
  removeFromStatusChannel,
};
