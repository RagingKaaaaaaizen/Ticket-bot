const {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');

const modalFields = {
  order: [
    { id: 'order_type', label: 'Order type', style: TextInputStyle.Paragraph },
    { id: 'quantity', label: 'Quantity', style: TextInputStyle.Short },
  ],
  report: [
    { id: 'report_details', label: 'What would you like to report?', style: TextInputStyle.Paragraph },
    { id: 'report_evidence', label: 'Links or other evidence (optional)', style: TextInputStyle.Paragraph, required: false },
  ],
  others: [
    { id: 'request_details', label: 'How can we help?', style: TextInputStyle.Paragraph },
    { id: 'reference', label: 'Relevant details or links (optional)', style: TextInputStyle.Paragraph, required: false },
  ],
};

const categoryLabels = { order: 'Order', report: 'Report', others: 'Other' };

function buildTicketModal(category) {
  const fields = modalFields[category];
  if (!fields) throw new Error(`Unknown ticket category: ${category}`);

  const modal = new ModalBuilder()
    .setCustomId(`ticket_modal:${category}`)
    .setTitle(`Create ${categoryLabels[category]} Ticket`);

  modal.addComponents(fields.map((field) => {
    const input = new TextInputBuilder()
      .setCustomId(field.id)
      .setLabel(field.label)
      .setStyle(field.style)
      .setRequired(field.required !== false);

    if (field.style === TextInputStyle.Paragraph) input.setMaxLength(1000);
    return new ActionRowBuilder().addComponents(input);
  }));

  return modal;
}

function readTicketAnswers(interaction, category) {
  return modalFields[category].flatMap((field) => {
    const value = interaction.fields.getTextInputValue(field.id).trim();
    return value ? [{ name: field.label, value }] : [];
  });
}

module.exports = { buildTicketModal, readTicketAnswers, categoryLabels };