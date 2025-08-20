import { Controller } from '../../../../shared/presentation/controller';
import { RegisterUserUseCase, RegisterUserDTO } from '../../application/use-cases/register-user/register-user.use-case';
import { UserRole } from '../../domain/user-role';
import { HttpResponse } from '../../../../shared/presentation/http-response';
import { UserAlreadyExistsError } from '../../domain/errors/user-already-exists.error';
import { ValidationError } from '../../domain/errors/validation.error';
import { Request } from 'express';

export interface RegisterErrorResponse {
  message: string;
}

export class UserController implements Controller<Request, any> {
  constructor(private readonly registerUserUseCase: RegisterUserUseCase) {}

  async handle(request: Request): Promise<HttpResponse<any>> {
    const { name, email, password, role }: RegisterUserDTO = request.body;

    // Validate role if provided
    if (role && !Object.values(UserRole).includes(role)) {
      return HttpResponse.badRequest({
        message: "Invalid role. Must be either 'TEAM_MEMBER' or 'TECH_LEAD'",
      });
    }

    try {
      const result = await this.registerUserUseCase.execute({ name, email, password, role });

      if (result.isSuccess) {
        const user = result.getValue();
        return HttpResponse.created({
          id: user.id.toString(),
          name: user.name,
          email: user.email.value,
          role: user.role,
        });
      }

      const error = result.error();

      if (error instanceof UserAlreadyExistsError) {
        return HttpResponse.conflict({
          message: error.message,
        });
      }

      if (error instanceof ValidationError) {
        return HttpResponse.badRequest({
          message: error.message,
        });
      }

      if (typeof error === 'string') {
        return HttpResponse.badRequest({
          message: error,
        });
      }

      return HttpResponse.serverError({
        message: 'An unexpected error occurred',
      });
    } catch (error) {
      return HttpResponse.serverError({
        message: 'An unexpected error occurred',
      });
    }
  }
}
