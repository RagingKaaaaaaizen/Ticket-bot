# Discord Ticket Bot

A Discord bot for managing support tickets with order status tracking.

## Features

- **Multi-category tickets**: Order, Report, and Others
- **Seller status tracking**: Processing, Noted, Completed (for order tickets)
- **Role-based permissions**: Staff and Seller roles
- **Easy setup**: Slash commands for configuration

## Environment Variables

Required environment variables:

- `TOKEN` - Your Discord bot token
- `GUILD_ID` - Your Discord server ID
- `STAFF_ROLE_ID` - Role ID for staff members (can close tickets)
- `SELLER_ROLE_ID` - Role ID for sellers (can change order status)
- `CATEGORY_ID` - (Optional) Default category ID for tickets

## Commands

- `/setup channel:#channel` - Post the ticket panel in a channel
- `/setcategory category:Category` - Set where ticket channels are created
- `/setstatuschannel channel:#status` - Set the channel for order status tracking

## Setup Instructions

### For Fly.io:

1. Set environment secrets:
```bash
fly secrets set TOKEN=your_bot_token
fly secrets set GUILD_ID=your_guild_id
fly secrets set STAFF_ROLE_ID=your_staff_role_id
fly secrets set SELLER_ROLE_ID=your_seller_role_id
```

2. Deploy:
```bash
fly deploy
```

### For Render:

Add these environment variables in the Render dashboard:
- `TOKEN`
- `GUILD_ID`
- `STAFF_ROLE_ID`
- `SELLER_ROLE_ID`
- `CATEGORY_ID` (optional)

## How It Works

1. Admin runs `/setcategory` to set where tickets will be created
2. Admin runs `/setup` to post the ticket panel
3. Users click a category button to open a ticket
4. For order tickets, sellers can change status using the dropdown menu
5. Staff or ticket owner can close the ticket
