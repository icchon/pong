import { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { wsController } from "./wsController";
import { wsService } from "./wsService";
import { RawData } from "ws";

async function wsPlugin(fastify: FastifyInstance) {
    fastify.get('/ws', { websocket: true }, (connection: any, req) => {
        try {
            console.log('WebSocket connection established');
        //fastifyが提供するconnectionオブジェクトを使用し、ソケットを作成
        const socket = connection;
      
        if (!socket) {
            console.error('Socket is null or undefined');
            return;
        }

        wsService.addClient(socket);
        wsController.onConnection(socket, wsService.sendMessage);

        //イベントエミッターの形式で定義
        socket.on('message', (message: RawData) => {
            wsController.onMessage(socket, message, wsService.sendMessage);
        });

        socket.on('close', (code: number, reason: any) => {
            console.log('WebSocket client disconnected');
            wsController.onClose(socket);
            wsService.removeClient(socket);
        });

        socket.on('error', (error: Error) => {
            console.error('WebSocket error:', error);
            wsController.onError(socket, error);
            wsService.removeClient(socket);
        });
      
        } catch (error) {
            console.error('WebSocket handler error:', error);
        }
    });
}

export default fp(wsPlugin);
