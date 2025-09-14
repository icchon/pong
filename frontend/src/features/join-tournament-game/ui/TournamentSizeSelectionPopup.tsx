import { Popup } from "../../../shared/ui/Popup";

// 有効なトーナメントサイズを定義（拡張可能）
export type TournamentSize = 4 | 8 | 16 | 32;

// Default available tournament sizes
const AVAILABLE_TOURNAMENT_SIZES: { size: TournamentSize; label: string; description?: string }[] = [
	{ size: 4, label: "4 Player Tournament", description: "Quick & Easy" },
	{ size: 8, label: "8 Player Tournament", description: "Standard Size" },
	// Future expansion (commented out)
	// { size: 16, label: "16 Player Tournament", description: "Large Scale" },
	// { size: 32, label: "32 Player Tournament", description: "Massive Scale" },
];

type TournamentSizeSelectionPopupProps = {
	onSelectSize: (size: TournamentSize) => void;
	onClose: () => void;
	availableSizes?: typeof AVAILABLE_TOURNAMENT_SIZES; // カスタマイズ可能
};

export const TournamentSizeSelectionPopup = ({ 
	onSelectSize, 
	onClose,
	availableSizes = AVAILABLE_TOURNAMENT_SIZES
}: TournamentSizeSelectionPopupProps) => {
	// 動的にボタンを生成
	const sizeButtons = availableSizes.map(({ size, label, description }) => ({
		label: description ? `${label}\n${description}` : label,
		onClick: () => onSelectSize(size)
	}));

	return (
		<Popup
			title="Tournament Size Selection"
			message="Please select the number of players for the tournament"
			onClose={onClose}
			showCloseButton={true}
			buttons={[
				...sizeButtons,
				{
					label: "Cancel",
					onClick: onClose
				}
			]}
		/>
	);
};