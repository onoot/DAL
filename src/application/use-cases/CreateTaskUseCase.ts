import { Task } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';
import { INotificationService } from '../../domain/services/INotificationService';

export class CreateTaskUseCase {
  constructor(
    private taskRepository: ITaskRepository,
    private notificationService: INotificationService
  ) {}

  async execute(taskData: {
    title: string;
    description?: string;
    dueDate?: string;
    status?: 'pending' | 'completed';
  }): Promise<Task> {
    console.log('🎯 CreateTaskUseCase: Creating task with data:', taskData);

    const task = new Task(
      0, 
      taskData.title,
      taskData.description || null,
      taskData.dueDate ? new Date(taskData.dueDate) : null,
      taskData.status || 'pending',
      new Date(), 
      new Date()  
    );

    console.log('🎯 CreateTaskUseCase: Domain task created:', {
      id: task.id,
      title: task.title,
      status: task.status
    });

    const savedTask = await this.taskRepository.save(task);
    
    console.log('🎯 CreateTaskUseCase: Task saved with ID:', savedTask.id);

    if (savedTask.isDueSoon()) {
      console.log('🎯 CreateTaskUseCase: Task is due soon, enqueuing notification');
      await this.notificationService.enqueueDueTaskNotification(savedTask);
    }
    
    return savedTask;
  }
}