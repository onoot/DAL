import { Task } from '../../domain/entities/Task';
import { DueDate } from '../../domain/value-objects/DueDate';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';
import { INotificationService } from '../../domain/services/INotificationService';
import { CreateTaskDTO } from '../dto/CreateTaskDTO';

export class CreateTaskUseCase {
  constructor(
    private taskRepo: ITaskRepository,
    private notificationService: INotificationService
  ) {}

  async execute(data: CreateTaskDTO): Promise<Task> {
    const dueDateVO = data.dueDate ? new DueDate(data.dueDate) : null;
    const dueDate = dueDateVO?.getValue() ?? null;

    const taskData = {
      title: data.title,
      description: data.description|| null,
      dueDate,
      status: 'pending' as const,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    if (!taskData.title) {
      throw new Error('Title is required');
    }

    const task = await this.taskRepo.create(taskData);
    
    if (task.isDueSoon()) {
      await this.notificationService.enqueueDueTaskNotification(task).catch(console.error);
    }

    return task;
  }
}