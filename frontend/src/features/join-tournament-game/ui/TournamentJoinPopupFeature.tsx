import { useTournamentJoinPopup } from "../model/useTournamentJoinPopup";
import { TournamentJoinPopup } from "./TournamentJoinPopup";

type TournamentJoinPopupFeatureProps = {
	onClose: () => void;
};

export const TournamentJoinPopupFeature = ({ onClose }: TournamentJoinPopupFeatureProps) => {
	const { handleJoinMatch, handleCreateMatch, isLoading, error, resetError } =
		useTournamentJoinPopup({ onClose });

	return (
		<TournamentJoinPopup
			onJoinMatch={handleJoinMatch}
			onCreateMatch={handleCreateMatch}
			onClose={onClose}
			isLoading={isLoading}
			error={error}
			resetError={resetError}
		/>
	);
};
