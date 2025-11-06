import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class DeleteTaskUseCase {
  constructor(private taskRepo: ITaskRepository) {}

  async execute(id: number): Promise<boolean> {
    if (!id || id <= 0) {
      throw new Error('Valid ID is required');
    }

    const existingTask = await this.taskRepo.findById(id);
    if (!existingTask) {
      return false;
    }

    return await this.taskRepo.delete(id);
  }
}