import { createClient, RedisClientType } from 'redis';
import { INotificationService } from '../../domain/services/INotificationService';
import { Task } from '../../domain/entities/Task';

export class RedisNotificationService implements INotificationService {
  private redisClient: RedisClientType;

  constructor(redisUrl: string) {
    this.redisClient = createClient({
      url: redisUrl
    });

    this.redisClient.on('error', (err) => console.error('Redis Client Error', err));
    
    this.redisClient.connect().catch(console.error);
  }

  async enqueueDueTaskNotification(task: Task): Promise<void> {
    try {
      console.log(`Enqueuing notification for task ${task.id} with due date: ${task.dueDate}`);
      
      if (task.dueDate && task.isDueSoon()) {
        await this.redisClient.lPush('due_tasks_queue', JSON.stringify({
          taskId: task.id,
          title: task.title,
          dueDate: task.dueDate.toISOString(),
          timestamp: new Date().toISOString()
        }));
        console.log(`Successfully enqueued notification for task ${task.id}`);
      } else {
        console.log(`Task ${task.id} is not due soon, skipping notification`);
      }
    } catch (error) {
      console.error('Failed to enqueue notification:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    await this.redisClient.quit();
  }
}