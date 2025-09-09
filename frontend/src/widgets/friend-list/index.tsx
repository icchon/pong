import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import type { Friend } from "../../app/model/types";

export const FriendList = ({ friends }: { friends: Friend[] }) => {
	return (
		<div className="border-1 rounded-b-md flex flex-col items-center p-2">
			<div className="p-2 min-w-48 text-center">{"Friend List"}</div>
			{friends.map((friend) => (
				<NameDisplay name={friend.name} />
			))}
		</div>
	);
};
