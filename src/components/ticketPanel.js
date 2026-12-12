const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require('discord.js');

const ticketCategories = [
  { id: 'order', label: 'Order', emoji: String.fromCodePoint(0x1f6d2) },
  { id: 'others', label: 'Others', emoji: String.fromCodePoint(0x1f4cb) },
  { id: 'report', label: 'Report', emoji: String.fromCodePoint(0x1f6a8) },
];

function buildTicketPanel() {
  const embed = new EmbedBuilder()
    .setColor(0x9b3f72)
    .setTitle('Support Tickets')
    .setDescription([
      'Choose a category below to open a support ticket.',
      '',
      '**Please note**',
      '\u2022 Tickets may close after 8 hours of inactivity.',
      '\u2022 Open one ticket per issue.',
      '\u2022 Do not open a ticket just to ask whether staff are available.',
      '\u2022 Ghosting or abusing the ticket system may result in a ban.',
      '',
      '**Order** for placing or asking about an order',
      '**Report** to report an issue',
      '**Others** for other concerns or questions',
    ].join('\n'));

  const row = new ActionRowBuilder().addComponents(
    ticketCategories.map((category) => new ButtonBuilder()
      .setCustomId(`ticket_category:${category.id}`)
      .setLabel(category.label)
      .setEmoji(category.emoji)
      .setStyle(ButtonStyle.Secondary))
  );

  return { embeds: [embed], components: [row] };
}

function buildCloseTicketRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Danger)
  );
}

module.exports = { buildTicketPanel, buildCloseTicketRow, ticketCategories };