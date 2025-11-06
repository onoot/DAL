import { DataTypes, Model, Sequelize } from 'sequelize';

export class TaskModel extends Model {
  declare id: number;
  declare title: string;
  declare description: string | null;
  declare dueDate: Date | null;
  declare status: string;
  declare createdAt: Date;
  declare updatedAt: Date;

  static initModel(sequelize: Sequelize) {
    TaskModel.init({
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 255]
        }
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
          len: [0, 1000]
        }
      },
      dueDate: {
        type: DataTypes.DATE,
        allowNull: true
      },
      status: {
        type: DataTypes.STRING,
        defaultValue: 'pending',
        allowNull: false,
        validate: {
          isIn: [['pending', 'completed']]
        }
      }
    }, {
      sequelize,
      modelName: 'Task',
      tableName: 'tasks',
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt'
    });

    return TaskModel;
  }
}