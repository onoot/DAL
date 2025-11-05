import { Task } from '../entities/Task';

export interface INotificationService {
  enqueueDueTaskNotification(task: Task): Promise<void>;
}