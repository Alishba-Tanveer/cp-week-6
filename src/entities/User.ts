import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn
} from 'typeorm';

import { Project } from './Project';
import { ProjectMember } from './ProjectMember';
import { Task } from './Task';
import { Comment } from './Comment';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', nullable: false })
  name!: string;

  @Column({ type: 'varchar', unique: true, nullable: false })
  email!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;

  @OneToMany(() => Project, project => project.owner)
  ownedProjects!: Project[];

  @OneToMany(() => ProjectMember, projectMember => projectMember.user)
  projectMemberships!: ProjectMember[];

  @OneToMany(() => Task, task => task.assignee)
  assignedTasks!: Task[];

  @OneToMany(() => Comment, comment => comment.author)
  comments!: Comment[];
}
