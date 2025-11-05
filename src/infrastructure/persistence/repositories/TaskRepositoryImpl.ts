import { Sequelize } from 'sequelize';
import { Task, TaskStatus } from '../../../domain/entities/Task';
import { ITaskRepository, NewTaskData } from '../../../domain/repositories/ITaskRepository';
import { TaskModel } from '../sequelize/models/TaskModel';

export class TaskRepositoryImpl implements ITaskRepository {
  constructor(private sequelize: Sequelize) {
  }

  async create(data: NewTaskData): Promise<Task> {
    const model = await TaskModel.create(data as any);
    return this.modelToEntity(model);
  }

  async findById(id: number): Promise<Task | null> {
    const model = await TaskModel.findByPk(id);
    return model ? this.modelToEntity(model) : null;
  }

  async findAll(status?: TaskStatus): Promise<Task[]> {
    const where = status ? { status } : {};
    const models = await TaskModel.findAll({ where });
    return models.map(m => this.modelToEntity(m));
  }

  async update(id: number, updates: Partial<Task>): Promise<Task | null> {
    const [affectedCount, [updated]] = await TaskModel.update(
      { ...updates, updatedAt: new Date() },
      { where: { id }, returning: true }
    );
    return affectedCount > 0 ? this.modelToEntity(updated) : null;
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await TaskModel.destroy({ where: { id } });
    return deleted > 0;
  }

  private modelToEntity(model: any): Task {
    return new Task(
      model.id,
      model.title,
      model.description,
      model.dueDate,
      model.status as TaskStatus,
      model.createdAt,
      model.updatedAt
    );
  }
}