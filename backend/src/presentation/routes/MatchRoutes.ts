import { FastifyInstance } from "fastify";
import { MatchController } from "../controllers/MatchController";
import { TournamentController } from "../controllers/TournamentController";

export function createMatchRoutes(
	fastify: FastifyInstance,
	matchController: MatchController,
	tournamentController: TournamentController
) {
	console.log("Creating match routes...");
	const auth = { preHandler: [fastify.authenticate] };
	// ランダムデュエルルームに参加するためのルート
	fastify.post(
		"/api/duel/random/join",
		auth,
		matchController.handleJoinRandomDuelMatch.bind(matchController)
	);
	// カスタムデュエルルームを作成するためのルート
	fastify.post(
		"/api/duel/room/create",
		auth,
		matchController.handleCreateCustomDuelRoom.bind(matchController)
	);
	// カスタムデュエルルームに参加するためのルート
	fastify.post(
		"/api/duel/room/:roomMatchingId/join",
		auth,
		matchController.handleJoinCustomDuelRoom.bind(matchController)
	);
	// トーナメントルームを作成するためのルート
	fastify.post(
		"/api/tournament/room/create",
		auth,
		tournamentController.handleCreateTournamentRoom.bind(tournamentController)
	);
	// トーナメントルームに参加するためのルート
	fastify.post(
		"/api/tournament/room/:roomMatchingId/join",
		auth,
		tournamentController.handleJoinTournamentRoom.bind(tournamentController)
	);
	// roomからmatchを作成するためのルート
	fastify.post(
		"/api/duel/room/:roomId/match",
		auth,
		matchController.handleCreateMatchFromRoom.bind(matchController)
	);
}
