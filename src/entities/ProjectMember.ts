import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn
} from 'typeorm';

import { User } from './User';
import { Project } from './Project';

export enum ProjectMemberRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
  VIEWER = 'viewer'
}

@Entity('project_members')
export class ProjectMember {
  @PrimaryColumn({ name: 'user_id', type: 'integer' })
  userId!: number;

  @PrimaryColumn({ name: 'project_id', type: 'integer' })
  projectId!: number;

  @ManyToOne(() => User, user => user.projectMemberships, {
    nullable: false,
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @ManyToOne(() => Project, project => project.members, {
    nullable: false,
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @Column({
    type: 'enum',
    enum: ProjectMemberRole,
    nullable: false
  })
  role!: ProjectMemberRole;
}
