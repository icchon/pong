import { FastifyInstance } from "fastify";
import { MatchController } from "../controllers/MatchController";

export function createMatchRoutes(fastify: FastifyInstance, matchController: MatchController) {
	console.log("Creating match routes...");
	// ランダムデュエルルームに参加するためのルート
	fastify.post(
		"/duel/random/join",
		matchController.handleJoinRandomDuelMatch.bind(matchController)
	);
	// カスタムデュエルルームを作成するためのルート
	fastify.post(
		"/duel/room/create",
		matchController.handleCreateCustomDuelRoom.bind(matchController)
	);
	// カスタムデュエルルームに参加するためのルート
	fastify.post(
		"/duel/room/:matchingId/join",
		matchController.handleJoinCustomDuelRoom.bind(matchController)
	);

	// roomからmatchを作成するためのルート
	fastify.post(
		"/duel/room/:roomId/match",
		matchController.handleCreateMatchFromRoom.bind(matchController)
	);
}
