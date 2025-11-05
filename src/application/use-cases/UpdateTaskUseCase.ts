import { Task } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';
import { INotificationService } from '../../domain/services/INotificationService';

export class UpdateTaskUseCase {
  constructor(
    private taskRepo: ITaskRepository,
    private notificationService: INotificationService
  ) {}

  async execute(id: number, updates: Partial<{
    title?: string;
    description?: string | null;
    dueDate?: string | null; 
    status?: Task['status'];
  }>): Promise<Task | null> {
    const existing = await this.taskRepo.findById(id);
    if (!existing) return null;

    let dueDate: Date | null = existing.dueDate;
    if (updates.dueDate !== undefined) {
      if (updates.dueDate === null) {
        dueDate = null;
      } else {
        const date = new Date(updates.dueDate);
        if (isNaN(date.getTime())) {
          throw new Error('Invalid dueDate format. Use ISO 8601.');
        }
        dueDate = date;
      }
    }

    const allowedUpdates = {
      title: updates.title?.trim() || existing.title,
      description: updates.description === null ? null : updates.description?.trim() ?? existing.description,
      dueDate,
      status: updates.status ?? existing.status,
      updatedAt: new Date()
    };

    const updatedTask = await this.taskRepo.update(id, allowedUpdates);
    
    if (updatedTask && updatedTask.isDueSoon()) {
      this.notificationService.enqueueDueTaskNotification(updatedTask).catch(console.error);
    }

    return updatedTask;
  }
}