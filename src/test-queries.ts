import 'reflect-metadata';
import { AppDataSource } from './data-source';
import {
  getTasksByProject,
  countTasksByStatus,
  getUsersWithTaskCounts,
  getTasksByTag,
  getOverdueTasks,
  getTopUsersByCompleted,
  getProjectsWithNoTasks,
  getAverageTagsPerTask,
  getCommentsPerTask,
  getProjectMembers
} from './queries';

async function main(): Promise<void> {
  await AppDataSource.initialize();

  try {
    console.log('\nQ1 - Tasks by Project 1');
    console.table(await getTasksByProject(1));

    console.log('\nQ2 - Tasks by Status');
    console.table(await countTasksByStatus());

    console.log('\nQ3 - Users with Task Counts');
    console.table(await getUsersWithTaskCounts());

    console.log('\nQ4 - Backend Tasks');
    console.table(await getTasksByTag('backend'));

    console.log('\nQ5 - Overdue Tasks');
    const overdueTasks = await getOverdueTasks();

    console.table(
      overdueTasks.map(task => ({
        id: task.id,
        title: task.title,
        dueDate: task.dueDate,
        status: task.status,
        assignee: task.assignee?.name ?? null
      }))
    );

    console.log('\nQ6 - Top 3 Completed Users');
    console.table(await getTopUsersByCompleted(3));

    console.log('\nQ7 - Projects with No Tasks');
    console.table(await getProjectsWithNoTasks());

    console.log('\nQ8 - Average Tags per Task');
    console.log(await getAverageTagsPerTask());

    console.log('\nQ9 - Comments per Task');
    console.table(await getCommentsPerTask());

    console.log('\nQ10 - Project Members');
    console.table(await getProjectMembers());
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
