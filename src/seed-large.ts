import 'reflect-metadata';
import { AppDataSource } from './data-source';
import { User } from './entities/User';
import { Project } from './entities/Project';
import { Task, TaskStatus } from './entities/Task';
import { Tag } from './entities/Tag';

const LARGE_TASK_COUNT = 500;
const TITLE_PREFIX = 'X1 Large Task';

async function seedLargeTasks(): Promise<void> {
  await AppDataSource.initialize();

  try {
    await AppDataSource.transaction(async manager => {
      const userRepository = manager.getRepository(User);
      const projectRepository = manager.getRepository(Project);
      const taskRepository = manager.getRepository(Task);
      const tagRepository = manager.getRepository(Tag);

      const users = await userRepository.find({
        order: {
          id: 'ASC'
        }
      });

      const projects = await projectRepository.find({
        order: {
          id: 'ASC'
        }
      });

      const tags = await tagRepository.find({
        order: {
          id: 'ASC'
        }
      });

      if (users.length === 0) {
        throw new Error(
          'No users found. Run the normal seed first.'
        );
      }

      if (projects.length === 0) {
        throw new Error(
          'No projects found. Run the normal seed first.'
        );
      }

      if (tags.length === 0) {
        throw new Error(
          'No tags found. Run the normal seed first.'
        );
      }

      const existingTasks = await taskRepository
        .createQueryBuilder('task')
        .where('task.title LIKE :prefix', {
          prefix: `${TITLE_PREFIX} %`
        })
        .getMany();

      const existingTitles = new Set(
        existingTasks.map(task => task.title)
      );

      const tasksToCreate: Task[] = [];

      for (let i = 1; i <= LARGE_TASK_COUNT; i++) {
        const title = `${TITLE_PREFIX} ${String(i).padStart(3, '0')}`;

        if (existingTitles.has(title)) {
          continue;
        }

        const project =
          projects[(i - 1) % projects.length];

        const assignee =
          users[(i - 1) % users.length];

        const task = taskRepository.create({
          title,
          description:
            `Large-seed challenge task ${i} for X1.`,
          status:
            i % 3 === 0
              ? TaskStatus.DONE
              : i % 3 === 1
                ? TaskStatus.TODO
                : TaskStatus.IN_PROGRESS,
          priority: (i % 5) + 1,
          project,
          projectId: project.id,
          assignee,
          assigneeId: assignee.id,
          dueDate:
            `2026-${String((i % 12) + 1).padStart(2, '0')}-${String(
              (i % 28) + 1
            ).padStart(2, '0')}`,
          tags: [
            tags[(i - 1) % tags.length],
            tags[i % tags.length]
          ]
        });

        tasksToCreate.push(task);
      }

      if (tasksToCreate.length > 0) {
        await taskRepository.save(tasksToCreate);
      }

      const totalLargeTasks = await taskRepository
        .createQueryBuilder('task')
        .where('task.title LIKE :prefix', {
          prefix: `${TITLE_PREFIX} %`
        })
        .getCount();

      console.log(
        `X1 large seed ready: ${totalLargeTasks} challenge tasks.`
      );

      console.log(
        `Total tasks in database: ${await taskRepository.count()}`
      );
    });

    console.log('Large seed completed successfully.');
  } catch (error) {
    console.error('Large seed failed.');
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

seedLargeTasks().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
