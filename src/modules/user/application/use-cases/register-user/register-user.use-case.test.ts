import { RegisterUserUseCase } from './register-user.use-case';
import { UserRepository } from '../../../domain/user.repository';
import { EmailService } from '../../../domain/email.service';
import { UserRole } from '../../../domain/user-role';
import { UserAlreadyExistsError } from '../../../domain/errors/user-already-exists.error';
import { UserBuilder } from '../../../infrastructure/persistence/prisma/__tests__/user.builder';

describe('RegisterUserUseCase (Sociable Unit Test)', () => {
  let useCase: RegisterUserUseCase;
  let userRepository: UserRepository;
  let emailService: EmailService;
  let userBuilder: UserBuilder;

  beforeEach(() => {
    userRepository = {
      findByEmail: jest.fn(),
      save: jest.fn(),
      findById: jest.fn(),
      deleteAll: jest.fn(),
    };

    emailService = {
      sendConfirmationEmail: jest.fn(),
    };

    useCase = new RegisterUserUseCase(userRepository, emailService);
    userBuilder = new UserBuilder();
  });

  describe('execute', () => {
    it('should successfully register a new user when valid input is provided', async () => {
      const registerUserDTO = {
        email: 'test@example.com',
        password: 'ValidPassword123!',
        name: 'Test User',
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (userRepository.save as jest.Mock).mockImplementation(() => Promise.resolve());
      (emailService.sendConfirmationEmail as jest.Mock).mockResolvedValue(undefined);

      const result = await useCase.execute(registerUserDTO);

      expect(result.isSuccess).toBe(true);

      expect(userRepository.findByEmail).toHaveBeenCalledWith(registerUserDTO.email);
      expect(userRepository.save).toHaveBeenCalled();
      expect(emailService.sendConfirmationEmail).toHaveBeenCalledWith(registerUserDTO.email);
    });

    it('should return error when user already exists', async () => {
      const email = 'existing@example.com';
      const password = 'ValidPassword123!';
      const name = 'Existing User';

      const existingUser = userBuilder.withName(name).withEmail(email).withPassword(password).build();
      (userRepository.findByEmail as jest.Mock).mockResolvedValue(existingUser);

      const result = await useCase.execute({ name, email, password });

      expect(result.isFailure).toBe(true);
      expect(result.error()).toBeInstanceOf(UserAlreadyExistsError);
      expect(userRepository.save).not.toHaveBeenCalled();
      expect(emailService.sendConfirmationEmail).not.toHaveBeenCalled();
    });

    it('should validate email format', async () => {
      const email = 'invalid-email';
      const password = 'ValidPassword123!';
      const name = 'Test User';

      const result = await useCase.execute({ name, email, password });

      expect(result.isFailure).toBe(true);
      expect(userRepository.save).not.toHaveBeenCalled();
      expect(emailService.sendConfirmationEmail).not.toHaveBeenCalled();
    });

    it('should validate password requirements', async () => {
      const email = 'test@example.com';
      const password = 'weak';
      const name = 'Test User';

      const result = await useCase.execute({ name, email, password });

      expect(result.isFailure).toBe(true);
      expect(userRepository.save).not.toHaveBeenCalled();
      expect(emailService.sendConfirmationEmail).not.toHaveBeenCalled();
    });

    it('should create user with TEAM_MEMBER role by default when no role is specified', async () => {
      const registerUserDTO = {
        email: 'test@example.com',
        password: 'ValidPassword123!',
        name: 'Test User',
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (userRepository.save as jest.Mock).mockImplementation(() => Promise.resolve());
      (emailService.sendConfirmationEmail as jest.Mock).mockResolvedValue(undefined);

      const result = await useCase.execute(registerUserDTO);

      expect(result.isSuccess).toBe(true);

      const savedUser = result.getValue();
      expect(savedUser.role).toBe(UserRole.TEAM_MEMBER);
    });

    it('should create user with specified role when role is provided', async () => {
      const registerUserDTO = {
        email: 'test@example.com',
        password: 'ValidPassword123!',
        name: 'Test User',
        role: UserRole.TECH_LEAD,
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (userRepository.save as jest.Mock).mockImplementation(() => Promise.resolve());
      (emailService.sendConfirmationEmail as jest.Mock).mockResolvedValue(undefined);

      const result = await useCase.execute(registerUserDTO);

      expect(result.isSuccess).toBe(true);

      const savedUser = result.getValue();
      expect(savedUser.role).toBe(UserRole.TECH_LEAD);
    });

    it('should create user with TEAM_MEMBER role when explicitly specified', async () => {
      const registerUserDTO = {
        email: 'test@example.com',
        password: 'ValidPassword123!',
        name: 'Test User',
        role: UserRole.TEAM_MEMBER,
      };

      (userRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (userRepository.save as jest.Mock).mockImplementation(() => Promise.resolve());
      (emailService.sendConfirmationEmail as jest.Mock).mockResolvedValue(undefined);

      const result = await useCase.execute(registerUserDTO);

      expect(result.isSuccess).toBe(true);

      const savedUser = result.getValue();
      expect(savedUser.role).toBe(UserRole.TEAM_MEMBER);
    });
  });
});
