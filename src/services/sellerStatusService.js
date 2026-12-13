const { MessageFlags } = require('discord.js');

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

  // Send status update message
  await interaction.reply({
    content: `${emoji} **Status updated:** ${label}`,
  });

  // Update channel name to reflect status
  const currentName = interaction.channel.name;
  const baseChannelName = currentName.replace(/-(processing|noted|completed)$/, '');
  const newChannelName = `${baseChannelName}-${status}`;

  try {
    await interaction.channel.setName(newChannelName);
  } catch (error) {
    console.error('Failed to update channel name:', error);
    // Don't show error to user, status message was already sent
  }
}

module.exports = { handleSellerStatusChange };
