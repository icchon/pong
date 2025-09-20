import { useState, useEffect } from "react";
import type { ClientMessage } from "../../../../shared/types/events";
import type { GameSettingsData } from "../../../../shared/types/room";

interface GameConfigProps {
	currentSettings?: GameSettingsData;
	isOwner?: boolean;
	isRandom?: boolean;
	onSettingsChange?: (message: ClientMessage) => void;
}

export const GameConfig = ({
	currentSettings,
	isOwner = false,
	isRandom = false,
	onSettingsChange,
}: GameConfigProps) => {
	const [selectedSpeed, setSelectedSpeed] = useState<"slow" | "normal" | "fast">("normal");

	// currentSettingsが変更されたときにUIを更新
	useEffect(() => {
		if (currentSettings && currentSettings.ballSpeed) {
			const { ballSpeed } = currentSettings;
			if (ballSpeed <= 7) {
				setSelectedSpeed("slow");
			} else if (ballSpeed <= 12) {
				setSelectedSpeed("normal");
			} else {
				setSelectedSpeed("fast");
			}
		} else {
			// デフォルト値を設定
			setSelectedSpeed("normal");
		}
	}, [currentSettings]);

	const handleSpeedSelect = (speed: "slow" | "normal" | "fast") => {
		// ランダムマッチでは設定変更不可
		if (isRandom) {
			// console.log("Cannot change settings in random match");
			return;
		}

		// オーナー以外は設定変更不可
		if (!isOwner) {
			// console.log("Only room owner can change settings");
			return;
		}

		setSelectedSpeed(speed);

		// 速度を数値に変換（より極端な値に変更）
		let ballSpeed: number;
		switch (speed) {
			case "slow":
				ballSpeed = 5;
				break;
			case "normal":
				ballSpeed = 10;
				break;
			case "fast":
				ballSpeed = 15;
				break;
		}

		// WebSocketでゲーム設定を送信
		if (onSettingsChange) {
			const message: ClientMessage = {
				type: "room.settings.update",
				data: {
					ballSpeed,
				},
			};
			onSettingsChange(message);
			// console.log(`Settings updated: ball speed ${ballSpeed}`);
		}
	};

	return (
		<div className="p-4">
			<h3 className="text-xl font-bold mb-4">
				Ball Speed
				{isRandom && (
					<span className="text-sm text-[var(--primary)] opacity-70 block">
						(Cannot change in random match)
					</span>
				)}
				{!isOwner && !isRandom && (
					<span className="text-sm text-[var(--primary)] opacity-70 block">
						(Only owner can change)
					</span>
				)}
				{currentSettings && (
					<span className="text-sm block">
						Current speed: {currentSettings.ballSpeed}
					</span>
				)}
			</h3>
			<div className="flex justify-center space-x-4 mb-6">
				<button
					className={`border-1 px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === "slow" ? "bg-[var(--buttonHover)] text-[var(--secondary)]" : ""} ${!isOwner || isRandom ? "opacity-50 cursor-not-allowed" : "hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)]"}`}
					onClick={() => handleSpeedSelect("slow")}
					disabled={!isOwner || isRandom}
				>
					Slow
				</button>
				<button
					className={`border-1 px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === "normal" ? "bg-[var(--buttonHover)] text-[var(--secondary)]" : ""} ${!isOwner || isRandom ? "opacity-50 cursor-not-allowed" : "hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)]"}`}
					onClick={() => handleSpeedSelect("normal")}
					disabled={!isOwner || isRandom}
				>
					Normal
				</button>
				<button
					className={`border-1 px-6 py-3 rounded-lg text-lg font-semibold ${selectedSpeed === "fast" ? "bg-[var(--buttonHover)] text-[var(--secondary)]" : ""} ${!isOwner || isRandom ? "opacity-50 cursor-not-allowed" : "hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)]"}`}
					onClick={() => handleSpeedSelect("fast")}
					disabled={!isOwner || isRandom}
				>
					Fast
				</button>
			</div>
		</div>
	);
};
