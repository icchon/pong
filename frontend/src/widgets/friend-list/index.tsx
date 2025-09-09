import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import type { Friend } from "../../app/model/types";

export const FriendList = ({ friends }: { friends: Friend[] }) => {
	return (
		<div className="bg-[var(--background)] border border-[var(--primary)] flex flex-col items-center p-2 rounded-md">
			<div className="bg-[var(--buttonHover)] text-[var(--secondary)] p-2 min-w-48 text-center rounded">
				{"Friend List"}
			</div>
			{friends.map((friend) => (
				<NameDisplay name={friend.name} />
			))}
		</div>
	);
};
