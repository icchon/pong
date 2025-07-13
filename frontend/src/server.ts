import express, { Request, Response, Application } from "express";
import path from "path";

const app: Application = express();

app.use(express.static("."));

app.get("/", (req: Request, res: Response): void => {
	res.sendFile(path.join(__dirname, "index.html"));
});






app.listen(8080, "0.0.0.0", (): void => {
	console.log("Frontend server running on port 8080");
});
