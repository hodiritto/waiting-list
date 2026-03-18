const amqp = require('amqplib');

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const QUEUE_NAME = 'email_queue';

async function sendEmailTask(payload) {
  let connection;
  try {
    connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();
    
    await channel.assertQueue(QUEUE_NAME, { durable: true });
    
    const message = JSON.stringify(payload);
    channel.sendToQueue(QUEUE_NAME, Buffer.from(message), {
      persistent: true,
    });

    console.log(`[EmailProducer] Sent task to ${payload.to}`);
    
    await channel.close();
  } catch (error) {
    console.error('[EmailProducer] Error:', error);
  } finally {
    if (connection) await connection.close();
  }
}

module.exports = { sendEmailTask };
