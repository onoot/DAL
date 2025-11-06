export interface CreateTaskDTO {
  title: string;
  description?: string;
  dueDate?: string;
  status?: 'pending' | 'completed';
}