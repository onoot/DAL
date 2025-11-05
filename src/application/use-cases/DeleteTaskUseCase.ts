import { ITaskRepository } from '../../domain/repositories/ITaskRepository';

export class DeleteTaskUseCase {
  constructor(private taskRepo: ITaskRepository) {}

  async execute(id: number): Promise<boolean> {
    if (!id) {
      throw new Error('ID is required');
    }
    return this.taskRepo.delete(id);
  }
}