import { Popup } from "../../../shared/ui/Popup";

// 有効なトーナメントサイズを定義（4人固定）
export type TournamentSize = 4;

// Default available tournament sizes (固定4人)
const AVAILABLE_TOURNAMENT_SIZES: { size: TournamentSize; label: string; description?: string }[] =
	[{ size: 4, label: "4 Player Tournament", description: "Standard Tournament" }];

type TournamentSizeSelectionPopupProps = {
	onSelectSize: (size: TournamentSize) => void;
	onClose: () => void;
	availableSizes?: typeof AVAILABLE_TOURNAMENT_SIZES; // カスタマイズ可能
};

export const TournamentSizeSelectionPopup = ({
	onSelectSize,
	onClose,
	availableSizes = AVAILABLE_TOURNAMENT_SIZES,
}: TournamentSizeSelectionPopupProps) => {
	// 動的にボタンを生成
	const sizeButtons = availableSizes.map(({ size, label, description }) => ({
		label: description ? `${label}\n${description}` : label,
		onClick: () => onSelectSize(size),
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
					onClick: onClose,
				},
			]}
		/>
	);
};
