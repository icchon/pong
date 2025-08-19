import { FastifyInstance } from "fastify";
import { MatchController } from "../controllers/MatchController";

export function createMatchRoutes(fastify: FastifyInstance, matchController: MatchController) {
	console.log("Creating match routes...");
	// ランダムデュエルマッチに参加するためのルート
	fastify.post("/duel/random", matchController.handleJoinRandomDuelMatch.bind(matchController));
	// roomからmatchを作成するためのルート
	fastify.post(
		"/duel/room/:roomId/match",
		matchController.handleCreateMatchFromRoom.bind(matchController)
	);
}
