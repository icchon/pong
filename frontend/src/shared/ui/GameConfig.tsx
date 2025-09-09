import { useState } from "react";

export const GameConfig = () => {
	const [selectedSpeed, setSelectedSpeed] = useState<"slow" | "normal" | "fast">("normal");

	const handleSpeedSelect = (speed: "slow" | "normal" | "fast") => {
		setSelectedSpeed(speed);
		console.log(`Selected speed: ${speed}`);
	};

	return (
		<div className="p-4">
			<h3 className="text-xl font-bold mb-4">Ball Speed</h3>
			<div className="flex space-x-4">
				<button
					className={`border-1 px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === "slow" ? "bg-[var(--buttonHover)] text-[var(--secondary)]" : ""}`}
					onClick={() => handleSpeedSelect("slow")}
				>
					Slow
				</button>
				<button
					className={`border-1 px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === "normal" ? "bg-[var(--buttonHover)] text-[var(--secondary)]" : ""}`}
					onClick={() => handleSpeedSelect("normal")}
				>
					Normal
				</button>
				<button
					className={`border-1 px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === "fast" ? "bg-[var(--buttonHover)] text-[var(--secondary)]" : ""}`}
					onClick={() => handleSpeedSelect("fast")}
				>
					Fast
				</button>
			</div>
			<div className="text-center"></div>
		</div>
	);
};
