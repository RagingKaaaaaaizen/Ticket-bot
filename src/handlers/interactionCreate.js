const { MessageFlags } = require('discord.js');
const { buildTicketPanel, ticketCategories } = require('../components/ticketPanel');
const { buildTicketModal, readTicketAnswers } = require('../components/ticketModal');
const { findOpenTicket, createTicket, closeTicket, setTicketCategoryId } = require('../services/ticketService');

async function handleInteraction(interaction, client) {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === 'setup') {
      const channel = interaction.options.getChannel('channel', true);
      const category = interaction.options.getChannel('category', true);
      
      // Store the category ID for this guild
      setTicketCategoryId(interaction.guild.id, category.id);
      
      await channel.send(buildTicketPanel());
      return interaction.reply({
        content: `Ticket panel posted in ${channel}. Tickets will be created in ${category}.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (interaction.isButton() && interaction.customId.startsWith('ticket_category:')) {
      const category = interaction.customId.split(':')[1];
      if (!ticketCategories.some((item) => item.id === category)) return;

      const existing = findOpenTicket(interaction.guild, interaction.user.id);
      if (existing) {
        return interaction.reply({
          content: `You already have an open ticket: ${existing}`,
          flags: MessageFlags.Ephemeral,
        });
      }

      return interaction.showModal(buildTicketModal(category));
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('ticket_modal:')) {
      const category = interaction.customId.split(':')[1];
      if (!ticketCategories.some((item) => item.id === category)) return;

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      return createTicket(interaction, client, category, readTicketAnswers(interaction, category));
    }

    if (interaction.isButton() && interaction.customId === 'close_ticket') {
      return closeTicket(interaction);
    }
  } catch (error) {
    console.error('Ticket interaction failed:', error);
    const reply = { content: 'Something went wrong while handling this ticket. Please contact staff.' };
    if (interaction.deferred || interaction.replied) return interaction.followUp({ ...reply, flags: MessageFlags.Ephemeral });
    return interaction.reply({ ...reply, flags: MessageFlags.Ephemeral });
  }
}

module.exports = { handleInteraction };