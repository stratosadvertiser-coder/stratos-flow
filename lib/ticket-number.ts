import { prisma } from './db';

export async function nextTicketNumber(): Promise<string> {
  const counter = await prisma.counter.upsert({
    where: { key: 'ticket' },
    update: { value: { increment: 1 } },
    create: { key: 'ticket', value: 1 }
  });
  return `TCK-${String(counter.value).padStart(5, '0')}`;
}
