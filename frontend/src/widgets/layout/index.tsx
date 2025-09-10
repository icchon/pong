import { Outlet } from "react-router-dom";
import { useUser } from "../../app/model/UserContext";
import { FriendList } from "../friend-list/index"; // Import FriendList
import { UserProfile } from "../user-profile/index"; // Import UserProfile

const LeftSidebar = () => {
	return (
		<div className="left-sidebar">
			<h2>Left Sidebar</h2>
		</div>
	);
};

const RightSidebar = () => {
	const { user, isLoading, error } = useUser();

	const renderContent = () => {
		if (isLoading) {
			return <p>Loading user...</p>;
		}
		if (error) {
			return <p>Error: {error}</p>;
		}
		if (user) {
			return (
				<>
					<UserProfile name={user.name} userId={user.user_id} />
					<FriendList friends={[]} />
				</>
			);
		}
		return <p>Please log in</p>;
	};

	return (
		<div className="right-sidebar">
			<h2>Right Sidebar</h2>
			{renderContent()}
		</div>
	);
};

export const Layout = () => {
	return (
		<div className="flex">
			<aside className="bg-[var(--background)] flex-2 w-64 border-r border-[var(--primary)]">
				<LeftSidebar />
			</aside>
			<main className="bg-[var(--background)] flex-4">
				<Outlet />
			</main>
			<aside className="bg-[var(--background)] flex-2 w-64 border-l border-[var(--primary)]">
				<RightSidebar />
			</aside>
		</div>
	);
};
