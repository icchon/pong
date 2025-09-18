import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import { UserStatsPopup } from "../../shared/ui/UserStatsPopup";
import { Button } from "../../shared/ui/Button";
import { AuthContext } from "../../app";

export const UserProfile = ({ name, userId }: { name: string; userId?: number }) => {
	const [showStats, setShowStats] = useState(false);
	const navigate = useNavigate();
	const { user } = useContext(AuthContext);
	const displayname = user?.nickname ?? user?.name ?? name;
	console.log("ctx user:", user);
	console.log("display:", displayname);

	return (
		<div className="space-y-4">
			<div className="border flex flex-col items-center p-4 rounded-md">
				<svg
					xmlns="http://www.w3.org/2000/svg"
					fill="none"
					viewBox="0 0 24 24"
					strokeWidth="1.5"
					stroke="var(--primary)"
					className="size-20 "
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
					/>
				</svg>

				<button
					type="button"
					onClick={() => navigate("/settings/security")}
					className="cursor-pointer underline hover:opacity-80"
				>
					<NameDisplay name={displayname} />
				</button>

				<Button
					text={showStats ? "Hide Stats" : "View Stats"}
					onClick={() => setShowStats(!showStats)}
					variant="primary"
				/>
				{showStats && (
					<UserStatsPopup userId={userId} onClose={() => setShowStats(false)} />
				)}
			</div>
		</div>
	);
};
