import { Task, TaskStatus } from '../../../domain/entities/Task';
import { ITaskRepository } from '../../../domain/repositories/ITaskRepository';
import { TaskModel } from '../sequelize/models/TaskModel';

export class TaskRepositoryImpl implements ITaskRepository {
  constructor(private db: any) {}

  async findById(id: number): Promise<Task | null> {
    console.log(`🔍 Repository: Looking for task with ID: ${id}`);
    
    const taskModel = await TaskModel.findByPk(id);
    
    if (!taskModel) {
      console.log(`🔍 Repository: Task ${id} not found`);
      return null;
    }

    console.log(`🔍 Repository: Found task:`, taskModel.toJSON());
    
    return this.toDomain(taskModel);
  }

  async save(task: Task): Promise<Task> {
    console.log('💾 Repository: Saving task:', {
      id: task.id,
      title: task.title,
      description: task.description,
      dueDate: task.dueDate,
      status: task.status
    });

    let taskModel;
    
    if (task.id && task.id > 0) {
      taskModel = await TaskModel.findByPk(task.id);
      if (!taskModel) {
        throw new Error(`Task with id ${task.id} not found`);
      }
      
      taskModel.title = task.title;
      taskModel.description = task.description;
      taskModel.dueDate = task.dueDate;
      taskModel.status = task.status;
    } else {
      taskModel = TaskModel.build({
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
        status: task.status
      });
    }

    const savedModel = await taskModel.save();
    console.log('💾 Repository: Task saved with ID:', savedModel.id);
    
    return this.toDomain(savedModel);
  }

  async findAll(status?: string): Promise<Task[]> {
    const where = status ? { status } : {};
    const taskModels = await TaskModel.findAll({ where });
    
    return taskModels.map((model: any) => this.toDomain(model));
  }

  async delete(id: number): Promise<boolean> {
    const deletedCount = await TaskModel.destroy({ where: { id } });
    return deletedCount > 0;
  }

  async create(taskData: {
    title: string;
    description?: string;
    dueDate?: Date;
    status?: TaskStatus;
  }): Promise<Task> {
    console.log('💾 Repository: Creating task with data:', taskData);

    const taskModel = TaskModel.build({
      title: taskData.title,
      description: taskData.description || null,
      dueDate: taskData.dueDate || null,
      status: taskData.status || 'pending'
    });

    const savedModel = await taskModel.save();
    console.log('💾 Repository: Task created with ID:', savedModel.id);
    
    return this.toDomain(savedModel);
  }

  async update(id: number, updates: {
    title?: string;
    description?: string | null;
    dueDate?: Date | null;
    status?: TaskStatus;
  }): Promise<Task | null> {
    console.log(`💾 Repository: Updating task ${id} with:`, updates);

    const taskModel = await TaskModel.findByPk(id);
    if (!taskModel) {
      console.log(`💾 Repository: Task ${id} not found for update`);
      return null;
    }

    if (updates.title !== undefined) taskModel.title = updates.title;
    if (updates.description !== undefined) taskModel.description = updates.description;
    if (updates.dueDate !== undefined) taskModel.dueDate = updates.dueDate;
    if (updates.status !== undefined) taskModel.status = updates.status;

    const updatedModel = await taskModel.save();
    console.log(`💾 Repository: Task ${id} updated`);
    
    return this.toDomain(updatedModel);
  }

  private toDomain(model: any): Task {
    return new Task(
      model.id,
      model.title,
      model.description,
      model.dueDate,
      model.status as 'pending' | 'completed',
      model.createdAt,
      model.updatedAt
    );
  }
}