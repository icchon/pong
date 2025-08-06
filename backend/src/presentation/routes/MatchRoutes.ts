import { FastifyInstance } from "fastify";
import { MatchController } from "../controllers/MatchController";

export function createMatchRoutes(fastify: FastifyInstance, matchController: MatchController) {
    console.log("Creating match routes...");
    fastify.post(
        "/duel/random",
        matchController.handleJoinRandomDuelMatch.bind(matchController)
    );
}
