import { FastifyError, FastifyInstance } from "fastify";
import { MfaController } from "../controllers/MfaController";

export function createMfaRoutes(fastify: FastifyInstance, mfaController: MfaController) {
	console.log("Creating mfa routes...");
	const auth = { preHandler: [fastify.authenticate] };
	fastify.post("/api/mfa/setup/start", auth, mfaController.handleSetupStart.bind(mfaController));
	fastify.post(
		"/api/mfa/setup/verify",
		auth,
		mfaController.handleSetupVerify.bind(mfaController)
	);
	fastify.post(
		"/api/mfa/verify",
		{ preHandler: [fastify.authenticate] },
		mfaController.handleVerify.bind(mfaController)
	);
}
