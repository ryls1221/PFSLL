const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// LISTA KLUBÓW
const clubs = [
    "Manchester City",
    "Arsenal",
    "Liverpool",
    "Chelsea",
    "Legia Warszawa",
    "Lech Poznań",
    "Śląsk Wrocław",
    "Pogoń Szczecin"
];

// PANEL PREZESA (2 PRZYCISKI)
function mainPanel() {
    const embed = new EmbedBuilder()
        .setTitle("Panel Prezesa")
        .setDescription("Wybierz jedną z opcji:");

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("freeagents").setLabel("Free Agent").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("removeplayer").setLabel("Usuń zawodnika").setStyle(ButtonStyle.Danger)
    );

    return { embeds: [embed], components: [row] };
}

// PANEL FREE AGENTÓW (dodawanie zawodnika)
function freeAgentPanel(members) {
    const embed = new EmbedBuilder()
        .setTitle("Free Agent")
        .setDescription("Wybierz zawodnika do dodania:");

    const row = new ActionRowBuilder();

    members.forEach(m => {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`add_${m.id}`)
                .setLabel(m.user.username)
                .setStyle(ButtonStyle.Success)
        );
    });

    return { embeds: [embed], components: [row] };
}

// PANEL ZAWODNIKÓW KLUBU (usuwanie zawodnika)
function clubPlayersPanel(members) {
    const embed = new EmbedBuilder()
        .setTitle("Zawodnicy klubu")
        .setDescription("Wybierz zawodnika do usunięcia:");

    const row = new ActionRowBuilder();

    members.forEach(m => {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`remove_${m.id}`)
                .setLabel(m.user.username)
                .setStyle(ButtonStyle.Danger)
        );
    });

    return { embeds: [embed], components: [row] };
}

client.on('interactionCreate', async interaction => {
    if (interaction.isChatInputCommand()) {
        if (interaction.commandName === "panelprezesa") {

            const member = interaction.member;

            // SPRAWDZANIE ROLI PREZESA
            const presidentRole = member.roles.cache.find(r => r.name.startsWith("Prezes | "));
            if (!presidentRole) {
                return interaction.reply({ content: "Nie masz uprawnień prezesa.", ephemeral: true });
            }

            await interaction.reply(mainPanel());
        }
    }

    if (!interaction.isButton()) return;

    const member = interaction.member;

    // SPRAWDZANIE ROLI PREZESA
    const presidentRole = member.roles.cache.find(r => r.name.startsWith("Prezes | "));
    if (!presidentRole) {
        return interaction.reply({ content: "Nie masz uprawnień prezesa.", ephemeral: true });
    }

    const clubName = presidentRole.name.replace("Prezes | ", "");
    const clubRoleName = `Zawodnik | ${clubName}`;
    const freeAgentRoleName = "Zweryfikowany | PFSSL";

    // FREE AGENT LIST (dodawanie zawodnika)
    if (interaction.customId === "freeagents") {
        const freeAgents = interaction.guild.members.cache.filter(m =>
            m.roles.cache.some(r => r.name === freeAgentRoleName)
        );

        return interaction.update(freeAgentPanel([...freeAgents.values()]));
    }

    // CLUB PLAYERS LIST (usuwanie zawodnika)
    if (interaction.customId === "removeplayer") {
        const players = interaction.guild.members.cache.filter(m =>
            m.roles.cache.some(r => r.name === clubRoleName)
        );

        return interaction.update(clubPlayersPanel([...players.values()]));
    }

    // ADD PLAYER
    if (interaction.customId.startsWith("add_")) {
        const userId = interaction.customId.replace("add_", "");
        const target = interaction.guild.members.cache.get(userId);

        await target.roles.remove(freeAgentRoleName);
        await target.roles.add(clubRoleName);

        return interaction.update({ content: `Dodano zawodnika do klubu ${clubName}.`, components: [] });
    }

    // REMOVE PLAYER
    if (interaction.customId.startsWith("remove_")) {
        const userId = interaction.customId.replace("remove_", "");
        const target = interaction.guild.members.cache.get(userId);

        await target.roles.remove(clubRoleName);
        await target.roles.add(freeAgentRoleName);

        return interaction.update({ content: `Usunięto zawodnika z klubu ${clubName}.`, components: [] });
    }
});

client.login(process.env.TOKEN);
