import { NameDisplay } from "../../entities/user/ui/NameDisplay";
import type { Friend } from "../../app/model/types";

export const FriendList = ({ friends }: { friends: Friend[] }) => {

    return (
        <div className="bg-gray-100 flex flex-col items-center p-2">
            <div className="bg-gray-300 p-2 min-w-48 text-center">{"フレンドリスト"}</div>
            {friends.map((friend) => (
                <NameDisplay key={friend.id} name={friend.nickname} />
            ))}
        </div>
    );
};
