/*
  E2E симуляция webhook: подает фиктивные обновления в ConsultationBot.handleUpdate
  Запуск: npm run dev:ts scripts/e2e-webhook-sim.ts
*/
import '../src/index';
import ConsultationBot from '../src';

async function main() {
  const bot = new (ConsultationBot as any)();
  await bot.init();
  console.log('✅ Bot initialized for E2E simulation');

  const updates = [
    {
      update_id: 1,
      message: {
        message_id: 10,
        from: { id: 123, is_bot: false, first_name: 'Test', username: 'testuser' },
        chat: { id: 123, type: 'private' },
        date: Math.floor(Date.now() / 1000),
        text: '/start'
      }
    }
  ];

  for (const upd of updates) {
    console.log('➡️ Sending update:', JSON.stringify(upd));
    await (bot as any).handleUpdate(upd);
  }

  console.log('✅ E2E simulation finished');
}

main().catch((e) => {
  console.error('❌ E2E simulation error', e);
  process.exit(1);
});


