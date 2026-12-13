const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} = require('discord.js');

function buildSellerStatusMenu() {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('seller_status')
      .setPlaceholder('🔖 Change order status')
      .addOptions([
        {
          label: 'Processing',
          description: 'Order is being processed',
          value: 'processing',
          emoji: '⏳',
        },
        {
          label: 'Noted',
          description: 'Order confirmed/noted',
          value: 'noted',
          emoji: '📝',
        },
        {
          label: 'Completed',
          description: 'Order is done',
          value: 'completed',
          emoji: '✅',
        },
      ])
  );
}

module.exports = { buildSellerStatusMenu };
