import { TaskStatus } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class GetTasksUseCase {
  constructor(private taskRepo: ITaskRepository) {}

  async execute(status?: TaskStatus): Promise<ReturnType<ITaskRepository['findAll']>> {
    return this.taskRepo.findAll(status);
  }
}