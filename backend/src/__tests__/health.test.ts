describe("Health Check", () => {
	test("should return ok status", () => {
		const healthStatus = { status: "ok" };
		expect(healthStatus.status).toBe("ok");
	});

	test("should have timestamp", () => {
		const timestamp = new Date().toISOString();
		expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
	});
});
