import { Task, TaskStatus } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class GetTasksUseCase {
  constructor(private taskRepo: ITaskRepository) {}

  async execute(status?: TaskStatus): Promise<Task[]> {
    return await this.taskRepo.findAll(status);
  }
}