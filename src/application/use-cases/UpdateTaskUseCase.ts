import { Task, TaskStatus } from '../../domain/entities/Task';
import { DueDate } from '../../domain/value-objects/DueDate';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';
import { INotificationService } from '../../domain/services/INotificationService';

export interface UpdateTaskDTO {
  title?: string;
  description?: string | null;
  dueDate?: string | null;
  status?: TaskStatus;
}

export class UpdateTaskUseCase {
  constructor(
    private taskRepo: ITaskRepository,
    private notificationService: INotificationService
  ) {}

  async execute(id: number, updates: UpdateTaskDTO): Promise<Task | null> {
    if (!id || id <= 0) {
      throw new Error('Valid ID is required');
    }

    const existingTask = await this.taskRepo.findById(id);
    if (!existingTask) {
      return null;
    }

    const updateData: Partial<Task> = {};

    if (updates.title !== undefined) {
      if (!updates.title.trim()) {
        throw new Error('Title cannot be empty');
      }
      updateData.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      updateData.description = updates.description ? updates.description.trim() : null;
    }

    if (updates.dueDate !== undefined) {
      if (updates.dueDate === null) {
        updateData.dueDate = null;
      } else if (updates.dueDate) {
        try {
          const dueDateVO = new DueDate(updates.dueDate);
          updateData.dueDate = dueDateVO.getValue();
        } catch (error) {
          throw new Error('Invalid dueDate format. Use ISO 8601.');
        }
      }
    }

    if (updates.status !== undefined) {
      updateData.status = updates.status;
    }

    const updatedTask = await this.taskRepo.update(id, updateData);
    
    if (updatedTask && updatedTask.isDueSoon()) {
      await this.notificationService.enqueueDueTaskNotification(updatedTask).catch(error => {
        console.error('Failed to enqueue notification:', error);
      });
    }

    return updatedTask;
  }
}