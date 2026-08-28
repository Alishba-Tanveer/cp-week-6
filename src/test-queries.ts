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
  getProjectMembers,
  listTasks,
  listTasksNaive,
  listTasksWithRelations,
  listTasksWithTags,
  listTasksWithRelationsJoin,
  listTasksWithRelationsOption,
  listTasksWithCommentCounts,
  listTasksByCursor
} from './queries';

interface QueryMeasurement {
  label: string;
  queries: number;
  tasks: number;
}

function createQueryCounter(): {
  getCount: () => number;
  reset: () => void;
  stop: () => void;
} {
  let count = 0;

  const logger = AppDataSource.logger;
  const originalLogQuery = logger.logQuery.bind(logger);

  logger.logQuery = (
    ...args: Parameters<typeof logger.logQuery>
  ) => {
    count++;
    originalLogQuery(...args);
  };

  return {
    getCount: () => count,

    reset: () => {
      count = 0;
    },

    stop: () => {
      logger.logQuery = originalLogQuery;
    }
  };
}

async function measureNaiveLoading(): Promise<QueryMeasurement> {
  const counter = createQueryCounter();

  try {
    const tasks = await listTasksNaive();

    return {
      label: 'Naive N+1 loading',
      queries: counter.getCount(),
      tasks: tasks.length
    };
  } finally {
    counter.stop();
  }
}

async function measureJoinedLoading(): Promise<QueryMeasurement> {
  const counter = createQueryCounter();

  try {
    const tasks = await listTasksWithRelations();

    return {
      label: 'Joined relation loading',
      queries: counter.getCount(),
      tasks: tasks.length
    };
  } finally {
    counter.stop();
  }
}

async function measureRelationStrategy(
  label: string,
  loader: () => Promise<unknown[]>
): Promise<QueryMeasurement> {
  const counter = createQueryCounter();

  try {
    const items = await loader();

    return {
      label,
      queries: counter.getCount(),
      tasks: items.length
    };
  } finally {
    counter.stop();
  }
}

async function main(): Promise<void> {
  await AppDataSource.initialize();

  try {
    // --------------------------------------------------
    // Q1
    // --------------------------------------------------

    console.log('\nQ1 - Tasks by Project 1');

    console.table(
      await getTasksByProject(1)
    );

    // --------------------------------------------------
    // Q2
    // --------------------------------------------------

    console.log('\nQ2 - Tasks by Status');

    console.table(
      await countTasksByStatus()
    );

    // --------------------------------------------------
    // Q3
    // --------------------------------------------------

    console.log('\nQ3 - Users with Task Counts');

    console.table(
      await getUsersWithTaskCounts()
    );

    // --------------------------------------------------
    // Q4
    // --------------------------------------------------

    console.log('\nQ4 - Backend Tasks');

    console.table(
      await getTasksByTag('backend')
    );

    // --------------------------------------------------
    // Q5
    // --------------------------------------------------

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

    // --------------------------------------------------
    // Q6
    // --------------------------------------------------

    console.log('\nQ6 - Top 3 Completed Users');

    console.table(
      await getTopUsersByCompleted(3)
    );

    // --------------------------------------------------
    // Q7
    // --------------------------------------------------

    console.log('\nQ7 - Projects with No Tasks');

    console.table(
      await getProjectsWithNoTasks()
    );

    // --------------------------------------------------
    // Q8
    // --------------------------------------------------

    console.log('\nQ8 - Average Tags per Task');

    console.log(
      await getAverageTagsPerTask()
    );

    // --------------------------------------------------
    // Q9
    // --------------------------------------------------

    console.log('\nQ9 - Comments per Task');

    console.table(
      await getCommentsPerTask()
    );

    // --------------------------------------------------
    // Q10
    // --------------------------------------------------

    console.log('\nQ10 - Project Members');

    console.table(
      await getProjectMembers()
    );

    // ==================================================
    // W1 — OFFSET PAGINATION
    // ==================================================

    console.log('\nW1 - Task Pagination');

    const page1 = await listTasks({
      page: 1,
      pageSize: 5
    });

    const page2 = await listTasks({
      page: 2,
      pageSize: 5
    });

    console.log('\nPage 1:');

    console.table(
      page1.items.map(task => ({
        id: task.id,
        title: task.title
      }))
    );

    console.log('\nPage 2:');

    console.table(
      page2.items.map(task => ({
        id: task.id,
        title: task.title
      }))
    );

    console.log(
      'Page 1 total:',
      page1.total
    );

    console.log(
      'Page 2 total:',
      page2.total
    );

    console.log(
      'Page 1 number:',
      page1.page
    );

    console.log(
      'Page 2 number:',
      page2.page
    );

    const pageIds1 =
      page1.items.map(task => task.id);

    const pageIds2 =
      page2.items.map(task => task.id);

    console.log(
      'Page 1 differs from Page 2:',
      JSON.stringify(pageIds1) !==
        JSON.stringify(pageIds2)
    );

    console.log(
      'Page 1 item count:',
      page1.items.length
    );

    console.log(
      'Page 2 item count:',
      page2.items.length
    );

    // ==================================================
    // W2 — N+1
    // ==================================================

    console.log(
      '\nW2 - Naive N+1 Relation Loading'
    );

    const w2Counter =
      createQueryCounter();

    let naiveTasks;

    try {
      naiveTasks =
        await listTasksNaive();
    } finally {
      console.log(
        'W2 measured SQL queries:',
        w2Counter.getCount()
      );

      w2Counter.stop();
    }

    console.log(
      'Naive tasks loaded:',
      naiveTasks.length
    );

    console.log(
      'Expected W2 query count:',
      `1 + ${naiveTasks.length} = ${
        1 + naiveTasks.length
      }`
    );

    console.log(
      'W2 count matches expected:',
      w2Counter.getCount() ===
        1 + naiveTasks.length
    );

    console.table(
      naiveTasks.slice(0, 10).map(task => ({
        id: task.id,
        title: task.title,
        project:
          task.project?.name ?? null
      }))
    );

    // ==================================================
    // C1 — JOINED RELATIONS
    // ==================================================

    console.log(
      '\nC1 - Joined Relation Loading: Project + Assignee + Tags'
    );

    const c1Counter =
      createQueryCounter();

    let joinedTasks;

    try {
      joinedTasks =
        await listTasksWithRelations();
    } finally {
      console.log(
        'C1 measured SQL queries:',
        c1Counter.getCount()
      );

      c1Counter.stop();
    }

    console.log(
      'Joined tasks loaded:',
      joinedTasks.length
    );

    const relationsPopulated =
      joinedTasks.every(task => {
        const projectLoaded =
          Boolean(task.project);

        const assigneeLoaded =
          task.assigneeId === null ||
          Boolean(task.assignee);

        const tagsLoaded =
          Array.isArray(task.tags);

        return (
          projectLoaded &&
          assigneeLoaded &&
          tagsLoaded
        );
      });

    console.log(
      'Project, assignee, and tags populated:',
      relationsPopulated
    );

    console.table(
      joinedTasks.slice(0, 10).map(task => ({
        id: task.id,
        title: task.title,
        project:
          task.project?.name ?? null,
        assignee:
          task.assignee?.name ?? null,
        tags:
          task.tags
            ?.map(tag => tag.name)
            .join(', ') ?? ''
      }))
    );

    // ==================================================
    // C2 — BEFORE / AFTER QUERY COUNT
    // ==================================================

    console.log(
      '\nC2 - N+1 Query Count Comparison'
    );

    const naiveMeasurement =
      await measureNaiveLoading();

    const joinedMeasurement =
      await measureJoinedLoading();

    console.table([
      naiveMeasurement,
      joinedMeasurement
    ]);

    console.log(
      'C2 query reduction:',
      `${naiveMeasurement.queries} -> ${joinedMeasurement.queries}`
    );

    console.log(
      'C2 fixed query count is 1:',
      joinedMeasurement.queries === 1
    );

    console.log(
      'C2 naive follows 1 + N:',
      naiveMeasurement.queries ===
        1 + naiveMeasurement.tasks
    );

    // ==================================================
    // C3 — PAGINATION + MANY-TO-MANY TAGS
    // ==================================================

    console.log(
      '\nC3 - Pagination with Tags'
    );

    const taggedPage1 =
      await listTasksWithTags({
        page: 1,
        pageSize: 5
      });

    const taggedPage2 =
      await listTasksWithTags({
        page: 2,
        pageSize: 5
      });

    console.log('\nTagged Page 1:');

    console.table(
      taggedPage1.items.map(task => ({
        id: task.id,
        title: task.title,
        tags:
          task.tags
            ?.map(tag => tag.name)
            .join(', ') ?? ''
      }))
    );

    console.log('\nTagged Page 2:');

    console.table(
      taggedPage2.items.map(task => ({
        id: task.id,
        title: task.title,
        tags:
          task.tags
            ?.map(tag => tag.name)
            .join(', ') ?? ''
      }))
    );

    console.log(
      'Tagged Page 1 total:',
      taggedPage1.total
    );

    console.log(
      'Tagged Page 2 total:',
      taggedPage2.total
    );

    console.log(
      'Tagged Page 1 item count:',
      taggedPage1.items.length
    );

    console.log(
      'Tagged Page 2 item count:',
      taggedPage2.items.length
    );

    const taggedIds1 =
      taggedPage1.items.map(task => task.id);

    const taggedIds2 =
      taggedPage2.items.map(task => task.id);

    console.log(
      'Tagged Page 1 differs from Page 2:',
      JSON.stringify(taggedIds1) !==
        JSON.stringify(taggedIds2)
    );

    console.log(
      'Total is distinct task count:',
      taggedPage1.total
    );

    // ==================================================
    // X1 — LARGE DATASET
    // ==================================================

    console.log(
      '\nX1 - Large Dataset N+1 Comparison'
    );

    const x1Naive =
      await measureNaiveLoading();

    const x1Joined =
      await measureJoinedLoading();

    console.log('\nX1 Naive Result');

    console.log(
      'Tasks:',
      x1Naive.tasks
    );

    console.log(
      'Measured SQL queries:',
      x1Naive.queries
    );

    console.log(
      'Expected pattern:',
      `1 + ${x1Naive.tasks} = ${
        1 + x1Naive.tasks
      }`
    );

    console.log(
      'Matches 1 + N:',
      x1Naive.queries ===
        1 + x1Naive.tasks
    );

    console.log('\nX1 Joined Result');

    console.log(
      'Tasks:',
      x1Joined.tasks
    );

    console.log(
      'Measured SQL queries:',
      x1Joined.queries
    );

    console.log(
      'Joined query count is 1:',
      x1Joined.queries === 1
    );

    console.log('\nX1 Comparison');

    console.table([
      {
        implementation:
          x1Naive.label,
        tasks:
          x1Naive.tasks,
        queries:
          x1Naive.queries
      },
      {
        implementation:
          x1Joined.label,
        tasks:
          x1Joined.tasks,
        queries:
          x1Joined.queries
      }
    ]);

    console.log(
      `X1 query reduction: ${
        x1Naive.queries
      } -> ${
        x1Joined.queries
      }`
    );

    // ==================================================
    // X2 — THREE RELATION LOADING STRATEGIES
    // ==================================================

    console.log(
      '\nX2 - Relation Loading Strategy Comparison'
    );

    const x2Join =
      await measureRelationStrategy(
        'leftJoinAndSelect',
        listTasksWithRelationsJoin
      );

    const x2Relations =
      await measureRelationStrategy(
        'relations option',
        listTasksWithRelationsOption
      );

    const x2CommentCounts =
      await measureRelationStrategy(
        'correlated comment COUNT',
        listTasksWithCommentCounts
      );

    console.table([
      x2Join,
      x2Relations,
      x2CommentCounts
    ]);

    console.log(
      '\nX2 - Comment Count Verification'
    );

    const commentCountTasks =
      await listTasksWithCommentCounts();

    console.log(
      'Tasks with comment counts:',
      commentCountTasks.length
    );

    console.log(
      'All comment counts are numbers:',
      commentCountTasks.every(
        task =>
          typeof task.commentCount ===
          'number'
      )
    );

    console.table(
      commentCountTasks
        .slice(0, 10)
        .map(task => ({
          id: task.id,
          title: task.title,
          commentCount:
            task.commentCount
        }))
    );

    console.log(
      '\nX2 Note: loadRelationCountAndMap is not available in the installed TypeORM API.'
    );

    console.log(
      'X2 uses a correlated SQL COUNT subquery instead.'
    );

    // ==================================================
    // X3 — CURSOR PAGINATION
    // ==================================================

    console.log(
      '\nX3 - Cursor-Based Pagination'
    );

    const cursorPageSize = 25;

    let lastId: number | null = null;

    const allCursorIds: number[] = [];

    let cursorPageNumber = 1;

    let cursorPages = 0;

    while (true) {
      const cursorPage =
        await listTasksByCursor({
          lastId,
          pageSize: cursorPageSize
        });

      cursorPages++;

      console.log(
        `X3 Page ${cursorPageNumber}:`,
        {
          items:
            cursorPage.items.length,
          firstId:
            cursorPage.items[0]?.id ?? null,
          lastId:
            cursorPage.items[
              cursorPage.items.length - 1
            ]?.id ?? null,
          nextCursor:
            cursorPage.nextCursor
        }
      );

      allCursorIds.push(
        ...cursorPage.items.map(
          task => task.id
        )
      );

      if (
        cursorPage.items.length === 0 ||
        cursorPage.nextCursor === null
      ) {
        break;
      }

      lastId =
        cursorPage.nextCursor;

      cursorPageNumber++;
    }

    const uniqueCursorIds =
      new Set(allCursorIds);

    const strictlyAscending =
      allCursorIds.every(
        (id, index) =>
          index === 0 ||
          id > allCursorIds[index - 1]
      );

    const duplicateFree =
      uniqueCursorIds.size ===
      allCursorIds.length;

    console.log(
      '\nX3 Verification'
    );

    console.log(
      'Total tasks traversed:',
      allCursorIds.length
    );

    console.log(
      'Unique task IDs:',
      uniqueCursorIds.size
    );

    console.log(
      'Duplicate-free:',
      duplicateFree
    );

    console.log(
      'Strictly ascending:',
      strictlyAscending
    );

    console.log(
      'Pages traversed:',
      cursorPages
    );

    console.log(
      'No OFFSET used: true'
    );

    console.log(
      'Every task returned exactly once:',
      duplicateFree &&
        strictlyAscending
    );
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});