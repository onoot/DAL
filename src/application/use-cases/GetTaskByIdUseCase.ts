import { Task } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class GetTaskByIdUseCase {
  constructor(private taskRepo: ITaskRepository) {}

  async execute(id: string): Promise<Task | null> {
    if (!id) {
      throw new Error('ID is required');
    }
    return this.taskRepo.findById(id);
  }
}