export class DueDate {
  private readonly value: Date;

  constructor(dateString: string | null) {
    if (!dateString) {
      this.value = null;
      return;
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      throw new Error('Invalid date format');
    }

    const now = new Date();
    if (date < now) {
      throw new Error('Due date cannot be in the past');
    }

    this.value = date;
  }

  getValue(): Date | null {
    return this.value;
  }
}