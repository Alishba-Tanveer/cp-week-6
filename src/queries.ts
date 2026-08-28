import { AppDataSource } from './data-source';
import { User } from './entities/User';
import { Project } from './entities/Project';
import { ProjectMember } from './entities/ProjectMember';
import { Task, TaskStatus } from './entities/Task';
import { Comment } from './entities/Comment';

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

export interface TaggedTaskPage {
  items: Task[];
  total: number;
  page: number;
}

export interface TaskWithCommentCount extends Task {
  commentCount: number;
}

/**
 * X3 — Result returned by cursor-based pagination.
 *
 * nextCursor is the ID of the last task in the current page.
 * It is null when there are no more tasks to fetch.
 */
export interface CursorTaskPage {
  items: Task[];
  nextCursor: number | null;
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
 *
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
 * W1 — Paginate tasks using take and skip.
 *
 * getManyAndCount() returns:
 * 1. The requested page of tasks.
 * 2. The total number of matching tasks.
 *
 * total is therefore the full number of matching tasks,
 * not the number of tasks on the current page.
 */
export async function listTasks({
  page,
  pageSize
}: {
  page: number;
  pageSize: number;
}): Promise<{
  items: Task[];
  total: number;
  page: number;
}> {
  const taskRepository = AppDataSource.getRepository(Task);

  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, pageSize);

  const [items, total] = await taskRepository
    .createQueryBuilder('task')
    .orderBy('task.id', 'ASC')
    .take(safePageSize)
    .skip((safePage - 1) * safePageSize)
    .getManyAndCount();

  return {
    items,
    total,
    page: safePage
  };
}

/**
 * W2 — Naive relation loading demonstrating the N+1 problem.
 *
 * One query loads all tasks.
 * Then one additional query loads the project for every task.
 *
 * For N tasks:
 *
 * total queries = 1 + N
 */
export async function listTasksNaive(): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  const tasks = await taskRepository
    .createQueryBuilder('task')
    .orderBy('task.id', 'ASC')
    .getMany();

  for (const task of tasks) {
    const project = await taskRepository
      .createQueryBuilder('task')
      .relation(Task, 'project')
      .of(task)
      .loadOne();

    if (!project) {
      throw new Error(`Project not found for task ${task.id}`);
    }

    task.project = project;
  }

  return tasks;
}

/**
 * C1 — Load tasks together with project, assignee,
 * and tags using joins.
 *
 * All three relations are loaded through the same
 * query builder instead of firing one query per task.
 */
export async function listTasksWithRelations(): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  return taskRepository
    .createQueryBuilder('task')
    .leftJoinAndSelect('task.project', 'project')
    .leftJoinAndSelect('task.assignee', 'assignee')
    .leftJoinAndSelect('task.tags', 'tag')
    .orderBy('task.id', 'ASC')
    .getMany();
}

/**
 * C3 — Paginate tasks while loading the many-to-many tags relation.
 *
 * TypeORM handles collection pagination and distinct task counting.
 * A task with multiple tags may produce multiple SQL join rows,
 * but the returned entities contain each task only once.
 *
 * getManyAndCount() returns the count of distinct tasks.
 */
export async function listTasksWithTags({
  page,
  pageSize
}: {
  page: number;
  pageSize: number;
}): Promise<TaggedTaskPage> {
  const taskRepository = AppDataSource.getRepository(Task);

  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, pageSize);

  const [items, total] = await taskRepository
    .createQueryBuilder('task')
    .leftJoinAndSelect('task.tags', 'tag')
    .orderBy('task.id', 'ASC')
    .take(safePageSize)
    .skip((safePage - 1) * safePageSize)
    .getManyAndCount();

  return {
    items,
    total,
    page: safePage
  };
}

/**
 * X2-A — Load complete relations using leftJoinAndSelect.
 *
 * This is the explicit QueryBuilder approach.
 *
 * It is useful when complete related entities are required
 * and the query needs precise control over joins, filtering,
 * ordering, or selected relations.
 */
export async function listTasksWithRelationsJoin(): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  return taskRepository
    .createQueryBuilder('task')
    .leftJoinAndSelect('task.project', 'project')
    .leftJoinAndSelect('task.assignee', 'assignee')
    .leftJoinAndSelect('task.tags', 'tag')
    .orderBy('task.id', 'ASC')
    .getMany();
}

/**
 * X2-B — Load complete relations using the repository
 * relations option.
 *
 * This is the simpler repository-based approach for
 * straightforward relation loading.
 */
export async function listTasksWithRelationsOption(): Promise<Task[]> {
  const taskRepository = AppDataSource.getRepository(Task);

  return taskRepository.find({
    relations: {
      project: true,
      assignee: true,
      tags: true
    },
    order: {
      id: 'ASC'
    }
  });
}

/**
 * X2-C — Load comment counts using a correlated COUNT subquery.
 *
 * The installed TypeORM version exposes loadRelationIdAndMap
 * rather than loadRelationCountAndMap, so the requested
 * loadRelationCountAndMap API is not available in this project.
 *
 * Instead, a correlated SQL COUNT subquery is used to produce
 * the same practical result: every task receives a commentCount
 * without loading the Comment entities.
 *
 * Generated SQL follows this pattern:
 *
 * SELECT ...,
 *   (SELECT COUNT(comment.id)
 *    FROM comments comment
 *    WHERE comment.task_id = task.id) AS commentCount
 * FROM tasks task
 */
export async function listTasksWithCommentCounts(): Promise<
  TaskWithCommentCount[]
> {
  const taskRepository = AppDataSource.getRepository(Task);

  const { entities, raw } = await taskRepository
    .createQueryBuilder('task')
    .addSelect(subQuery => {
      return subQuery
        .select('COUNT(comment.id)')
        .from(Comment, 'comment')
        .where('comment.task_id = task.id');
    }, 'commentCount')
    .orderBy('task.id', 'ASC')
    .getRawAndEntities();

  return entities.map((task, index) => ({
    ...task,
    commentCount: Number(raw[index].commentCount)
  })) as TaskWithCommentCount[];
}

/**
 * X3 — Cursor-based task pagination.
 *
 * Instead of using OFFSET, this function starts after the
 * last task ID seen by the caller.
 *
 * SQL pattern:
 *
 * WHERE task.id > :lastId
 * ORDER BY task.id ASC
 * LIMIT :pageSize
 *
 * For the first page, lastId should be omitted or null.
 *
 * The returned nextCursor is the ID of the last task
 * in the current page.
 */
export async function listTasksByCursor({
  lastId = null,
  pageSize
}: {
  lastId?: number | null;
  pageSize: number;
}): Promise<CursorTaskPage> {
  const taskRepository = AppDataSource.getRepository(Task);

  const safePageSize = Math.max(1, pageSize);

  const query = taskRepository
    .createQueryBuilder('task')
    .orderBy('task.id', 'ASC')
    .take(safePageSize);

  if (lastId !== null && lastId !== undefined) {
    query.where('task.id > :lastId', { lastId });
  }

  const items = await query.getMany();

  const nextCursor =
    items.length > 0
      ? items[items.length - 1].id
      : null;

  return {
    items,
    nextCursor
  };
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
 *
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
 *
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
 *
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

  return Number(
    result?.average_tags_per_task ?? 0
  );
}

/**
 * Q9 — Get comment count for every task.
 *
 * Tasks with zero comments are included.
 */
export async function getCommentsPerTask(): Promise<
  TaskCommentCount[]
> {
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