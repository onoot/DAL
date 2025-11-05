export type TaskStatus = 'pending' | 'completed';

export interface TaskProps {
  id: number; 
  title: string;
  description: string | null;
  dueDate: Date | null;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

export class Task implements TaskProps {
  constructor(
    public id: number,
    public title: string,
    public description: string | null,
    public dueDate: Date | null,
    public status: TaskStatus,
    public createdAt: Date,
    public updatedAt: Date
  ) {}

  isDueSoon(): boolean {
    if (!this.dueDate) return false;
    const now = new Date();
    const diffMs = this.dueDate.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    return diffHours > 0 && diffHours <= 24;
  }
}