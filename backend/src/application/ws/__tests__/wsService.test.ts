import { WsService } from "../wsService";
import { WebSocket } from "ws";

describe("WsService", () => {
    let wsService: WsService;
    let mockWebSocket1: jest.Mocked<WebSocket>;
    let mockWebSocket2: jest.Mocked<WebSocket>;

    beforeEach(() => {
        wsService = new WsService();
        mockWebSocket1 = {
            close: jest.fn(),
            readyState: WebSocket.OPEN,
            send: jest.fn(),
        } as any;
        mockWebSocket2 = {
            close: jest.fn(),
            readyState: WebSocket.OPEN,
            send: jest.fn(),
        } as any;
    });

    it("should add a client and associate it with a userId", () => {
        const userId = 1;
        wsService.addClient(mockWebSocket1, userId);
        expect(wsService.isUserConnected(userId)).toBe(true);
        expect(wsService.findUserConnection(userId)).toBe(mockWebSocket1);
    });

    it("should close old connection and accept new connection for the same user", () => {
        const userId = 1;
        wsService.addClient(mockWebSocket1, userId);
        wsService.addClient(mockWebSocket2, userId);

        expect(wsService.isUserConnected(userId)).toBe(true);
        expect(wsService.findUserConnection(userId)).toEqual(mockWebSocket2); // 新しい接続が保持される
        expect(mockWebSocket1.close).toHaveBeenCalledWith(4001, "Newer connection established"); // 古い接続が閉じられる
    });

    it("should remove a client", () => {
        const userId = 1;
        wsService.addClient(mockWebSocket1, userId);
        wsService.removeClient(mockWebSocket1);
        expect(wsService.isUserConnected(userId)).toBe(false);
        expect(wsService.findUserConnection(userId)).toBeNull();
    });

    it("should send a message to a specific user", () => {
        const userId = 1;
        const message = "test message";
        wsService.addClient(mockWebSocket1, userId);
        const sent = wsService.sendMessageToUser(userId, message);
        expect(sent).toBe(true);
        expect(mockWebSocket1.send).toHaveBeenCalledWith(message);
    });

    it("should not send a message if the user is not connected", () => {
        const userId = 1;
        const message = "test message";
        const sent = wsService.sendMessageToUser(userId, message);
        expect(sent).toBe(false);
        expect(mockWebSocket1.send).not.toHaveBeenCalled();
    });
});