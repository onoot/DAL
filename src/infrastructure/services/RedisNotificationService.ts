import { createClient, RedisClientType } from 'redis';
import { INotificationService } from '../../domain/services/INotificationService';
import { Task } from '../../domain/entities/Task';
import { pino } from 'pino';

const logger = pino({ name: 'notification-service' });

export class RedisNotificationService implements INotificationService {
  private client: RedisClientType;

  constructor(redisUrl: string) {
    this.client = createClient({ url: redisUrl });
    this.client.connect().catch(console.error);
  }

  async enqueueDueTaskNotification(task: Task): Promise<void> {
    const payload = JSON.stringify({
      taskId: task.id,
      title: task.title,
      dueDate: task.dueDate
    });
    await this.client.lPush('due_tasks_queue', payload);
    logger.info({ taskId: task.id }, 'Enqueued due task notification');
  }
}