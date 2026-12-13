const {
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
} = require('discord.js');
const { buildCloseTicketRow } = require('../components/ticketPanel');
const { buildSellerStatusMenu } = require('../components/sellerStatus');
const { categoryLabels } = require('../components/ticketModal');
const { updateStatusChannel } = require('./statusChannelService');

// Store category IDs per guild (in-memory)
// For production, consider using a database
const guildTicketCategories = new Map();

function setTicketCategoryId(guildId, categoryId) {
  guildTicketCategories.set(guildId, categoryId);
}

function getTicketCategoryId(guildId) {
  return guildTicketCategories.get(guildId) || process.env.CATEGORY_ID || null;
}

function findOpenTicket(guild, userId) {
  return guild.channels.cache.find((channel) =>
    channel.type === ChannelType.GuildText && channel.topic === `ticket-owner:${userId}`
  );
}

async function createTicket(interaction, client, category, answers) {
  const existing = findOpenTicket(interaction.guild, interaction.user.id);
  if (existing) {
    return interaction.editReply({ content: `You already have an open ticket: ${existing}` });
  }

  const channelName = `ticket-${category}-${interaction.user.username}`
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 90);

  const permissionOverwrites = [
    { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
    {
      id: interaction.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    {
      id: process.env.STAFF_ROLE_ID,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    {
      id: client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ManageChannels,
      ],
    },
  ];

  const ticketCategoryId = getTicketCategoryId(interaction.guild.id);

  const channel = await interaction.guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: ticketCategoryId,
    topic: `ticket-owner:${interaction.user.id}`,
    permissionOverwrites,
  });

  const detailsEmbed = new EmbedBuilder()
    .setColor(0x9b3f72)
    .setTitle(`${categoryLabels[category]} Ticket`)
    .setDescription(`Opened by ${interaction.user}`)
    .addFields(answers);

  // Build components based on ticket category
  const components = [buildCloseTicketRow()];
  
  // Add seller status menu only for order tickets
  if (category === 'order') {
    components.unshift(buildSellerStatusMenu());
  }

  await channel.send({
    content: `Hi ${interaction.user}, <@&${process.env.STAFF_ROLE_ID}> will help you shortly.`,
    embeds: [detailsEmbed],
    components,
  });

  // Post to status channel if this is an order ticket
  if (category === 'order') {
    const orderInfo = {
      customerId: interaction.user.id,
      customerName: interaction.user.username,
      orderDetails: answers.map(field => `**${field.name}:** ${field.value}`).join('\n'),
      status: 'pending',
      createdAt: Date.now(),
    };
    
    await updateStatusChannel(interaction.guild, channel, orderInfo);
  }

  return interaction.editReply({ content: `Your ticket is ready: ${channel}` });
}

async function closeTicket(interaction) {
  const isOwner = interaction.channel.topic === `ticket-owner:${interaction.user.id}`;
  const isStaff = interaction.member.roles.cache.has(process.env.STAFF_ROLE_ID);

  if (!isOwner && !isStaff) {
    return interaction.reply({
      content: 'Only the ticket owner or staff can close this ticket.',
      flags: MessageFlags.Ephemeral,
    });
  }

  // Update status channel to show ticket is closed
  const customerId = interaction.channel.topic.replace('ticket-owner:', '');
  const customer = await interaction.guild.members.fetch(customerId).catch(() => null);
  
  if (customer) {
    // Get order details from the channel
    const messages = await interaction.channel.messages.fetch({ limit: 10 });
    const firstMessage = messages.last();
    let orderDetails = 'No details available';
    
    if (firstMessage?.embeds?.[0]?.fields) {
      orderDetails = firstMessage.embeds[0].fields
        .map(field => `**${field.name}:** ${field.value}`)
        .join('\n');
    }

    // Check current status from channel name
    const channelName = interaction.channel.name;
    let currentStatus = 'pending';
    if (channelName.includes('-processing')) currentStatus = 'processing';
    else if (channelName.includes('-noted')) currentStatus = 'noted';
    else if (channelName.includes('-completed')) currentStatus = 'completed';

    const orderInfo = {
      customerId: customer.id,
      customerName: customer.user.username,
      orderDetails,
      status: currentStatus,
      createdAt: interaction.channel.createdTimestamp,
      updatedAt: Date.now(),
      closedAt: Date.now(),
      closedBy: interaction.user.id,
    };

    await updateStatusChannel(interaction.guild, interaction.channel, orderInfo);
  }

  await interaction.reply({ content: 'Closing this ticket in 5 seconds...', flags: MessageFlags.Ephemeral });
  setTimeout(() => interaction.channel.delete().catch(console.error), 5000);
}

module.exports = { findOpenTicket, createTicket, closeTicket, setTicketCategoryId, getTicketCategoryId };