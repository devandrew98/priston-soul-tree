// Registers the slash commands (/boss, /fury, /venge) with Discord. Run once, and again only if this list changes.
//
//   $env:DISCORD_APP_ID="..."; $env:DISCORD_BOT_TOKEN="..."; node scripts/discord/register-commands.mjs
//
// The token is a password: pass it only through the environment, never write it in a file.

const appId = process.env.DISCORD_APP_ID;
const token = process.env.DISCORD_BOT_TOKEN;
if (!appId || !token) {
  console.error('Set DISCORD_APP_ID and DISCORD_BOT_TOKEN first.');
  process.exit(1);
}

const choice = (name, value) => ({ name, value });
const commands = [
  {
    name: 'boss',
    description: 'Mostra os próximos bosses do PristonTale EU (ou o próximo de um boss específico)',
    options: [{
      type: 3, name: 'nome', description: 'Um boss específico (opcional)',
      choices: [
        choice('Valento', 'valento'), choice('Kelvezu', 'kelvezu'), choice('Gorgoniac', 'gorgoniac'), choice('Draxos', 'draxos'),
        choice('Eadric / Vault', 'eadric'), choice('Dayane', 'dayane'), choice('Blood Prince', 'bloody-king'), choice('Devil Shy', 'devil-shy'),
        choice('Primal Golem', 'primal-golem'), choice('Deius', 'deius'), choice('Mokova', 'mokova'), choice('Tulla', 'tulla'),
        choice('Greedy', 'greedy'), choice('Aragonian', 'aragonian'), choice('Yagditha', 'yagditha'), choice('Ignis', 'ignis'),
      ],
    }],
  },
  {
    name: 'fury',
    description: 'Mostra os próximos Furys (ou os próximos de uma faixa de level)',
    options: [{
      type: 3, name: 'nivel', description: 'Faixa de level (opcional)',
      choices: [choice('Level 70–88', 'fury-70-88'), choice('Level 89–103', 'fury-89-103'), choice('Level 104+', 'fury-104')],
    }],
  },
  { name: 'venge', description: 'Mostra os próximos Vengeful Saint e os mapas onde aparecem' },
];

const res = await fetch(`https://discord.com/api/v10/applications/${appId}/commands`, {
  method: 'PUT',
  headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(commands),
});
console.log(res.status, res.ok ? 'Commands registered.' : await res.text());
process.exit(res.ok ? 0 : 1);
