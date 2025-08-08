import { PrismaClient } from '../generated/prisma/client';
import { createAgent, AgentType } from '../server/agent';
import config from '../server/config/default';
import { sanitizeAndSortJSON } from '../server/utils'; // Keep this import

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  const agentTypesToSeed: AgentType[] = [
    'base',
    'forecast',
    'smart_forecast',
    'enhanced_smart_forecast',
  ];

  for (const agentType of agentTypesToSeed) {
    try {
      console.log(`Seeding agent: ${agentType}`);
      const agentInstance = await createAgent(agentType, config);
      const metadata = agentInstance.getMetadata();
      const description = "Seeded Agent with default config: " + metadata.description;
      const hyperparameters = sanitizeAndSortJSON(config);

      let existingAgent = await prisma.agent.findFirst({
        where: {
          name: metadata.name,
          hyperparameters: { equals: hyperparameters },
        },
      });

      if (!existingAgent){
        console.log(`Agent ${metadata.name} not found. Creating new agent...`);
        await prisma.agent.create({
          data: {
            name: metadata.name,
            description: description,
            hyperparameters: hyperparameters,
          },
        });
      }
      console.log(`Successfully seeded agent: ${metadata.name}`);
    } catch (error) {
      console.error(`Error seeding agent ${agentType}:`, error);
    }
  }

  console.log('Database seeding completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
