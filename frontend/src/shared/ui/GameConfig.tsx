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
			console.log("Cannot change settings in random match");
			return;
		}

		// オーナー以外は設定変更不可
		if (!isOwner) {
			console.log("Only room owner can change settings");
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
			console.log(`Settings updated: ball speed ${ballSpeed}`);
		}
	};

	return (
		<div className="p-4">
			<h3 className="text-xl font-bold mb-4">
				ゲーム速度設定
				{isRandom && (
					<span className="text-sm text-gray-500 block">
						（ランダムマッチでは変更不可）
					</span>
				)}
				{!isOwner && !isRandom && (
					<span className="text-sm text-gray-500 block">（オーナーのみ変更可能）</span>
				)}
				{currentSettings && (
					<span className="text-sm text-blue-600 block">
						現在の速度: {currentSettings.ballSpeed}
					</span>
				)}
			</h3>
			<div className="flex justify-center space-x-4 mb-6">
				<button
					className={`px-6 py-3 rounded-lg text-lg font-semibold transition-colors ${
						selectedSpeed === "slow"
							? "bg-blue-600 text-white"
							: "bg-gray-700 text-gray-300 hover:bg-gray-600"
					} ${!isOwner || isRandom ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-700"}`}
					onClick={() => handleSpeedSelect("slow")}
					disabled={!isOwner || isRandom}
				>
					遅い
				</button>
				<button
					className={`px-6 py-3 rounded-lg text-lg font-semibold transition-colors ${
						selectedSpeed === "normal"
							? "bg-blue-600 text-white"
							: "bg-gray-700 text-gray-300 hover:bg-gray-600"
					} ${!isOwner || isRandom ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-700"}`}
					onClick={() => handleSpeedSelect("normal")}
					disabled={!isOwner || isRandom}
				>
					普通
				</button>
				<button
					className={`px-6 py-3 rounded-lg text-lg font-semibold transition-colors ${
						selectedSpeed === "fast"
							? "bg-blue-600 text-white"
							: "bg-gray-700 text-gray-300 hover:bg-gray-600"
					} ${!isOwner || isRandom ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-700"}`}
					onClick={() => handleSpeedSelect("fast")}
					disabled={!isOwner || isRandom}
				>
					速い
				</button>
			</div>
		</div>
	);
};
