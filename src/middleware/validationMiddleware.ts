import { Request, Response, NextFunction } from "express";
import { validate } from "class-validator";
import { plainToClass } from "class-transformer";

export function validationMiddleware(type: any) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const dtoObject = plainToClass(type, req.body, {
      excludeExtraneousValues: true,
    });
    const errors = await validate(dtoObject);

    if (errors.length > 0) {
      const validationErrors = errors.map((error) => ({
        property: error.property,
        constraints: error.constraints,
      }));
      res.status(400).json({
        message: "Validation failed",
        details: validationErrors,
      });
    } else {
      Object.keys(dtoObject as object).forEach((key) => {
        if ((dtoObject as any)[key] === undefined) {
          delete (dtoObject as any)[key];
        }
      });
      req.body = dtoObject;
      next();
    }
  };
}
