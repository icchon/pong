import { FastifyInstance } from "fastify";
import { MfaController } from "../controllers/MfaController";

export function createMfaRoutes(
  fastify: FastifyInstance,
  mfaController: MfaController
) {
  fastify.post(
    "/api/mfa/setup/start",
    { preHandler: [fastify.authenticate] },
    mfaController.handleSetupStart.bind(mfaController)
  );
}