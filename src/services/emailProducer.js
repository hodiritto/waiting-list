const amqp = require('amqplib');
const logger = require('../lib/logger');

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const QUEUE_NAME = process.env.RABBITMQ_EMAIL_QUEUE || 'email_queue';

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

    logger.info(
      {
        queue: QUEUE_NAME,
        to: payload.to,
        template: payload.template,
        subject: payload.subject
      },
      'Queued email task'
    );
    
    await channel.close();
  } catch (error) {
    logger.error({ err: error, queue: QUEUE_NAME }, 'Failed to queue email task');
    throw error;
  } finally {
    if (connection) await connection.close();
  }
}

module.exports = { sendEmailTask };
