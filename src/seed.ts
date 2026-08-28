import { AppDataSource } from './data-source';
import { User } from './entities/User';
import {
  ProjectMember,
  ProjectMemberRole
} from './entities/ProjectMember';
import { Project } from './entities/Project';
import { Task, TaskStatus } from './entities/Task';
import { Tag } from './entities/Tag';
import { Comment } from './entities/Comment';

async function seed(): Promise<void> {
  await AppDataSource.initialize();

  try {
    await AppDataSource.transaction(async manager => {
            if (process.env.SEED_FORCE_ERROR === 'true') {
        throw new Error(
          'Forced seed failure for transaction rollback test.'
        );
      }
      
      const userRepository = manager.getRepository(User);
      const projectRepository = manager.getRepository(Project);
      const projectMemberRepository =
        manager.getRepository(ProjectMember);
      const taskRepository = manager.getRepository(Task);
      const tagRepository = manager.getRepository(Tag);
      const commentRepository = manager.getRepository(Comment);

      // ============================================================
      // USERS
      // ============================================================

      const usersData = [
        {
          name: 'Alice Johnson',
          email: 'alice@example.com'
        },
        {
          name: 'Bob Smith',
          email: 'bob@example.com'
        },
        {
          name: 'Carol Davis',
          email: 'carol@example.com'
        },
        {
          name: 'David Wilson',
          email: 'david@example.com'
        },
        {
          name: 'Emma Brown',
          email: 'emma@example.com'
        },
        {
          name: 'Frank Miller',
          email: 'frank@example.com'
        }
      ];

      const users: User[] = [];

      for (const data of usersData) {
        let user = await userRepository.findOneBy({
          email: data.email
        });

        if (!user) {
          user = userRepository.create(data);
          user = await userRepository.save(user);
        }

        users.push(user);
      }

      const userByEmail = new Map<string, User>(
        users.map(user => [user.email, user])
      );

      // ============================================================
      // PROJECTS
      // ============================================================

      const projectsData = [
        {
          name: 'Website Redesign',
          ownerEmail: 'alice@example.com'
        },
        {
          name: 'Mobile Application',
          ownerEmail: 'bob@example.com'
        },
        {
          name: 'Future Ideas',
          ownerEmail: 'carol@example.com'
        }
      ];

      const projects: Project[] = [];

      for (const data of projectsData) {
        const owner = userByEmail.get(data.ownerEmail);

        if (!owner) {
          throw new Error(
            `Owner not found: ${data.ownerEmail}`
          );
        }

        let project = await projectRepository.findOneBy({
          name: data.name
        });

        if (!project) {
          project = projectRepository.create({
            name: data.name,
            owner,
            ownerId: owner.id
          });

          project = await projectRepository.save(project);
        }

        projects.push(project);
      }

      const projectByName = new Map<string, Project>(
        projects.map(project => [project.name, project])
      );

      // ============================================================
      // PROJECT MEMBERS
      // ============================================================

      const membersData: Array<{
        userEmail: string;
        projectName: string;
        role: ProjectMemberRole;
      }> = [
        {
          userEmail: 'alice@example.com',
          projectName: 'Website Redesign',
          role: ProjectMemberRole.OWNER
        },
        {
          userEmail: 'bob@example.com',
          projectName: 'Website Redesign',
          role: ProjectMemberRole.ADMIN
        },
        {
          userEmail: 'carol@example.com',
          projectName: 'Website Redesign',
          role: ProjectMemberRole.MEMBER
        },
        {
          userEmail: 'david@example.com',
          projectName: 'Website Redesign',
          role: ProjectMemberRole.VIEWER
        },
        {
          userEmail: 'bob@example.com',
          projectName: 'Mobile Application',
          role: ProjectMemberRole.OWNER
        },
        {
          userEmail: 'david@example.com',
          projectName: 'Mobile Application',
          role: ProjectMemberRole.MEMBER
        },
        {
          userEmail: 'emma@example.com',
          projectName: 'Mobile Application',
          role: ProjectMemberRole.VIEWER
        },
        {
          userEmail: 'carol@example.com',
          projectName: 'Future Ideas',
          role: ProjectMemberRole.OWNER
        }
      ];

      for (const data of membersData) {
        const user = userByEmail.get(data.userEmail);
        const project = projectByName.get(data.projectName);

        if (!user || !project) {
          throw new Error(
            `Unable to create membership for ${data.userEmail} / ${data.projectName}`
          );
        }

        const existing = await projectMemberRepository.findOneBy({
          userId: user.id,
          projectId: project.id
        });

        if (!existing) {
          const member = projectMemberRepository.create({
            user,
            userId: user.id,
            project,
            projectId: project.id,
            role: data.role
          });

          await projectMemberRepository.save(member);
        }
      }

      // ============================================================
      // TAGS
      // ============================================================

      const tagsData = [
        'frontend',
        'backend',
        'database',
        'urgent',
        'bug',
        'feature'
      ];

      const tags: Tag[] = [];

      for (const name of tagsData) {
        let tag = await tagRepository.findOneBy({
          name
        });

        if (!tag) {
          tag = tagRepository.create({
            name
          });

          tag = await tagRepository.save(tag);
        }

        tags.push(tag);
      }

      const tagByName = new Map<string, Tag>(
        tags.map(tag => [tag.name, tag])
      );

      // ============================================================
      // TASKS
      // ============================================================

      const tasksData: Array<{
        projectName: string;
        assigneeEmail: string | null;
        title: string;
        description: string;
        status: TaskStatus;
        priority: number;
        dueDate: string | null;
        tagNames: string[];
      }> = [
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'alice@example.com',
          title: 'Create wireframes',
          description:
            'Create initial wireframes for all website pages.',
          status: TaskStatus.DONE,
          priority: 3,
          dueDate: '2026-07-01',
          tagNames: ['frontend', 'feature']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'bob@example.com',
          title: 'Build homepage',
          description:
            'Develop the main homepage layout and sections.',
          status: TaskStatus.IN_PROGRESS,
          priority: 5,
          dueDate: '2026-08-10',
          tagNames: ['frontend', 'urgent']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'carol@example.com',
          title: 'Fix navigation bug',
          description:
            'Fix the navigation menu issue on mobile devices.',
          status: TaskStatus.TODO,
          priority: 4,
          dueDate: '2026-08-05',
          tagNames: ['bug', 'frontend']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: null,
          title: 'Review accessibility',
          description:
            'Review website accessibility and improve keyboard navigation.',
          status: TaskStatus.TODO,
          priority: 3,
          dueDate: '2026-09-15',
          tagNames: ['frontend', 'feature']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'alice@example.com',
          title: 'Optimize images',
          description:
            'Compress and optimize all website images.',
          status: TaskStatus.DONE,
          priority: 2,
          dueDate: '2026-07-20',
          tagNames: ['frontend']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'bob@example.com',
          title: 'Add contact form',
          description:
            'Create and validate the contact form.',
          status: TaskStatus.IN_PROGRESS,
          priority: 4,
          dueDate: '2026-08-25',
          tagNames: ['frontend', 'feature']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'david@example.com',
          title: 'Update footer',
          description:
            'Update footer links and company information.',
          status: TaskStatus.TODO,
          priority: 1,
          dueDate: '2026-09-01',
          tagNames: ['frontend']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'emma@example.com',
          title: 'Write SEO metadata',
          description:
            'Add titles, descriptions and metadata for SEO.',
          status: TaskStatus.TODO,
          priority: 2,
          dueDate: '2026-08-12',
          tagNames: ['frontend', 'urgent']
        },
        {
          projectName: 'Website Redesign',
          assigneeEmail: 'alice@example.com',
          title: 'Plan future improvements',
          description:
            'Document possible future website improvements.',
          status: TaskStatus.TODO,
          priority: 2,
          dueDate: null,
          tagNames: ['feature']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'bob@example.com',
          title: 'Design login screen',
          description:
            'Create the mobile login screen design.',
          status: TaskStatus.DONE,
          priority: 3,
          dueDate: '2026-07-15',
          tagNames: ['frontend', 'feature']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'david@example.com',
          title: 'Implement authentication',
          description:
            'Implement user authentication for the mobile application.',
          status: TaskStatus.IN_PROGRESS,
          priority: 5,
          dueDate: '2026-08-20',
          tagNames: ['backend', 'feature']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'emma@example.com',
          title: 'Create user profile',
          description:
            'Build the user profile screen.',
          status: TaskStatus.TODO,
          priority: 3,
          dueDate: '2026-09-10',
          tagNames: ['frontend']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'alice@example.com',
          title: 'Add notifications',
          description:
            'Implement push notification support.',
          status: TaskStatus.TODO,
          priority: 4,
          dueDate: '2026-09-20',
          tagNames: ['feature']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'carol@example.com',
          title: 'Fix API error',
          description:
            'Investigate and fix the API response error.',
          status: TaskStatus.IN_PROGRESS,
          priority: 5,
          dueDate: '2026-08-01',
          tagNames: ['backend', 'bug']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'david@example.com',
          title: 'Write API documentation',
          description:
            'Document all application API endpoints.',
          status: TaskStatus.TODO,
          priority: 2,
          dueDate: '2026-09-05',
          tagNames: ['backend', 'database']
        },
        {
          projectName: 'Mobile Application',
          assigneeEmail: 'emma@example.com',
          title: 'Perform final testing',
          description:
            'Test the complete mobile application before release.',
          status: TaskStatus.TODO,
          priority: 4,
          dueDate: '2026-10-01',
          tagNames: ['bug']
        }
      ];

      const taskByTitle = new Map<string, Task>();

      for (const data of tasksData) {
        const project = projectByName.get(data.projectName);

        if (!project) {
          throw new Error(
            `Project not found: ${data.projectName}`
          );
        }

        const assignee = data.assigneeEmail
          ? userByEmail.get(data.assigneeEmail) ?? null
          : null;

        let task = await taskRepository.findOne({
          where: {
            title: data.title,
            projectId: project.id
          }
        });

        if (!task) {
          task = taskRepository.create({
            project,
            projectId: project.id,
            assignee,
            assigneeId: assignee?.id ?? null,
            title: data.title,
            description: data.description,
            status: data.status,
            priority: data.priority,
            dueDate: data.dueDate
          });
        } else {
          task.project = project;
          task.projectId = project.id;
          task.assignee = assignee;
          task.assigneeId = assignee?.id ?? null;
          task.description = data.description;
          task.status = data.status;
          task.priority = data.priority;
          task.dueDate = data.dueDate;
        }

        const taskTags = data.tagNames
          .map(name => tagByName.get(name))
          .filter(
            (tag): tag is Tag =>
              tag !== undefined
          );

        task.tags = taskTags;

        task = await taskRepository.save(task);

        taskByTitle.set(data.title, task);
      }

      // ============================================================
      // COMMENTS
      // ============================================================

      const commentsData = [
        {
          taskTitle: 'Create wireframes',
          authorEmail: 'alice@example.com',
          body:
            'Wireframes are complete and ready for review.'
        },
        {
          taskTitle: 'Build homepage',
          authorEmail: 'bob@example.com',
          body:
            'Homepage development is currently in progress.'
        },
        {
          taskTitle: 'Build homepage',
          authorEmail: 'alice@example.com',
          body:
            'Please make sure the layout works on mobile screens.'
        },
        {
          taskTitle: 'Fix navigation bug',
          authorEmail: 'carol@example.com',
          body:
            'I found the issue in the mobile navigation menu.'
        },
        {
          taskTitle: 'Review accessibility',
          authorEmail: 'emma@example.com',
          body:
            'Accessibility review should include keyboard testing.'
        },
        {
          taskTitle: 'Add contact form',
          authorEmail: 'bob@example.com',
          body:
            'Contact form validation has been started.'
        },
        {
          taskTitle: 'Design login screen',
          authorEmail: 'bob@example.com',
          body:
            'Login screen design has been approved.'
        },
        {
          taskTitle: 'Implement authentication',
          authorEmail: 'david@example.com',
          body:
            'Authentication flow is being implemented.'
        },
        {
          taskTitle: 'Fix API error',
          authorEmail: 'carol@example.com',
          body:
            'The API error happens with invalid response data.'
        },
        {
          taskTitle: 'Perform final testing',
          authorEmail: 'emma@example.com',
          body:
            'Final testing checklist needs to be completed.'
        }
      ];

      for (const data of commentsData) {
        const task = taskByTitle.get(data.taskTitle);
        const author = userByEmail.get(data.authorEmail);

        if (!task || !author) {
          throw new Error(
            `Unable to create comment for ${data.taskTitle}`
          );
        }

        const existing = await commentRepository.findOne({
          where: {
            taskId: task.id,
            authorId: author.id,
            body: data.body
          }
        });

        if (!existing) {
          const comment = commentRepository.create({
            task,
            taskId: task.id,
            author,
            authorId: author.id,
            body: data.body
          });

          await commentRepository.save(comment);
        }
      }

      // ============================================================
      // FORCED ROLLBACK TEST
      // ============================================================

      if (process.env.SEED_FORCE_ERROR === 'true') {
        throw new Error(
          'Forced seed failure for transaction rollback test.'
        );
      }
    });

    console.log('Seed completed successfully.');
  } catch (error) {
    console.error(
      'Seed failed. Transaction rolled back.'
    );
    throw error;
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch(error => {
  console.error(error);
  process.exitCode = 1;
});