const { MessageFlags } = require('discord.js');
const { buildTicketPanel, ticketCategories } = require('../components/ticketPanel');
const { buildTicketModal, readTicketAnswers } = require('../components/ticketModal');
const { findOpenTicket, createTicket, closeTicket, setTicketCategoryId, getTicketCategoryId } = require('../services/ticketService');
const { handleSellerStatusChange } = require('../services/sellerStatusService');
const { setStatusChannelId } = require('../services/statusChannelService');

async function handleInteraction(interaction, client) {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === 'setup') {
      const channel = interaction.options.getChannel('channel', true);
      
      await channel.send(buildTicketPanel());
      return interaction.reply({
        content: `Ticket panel posted in ${channel}.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (interaction.isChatInputCommand() && interaction.commandName === 'setcategory') {
      const category = interaction.options.getChannel('category', true);
      
      // Store the category ID for this guild
      setTicketCategoryId(interaction.guild.id, category.id);
      
      return interaction.reply({
        content: `✅ Ticket category set to ${category}. All new tickets will be created there.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (interaction.isChatInputCommand() && interaction.commandName === 'setstatuschannel') {
      const channel = interaction.options.getChannel('channel', true);
      
      // Store the status channel ID for this guild
      setStatusChannelId(interaction.guild.id, channel.id);
      
      return interaction.reply({
        content: `✅ Status channel set to ${channel}. Order status updates will be posted there.`,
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

    if (interaction.isStringSelectMenu() && interaction.customId === 'seller_status') {
      return handleSellerStatusChange(interaction);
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