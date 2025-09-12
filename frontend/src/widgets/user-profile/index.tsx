import { useState } from "react";
import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import { UserStatsWidget } from "../user-stats";
import { Button } from "../../shared/ui/Button";

export const UserProfile = ({ name, userId }: { name: string; userId?: number }) => {
	const [showStats, setShowStats] = useState(false);

	return (
		<div className="space-y-4">
			<div className="bg-[var(--background)] border border-[var(--primary)] flex flex-col items-center p-4 rounded-md">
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
				<NameDisplay name={name} />
				<div className="mt-4 w-full">
					<Button
						text={showStats ? "Hide Stats" : "View Stats"}
						onClick={() => setShowStats(!showStats)}
						variant="primary"
					/>
				</div>
			</div>
			{showStats && <UserStatsWidget userId={userId} />}
		</div>
	);
};
