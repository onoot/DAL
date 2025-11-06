import { Task } from '../../domain/entities/Task';
import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class GetTaskByIdUseCase {
  constructor(private taskRepo: ITaskRepository) {}

  async execute(id: number): Promise<Task | null> {
    if (!id || id <= 0) {
      throw new Error('Valid ID is required');
    }
    
    return await this.taskRepo.findById(id);
  }
}