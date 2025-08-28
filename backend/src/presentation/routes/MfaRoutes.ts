import { FastifyError, FastifyInstance } from "fastify";
import { MfaController } from "../controllers/MfaController";

export function createMfaRoutes(fastify: FastifyInstance, mfaController: MfaController) {
	fastify.post(
		"/api/mfa/setup/start",
		{ preHandler: [fastify.authenticate] },
		mfaController.handleSetupStart.bind(mfaController)
	);
	fastify.post(
		"/api/mfa/setup/verify",
		{ preHandler: [fastify.authenticate] },
		mfaController.handleSetupVerify.bind(mfaController)
	);
	fastify.post(
		"/api/mfa/verify",
		{ preHandler: [fastify.authenticate] },
		mfaController.handleVerify.bind(mfaController)
	);
}
