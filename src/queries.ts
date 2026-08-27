import { AppDataSource } from './data-source';
import { User } from './entities/User';
import { Project } from './entities/Project';
import { ProjectMember } from './entities/ProjectMember';
import { Task, TaskStatus } from './entities/Task';

export interface UserTaskCount {
  userId: number;
  name: string;
  taskCount: number;
}

export interface CompletedUserCount {
  userId: number;
  name: string;
  done: number;
}

export interface ProjectMemberResult {
  projectId: number;
  projectName: string;
  userId: number;
  userName: string;
  role: string;
}

export interface TaskCommentCount {
  taskId: number;
  title: string;
  commentCount: number;
}

interface StatusCountRow {
  status: string;
  task_count: string;
}

interface UserTaskCountRow {
  user_id: string;
  name: string;
  task_count: string;
}

interface CompletedUserCountRow {
  user_id: string;
  name: string;
  done_count: string;
}

interface TaskCommentCountRow {
  task_id: string;
  title: string;
  comment_count: string;
}

interface ProjectMemberRow {
  project_id: string;
  project_name: string;
  user_id: string;
  user_name: string;
  role: string;
}

interface AverageTagsRow {
  average_tags_per_task: string | null;
}

/**
 * Q1 — Get all tasks for a project.
 * Tasks are ordered by due date ascending with NULL due dates last.
 */
export async function getTasksByProject(
  projectId: number
): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  return taskRepository
    .createQueryBuilder('task')
    .where('task.project_id = :projectId', { projectId })
    .orderBy('task.due_date', 'ASC', 'NULLS LAST')
    .getMany();
}

/**
 * Q2 — Count tasks grouped by status.
 */
export async function countTasksByStatus(): Promise<
  { status: string; count: number }[]
> {
  const taskRepository = AppDataSource.getRepository(Task);

  const rows: StatusCountRow[] = await taskRepository
    .createQueryBuilder('task')
    .select('task.status', 'status')
    .addSelect('COUNT(*)', 'task_count')
    .groupBy('task.status')
    .orderBy('task.status', 'ASC')
    .getRawMany<StatusCountRow>();

  return rows.map(row => ({
    status: row.status,
    count: Number(row.task_count)
  }));
}

/**
 * Q3 — Get every user with their assigned task count.
 * Users with zero tasks are included.
 */
export async function getUsersWithTaskCounts(): Promise<UserTaskCount[]> {
  const userRepository = AppDataSource.getRepository(User);

  const rows: UserTaskCountRow[] = await userRepository
    .createQueryBuilder('user')
    .leftJoin('user.assignedTasks', 'task')
    .select('user.id', 'user_id')
    .addSelect('user.name', 'name')
    .addSelect('COUNT(task.id)', 'task_count')
    .groupBy('user.id')
    .addGroupBy('user.name')
    .orderBy('user.id', 'ASC')
    .getRawMany<UserTaskCountRow>();

  return rows.map(row => ({
    userId: Number(row.user_id),
    name: row.name,
    taskCount: Number(row.task_count)
  }));
}

/**
 * Q4 — Get tasks that have the specified tag.
 */
export async function getTasksByTag(
  tagName: string
): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  return taskRepository
    .createQueryBuilder('task')
    .innerJoinAndSelect('task.tags', 'tag')
    .where('tag.name = :tagName', { tagName })
    .orderBy('task.id', 'ASC')
    .getMany();
}

/**
 * Q5 — Get overdue tasks that are not completed.
 * The assignee relation is loaded.
 */
export async function getOverdueTasks(): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  return taskRepository
    .createQueryBuilder('task')
    .leftJoinAndSelect('task.assignee', 'assignee')
    .where('task.due_date < CURRENT_DATE')
    .andWhere('task.status <> :status', {
      status: TaskStatus.DONE
    })
    .orderBy('task.due_date', 'ASC')
    .getMany();
}

/**
 * Q6 — Get top users by number of completed tasks.
 */
export async function getTopUsersByCompleted(
  limit: number
): Promise<CompletedUserCount[]> {
  const userRepository = AppDataSource.getRepository(User);

  const rows: CompletedUserCountRow[] = await userRepository
    .createQueryBuilder('user')
    .innerJoin('user.assignedTasks', 'task')
    .where('task.status = :status', {
      status: TaskStatus.DONE
    })
    .select('user.id', 'user_id')
    .addSelect('user.name', 'name')
    .addSelect('COUNT(task.id)', 'done_count')
    .groupBy('user.id')
    .addGroupBy('user.name')
    .orderBy('done_count', 'DESC')
    .limit(limit)
    .getRawMany<CompletedUserCountRow>();

  return rows.map(row => ({
    userId: Number(row.user_id),
    name: row.name,
    done: Number(row.done_count)
  }));
}

/**
 * Q7 — Get projects that have no tasks.
 */
export async function getProjectsWithNoTasks(): Promise<Project[]> {
  const projectRepository = AppDataSource.getRepository(Project);

  return projectRepository
    .createQueryBuilder('project')
    .where(qb => {
      const subQuery = qb
        .subQuery()
        .select('1')
        .from(Task, 'task')
        .where('task.project_id = project.id')
        .getQuery();

      return `NOT EXISTS ${subQuery}`;
    })
    .orderBy('project.id', 'ASC')
    .getMany();
}

/**
 * Q8 — Calculate the average number of tags per task.
 * Tasks without tags are included in the denominator.
 */
export async function getAverageTagsPerTask(): Promise<number> {
  const taskRepository = AppDataSource.getRepository(Task);

  const result: AverageTagsRow | undefined =
    await taskRepository
      .createQueryBuilder('task')
      .leftJoin('task.tags', 'tag')
      .select(
        'COUNT(tag.id)::DECIMAL / NULLIF(COUNT(DISTINCT task.id), 0)',
        'average_tags_per_task'
      )
      .getRawOne<AverageTagsRow>();

  return Number(result?.average_tags_per_task ?? 0);
}

/**
 * Q9 — Get comment count for every task.
 * Tasks with zero comments are included.
 */
export async function getCommentsPerTask(): Promise<TaskCommentCount[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  const rows: TaskCommentCountRow[] = await taskRepository
    .createQueryBuilder('task')
    .leftJoin('task.comments', 'comment')
    .select('task.id', 'task_id')
    .addSelect('task.title', 'title')
    .addSelect('COUNT(comment.id)', 'comment_count')
    .groupBy('task.id')
    .addGroupBy('task.title')
    .orderBy('comment_count', 'DESC')
    .addOrderBy('task.id', 'ASC')
    .getRawMany<TaskCommentCountRow>();

  return rows.map(row => ({
    taskId: Number(row.task_id),
    title: row.title,
    commentCount: Number(row.comment_count)
  }));
}

/**
 * Q10 — Get every project member with project,
 * user, and role information.
 */
export async function getProjectMembers(): Promise<
  ProjectMemberResult[]
> {
  const projectMemberRepository =
    AppDataSource.getRepository(ProjectMember);

  const rows: ProjectMemberRow[] =
    await projectMemberRepository
      .createQueryBuilder('projectMember')
      .innerJoin('projectMember.project', 'project')
      .innerJoin('projectMember.user', 'user')
      .select('project.id', 'project_id')
      .addSelect('project.name', 'project_name')
      .addSelect('user.id', 'user_id')
      .addSelect('user.name', 'user_name')
      .addSelect('projectMember.role', 'role')
      .orderBy('project.id', 'ASC')
      .addOrderBy('user.id', 'ASC')
      .getRawMany<ProjectMemberRow>();

  return rows.map(row => ({
    projectId: Number(row.project_id),
    projectName: row.project_name,
    userId: Number(row.user_id),
    userName: row.user_name,
    role: row.role
  }));
}

/**
 * Close the TypeORM DataSource.
 */
export async function closeDataSource(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}