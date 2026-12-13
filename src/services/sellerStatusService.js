const { MessageFlags } = require('discord.js');
const { updateStatusChannel } = require('./statusChannelService');

const statusEmojis = {
  processing: '⏳',
  noted: '📝',
  completed: '✅',
};

const statusLabels = {
  processing: 'Processing',
  noted: 'Noted',
  completed: 'Completed',
};

async function handleSellerStatusChange(interaction) {
  const sellerRoleId = process.env.SELLER_ROLE_ID;
  
  // Check if user has seller role
  if (!sellerRoleId || !interaction.member.roles.cache.has(sellerRoleId)) {
    return interaction.reply({
      content: '❌ Only sellers can change the order status.',
      flags: MessageFlags.Ephemeral,
    });
  }

  // Check if this is a ticket channel
  if (!interaction.channel.topic || !interaction.channel.topic.startsWith('ticket-owner:')) {
    return interaction.reply({
      content: '❌ This command can only be used in ticket channels.',
      flags: MessageFlags.Ephemeral,
    });
  }

  const status = interaction.values[0];
  const emoji = statusEmojis[status];
  const label = statusLabels[status];

  // Extract customer ID from topic
  const customerId = interaction.channel.topic.replace('ticket-owner:', '');
  const customer = await interaction.guild.members.fetch(customerId).catch(() => null);

  // Send status update message
  await interaction.reply({
    content: `${emoji} **Status updated:** ${label}`,
  });

  // Update channel name to reflect status
  const currentName = interaction.channel.name;
  const baseChannelName = currentName.replace(/-(processing|noted|completed|pending)$/, '');
  const newChannelName = `${baseChannelName}-${status}`;

  try {
    await interaction.channel.setName(newChannelName);
  } catch (error) {
    console.error('Failed to update channel name:', error);
  }

  // Update status channel
  if (customer) {
    // Try to get order details from the channel (first message embed)
    const messages = await interaction.channel.messages.fetch({ limit: 10 });
    const firstMessage = messages.last();
    let orderDetails = 'No details available';
    
    if (firstMessage?.embeds?.[0]?.fields) {
      orderDetails = firstMessage.embeds[0].fields
        .map(field => `**${field.name}:** ${field.value}`)
        .join('\n');
    }

    const orderInfo = {
      customerId: customer.id,
      customerName: customer.user.username,
      orderDetails,
      status,
      createdAt: interaction.channel.createdTimestamp,
      updatedAt: Date.now(),
    };

    await updateStatusChannel(interaction.guild, interaction.channel, orderInfo);
  }
}

module.exports = { handleSellerStatusChange };
