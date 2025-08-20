import { PrismaClient } from '@prisma/client';
import { PrismaUserRepository } from '../prisma-user.repository';
import { User } from '../../../../domain/user.entity';
import { UserRole } from '../../../../domain/user-role';
import { UniqueEntityID } from '../../../../../../shared/domain/unique-entity-id';
import { UserBuilder } from './user.builder';

describe('PrismaUserRepository (Narrow Integration)', () => {
  let prisma: PrismaClient;
  let userRepository: PrismaUserRepository;

  beforeAll(async () => {
    prisma = new PrismaClient();
    await prisma.$connect();
    userRepository = new PrismaUserRepository(prisma);
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('save', () => {
    it('should save a new user to the database', async () => {
      const newUser = new UserBuilder().withEmail('new.user@example.com').withPassword('ValidPass123!').build();

      await userRepository.save(newUser);

      const savedUserInDb = await prisma.user.findUnique({
        where: { email: 'new.user@example.com' },
      });
      expect(savedUserInDb).not.toBeNull();
      expect(savedUserInDb?.id).toBe(newUser.id.toString());
      expect(savedUserInDb?.email).toBe(newUser.email.value);
    });

    it('should update an existing user in the database', async () => {
      const email = 'existing.user@example.com';
      const existingUser = new UserBuilder().withEmail(email).withIsEmailVerified(false).build();
      await userRepository.save(existingUser);

      const updatedUser = new UserBuilder().withEmail(email).withIsEmailVerified(true).withId(existingUser.id).build();
      await userRepository.save(updatedUser);

      const updatedUserInDb = await prisma.user.findUnique({
        where: { id: existingUser.id.toString() },
      });
      expect(updatedUserInDb).not.toBeNull();
      expect(updatedUserInDb?.isEmailVerified).toBe(true);
    });
  });

  describe('findByEmail', () => {
    it('should return a user entity when a user with the given email exists', async () => {
      const existingUser = new UserBuilder().withEmail('find.me@example.com').build();
      await userRepository.save(existingUser);

      const foundUser = await userRepository.findByEmail('find.me@example.com');

      expect(foundUser).toBeInstanceOf(User);
      expect(foundUser?.id.equals(existingUser.id)).toBe(true);
    });

    it('should return null when no user with the given email exists', async () => {
      const foundUser = await userRepository.findByEmail('non.existent@example.com');

      expect(foundUser).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return a user entity when a user with the given id exists', async () => {
      const id = new UniqueEntityID();
      const existingUser = new UserBuilder().withId(id).build();
      await userRepository.save(existingUser);

      const foundUser = await userRepository.findById(id.toString());

      expect(foundUser).toBeInstanceOf(User);
      expect(foundUser?.id.equals(id)).toBe(true);
    });

    it('should return null when no user with the given id exists', async () => {
      const foundUser = await userRepository.findById(new UniqueEntityID().toString());

      expect(foundUser).toBeNull();
    });
  });

  describe('role persistence', () => {
    it('should save user with TEAM_MEMBER role by default', async () => {
      const newUser = new UserBuilder().withEmail('team.member@example.com').build();

      await userRepository.save(newUser);

      const savedUserInDb = await prisma.user.findUnique({
        where: { email: 'team.member@example.com' },
      });
      expect(savedUserInDb).not.toBeNull();
      expect(savedUserInDb?.role).toBe(UserRole.TEAM_MEMBER);
    });

    it('should save user with TECH_LEAD role when specified', async () => {
      const techLeadUser = new UserBuilder().withEmail('tech.lead@example.com').withRole(UserRole.TECH_LEAD).build();

      await userRepository.save(techLeadUser);

      const savedUserInDb = await prisma.user.findUnique({
        where: { email: 'tech.lead@example.com' },
      });
      expect(savedUserInDb).not.toBeNull();
      expect(savedUserInDb?.role).toBe(UserRole.TECH_LEAD);
    });

    it('should retrieve user with correct role from database', async () => {
      const techLeadUser = new UserBuilder()
        .withEmail('retrieve.lead@example.com')
        .withRole(UserRole.TECH_LEAD)
        .build();
      await userRepository.save(techLeadUser);

      const foundUser = await userRepository.findByEmail('retrieve.lead@example.com');

      expect(foundUser).toBeInstanceOf(User);
      expect(foundUser?.role).toBe(UserRole.TECH_LEAD);
    });

    it('should update user role when user is updated', async () => {
      const email = 'update.role@example.com';
      const originalUser = new UserBuilder().withEmail(email).withRole(UserRole.TEAM_MEMBER).build();
      await userRepository.save(originalUser);

      const updatedUser = new UserBuilder()
        .withEmail(email)
        .withRole(UserRole.TECH_LEAD)
        .withId(originalUser.id)
        .build();
      await userRepository.save(updatedUser);

      const userInDb = await prisma.user.findUnique({
        where: { id: originalUser.id.toString() },
      });
      expect(userInDb).not.toBeNull();
      expect(userInDb?.role).toBe(UserRole.TECH_LEAD);
    });
  });
});
